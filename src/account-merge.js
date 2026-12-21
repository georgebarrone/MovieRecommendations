// Merges a Google-only account into a signed-in password account, after the owner confirms.
const { HttpError, sendJson } = require("./http");

const OFFER_MINUTES = 10;
// Marks a session row while its merge runs; it only ever exists inside that transaction.
const MERGING = "merging";

// The account being kept needs a password and no Google link; the one being removed is the reverse.
const KEPT_IS_ELIGIBLE = [
  "EXISTS (SELECT 1 FROM users WHERE id = sessions.user_id AND password_hash != '')",
  "NOT EXISTS (SELECT 1 FROM oauth_identities WHERE provider = 'google' AND user_id = sessions.user_id)"
].join(" AND ");

// Takes the removed account's id twice.
const REMOVED_IS_ELIGIBLE = [
  "EXISTS (SELECT 1 FROM users WHERE id = ? AND password_hash = '')",
  "EXISTS (SELECT 1 FROM oauth_identities WHERE provider = 'google' AND user_id = ?)"
].join(" AND ");

// TMDB ids decide whether two entries are one movie; title and year decide only when an id is missing.
const SAME_MOVIE = [
  "((mine.tmdb_id IS NOT NULL AND mine.tmdb_id = theirs.tmdb_id)",
  "OR ((mine.tmdb_id IS NULL OR theirs.tmdb_id IS NULL)",
  "AND mine.normalized_title = theirs.normalized_title",
  "AND COALESCE(mine.year, '') = COALESCE(theirs.year, '')))"
].join(" ");

