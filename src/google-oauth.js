// Google sign-in protocol: PKCE, signed flow cookies, code exchange, and ID token checks. No tokens are kept.
const crypto = require("crypto");

const CALLBACK_PATH = "/api/auth/google/callback";
const FLOW_DURATION_MS = 1000 * 60 * 10;
const TOKEN_REQUEST_TIMEOUT_MS = 10_000;
const GOOGLE_ENDPOINTS = {
  authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
  tokenEndpoint: "https://oauth2.googleapis.com/token",
  issuers: ["https://accounts.google.com", "accounts.google.com"]
};

// Accepts only a full callback URL on this app's path, over HTTPS except on a local machine.
function isValidRedirectUri(value) {
  try {
    const url = new URL(value);
    const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return (
      url.pathname === CALLBACK_PATH &&
      !url.search &&
      !url.hash &&
      (url.protocol === "https:" || (url.protocol === "http:" && isLocal))
    );
  } catch (error) {
    return false;
  }
}

// Creates the sign-in client. The endpoints argument exists for tests and is never read from the environment.
function createGoogleOAuth({
  clientId,
  clientSecret,
  redirectUri,
  signingSecret,
  endpoints = GOOGLE_ENDPOINTS
}) {
  // Signs a flow cookie payload with a key use that is separate from session hashing.
  function sign(payload) {
    return crypto
      .createHmac("sha256", signingSecret)
      .update(`google-oauth-flow:${payload}`)
      .digest("base64url");
  }

  // Starts a flow and returns Google's URL plus the signed value the browser must bring back.
  function begin(details) {
    const flow = {
      ...details,
      state: randomToken(),
      nonce: randomToken(),
      verifier: randomToken(),
      expiresAt: Date.now() + FLOW_DURATION_MS
    };
    const payload = Buffer.from(JSON.stringify(flow)).toString("base64url");
    const url = new URL(endpoints.authorizationEndpoint);
    url.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid profile",
      state: flow.state,
      nonce: flow.nonce,
      code_challenge: crypto
        .createHash("sha256")
        .update(flow.verifier)
        .digest("base64url"),
      code_challenge_method: "S256",
      prompt: "select_account"
    }).toString();

    return {
      authorizationUrl: url.toString(),
      cookieValue: `${payload}.${sign(payload)}`
    };
  }

  // Returns the flow behind a callback, or null when the cookie or state cannot be trusted.
  function readFlow(cookieValue, state) {
    const [payload, signature] = String(cookieValue || "").split(".");

    if (!payload || !signature || !safeEqual(signature, sign(payload))) {
      return null;
    }

    const flow = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return flow.expiresAt > Date.now() && safeEqual(state, flow.state) ? flow : null;
  }

  // Swaps the authorization code for a verified Google identity and drops the tokens.
  async function exchangeCode(code, flow) {
    const response = await fetch(endpoints.tokenEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        code_verifier: flow.verifier
      }),
      redirect: "error",
      signal: AbortSignal.timeout(TOKEN_REQUEST_TIMEOUT_MS)
    });

    if (!response.ok) {
      throw new Error(`Google token exchange returned ${response.status}.`);
    }

    const data = await response.json();
    return validateIdToken(data.id_token, flow.nonce);
  }

  // Checks the claims. The token came straight from the token endpoint over TLS, which stands in for a signature check.
  function validateIdToken(idToken, nonce) {
    const parts = String(idToken || "").split(".");

    if (parts.length !== 3) {
      throw new Error("Google ID token is malformed.");
    }

    const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    const checks = {
      iss: endpoints.issuers.includes(claims.iss),
      aud: claims.aud === clientId,
      azp: claims.azp === undefined || claims.azp === clientId,
      exp: typeof claims.exp === "number" && claims.exp * 1000 > Date.now(),
      nonce: safeEqual(claims.nonce, nonce),
      sub: typeof claims.sub === "string" && /^[\x21-\x7e]{1,255}$/.test(claims.sub)
    };
    const failed = Object.keys(checks).filter((name) => !checks[name]);

    if (failed.length) {
      throw new Error(`Google ID token failed checks: ${failed.join(", ")}.`);
    }

    return {
      subject: claims.sub,
      name: typeof claims.name === "string" ? claims.name : ""
    };
  }

  // Checks the optional issuer parameter on the callback, which guards against mixed-up providers.
  function isExpectedIssuer(issuer) {
    return issuer === null || endpoints.issuers.includes(issuer);
  }

  return { begin, readFlow, exchangeCode, isExpectedIssuer };
}

// Returns 256 random bits as a URL-safe string.
function randomToken() {
  return crypto.randomBytes(32).toString("base64url");
}

// Compares two strings in constant time once their lengths match.
function safeEqual(first, second) {
  const firstBuffer = Buffer.from(String(first ?? ""));
  const secondBuffer = Buffer.from(String(second ?? ""));
  return (
    firstBuffer.length > 0 &&
    firstBuffer.length === secondBuffer.length &&
    crypto.timingSafeEqual(firstBuffer, secondBuffer)
  );
}

module.exports = {
  CALLBACK_PATH,
  FLOW_DURATION_MS,
  createGoogleOAuth,
  isValidRedirectUri
};
