// Account routes for Google sign-in, data export, deletion, and movies marked "Not interested".
const crypto = require("crypto");
const { HttpError, getCookie, readJsonBody, sendJson, setCookie } = require("./http");
const { CALLBACK_PATH, FLOW_DURATION_MS } = require("./google-oauth");

const FLOW_COOKIE_NAME = "need_a_rec_google";
const USERNAME_ATTEMPTS = 8;

// Builds the handlers around the server's database, session, and password helpers.
function createAccountRoutes({
  getDb,
  requireCurrentUser,
  getOptionalCurrentUser,
  ensureAuthReady,
  createSession,
  setSessionCookie,
  clearSessionCookie,
  getSessionId,
  confirmIdentity,
  merge,
  limits,
  isUniqueConstraintError,
  formatFeedbackRow,
  google,
  inviteCode
}) {
  // Starts a Google flow for signing in, linking the signed-in account, or confirming who is there.
  async function startGoogle(req, res) {
    if (!google) {
      throw new HttpError(503, "Google sign-in is not set up on this site.");
    }

    if (!(await ensureAuthReady(res))) {
      return;
    }

    const body = await readJsonBody(req);

    if (!["login", "link", "reauth"].includes(body.mode)) {
      throw new HttpError(400, "Choose whether to log in, link an account, or confirm it is you.");
    }

    limits.useAllowance("googleStart", req);

    const details = { mode: body.mode };

    if (body.mode !== "login") {
      const user = await requireCurrentUser(req, res);

      if (!user) {
        return;
      }

      if (body.mode === "link" && user.googleLinked) {
        throw new HttpError(409, "A Google account is already linked.");
      }

      if (body.mode === "reauth" && !user.googleLinked) {
        throw new HttpError(409, "No Google account is linked.");
      }

      details.userId = user.id;
      details.session = createSessionBinding(getSessionId(req));
    } else {
      const submittedCode = String(body.inviteCode || "").trim();

      if (inviteCode && submittedCode && submittedCode !== inviteCode) {
        throw new HttpError(403, "That invite code is not valid.");
      }

      details.inviteAccepted = !inviteCode || submittedCode === inviteCode;
    }

    const { authorizationUrl, cookieValue } = google.begin(details);
    setCookie(req, res, FLOW_COOKIE_NAME, cookieValue, {
      maxAgeSeconds: FLOW_DURATION_MS / 1000,
      path: CALLBACK_PATH
    });
    sendJson(res, 200, { authorizationUrl });
  }

  // Finishes a Google flow and always sends the browser home with a plain result code.
  async function finishGoogle(url, req, res) {
    let outcome = "google-failed";

    try {
      outcome = await resolveGoogleCallback(url.searchParams, req, res);
    } catch (error) {
      console.error("Google sign-in failed:", error.message);
    }

    setCookie(req, res, FLOW_COOKIE_NAME, "", { maxAgeSeconds: 0, path: CALLBACK_PATH });
    res.writeHead(302, { Location: `/?auth=${outcome}`, "Cache-Control": "no-store" });
    res.end();
  }

  // Checks the callback, then links or signs in, returning the result code.
  async function resolveGoogleCallback(params, req, res) {
    const flow = google?.readFlow(getCookie(req, FLOW_COOKIE_NAME), params.get("state"));

    if (!flow || !google.isExpectedIssuer(params.get("iss"))) {
      return "google-failed";
    }

    if (params.has("error")) {
      return params.get("error") === "access_denied" ? "google-cancelled" : "google-failed";
    }

    if (!params.get("code")) {
      return "google-failed";
    }

    limits.useAllowance("googleCallback", req);
    const identity = await google.exchangeCode(params.get("code"), flow);

    if (flow.mode === "link") {
      return linkGoogle(identity, flow, req);
    }

    if (flow.mode === "reauth") {
      return confirmGoogle(identity, flow, req);
    }

    const existingUserId = await findGoogleUserId(identity.subject);

    if (!existingUserId && !flow.inviteAccepted) {
      return "google-invite-required";
    }

    const userId = existingUserId || (await createGoogleUser(identity));
    const token = await createSession(userId);

    if (!token) {
      return "google-failed";
    }

    setSessionCookie(req, res, token);
    return "google-ok";
  }

  // Marks this session as freshly confirmed when the same user, session, and Google account come back.
  async function confirmGoogle(identity, flow, req) {
    const user = await getOptionalCurrentUser(req);
    const sessionId = getSessionId(req);

    if (
      !user ||
      user.id !== flow.userId ||
      createSessionBinding(sessionId) !== flow.session ||
      (await findGoogleUserId(identity.subject)) !== user.id
    ) {
      return "google-failed";
    }

    await getDb().execute({
      sql: "UPDATE sessions SET google_confirmed_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?",
      args: [sessionId, user.id]
    });
    return "google-reauth";
  }

  // Links Google only when the person who chose "link" is still the one signed in.
  async function linkGoogle(identity, flow, req) {
    const user = await getOptionalCurrentUser(req);

    if (!user || user.id !== flow.userId) {
      return "google-failed";
    }

    try {
      await getDb().execute({
        sql: "INSERT INTO oauth_identities (provider, subject, user_id) VALUES ('google', ?, ?)",
        args: [identity.subject, user.id]
      });
    } catch (error) {
      if (!isUniqueConstraintError(error)) {
        throw error;
      }

      const linkedUserId = await findGoogleUserId(identity.subject);

      if (linkedUserId === user.id) {
        return "google-linked";
      }

      // Another account holds it: offer a merge, but only to the session that started the flow.
      const sessionId = getSessionId(req);
      const isOffered =
        linkedUserId &&
        createSessionBinding(sessionId) === flow.session &&
        (await merge.offerMerge(user.id, linkedUserId, sessionId));
      return isOffered ? "google-merge-available" : "google-already-linked";
    }

    return "google-linked";
  }

  // Finds the local account that a Google subject id is linked to.
  async function findGoogleUserId(subject) {
    const result = await getDb().execute({
      sql: "SELECT user_id FROM oauth_identities WHERE provider = 'google' AND subject = ?",
      args: [subject]
    });
    return result.rows[0] ? Number(result.rows[0].user_id) : 0;
  }

  // Creates a password-free account and its Google link together, trying new usernames until one is free.
  async function createGoogleUser(identity) {
    const displayName =
      identity.name.replace(/[\p{C}\s]+/gu, " ").trim().slice(0, 40).trim() || "Movie fan";
    const base = createUsernameBase(identity.name);

    for (let attempt = 0; attempt < USERNAME_ATTEMPTS; attempt += 1) {
      const username = attempt ? `${base}-${crypto.randomInt(1000, 1_000_000)}` : base;

      try {
        await getDb().batch(
          [
            {
              sql: "INSERT INTO users (username, display_name, password_hash) VALUES (?, ?, '')",
              args: [username, displayName]
            },
            {
              sql: "INSERT INTO oauth_identities (provider, subject, user_id) VALUES ('google', ?, last_insert_rowid())",
              args: [identity.subject]
            }
          ],
          "write"
        );
      } catch (error) {
        if (!isUniqueConstraintError(error)) {
          throw error;
        }
      }

      // This also covers two tabs finishing the same first sign-in at once.
      const userId = await findGoogleUserId(identity.subject);

      if (userId) {
        return userId;
      }
    }

    throw new Error("Could not find a free username.");
  }

  // Removes the Google link unless it is the only way into the account.
  async function unlinkGoogle(req, res) {
    const user = await requireCurrentUser(req, res);

    if (!user) {
      return;
    }

    if (!user.hasPassword) {
      throw new HttpError(
        409,
        "Google is the only way to log in to this account, so it cannot be unlinked."
      );
    }

    await getDb().execute({
      sql: "DELETE FROM oauth_identities WHERE provider = 'google' AND user_id = ?",
      args: [user.id]
    });
    sendJson(res, 200, { ok: true });
  }

  // Downloads everything stored about the user, leaving out password hashes, session ids, and recovery codes.
  async function exportData(req, res) {
    const user = await requireCurrentUser(req, res);

    if (!user) {
      return;
    }

    const readRows = async (sql) =>
      (await getDb().execute({ sql, args: [user.id] })).rows;
    const identities = await readRows(
      "SELECT provider, subject, created_at FROM oauth_identities WHERE user_id = ?"
    );
    const feedback = await readRows(
      "SELECT * FROM movie_feedback WHERE user_id = ? ORDER BY updated_at DESC, id DESC"
    );
    const hidden = await readRows(
      "SELECT * FROM hidden_movies WHERE user_id = ? ORDER BY created_at DESC"
    );
    const sessions = await readRows(
      "SELECT created_at, expires_at, google_confirmed_at FROM sessions WHERE user_id = ? ORDER BY created_at DESC"
    );
    const [codes] = await readRows(
      "SELECT COUNT(*) AS remaining, MIN(created_at) AS created_at FROM recovery_codes WHERE user_id = ?"
    );

    res.setHeader("Content-Disposition", 'attachment; filename="need-a-rec-data.json"');
    sendJson(res, 200, {
      exportedAt: new Date().toISOString(),
      account: user,
      linkedProviders: identities.map((row) => ({
        provider: row.provider,
        providerAccountId: row.subject,
        linkedAt: row.created_at
      })),
      movieFeedback: feedback.map(formatFeedbackRow),
      hiddenMovies: hidden.map((row) => ({
        ...formatHiddenRow(row),
        hiddenAt: row.created_at
      })),
      sessions: sessions.map((row) => ({
        createdAt: row.created_at,
        expiresAt: row.expires_at,
        googleConfirmedAt: row.google_confirmed_at
      })),
      recoveryCodes: { remaining: Number(codes.remaining), createdAt: codes.created_at }
    });
  }

  // Clears saved movies, ratings, and hidden movies while keeping the account.
  async function clearTasteData(req, res) {
    const user = await requireCurrentUser(req, res);

    if (!user) {
      return;
    }

    await deleteUserRows(user.id, ["movie_feedback", "hidden_movies"]);
    sendJson(res, 200, { ok: true });
  }

  // Deletes the account after the username, and the password or Google account, are confirmed.
  async function deleteAccount(req, res) {
    const user = await requireCurrentUser(req, res);

    if (!user) {
      return;
    }

    const body = await readJsonBody(req);
    const confirmation = String(body.confirmUsername || "").trim().toLowerCase();

    if (confirmation !== user.username.toLowerCase()) {
      throw new HttpError(400, "Type your username to confirm.");
    }

    await confirmIdentity(req, user, body.password);
    await deleteUserRows(
      user.id,
      ["movie_feedback", "hidden_movies", "oauth_identities", "recovery_codes", "sessions"],
      [{ sql: "DELETE FROM users WHERE id = ?", args: [user.id] }]
    );
    clearSessionCookie(req, res);
    sendJson(res, 200, { ok: true });
  }

  // Deletes one user's rows from fixed table names, plus any final statements, in one transaction.
  async function deleteUserRows(userId, tables, finalStatements = []) {
    await getDb().batch(
      [
        ...tables.map((table) => ({
          sql: `DELETE FROM ${table} WHERE user_id = ?`,
          args: [userId]
        })),
        ...finalStatements
      ],
      "write"
    );
  }

  // Lists the movies the user marked "Not interested".
  async function listHidden(req, res) {
    const user = await requireCurrentUser(req, res);

    if (!user) {
      return;
    }

    const result = await getDb().execute({
      sql: "SELECT * FROM hidden_movies WHERE user_id = ? ORDER BY created_at DESC, tmdb_id",
      args: [user.id]
    });
    sendJson(res, 200, { hidden: result.rows.map(formatHiddenRow) });
  }

  // Hides one movie from every future recommendation.
  async function saveHidden(req, res) {
    const user = await requireCurrentUser(req, res);

    if (!user) {
      return;
    }

    const body = await readJsonBody(req);
    const tmdbId = parseMovieId(body.tmdbId);

    if (!tmdbId) {
      throw new HttpError(400, "Send a valid movie id to hide.");
    }

    const title = String(body.title || "").trim().slice(0, 120);
    const year = String(body.year || "").match(/\d{4}/)?.[0] || "";

    await getDb().execute({
      sql: [
        "INSERT INTO hidden_movies (user_id, tmdb_id, title, year) VALUES (?, ?, ?, ?)",
        "ON CONFLICT (user_id, tmdb_id) DO UPDATE SET title = excluded.title, year = excluded.year"
      ].join(" "),
      args: [user.id, tmdbId, title, year]
    });
    sendJson(res, 200, { ok: true, movie: { tmdbId, title, year } });
  }

  // Brings back one hidden movie, or all of them.
  async function deleteHidden(url, req, res) {
    const user = await requireCurrentUser(req, res);

    if (!user) {
      return;
    }

    const all = url.searchParams.get("all") === "1";
    const tmdbId = parseMovieId(url.searchParams.get("tmdbId"));

    if (!all && !tmdbId) {
      throw new HttpError(400, "Send a valid movie id to bring back.");
    }

    const result = await getDb().execute({
      sql: `DELETE FROM hidden_movies WHERE user_id = ?${all ? "" : " AND tmdb_id = ?"}`,
      args: all ? [user.id] : [user.id, tmdbId]
    });
    sendJson(res, 200, { ok: true, deleted: Number(result.rowsAffected || 0) });
  }

  return {
    startGoogle,
    finishGoogle,
    unlinkGoogle,
    exportData,
    clearTasteData,
    deleteAccount,
    listHidden,
    saveHidden,
    deleteHidden
  };
}

// Ties a Google flow to one session without copying the stored session id into the cookie.
function createSessionBinding(sessionId) {
  return crypto.createHash("sha256").update(`google-flow:${sessionId}`).digest("base64url");
}

// Turns a Google display name into a valid username stem that leaves room for a suffix.
function createUsernameBase(name) {
  const base = String(name || "")
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 24)
    .replace(/^-+|-+$/g, "");
  return base.length >= 3 ? base : "movie-fan";
}

// Accepts only positive whole TMDB ids and returns 0 for anything else.
function parseMovieId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : 0;
}

// Formats a hidden movie row for the browser.
function formatHiddenRow(row) {
  return {
    tmdbId: Number(row.tmdb_id),
    title: String(row.title || ""),
    year: String(row.year || "")
  };
}

module.exports = { createAccountRoutes, parseMovieId };
