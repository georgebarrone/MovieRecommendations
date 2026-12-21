const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const http = require("node:http");
const { after, before, beforeEach, test } = require("node:test");
const { isValidRedirectUri } = require("../src/google-oauth");
const { startApp } = require("./support/app");

const CLIENT_ID = "test-client-id";
const REDIRECT_URI = "http://localhost:3999/api/auth/google/callback";
const INVITE_CODE = "test-invite";
let app;
let provider;
let issuer;
let claimChanges;
let tokenRequests;

// A tiny stand-in for Google's token endpoint that enforces PKCE, the secret, and one-time codes.
const codes = new Map();
function handleTokenRequest(req, res) {
  let raw = "";
  req.on("data", (chunk) => (raw += chunk));
  req.on("end", () => {
    const form = new URLSearchParams(raw);
    const grant = codes.get(form.get("code"));
    codes.delete(form.get("code"));
    tokenRequests += 1;
    const challenge = crypto
      .createHash("sha256")
      .update(form.get("code_verifier") || "")
      .digest("base64url");

    if (
      !grant ||
      challenge !== grant.challenge ||
      form.get("client_secret") !== "test-client-secret" ||
      form.get("redirect_uri") !== REDIRECT_URI ||
      form.get("grant_type") !== "authorization_code"
    ) {
      res.writeHead(400).end("{}");
      return;
    }

    const claims = {
      iss: issuer,
      aud: CLIENT_ID,
      sub: grant.subject,
      name: grant.name,
      nonce: grant.nonce,
      exp: Math.floor(Date.now() / 1000) + 3600,
      ...claimChanges
    };
    const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        access_token: "unused",
        id_token: `${encode({ alg: "RS256" })}.${encode(claims)}.signature`
      })
    );
  });
}

before(async () => {
  provider = http.createServer(handleTokenRequest);
  await new Promise((resolve) => provider.listen(0, "127.0.0.1", resolve));
  issuer = `http://127.0.0.1:${provider.address().port}`;
  app = await startApp({
    env: {
      GOOGLE_CLIENT_ID: CLIENT_ID,
      GOOGLE_CLIENT_SECRET: "test-client-secret",
      GOOGLE_REDIRECT_URI: REDIRECT_URI,
      AUTH_INVITE_CODE: INVITE_CODE
    },
    options: {
      googleEndpoints: {
        authorizationEndpoint: `${issuer}/authorize`,
        tokenEndpoint: `${issuer}/token`,
        issuers: [issuer]
      }
    }
  });
});

beforeEach((t) => {
  claimChanges = {};
  tokenRequests = 0;
  t.mock?.method(console, "error", () => {});
});

after(async () => {
  await app.stop();
  provider.closeAllConnections?.();
  await new Promise((resolve) => provider.close(resolve));
});

// Starts a flow and plays the provider's part of approving it.
async function approve(browser, { mode = "login", inviteCode, subject, name = "Zoë Fan" }) {
  const start = await browser.post("/api/auth/google/start", { mode, inviteCode });
  assert.equal(start.status, 200);
  const url = new URL(start.data.authorizationUrl);
  const code = crypto.randomUUID();
  codes.set(code, {
    subject,
    name,
    nonce: url.searchParams.get("nonce"),
    challenge: url.searchParams.get("code_challenge")
  });
  return { url, code, state: url.searchParams.get("state") };
}

// Returns to the site's callback and reports the result code.
async function finish(browser, params) {
  const response = await browser.get(`/api/auth/google/callback?${new URLSearchParams(params)}`);
  assert.equal(response.status, 302);
  assert.ok(!browser.cookies.has("need_a_rec_google"), "flow cookie is cleared");
  return response.headers.get("location").replace("/?auth=", "");
}

// Runs a whole flow.
async function signIn(browser, options) {
  const { code, state } = await approve(browser, options);
  return finish(browser, { code, state });
}

// Registers a password account past the invite check.
async function register(browser, username) {
  const response = await browser.post("/api/auth/register", {
    username,
    password: "password-1",
    inviteCode: INVITE_CODE
  });
  assert.equal(response.status, 201);
}

