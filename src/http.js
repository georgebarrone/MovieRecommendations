// Shared HTTP helpers cover bodies, cookies, origin checks, security headers, and responses.
const MAX_BODY_BYTES = 100_000;
const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

// The policy lists every outside host the pages load from: TMDB posters and logos, YouTube thumbnails, and essay embeds.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' https://image.tmdb.org https://i.ytimg.com",
  "frame-src https://www.youtube-nocookie.com",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'"
].join("; ");

// Carries a status code and a sentence that is safe to show to the visitor, plus an optional code and headers.
class HttpError extends Error {
  constructor(status, message, { code, headers = {} } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.headers = headers;
  }
}

// Reads a JSON object body, rejecting bad JSON with 400 and oversized bodies with 413.
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    req.on("data", (chunk) => {
      size += chunk.length;

      if (size > MAX_BODY_BYTES) {
        chunks.length = 0;
        reject(new HttpError(413, "That request is too large."));
        return;
      }

      chunks.push(chunk);
    });

    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");

      try {
        const body = raw ? JSON.parse(raw) : {};

        if (!body || typeof body !== "object" || Array.isArray(body)) {
          throw new Error("Body is not an object.");
        }

        resolve(body);
      } catch (error) {
        reject(new HttpError(400, "Send a valid JSON object."));
      }
    });

    req.on("error", reject);
  });
}

// Sends an uncached JSON response with the project's standard content type.
function sendJson(res, status, payload) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };

  if (status === 413) {
    headers.Connection = "close";
  }

  res.writeHead(status, headers);
  res.end(JSON.stringify(payload));
}

// Sends an HttpError as JSON with any headers it carries.
function sendHttpError(res, error) {
  Object.entries(error.headers).forEach(([name, value]) => res.setHeader(name, value));
  sendJson(res, error.status, {
    error: error.message,
    ...(error.code ? { code: error.code } : {})
  });
}

// Sends a plain-text response for simple static-file errors.
function sendText(res, status, text) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(text);
}

// Sets the headers every response shares. YouTube embeds need the page origin as a referrer.
function setSecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY);
}

// The service worker saves watch list posters, so its own script may also fetch from TMDB.
function setServiceWorkerPolicy(res) {
  res.setHeader(
    "Content-Security-Policy",
    CONTENT_SECURITY_POLICY.replace("connect-src 'self'", "connect-src 'self' https://image.tmdb.org")
  );
}

// Allows state-changing requests only from this site's own pages; non-browser clients send neither header.
function isAllowedOrigin(req) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return true;
  }

  const origin = req.headers.origin;

  if (origin === undefined) {
    const fetchSite = req.headers["sec-fetch-site"];
    return !fetchSite || fetchSite === "same-origin" || fetchSite === "none";
  }

  // A cross-site page cannot add X-Forwarded-Host without a CORS preflight, which this server never approves.
  const siteHosts = [req.headers.host, req.headers["x-forwarded-host"]]
    .filter(Boolean)
    .map((host) => String(host).toLowerCase());

  try {
    return siteHosts.includes(new URL(origin).host);
  } catch (error) {
    return false;
  }
}

// Extracts and decodes a named cookie value from the request header.
function getCookie(req, name) {
  for (const cookie of String(req.headers.cookie || "").split(";")) {
    const separatorIndex = cookie.indexOf("=");

    if (separatorIndex === -1 || cookie.slice(0, separatorIndex).trim() !== name) {
      continue;
    }

    try {
      return decodeURIComponent(cookie.slice(separatorIndex + 1).trim());
    } catch (error) {
      return "";
    }
  }

  return "";
}

// Adds an HttpOnly, SameSite=Lax cookie without replacing others set on the same response.
function setCookie(req, res, name, value, { maxAgeSeconds, path = "/" }) {
  const cookieParts = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${path}`,
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`
  ];

  if (isSecureRequest(req)) {
    cookieParts.push("Secure");
  }

  res.setHeader("Set-Cookie", [
    ...(res.getHeader("Set-Cookie") || []),
    cookieParts.join("; ")
  ]);
}

// Detects HTTPS directly or through common proxy headers before setting Secure cookies.
function isSecureRequest(req) {
  return (
    req.headers["x-forwarded-proto"] === "https" ||
    req.headers["x-forwarded-ssl"] === "on" ||
    Boolean(req.socket.encrypted)
  );
}

module.exports = {
  HttpError,
  getCookie,
  isAllowedOrigin,
  readJsonBody,
  sendHttpError,
  sendJson,
  sendText,
  setCookie,
  setSecurityHeaders,
  setServiceWorkerPolicy
};
