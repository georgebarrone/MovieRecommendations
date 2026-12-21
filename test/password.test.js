const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { hashPassword, verifyPassword } = require("../src/passwords");
const { startApp } = require("./support/app");

const LOG_METHODS = ["log", "info", "warn", "error"];
const seenCodes = [];
const logLines = [];
const realLogs = {};
let app;

before(async () => {
  // Everything the server logs is kept so the last test can search it for codes.
  LOG_METHODS.forEach((name) => {
    realLogs[name] = console[name];
    console[name] = (...values) => logLines.push(values.map(String).join(" "));
  });
  app = await startApp();
});

after(async () => {
  Object.assign(console, realLogs);
  await app.stop();
});

// Registers an account and remembers its codes.
async function register(username) {
  const browser = app.createBrowser();
  const { data } = await browser.register(username);
  seenCodes.push(...data.recoveryCodes);
  return { browser, codes: data.recoveryCodes, user: data.user };
}

// Tries a reset from a new browser.
async function reset(username, recoveryCode, newPassword = "password-2") {
  const browser = app.createBrowser();
  const response = await browser.post("/api/auth/reset-password", {
    username,
    recoveryCode,
    newPassword
  });
  return { ...response, browser };
}

// Tries a login from a new browser and returns the status.
async function login(username, password) {
  return (await app.createBrowser().post("/api/auth/login", { username, password })).status;
}

test("registration returns eight readable codes and stores only hashes", async () => {
  const { codes, user, browser } = await register("coder");
  assert.equal(new Set(codes).size, 8);
  codes.forEach((code) =>
    assert.match(code, /^[2-9A-HJKMNP-Z]{5}(-[2-9A-HJKMNP-Z]{5}){3}$/)
  );
  assert.equal(user.recoveryCodesRemaining, 8);
  assert.equal((await browser.get("/api/auth/me")).data.user.recoveryCodesRemaining, 8);

  const { rows } = await app.db.execute({
    sql: "SELECT code_hash FROM recovery_codes WHERE user_id = ?",
    args: [user.id]
  });
  assert.equal(rows.length, 8);
  rows.forEach((row) => assert.match(row.code_hash, /^[0-9a-f]{64}$/));
});

test("a code resets the password once, ends old sessions, and signs in", async () => {
  const { browser, codes } = await register("forgetful");
  const typed = codes[0].toLowerCase().replaceAll("-", " ");
  const result = await reset("Forgetful", typed);

  assert.equal(result.status, 200);
  assert.equal(result.data.user.recoveryCodesRemaining, 7);
  assert.equal((await result.browser.get("/api/auth/me")).data.user.username, "forgetful");
  assert.equal((await browser.get("/api/auth/me")).data.user, null);
  assert.equal(await login("forgetful", "password-1"), 401);
  assert.equal(await login("forgetful", "password-2"), 200);
  assert.equal((await reset("forgetful", codes[0])).status, 401);
});

test("only one of several simultaneous uses of a code wins", async () => {
  const { codes, user } = await register("racer");
  const results = await Promise.all(
    [1, 2, 3, 4].map((number) => reset("racer", codes[0], `new-password-${number}`))
  );
  const winners = results.filter((result) => result.status === 200);
  assert.equal(winners.length, 1);
  assert.equal(results.filter((result) => result.status === 401).length, 3);

  const winner = results.indexOf(winners[0]) + 1;
  assert.equal(await login("racer", `new-password-${winner}`), 200);
  const { rows } = await app.db.execute({
    sql: "SELECT COUNT(*) AS total FROM recovery_codes WHERE user_id = ?",
    args: [user.id]
  });
  assert.equal(Number(rows[0].total), 7);
});

test("unknown users, wrong codes, and other people's codes fail alike", async () => {
  await register("target");
  const { codes } = await register("neighbor");
  const wrong = await reset("target", "AAAAA-BBBBB-CCCCC-DDDDD");
  const unknown = await reset("nobody-here", "AAAAA-BBBBB-CCCCC-DDDDD");
  const borrowed = await reset("target", codes[0]);

  for (const result of [wrong, unknown, borrowed]) {
    assert.equal(result.status, 401);
    assert.deepEqual(result.data, wrong.data);
  }

  assert.equal((await reset("target", codes[0], "short")).status, 400);
  assert.equal(await login("target", "password-1"), 200);
});