// Builds the offer and route handlers around the server's database and session helpers.
function createAccountMerge({ getDb, requireCurrentUser, getSessionId }) {
  // Records a pending merge on this session if both accounts qualify, and reports whether it did.
  async function offerMerge(userId, otherUserId, sessionId) {
    const result = await getDb().execute({
      sql: [
        "UPDATE sessions SET merge_user_id = ?, merge_requested_at = CURRENT_TIMESTAMP",
        `WHERE id = ? AND user_id = ? AND ${KEPT_IS_ELIGIBLE} AND ${REMOVED_IS_ELIGIBLE}`
      ].join(" "),
      args: [otherUserId, sessionId, userId, otherUserId, otherUserId]
    });
    return Number(result.rowsAffected) > 0;
  }

  // Reads this session's unexpired, still eligible offer, or null.
  async function findPendingMerge(userId, sessionId) {
    const result = await getDb().execute({
      sql: [
        "SELECT other.id, other.username, other.display_name,",
        "(SELECT COUNT(*) FROM movie_feedback WHERE user_id = other.id) AS saved_movies,",
        "(SELECT COUNT(*) FROM hidden_movies WHERE user_id = other.id) AS hidden_movies",
        "FROM sessions JOIN users AS other ON other.id = sessions.merge_user_id",
        "WHERE sessions.id = ? AND sessions.user_id = ?",
        `AND sessions.merge_requested_at > datetime('now', '-${OFFER_MINUTES} minutes')`,
        `AND ${KEPT_IS_ELIGIBLE} AND other.password_hash = ''`,
        "AND EXISTS (SELECT 1 FROM oauth_identities WHERE provider = 'google' AND user_id = other.id)"
      ].join(" "),
      args: [sessionId, userId]
    });
    return result.rows[0] || null;
  }

  // Describes the account that would be merged, if a merge is waiting.
  async function showMerge(req, res) {
    const user = await requireCurrentUser(req, res);

    if (!user) {
      return;
    }

    const pending = await findPendingMerge(user.id, getSessionId(req));
    sendJson(res, 200, {
      merge: pending && {
        username: String(pending.username),
        displayName: String(pending.display_name),
        savedMovies: Number(pending.saved_movies),
        hiddenMovies: Number(pending.hidden_movies)
      }
    });
  }

  // Carries out the waiting merge once.
  async function confirmMerge(req, res) {
    const user = await requireCurrentUser(req, res);

    if (!user) {
      return;
    }

    const sessionId = getSessionId(req);
    const pending = await findPendingMerge(user.id, sessionId);

    if (!pending || !(await mergeAccounts(user.id, Number(pending.id), sessionId))) {
      throw new HttpError(
        409,
        "There is no merge waiting, or it has expired. Choose Link Google to start again."
      );
    }

    sendJson(res, 200, { ok: true });
  }

  // Forgets the waiting merge.
  async function cancelMerge(req, res) {
    const user = await requireCurrentUser(req, res);

    if (!user) {
      return;
    }

    await getDb().execute(clearOffer(getSessionId(req)));
    sendJson(res, 200, { ok: true });
  }

  // Moves everything in one transaction. The first statement rechecks eligibility; the rest depend on it.
  async function mergeAccounts(userId, otherId, sessionId) {
    // Guards a statement so it does nothing unless the first one claimed the offer.
    const guarded = (sql, args) => ({
      sql: `${sql} AND EXISTS (SELECT 1 FROM sessions WHERE id = ? AND merge_requested_at = ?)`,
      args: [...args, sessionId, MERGING]
    });

    const [claimed] = await getDb().batch(
      [
        {
          sql: [
            "UPDATE sessions SET merge_requested_at = ?",
            "WHERE id = ? AND user_id = ? AND merge_user_id = ?",
            `AND merge_requested_at > datetime('now', '-${OFFER_MINUTES} minutes')`,
            `AND ${KEPT_IS_ELIGIBLE} AND ${REMOVED_IS_ELIGIBLE}`
          ].join(" "),
          args: [MERGING, sessionId, userId, otherId, otherId, otherId]
        },
        // The newer entry of a duplicate survives whole, and the kept account wins a tie.
        guarded(
          [
            "DELETE FROM movie_feedback AS theirs WHERE theirs.user_id = ?",
            "AND EXISTS (SELECT 1 FROM movie_feedback AS mine WHERE mine.user_id = ?",
            `AND mine.updated_at >= theirs.updated_at AND ${SAME_MOVIE})`
          ].join(" "),
          [otherId, userId]
        ),
        guarded(
          [
            "DELETE FROM movie_feedback AS mine WHERE mine.user_id = ?",
            "AND EXISTS (SELECT 1 FROM movie_feedback AS theirs WHERE theirs.user_id = ?",
            `AND ${SAME_MOVIE})`
          ].join(" "),
          [userId, otherId]
        ),
        guarded("UPDATE movie_feedback SET user_id = ? WHERE user_id = ?", [userId, otherId]),
        guarded(
          [
            "INSERT OR IGNORE INTO hidden_movies (user_id, tmdb_id, title, year, created_at)",
            "SELECT ?, tmdb_id, title, year, created_at FROM hidden_movies WHERE user_id = ?"
          ].join(" "),
          [userId, otherId]
        ),
        guarded("UPDATE oauth_identities SET user_id = ? WHERE user_id = ?", [userId, otherId]),
        // Everything is moved before these, because deleting a user cascades.
        ...["hidden_movies", "recovery_codes", "sessions"].map((table) =>
          guarded(`DELETE FROM ${table} WHERE user_id = ?`, [otherId])
        ),
        guarded("DELETE FROM users WHERE id = ?", [otherId]),
        clearOffer(sessionId)
      ],
      "write"
    );

    return Number(claimed.rowsAffected) > 0;
  }

  // Builds the statement that removes a session's offer.
  function clearOffer(sessionId) {
    return {
      sql: "UPDATE sessions SET merge_user_id = NULL, merge_requested_at = NULL WHERE id = ?",
      args: [sessionId]
    };
  }

  return { offerMerge, showMerge, confirmMerge, cancelMerge };
}

module.exports = { createAccountMerge };