test("the authorization request asks for the right things", async () => {
  const browser = app.createBrowser();
  const response = await browser.post("/api/auth/google/start", { mode: "login" });
  const params = new URL(response.data.authorizationUrl).searchParams;
  assert.equal(params.get("scope"), "openid profile");
  assert.equal(params.get("response_type"), "code");
  assert.equal(params.get("code_challenge_method"), "S256");
  assert.equal(params.get("redirect_uri"), REDIRECT_URI);
  assert.ok(params.get("state") && params.get("nonce"));

  const cookie = response.headers.getSetCookie()[0];
  assert.match(cookie, /HttpOnly; SameSite=Lax; Max-Age=600$/);
  const secure = await browser.request(
    "POST",
    "/api/auth/google/start",
    { mode: "login" },
    { "X-Forwarded-Proto": "https" }
  );
  assert.match(secure.headers.getSetCookie()[0], /; Secure$/);
  assert.equal((await browser.post("/api/auth/google/start", { mode: "other" })).status, 400);
});

test("a new user signs in, then returns without an invite code", async () => {
  const browser = app.createBrowser();
  assert.equal(await signIn(browser, { subject: "new-1", inviteCode: INVITE_CODE }), "google-ok");
  const { user } = (await browser.get("/api/auth/me")).data;
  assert.equal(user.username, "zoe-fan");
  assert.equal(user.displayName, "Zoë Fan");
  assert.equal(user.hasPassword, false);
  assert.equal(user.googleLinked, true);

  const later = app.createBrowser();
  assert.equal(await signIn(later, { subject: "new-1" }), "google-ok");
  assert.equal((await later.get("/api/auth/me")).data.user.id, user.id);

  for (const password of ["", "password-1"]) {
    const login = await later.post("/api/auth/login", { username: "zoe-fan", password });
    assert.ok(login.status >= 400);
  }

  assert.equal((await later.delete("/api/auth/google")).status, 409);
});

test("a matching name never joins an existing account", async () => {
  await register(app.createBrowser(), "sam-lee");
  const browser = app.createBrowser();
  await signIn(browser, { subject: "sam-google", name: "Sam Lee", inviteCode: INVITE_CODE });
  const { user } = (await browser.get("/api/auth/me")).data;
  assert.match(user.username, /^sam-lee-\d+$/);
  assert.equal(user.hasPassword, false);
});

test("names without usable letters still get a valid username", async () => {
  const browser = app.createBrowser();
  await signIn(browser, { subject: "script-1", name: "山", inviteCode: INVITE_CODE });
  assert.match((await browser.get("/api/auth/me")).data.user.username, /^[a-z0-9_-]{3,32}$/);
});

test("a new user without a valid invite code is turned away", async () => {
  const browser = app.createBrowser();
  assert.equal(await signIn(browser, { subject: "uninvited" }), "google-invite-required");
  assert.equal((await browser.get("/api/auth/me")).data.user, null);
  const wrong = await browser.post("/api/auth/google/start", { mode: "login", inviteCode: "guess" });
  assert.equal(wrong.status, 403);
});

test("a bad, missing, or replayed state fails before any code is used", async () => {
  const options = { subject: "state-1", inviteCode: INVITE_CODE };
  const browser = app.createBrowser();
  const first = await approve(browser, options);
  assert.equal(await finish(browser, { code: first.code, state: "forged" }), "google-failed");
  assert.equal(await finish(browser, { code: first.code, state: first.state }), "google-failed");

  const second = await approve(browser, options);
  const stranger = app.createBrowser();
  assert.equal(await finish(stranger, { code: second.code, state: second.state }), "google-failed");

  // Editing the signed cookie must also fail.
  const [payload, signature] = browser.cookies.get("need_a_rec_google").split(".");
  const flow = JSON.parse(Buffer.from(payload, "base64url"));
  flow.inviteAccepted = "forged";
  const forged = Buffer.from(JSON.stringify(flow)).toString("base64url");
  browser.cookies.set("need_a_rec_google", `${forged}.${signature}`);
  assert.equal(await finish(browser, { code: second.code, state: second.state }), "google-failed");
  assert.equal(tokenRequests, 0);
});

