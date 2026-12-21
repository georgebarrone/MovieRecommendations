// Routes for changing a password, making recovery codes, and resetting a forgotten password.
const crypto = require("crypto");
const { HttpError, readJsonBody, sendJson } = require("./http");
const {
  createRecoveryCodes,
  hashPassword,
  hashRecoveryCode,
  sanitizePassword,
  verifyPassword
} = require("./passwords");

const PASSWORD_RULE = "Use a password with 8 to 128 characters.";

// Builds the handlers around the server's database and session helpers.
function createPasswordRoutes({
  getDb,
  requireCurrentUser,
  ensureAuthReady,
  getUserById,
  serializeUser,
  getSessionId,
  createSessionHash,
  setSessionCookie,
  limits,
  secret
}) {
  // Confirms a sensitive change with the password, or with a fresh Google check when there is no password.
  async function confirmIdentity(req, user, password) {
    const passwordHash = await getPasswordHash(user.id);

    if (!passwordHash) {
      if (!(await hasGoogleConfirmation(req))) {
        throw new HttpError(403, "Confirm it is you with Google first.", {
          code: "reauth-required"
        });
      }

      return "";
    }

    const succeed = limits.startPasswordCheck(user);

    if (!(await verifyPassword(String(password || ""), passwordHash))) {
      throw new HttpError(403, "That password is incorrect.");
    }

    succeed();
    return passwordHash;
  }

  // Reads the stored hash, which is empty for Google-only accounts.
  async function getPasswordHash(userId) {
    const result = await getDb().execute({
      sql: "SELECT password_hash FROM users WHERE id = ?",
      args: [userId]
    });
    return String(result.rows[0]?.password_hash || "");
  }

  // Checks whether this session confirmed with Google in the last five minutes.
  async function hasGoogleConfirmation(req) {
    const result = await getDb().execute({
      sql: "SELECT 1 FROM sessions WHERE id = ? AND google_confirmed_at > datetime('now', '-5 minutes')",
      args: [getSessionId(req)]
    });
    return result.rows.length > 0;
  }

  // Changes a password, or sets the first one on a Google-only account.
  async function changePassword(req, res) {
    const user = await requireCurrentUser(req, res);

    if (!user) {
      return;
    }

    const body = await readJsonBody(req);
    const newPassword = sanitizePassword(body.newPassword);

    if (!newPassword) {
      throw new HttpError(400, PASSWORD_RULE);
    }

    if (user.hasPassword && !body.currentPassword) {
      throw new HttpError(400, "Enter your current password.");
    }

    const oldHash = await confirmIdentity(req, user, body.currentPassword);
    const recoveryCodes = oldHash ? null : createRecoveryCodes();
    const token = await commitPassword({
      userId: user.id,
      newHash: await hashPassword(newPassword),
      condition: "password_hash = ?",
      conditionArgs: [oldHash],
      recoveryCodes
    });

    if (!token) {
      throw new HttpError(409, "Your password was just changed somewhere else. Log in again.");
    }

    setSessionCookie(req, res, token);
    sendJson(res, 200, {
      user: serializeUser(await getUserById(user.id)),
      ...(recoveryCodes ? { recoveryCodes } : {})
    });
  }

  // Resets a forgotten password with a recovery code, answering the same way for any wrong detail.
  async function resetPassword(req, res) {
    if (!(await ensureAuthReady(res))) {
      return;
    }

    const body = await readJsonBody(req);
    const username = String(body.username || "").trim();
    const recoveryCode = String(body.recoveryCode || "").trim();
    const newPassword = sanitizePassword(body.newPassword);

    if (!username || !recoveryCode) {
      throw new HttpError(400, "Enter your username and a recovery code.");
    }

    if (!newPassword) {
      throw new HttpError(400, PASSWORD_RULE);
    }

    const succeed = limits.startReset(req, username);
    const result = await getDb().execute({
      sql: "SELECT id FROM users WHERE username = ? COLLATE NOCASE",
      args: [username]
    });
    // An unknown user still goes through the same hashing and statements, matching no rows.
    const userId = Number(result.rows[0]?.id || 0);
    const codeHash = hashRecoveryCode(recoveryCode, secret);
    const token = await commitPassword({
      userId,
      newHash: await hashPassword(newPassword),
      condition:
        "EXISTS (SELECT 1 FROM recovery_codes WHERE user_id = users.id AND code_hash = ?)",
      conditionArgs: [codeHash],
      usedCodeHash: codeHash
    });

    if (!token) {
      throw new HttpError(401, "That username or recovery code is incorrect.");
    }

    succeed();
    setSessionCookie(req, res, token);
    sendJson(res, 200, { user: serializeUser(await getUserById(userId)) });
  }

  // Sets a password in one transaction if the condition still holds, ends every session, and opens a new one.
  async function commitPassword({
    userId,
    newHash,
    condition,
    conditionArgs,
    usedCodeHash = "",
    recoveryCodes
  }) {
    const token = crypto.randomBytes(32).toString("base64url");
    // Each new hash has its own salt, so finding it proves that this request won.
    const won = "EXISTS (SELECT 1 FROM users WHERE id = ? AND password_hash = ?)";
    const wonArgs = [userId, newHash];
    const [update] = await getDb().batch(
      [
        {
          sql: `UPDATE users SET password_hash = ? WHERE id = ? AND ${condition}`,
          args: [newHash, userId, ...conditionArgs]
        },
        {
          sql: `DELETE FROM recovery_codes WHERE user_id = ? AND (code_hash = ? OR ?) AND ${won}`,
          args: [userId, usedCodeHash, recoveryCodes ? 1 : 0, ...wonArgs]
        },
        ...(recoveryCodes || []).map((code) => ({
          sql: `INSERT INTO recovery_codes (user_id, code_hash) SELECT ?, ? WHERE ${won}`,
          args: [userId, hashRecoveryCode(code, secret), ...wonArgs]
        })),
        {
          sql: `DELETE FROM sessions WHERE user_id = ? AND ${won}`,
          args: [userId, ...wonArgs]
        },
        {
          sql: `INSERT INTO sessions (id, user_id, expires_at) SELECT ?, ?, datetime('now', '+30 days') WHERE ${won}`,
          args: [createSessionHash(token), userId, ...wonArgs]
        }
      ],
      "write"
    );
    return Number(update.rowsAffected) === 1 ? token : "";
  }

  // Replaces the account's recovery codes with a new set, shown once.
  async function renewRecoveryCodes(req, res) {
    const user = await requireCurrentUser(req, res);

    if (!user) {
      return;
    }

    const body = await readJsonBody(req);

    if (!user.hasPassword) {
      throw new HttpError(409, "Set a password before making recovery codes.");
    }

    if (!body.currentPassword) {
      throw new HttpError(400, "Enter your current password.");
    }

    await confirmIdentity(req, user, body.currentPassword);
    const recoveryCodes = createRecoveryCodes();
    await getDb().batch(
      [
        { sql: "DELETE FROM recovery_codes WHERE user_id = ?", args: [user.id] },
        ...recoveryCodes.map((code) => ({
          sql: "INSERT INTO recovery_codes (user_id, code_hash) VALUES (?, ?)",
          args: [user.id, hashRecoveryCode(code, secret)]
        }))
      ],
      "write"
    );
    sendJson(res, 200, { recoveryCodes });
  }

  return { changePassword, confirmIdentity, renewRecoveryCodes, resetPassword };
}

module.exports = { PASSWORD_RULE, createPasswordRoutes };
