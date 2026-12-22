// Keeps the whole site behind a PIN. Until it is entered, only the PIN page and poster wall are served.
const crypto = require("crypto");
const path = require("path");
const { HttpError, getCookie, readJsonBody, sendJson, sendText, setCookie } = require("./http");

const COOKIE_NAME = "need_a_rec_unlocked";
const UNLOCK_SECONDS = 60 * 60 * 24 * 30;
const LOCK_PAGE = "/lock.html";

// Everything the PIN page itself needs, and nothing else.
const OPEN_FILES = new Set([
  "/lock.css",
  "/lock.js",
  "/poster-wall.js",
  "/styles.css",
  "/favicon.ico",
  "/assets/favicon.png",
  "/assets/apple-touch-icon.png",
  "/assets/icon-192.png",
  "/assets/icon-512.png",
  "/assets/icon-maskable-512.png",
  "/fonts/Limelight-1XzM.ttf",
  "/fonts/Courier%20Prime.ttf"
]);
const OPEN_ROUTES = new Set(["POST /api/unlock", "GET /api/movies/poster-wall"]);

// Reads SITE_PIN. A missing or malformed PIN keeps the site locked, so a forgotten setting never exposes it.
function readSitePin(value) {
  const pin = String(value || "").trim();

  if (pin.toLowerCase() === "off") {
    return { isOn: false, pin: "" };
  }

  return { isOn: true, pin: /^\d{4,12}$/.test(pin) ? pin : "" };
}

// Builds the gate. Without a session secret, unlocks last only until the server restarts.
function createSiteLock({ sitePin, secret, limits, now = Date.now }) {
  const { isOn, pin } = readSitePin(sitePin);
  const key = secret || crypto.randomBytes(32).toString("hex");

  // Signs an expiry together with the PIN, so changing the PIN locks everyone out again.
  function sign(expiresAt) {
    return crypto
      .createHmac("sha256", key)
      .update(`site-unlock:${expiresAt}:${pin}`)
      .digest("base64url");
  }

  // Checks the visitor's unlock cookie.
  function isUnlocked(req) {
    if (!isOn) {
      return true;
    }

    const [expiresAt, signature] = getCookie(req, COOKIE_NAME).split(".");
    return Boolean(
      pin && signature && Number(expiresAt) > now() && isSameText(signature, sign(expiresAt))
    );
  }

  // Compares the PIN and remembers this browser when it is right.
  async function unlock(req, res) {
    if (!isOn) {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (!pin) {
      throw new HttpError(503, "No PIN has been set up yet.");
    }

    const body = await readJsonBody(req);
    const succeed = limits.startUnlock(req);

    if (!isSameText(String(body.pin ?? "").trim(), pin)) {
      throw new HttpError(403, "That PIN isn't right.");
    }

    succeed();
    const expiresAt = now() + UNLOCK_SECONDS * 1000;
    setCookie(req, res, COOKIE_NAME, `${expiresAt}.${sign(expiresAt)}`, {
      maxAgeSeconds: UNLOCK_SECONDS
    });
    sendJson(res, 200, { ok: true });
  }

  // Answers a locked visitor and returns true (or a promise of it), or returns false to let the request through.
  function block(pathname, req, res, serveStatic) {
    if (isOn) {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
    }

    if (isUnlocked(req) || OPEN_ROUTES.has(`${req.method} ${pathname}`)) {
      return false;
    }

    if (pathname.startsWith("/api/") || req.method !== "GET") {
      throw new HttpError(401, "This site is locked. Reload the page to enter the PIN.", {
        code: "site-locked"
      });
    }

    if (OPEN_FILES.has(pathname)) {
      return false;
    }

    if (path.extname(pathname)) {
      sendText(res, 404, "Not found");
      return true;
    }

    // Any page address shows the PIN page, so unlocking lands where the visitor was going.
    // The marker tells the service worker to erase what it saved while this browser was unlocked.
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Site-Locked", "1");
    return Promise.resolve(serveStatic(LOCK_PAGE, res)).then(() => true);
  }

  return { block, unlock, needsPin: isOn && !pin };
}

// Compares two texts in constant time by hashing them to one length first.
function isSameText(first, second) {
  const digest = (text) => crypto.createHash("sha256").update(text).digest();
  return crypto.timingSafeEqual(digest(first), digest(second));
}

module.exports = { createSiteLock, readSitePin };
