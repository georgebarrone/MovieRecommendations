const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { createSiteLock, readSitePin } = require("../src/site-lock");
const { startApp } = require("./support/app");

const PIN = "482913";
let app;
let clock = Date.now();

before(async () => {
  app = await startApp({ env: { SITE_PIN: PIN }, options: { now: () => clock } });
});

after(() => app.stop());

test("a locked site serves only the PIN page and its wall", async () => {
  const browser = app.createBrowser();

  for (const pathname of ["/", "/privacy", "/anything"]) {
    const page = await browser.get(pathname);
    assert.equal(page.status, 200);
    assert.match(page.text, /id="lock-pin"/);
    assert.doesNotMatch(page.text, /account-button/);
    assert.equal(page.headers.get("cache-control"), "no-store");
    assert.match(page.headers.get("x-robots-tag"), /noindex/);
  }

  for (const pathname of ["/lock.css", "/lock.js", "/poster-wall.js", "/styles.css", "/favicon.ico", "/fonts/Courier%20Prime.ttf"]) {
    assert.equal((await browser.get(pathname)).status, 200, pathname);
  }

  for (const pathname of ["/app.js", "/index.html", "/privacy.html", "/site.js", "/%61pp.js", "//app.js"]) {
    assert.equal((await browser.get(pathname)).status, 404, pathname);
  }

  assert.doesNotMatch((await browser.get("/index%2ehtml")).text, /account-button/);
});

test("a locked site refuses every other API route", async () => {
  const browser = app.createBrowser();

  for (const pathname of ["/api/site-config", "/api/auth/me", "/api/movies/search?q=heat", "/api/auth/google/callback"]) {
    const response = await browser.get(pathname);
    assert.equal(response.status, 401, pathname);
    assert.equal(response.data.code, "site-locked");
  }

  assert.equal((await browser.register("locked-out")).status, 401);
});

test("the right PIN unlocks one browser", async () => {
  const browser = app.createBrowser();
  const response = await browser.post("/api/unlock", { pin: PIN });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("set-cookie"), /HttpOnly/);
  assert.ok(!response.headers.get("set-cookie").includes(PIN));
  assert.match((await browser.get("/")).text, /account-button/);
  assert.equal((await browser.get("/api/auth/me")).status, 200);
  assert.equal((await app.createBrowser().get("/api/auth/me")).status, 401);

  const [idleAt, signature] = decodeURIComponent(browser.cookies.get("need_a_rec_unlocked")).split(".");
  const forger = app.createBrowser();
  forger.cookies.set("need_a_rec_unlocked", `${Number(idleAt) + 1}.${signature}`);
  assert.equal((await forger.get("/api/auth/me")).status, 401);

});

test("three quiet minutes bring the PIN back, and use holds it off", async () => {
  const browser = app.createBrowser();
  const minute = 60 * 1000;
  await browser.post("/api/unlock", { pin: PIN });

  for (let index = 0; index < 3; index += 1) {
    clock += 2.5 * minute;
    const { data } = await browser.post("/api/activity");
    assert.deepEqual(data, { idleSeconds: 180 });
  }

  // Requests the page makes by itself do not count as use.
  clock += 2 * minute;
  assert.equal((await browser.get("/api/auth/me")).status, 200);
  clock += 1.5 * minute;
  assert.equal((await browser.get("/api/auth/me")).status, 401);
  assert.equal((await browser.post("/api/activity")).status, 401);

  // A quiet browser keeps its offline copy and may finish a Google sign-in, but nothing else.
  assert.equal((await browser.get("/")).headers.get("x-site-locked"), "idle");
  assert.notEqual((await browser.get("/api/auth/google/callback")).status, 401);
  clock += 31 * 24 * 60 * minute;
  assert.equal((await browser.get("/")).headers.get("x-site-locked"), "1");
  assert.equal((await browser.get("/api/auth/google/callback")).status, 401);
});

test("a page can lock itself at once", async () => {
  const browser = app.createBrowser();
  assert.equal((await browser.post("/api/lock")).status, 401);
  await browser.post("/api/unlock", { pin: PIN });
  assert.equal((await browser.post("/api/lock")).status, 200);
  assert.equal((await browser.get("/api/auth/me")).status, 401);
  assert.match((await browser.get("/")).text, /id="lock-pin"/);
});

test("wrong PINs are refused and then slowed down", async () => {
  const browser = app.createBrowser();

  for (const pin of ["000000", "", null, [PIN, 1], `${PIN}0`]) {
    assert.equal((await browser.post("/api/unlock", { pin })).status, 403);
  }

  const blocked = await browser.post("/api/unlock", { pin: PIN });
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get("retry-after")) > 0);
  clock += 10_000;
  assert.equal((await browser.post("/api/unlock", { pin: PIN })).status, 200);
});

test("guesses spread over many addresses share a limit", async () => {
  let blocked = 0;

  for (let index = 0; index < 60; index += 1) {
    const { status } = await app.createBrowser().post("/api/unlock", { pin: "000000" });
    blocked += status === 429 ? 1 : 0;
  }

  assert.ok(blocked > 0);
  clock += 60 * 60 * 1000;
});

test("changing the PIN ends old unlocks", () => {
  const limits = { startUnlock: () => () => {} };
  const cookies = {};
  const res = { getHeader: () => undefined, setHeader: (name, value) => (cookies[name] = value), writeHead() {}, end() {} };
  const { Readable } = require("node:stream");
  const req = Object.assign(Readable.from([Buffer.from(JSON.stringify({ pin: PIN }))]), { method: "POST", headers: {}, socket: {} });
  const first = createSiteLock({ sitePin: PIN, secret: "s", limits });

  return first.unlock(req, res).then(() => {
    const visit = { method: "GET", headers: { cookie: cookies["Set-Cookie"][0].split(";")[0] } };
    const second = createSiteLock({ sitePin: "999999", secret: "s", limits });
    assert.equal(first.block("/api/auth/me", visit, res), false);
    assert.throws(() => second.block("/api/auth/me", visit, res), { status: 401 });
  });
});

test("only a deliberate off opens the site", () => {
  assert.deepEqual(readSitePin("off"), { isOn: false, pin: "" });

  for (const value of [undefined, "", "abc", "12", "false"]) {
    assert.deepEqual(readSitePin(value), { isOn: true, pin: "" });
  }

  assert.deepEqual(readSitePin(" 0042 "), { isOn: true, pin: "0042" });
});