test("an expired flow fails", async (t) => {
  const browser = app.createBrowser();
  const { code, state } = await approve(browser, { subject: "slow", inviteCode: INVITE_CODE });
  const later = Date.now() + 11 * 60 * 1000;
  t.mock.method(Date, "now", () => later);
  assert.equal(await finish(browser, { code, state }), "google-failed");
  assert.equal(tokenRequests, 0);
});

test("ID tokens with wrong claims are rejected", async () => {
  const badClaims = [
    { nonce: "other" },
    { nonce: undefined },
    { aud: "another-client" },
    { aud: [CLIENT_ID, "another-client"] },
    { azp: "another-client" },
    { iss: "https://evil.example" },
    { exp: Math.floor(Date.now() / 1000) - 1 },
    { exp: undefined },
    { sub: "" },
    { sub: undefined }
  ];

  for (const changes of badClaims) {
    claimChanges = changes;
    const browser = app.createBrowser();
    const result = await signIn(browser, { subject: "claims", inviteCode: INVITE_CODE });
    assert.equal(result, "google-failed", JSON.stringify(changes));
    assert.equal((await browser.get("/api/auth/me")).data.user, null);
  }

  const { rows } = await app.db.execute("SELECT 1 FROM oauth_identities WHERE subject = 'claims'");
  assert.equal(rows.length, 0);
});

test("cancelling and provider errors are told apart", async () => {
  const browser = app.createBrowser();
  const cancelled = await approve(browser, { subject: "cancel" });
  assert.equal(
    await finish(browser, { error: "access_denied", state: cancelled.state }),
    "google-cancelled"
  );
  const broken = await approve(browser, { subject: "cancel" });
  assert.equal(await finish(browser, { error: "server_error", state: broken.state }), "google-failed");
  const mixedUp = await approve(browser, { subject: "cancel" });
  assert.equal(
    await finish(browser, { code: mixedUp.code, state: mixedUp.state, iss: "https://evil.example" }),
    "google-failed"
  );
});

test("a signed-in user links, logs in with, and unlinks Google", async () => {
  const guest = await app.createBrowser().post("/api/auth/google/start", { mode: "link" });
  assert.equal(guest.status, 401);

  const browser = app.createBrowser();
  await register(browser, "linker");
  assert.equal(await signIn(browser, { mode: "link", subject: "link-1" }), "google-linked");
  assert.equal((await browser.get("/api/auth/me")).data.user.googleLinked, true);
  assert.equal((await browser.post("/api/auth/google/start", { mode: "link" })).status, 409);

  const other = app.createBrowser();
  assert.equal(await signIn(other, { subject: "link-1" }), "google-ok");
  assert.equal((await other.get("/api/auth/me")).data.user.username, "linker");

  const second = app.createBrowser();
  await register(second, "second-linker");
  assert.equal(await signIn(second, { mode: "link", subject: "link-1" }), "google-already-linked");
  assert.equal((await second.get("/api/auth/me")).data.user.googleLinked, false);

  assert.equal((await browser.delete("/api/auth/google")).status, 200);
  assert.equal((await browser.get("/api/auth/me")).data.user.googleLinked, false);
});

test("linking fails when the signed-in user changed or left", async () => {
  const browser = app.createBrowser();
  await register(browser, "switch-one");
  const first = await approve(browser, { mode: "link", subject: "switch" });
  await register(browser, "switch-two");
  assert.equal(await finish(browser, { code: first.code, state: first.state }), "google-failed");

  const second = await approve(browser, { mode: "link", subject: "switch" });
  await browser.post("/api/auth/logout");
  assert.equal(await finish(browser, { code: second.code, state: second.state }), "google-failed");
  const { rows } = await app.db.execute("SELECT 1 FROM oauth_identities WHERE subject = 'switch'");
  assert.equal(rows.length, 0);
});

