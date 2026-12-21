// Password hashing and one-time recovery codes.
const crypto = require("crypto");
const { promisify } = require("util");

const scryptAsync = promisify(crypto.scrypt);
const PASSWORD_KEY_LENGTH = 64;
const RECOVERY_CODE_COUNT = 8;
const RECOVERY_CODE_GROUPS = 4;
const RECOVERY_CODE_GROUP_LENGTH = 5;
// Letters and digits that look alike (0/O, 1/I/L) are left out. Twenty of these hold about 99 bits.
const RECOVERY_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

// Returns the password when its length is allowed, or an empty string.
function sanitizePassword(value) {
  const password = typeof value === "string" ? value : "";
  return password.length >= 8 && password.length <= 128 ? password : "";
}

// Hashes a password with scrypt, a per-password salt, and the configured key length.
async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = await scryptAsync(password, salt, PASSWORD_KEY_LENGTH);
  return `scrypt$${salt}$${key.toString("hex")}`;
}

// Verifies a password in constant time. A missing hash costs the same work, so timing does not reveal accounts.
async function verifyPassword(password, passwordHash) {
  const [scheme, salt, storedHash] = String(passwordHash || "").split("$");
  const hasHash = scheme === "scrypt" && Boolean(salt && storedHash);
  const storedBuffer = hasHash
    ? Buffer.from(storedHash, "hex")
    : Buffer.alloc(PASSWORD_KEY_LENGTH);
  const key = await scryptAsync(password, hasHash ? salt : "no-account", storedBuffer.length);
  return crypto.timingSafeEqual(key, storedBuffer) && hasHash;
}

// Creates one full set of recovery codes.
function createRecoveryCodes() {
  return Array.from({ length: RECOVERY_CODE_COUNT }, () =>
    Array.from({ length: RECOVERY_CODE_GROUPS }, () =>
      Array.from(
        { length: RECOVERY_CODE_GROUP_LENGTH },
        () => RECOVERY_CODE_ALPHABET[crypto.randomInt(RECOVERY_CODE_ALPHABET.length)]
      ).join("")
    ).join("-")
  );
}

// Hashes a code with the app secret after dropping case, spaces, and dashes.
function hashRecoveryCode(code, secret) {
  const normalizedCode = String(code || "")
    .slice(0, 200)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  return crypto
    .createHmac("sha256", secret)
    .update(`recovery-code:${normalizedCode}`)
    .digest("hex");
}

module.exports = {
  createRecoveryCodes,
  hashPassword,
  hashRecoveryCode,
  sanitizePassword,
  verifyPassword
};