test("a new set needs the password and voids the old one", async () => {
  const { browser, codes } = await register("renewer");
  const renew = (currentPassword) =>
    browser.post("/api/account/recovery-codes", { currentPassword });
  assert.equal((await renew("")).status, 400);
  assert.equal((await renew("wrong-password")).status, 403);

  const renewed = await renew("password-1");
  assert.equal(renewed.status, 200);
  assert.equal(renewed.data.recoveryCodes.length, 8);
  seenCodes.push(...renewed.data.recoveryCodes);
  assert.equal((await reset("renewer", codes[0])).status, 401);
  assert.equal((await reset("renewer", renewed.data.recoveryCodes[0])).status, 200);
});

test("accounts from before recovery codes report none", async () => {
  const { browser, user } = await register("early-bird");
  await app.db.execute({ sql: "DELETE FROM recovery_codes WHERE user_id = ?", args: [user.id] });
  assert.equal((await browser.get("/api/auth/me")).data.user.recoveryCodesRemaining, 0);
});

test("a password change keeps this browser and signs out the rest", async () => {
  const { browser, codes } = await register("changer");
  const other = app.createBrowser();
  await other.post("/api/auth/login", { username: "changer", password: "password-1" });
  const oldToken = browser.cookies.get("movie_match_session");
  const change = (body) => browser.post("/api/account/password", body);

  assert.equal((await change({ newPassword: "password-2" })).status, 400);
  assert.equal(
    (await change({ currentPassword: "nope-nope", newPassword: "password-2" })).status,
    403
  );
  assert.equal(
    (await change({ currentPassword: "password-1", newPassword: "short" })).status,
    400
  );

  const changed = await change({ currentPassword: "password-1", newPassword: "password-2" });
  assert.equal(changed.status, 200);
  assert.equal(changed.data.user.username, "changer");
  assert.equal("recoveryCodes" in changed.data, false);
  assert.notEqual(browser.cookies.get("movie_match_session"), oldToken);
  assert.notEqual((await browser.get("/api/auth/me")).data.user, null);
  assert.equal((await other.get("/api/auth/me")).data.user, null);

  const thief = app.createBrowser();
  thief.cookies.set("movie_match_session", oldToken);
  assert.equal((await thief.get("/api/auth/me")).data.user, null);
  assert.equal(await login("changer", "password-1"), 401);
  assert.equal(await login("changer", "password-2"), 200);
  assert.equal((await reset("changer", codes[0], "password-3")).status, 200);
});

test("only one of two simultaneous password changes wins", async () => {
  const { browser } = await register("doubler");
  const results = await Promise.all(
    ["password-a", "password-b"].map((newPassword) =>
      browser.post("/api/account/password", { currentPassword: "password-1", newPassword })
    )
  );
  // The loser finds its session or its old password already gone.
  assert.equal(results.filter((result) => result.status === 200).length, 1);
});

test("a missing account costs the same hashing work as a real one", async () => {
  const hash = await hashPassword("password-1");
  const time = async (storedHash) => {
    const start = process.hrtime.bigint();
    assert.equal(await verifyPassword("password-2", storedHash), false);
    return Number(process.hrtime.bigint() - start);
  };
  await time(hash);
  const real = Math.min(await time(hash), await time(hash), await time(hash));
  const missing = Math.min(await time(""), await time(undefined), await time(""));
  assert.ok(missing > real / 3, `${missing} vs ${real}`);
});

test("codes and their hashes stay out of the export and the logs", async () => {
  const { browser, codes, user } = await register("private");
  const { text, data } = await browser.get("/api/account/export");
  assert.equal(data.recoveryCodes.remaining, 8);
  assert.ok(data.recoveryCodes.createdAt);
  const { rows } = await app.db.execute({
    sql: "SELECT code_hash FROM recovery_codes WHERE user_id = ?",
    args: [user.id]
  });
  [...codes, ...rows.map((row) => row.code_hash)].forEach((secret) =>
    assert.ok(!text.includes(secret))
  );
  const logs = logLines.join("\n");
  seenCodes.forEach((code) => assert.ok(!logs.includes(code)));
});