test("a Google-only account confirms with Google before it is deleted", async () => {
  const browser = app.createBrowser();
  const options = { subject: "gone", name: "Gone Soon", inviteCode: INVITE_CODE };
  await signIn(browser, options);
  const remove = () => browser.delete("/api/account", { confirmUsername: "gone-soon" });

  const refused = await remove();
  assert.equal(refused.status, 403);
  assert.equal(refused.data.code, "reauth-required");

  assert.equal(await signIn(browser, { ...options, mode: "reauth" }), "google-reauth");
  assert.equal((await remove()).status, 200);
  const { rows } = await app.db.execute("SELECT 1 FROM oauth_identities WHERE subject = 'gone'");
  assert.equal(rows.length, 0);
});

test("a Google-only account sets a first password after a fresh confirmation", async () => {
  const browser = app.createBrowser();
  const options = { subject: "first", name: "First Timer", inviteCode: INVITE_CODE };
  await signIn(browser, options);
  const setPassword = () =>
    browser.post("/api/account/password", { newPassword: "password-1" });

  assert.equal((await browser.post("/api/account/recovery-codes")).status, 409);
  assert.equal((await setPassword()).data.code, "reauth-required");

  assert.equal(await signIn(browser, { ...options, mode: "reauth" }), "google-reauth");
  await app.db.execute(
    "UPDATE sessions SET google_confirmed_at = datetime('now', '-6 minutes') WHERE google_confirmed_at IS NOT NULL"
  );
  assert.equal((await setPassword()).data.code, "reauth-required");

  await signIn(browser, { ...options, mode: "reauth" });
  const saved = await setPassword();
  assert.equal(saved.status, 200);
  assert.equal(saved.data.user.hasPassword, true);
  assert.equal(saved.data.recoveryCodes.length, 8);
  assert.equal(saved.data.user.recoveryCodesRemaining, 8);

  // The new session starts unconfirmed, and the account can now drop Google.
  const { rows } = await app.db.execute({
    sql: "SELECT google_confirmed_at FROM sessions WHERE user_id = ?",
    args: [saved.data.user.id]
  });
  assert.deepEqual(rows.map((row) => row.google_confirmed_at), [null]);
  assert.equal((await browser.delete("/api/auth/google")).status, 200);
});

test("confirming fails for another Google account, session, or user", async () => {
  const options = { subject: "confirm", name: "Confirm Me", inviteCode: INVITE_CODE };
  const browser = app.createBrowser();
  await signIn(browser, options);
  assert.equal(
    await signIn(browser, { ...options, mode: "reauth", subject: "somebody-else" }),
    "google-failed"
  );

  const pending = await approve(browser, { ...options, mode: "reauth" });
  const flowCookie = browser.cookies.get("need_a_rec_google");
  assert.equal(await signIn(browser, options), "google-ok");
  browser.cookies.set("need_a_rec_google", flowCookie);
  assert.equal(await finish(browser, { code: pending.code, state: pending.state }), "google-failed");

  const { rows } = await app.db.execute(
    "SELECT 1 FROM sessions JOIN users ON users.id = user_id WHERE username = 'confirm-me' AND google_confirmed_at IS NOT NULL"
  );
  assert.equal(rows.length, 0);

  const guest = await app.createBrowser().post("/api/auth/google/start", { mode: "reauth" });
  assert.equal(guest.status, 401);
  const unlinked = app.createBrowser();
  await register(unlinked, "never-linked");
  assert.equal((await unlinked.post("/api/auth/google/start", { mode: "reauth" })).status, 409);
});

test("only a full callback URL is accepted as the redirect URI", () => {
  const path = "/api/auth/google/callback";
  assert.ok(isValidRedirectUri(`https://movies.example${path}`));
  assert.ok(isValidRedirectUri(`http://localhost:3000${path}`));
  assert.ok(!isValidRedirectUri(`http://movies.example${path}`));
  assert.ok(!isValidRedirectUri("https://movies.example/"));
  assert.ok(!isValidRedirectUri(path));
  assert.ok(!isValidRedirectUri(""));
});
