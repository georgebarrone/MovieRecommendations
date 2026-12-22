// Keeps the whole site behind a PIN. Until it is entered, only the PIN page and poster wall are served.
const crypto = require("crypto");
const path = require("path");
const { HttpError, getCookie, readJsonBody, sendJson, sendText, setCookie } = require("./http");

const COOKIE_NAME = "need_a_rec_unlocked";
const IDLE_SECONDS = 3 * 60;
// Pages report use as it happens, so the server allows a little extra for the trip.
const IDLE_GRACE_SECONDS = 15;
// How long a browser is remembered after its last use. It still needs the PIN, but keeps its offline copy.
const REMEMBER_SECONDS = 60 * 60 * 24 * 30;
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
// Choosing a Google account can outlast the idle limit, so a remembered browser may still finish signing in.
const REMEMBERED_ROUTES = new Set(["GET /api/auth/google/callback"]);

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

  // Signs an idle deadline together with the PIN, so changing the PIN locks everyone out again.
  function sign(idleAt) {
    return crypto
      .createHmac("sha256", key)
      .update(`site-idle:${idleAt}:${pin}`)
      .digest("base64url");
  }

  // Reads the visitor's unlock cookie: "unlocked", "idle" once its deadline passes, or "locked".
  function readState(req) {
    if (!isOn) {
      return "unlocked";
    }

    const [idleAt, signature] = getCookie(req, COOKIE_NAME).split(".");

    if (!pin || !signature || !isSameText(signature, sign(idleAt))) {
      return "locked";
    }

    if (Number(idleAt) > now()) {
      return "unlocked";
    }

    return Number(idleAt) > now() - REMEMBER_SECONDS * 1000 ? "idle" : "locked";
  }

  // Gives the browser a signed deadline for its next sign of use.
  function setDeadline(req, res, idleAt) {
    setCookie(req, res, COOKIE_NAME, `${idleAt}.${sign(idleAt)}`, {
      maxAgeSeconds: REMEMBER_SECONDS
    });
  }

  function extend(req, res) {
    setDeadline(req, res, now() + (IDLE_SECONDS + IDLE_GRACE_SECONDS) * 1000);
  }

  // Moves the deadline when the page reports use, and tells it how long a quiet spell may last.
  function reportActivity(req, res) {
    if (isOn) {
      extend(req, res);
    }

    sendJson(res, 200, { idleSeconds: isOn ? IDLE_SECONDS : 0 });
  }

  // Ends the unlock early when the page has gone quiet.
  function lockNow(req, res) {
    if (isOn) {
      setDeadline(req, res, now());
    }

    sendJson(res, 200, { ok: true });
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
    extend(req, res);
    sendJson(res, 200, { ok: true });
  }

  // Answers a locked visitor and returns true (or a promise of it), or returns false to let the request through.
  function block(pathname, req, res, serveStatic) {
    if (isOn) {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
    }

    const state = readState(req);
    const route = `${req.method} ${pathname}`;

    if (
      state === "unlocked" ||
      OPEN_ROUTES.has(route) ||
      (state === "idle" && REMEMBERED_ROUTES.has(route))
    ) {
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
    // The marker tells the service worker to erase its saved copy, or to keep it after a mere quiet spell.
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Site-Locked", state === "idle" ? "idle" : "1");
    return Promise.resolve(serveStatic(LOCK_PAGE, res)).then(() => true);
  }

  return { block, lockNow, reportActivity, unlock, needsPin: isOn && !pin };
}

// Compares two texts in constant time by hashing them to one length first.
function isSameText(first, second) {
  const digest = (text) => crypto.createHash("sha256").update(text).digest();
  return crypto.timingSafeEqual(digest(first), digest(second));
}

module.exports = { createSiteLock, readSitePin };
