const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { createRateLimits, getClientKey } = require("../src/rate-limit");
const { startApp } = require("./support/app");

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const realFetch = globalThis.fetch;
let app;
let clock = DAY * 20_000;
let geminiCalls = 0;

const recommender = { surprise: async () => ({ results: [] }) };

before(async () => {
  globalThis.fetch = async (input, init) => {
    const { hostname } = new URL(input);

    if (hostname === "127.0.0.1") {
      return realFetch(input, init);
    }

    if (hostname === "generativelanguage.googleapis.com") {
      geminiCalls += 1;
      return Response.json({ candidates: [{ content: { parts: [{ text: "Heat." }] } }] });
    }

    return Response.json({ results: [] });
  };
  app = await startApp({
    env: { GEMINI_API_KEY: "test-key", CHAT_DAILY_LIMIT: "20" },
    options: { recommender, now: () => clock }
  });
});

after(async () => {
  globalThis.fetch = realFetch;
  await app.stop();
});

// Builds a request as the limiter sees it.
function createRequest(remoteAddress, forwarded) {
  return {
    socket: { remoteAddress },
    headers: forwarded === undefined ? {} : { "x-forwarded-for": forwarded }
  };
}

// Returns the wait in seconds when a call is refused, or 0 when it is allowed.
function getWait(call) {
  try {
    call();
    return 0;
  } catch (error) {
    assert.equal(error.status, 429);
    return Number(error.headers["Retry-After"]);
  }
}

test("forwarded addresses count only as deep as the trusted proxies", () => {
  const spoofed = createRequest("172.16.0.1", "6.6.6.6, 203.0.113.9, 198.51.100.2");
  assert.equal(getClientKey(spoofed, 0), "172.16.0.1");
  assert.equal(getClientKey(spoofed, 1), "198.51.100.2");
  assert.equal(getClientKey(spoofed, 2), "203.0.113.9");
  assert.equal(getClientKey(spoofed, 9), "172.16.0.1");
  assert.equal(getClientKey(createRequest("172.16.0.1", "garbage"), 1), "172.16.0.1");
  assert.equal(getClientKey(createRequest("172.16.0.1", "203.0.113.9:4000"), 1), "203.0.113.9");
  assert.equal(getClientKey(createRequest(undefined), 0), "unknown");
});

test("IPv6 addresses share a /64 and mapped IPv4 is unwrapped", () => {
  const key = (address) => getClientKey(createRequest(address), 0);
  assert.equal(key("2001:db8:1:2:aaaa::1"), key("2001:0db8:0001:0002:bbbb:0:0:9"));
  assert.notEqual(key("2001:db8:1:2::1"), key("2001:db8:1:3::1"));
  assert.equal(key("::ffff:203.0.113.9"), "203.0.113.9");
  assert.equal(key("::1"), "0:0:0:0::/64");
  assert.equal(key("fe80::1%eth0"), "fe80:0:0:0::/64");
});

test("failed logins wait longer each time, but never past five minutes", () => {
  let time = 0;
  const limits = createRateLimits({ now: () => time, chatDailyLimit: 1 });
  const guess = () => getWait(() => limits.startLogin(createRequest("1.1.1.1"), "casey"));
  const waits = [];
  let allowed = 0;

  while (waits.length < 9) {
    const wait = guess();

    if (wait) {
      waits.push(wait);
      time += wait * 1000;
    } else {
      allowed += 1;
    }
  }

  assert.equal(allowed, 5 + 8);
  assert.deepEqual(waits, [5, 10, 20, 40, 80, 160, 300, 300, 300]);
  // The same person elsewhere is not held up, and success clears the count.
  limits.startLogin(createRequest("2.2.2.2"), "casey")();
  limits.startLogin(createRequest("1.1.1.1"), "CASEY ")();
  assert.equal(guess(), 0);
  assert.equal(guess(), 0);
});

test("one address guessing many names is slowed, and a success does not wipe that", () => {
  const limits = createRateLimits({ now: () => 0, chatDailyLimit: 1 });
  const request = createRequest("1.1.1.1");

  for (let index = 0; index < 19; index += 1) {
    limits.startLogin(request, `name-${index}`);
  }

  limits.startLogin(request, "own-account")();
  assert.equal(getWait(() => limits.startLogin(request, "name-a")), 0);
  assert.ok(getWait(() => limits.startLogin(request, "name-b")) > 0);
});

test("a spread-out attack slows one name for at most a minute and spares known addresses", () => {
  let time = 0;
  const limits = createRateLimits({ now: () => time, chatDailyLimit: 1 });
  limits.startLogin(createRequest("9.9.9.9"), "casey")();
  let longest = 0;

  for (let index = 0; index < 80; index += 1) {
    const request = createRequest(`10.1.${index}.1`);
    const wait = getWait(() => limits.startLogin(request, "casey"));
    longest = Math.max(longest, wait);

    if (wait) {
      time += wait * 1000;
      limits.startLogin(request, "casey");
    }
  }

  assert.equal(longest, 60);
  assert.equal(getWait(() => limits.startLogin(createRequest("9.9.9.9"), "casey")), 0);
});

test("memory stays bounded and idle entries are dropped", () => {
  let time = 0;
  const limits = createRateLimits({ now: () => time, chatDailyLimit: 1 });

  for (let index = 0; index < 12_000; index += 1) {
    const address = `10.${index >> 16}.${(index >> 8) & 255}.${index & 255}`;
    limits.useAllowance("lookup", createRequest(address));
  }

  assert.equal(limits.countKeys(), 10_000);
  time += 2 * MINUTE;
  limits.prune();
  assert.equal(limits.countKeys(), 0);
});

test("parallel login guesses cannot slip past the limit", async () => {
  const owner = app.createBrowser();
  await owner.register("parallel");
  const attacker = app.createBrowser();
  const guess = (username) =>
    attacker.post("/api/auth/login", { username, password: "wrong-password" });
  const statuses = (await Promise.all(Array.from({ length: 12 }, () => guess("parallel")))).map(
    (response) => response.status
  );
  assert.equal(statuses.filter((status) => status === 401).length, 5);
  assert.equal(statuses.filter((status) => status === 429).length, 7);

  const refused = await guess("parallel");
  assert.equal(refused.headers.get("retry-after"), "5");
  assert.deepEqual(refused.data, { error: "Too many tries. Try again in 5 seconds." });

  // An unknown name gets exactly the same treatment.
  const stranger = app.createBrowser();
  const unknown = [];

  for (let attempt = 0; attempt < 6; attempt += 1) {
    unknown.push(
      await stranger.post("/api/auth/login", { username: "no-such-user", password: "wrong-password" })
    );
  }

  assert.deepEqual(unknown.map((response) => response.status), [401, 401, 401, 401, 401, 429]);
  assert.deepEqual(unknown[5].data, refused.data);

  // The real user elsewhere can still log in.
  const login = { username: "parallel", password: "password-1" };
  assert.equal((await owner.post("/api/auth/login", login)).status, 200);
});

test("resets are limited apart from logins, and a reset frees the login", async () => {
  const browser = app.createBrowser();
  const { data } = await browser.register("mixed-up");

  for (let attempt = 0; attempt < 5; attempt += 1) {
    await browser.post("/api/auth/login", { username: "mixed-up", password: "wrong-password" });
  }

  const login = () =>
    browser.post("/api/auth/login", { username: "mixed-up", password: "password-2" });
  assert.equal((await login()).status, 429);
  const reset = (recoveryCode) =>
    browser.post("/api/auth/reset-password", {
      username: "mixed-up",
      recoveryCode,
      newPassword: "password-2"
    });
  assert.equal((await reset(data.recoveryCodes[0])).status, 200);
  assert.equal((await login()).status, 200);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal((await reset("wrong")).status, 401);
  }

  assert.equal((await reset(data.recoveryCodes[1])).status, 429);
});

test("password checks on a signed-in account share one limit", async () => {
  const browser = app.createBrowser();
  await browser.register("checker");
  const wrong = { currentPassword: "wrong-password", newPassword: "password-2" };
  const statuses = [];

  for (let attempt = 0; attempt < 3; attempt += 1) {
    statuses.push((await browser.post("/api/account/password", wrong)).status);
  }

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const body = { confirmUsername: "checker", password: "wrong-password" };
    statuses.push((await browser.delete("/api/account", body)).status);
  }

  statuses.push((await browser.post("/api/account/recovery-codes", wrong)).status);
  assert.deepEqual(statuses, [403, 403, 403, 403, 403, 429]);
  clock += 5000;
  const right = { currentPassword: "password-1", newPassword: "password-2" };
  assert.equal((await browser.post("/api/account/password", right)).status, 200);
});

test("search-as-you-type fits, and heavier routes stop sooner", async () => {
  const browser = app.createBrowser();
  const count = async (total, send) => {
    const statuses = await Promise.all(Array.from({ length: total }, send));
    return statuses.filter((response) => response.status === 200).length;
  };

  // A fast typist fires a search about every 220 ms, so 60 in a burst is well past normal.
  assert.equal(await count(60, () => browser.get("/api/movies/search?query=heat")), 60);
  assert.equal(await count(35, () => browser.post("/api/movies/surprise")), 30);
  let movieId = 0;
  assert.equal(
    await count(35, () => browser.get(`/api/movies/media?movieId=${(movieId += 1)}`)),
    30
  );
  // Cached answers stay free.
  assert.equal((await browser.get("/api/movies/media?movieId=1")).status, 200);

  clock += 2000;
  assert.equal((await browser.post("/api/movies/surprise")).status, 200);
  assert.equal((await browser.post("/api/movies/surprise")).status, 429);
});

test("chat has a personal limit and a daily limit for the whole site", async () => {
  clock = Math.ceil(clock / DAY) * DAY;
  geminiCalls = 0;
  const send = (browser) =>
    browser.post("/api/chat", { messages: [{ role: "user", text: "Hello" }] });
  const chatty = app.createBrowser();

  for (let index = 0; index < 8; index += 1) {
    assert.equal((await send(chatty)).status, 200);
  }

  assert.equal((await send(chatty)).status, 429);
  assert.equal(geminiCalls, 8);

  // The same account is limited from another address too.
  const user = app.createBrowser();
  await user.register("chat-user");
  for (let index = 0; index < 8; index += 1) {
    assert.equal((await send(user)).status, 200);
  }
  const elsewhere = app.createBrowser();
  user.cookies.forEach((value, name) => elsewhere.cookies.set(name, value));
  assert.equal((await send(elsewhere)).status, 429);

  for (let index = 0; index < 4; index += 1) {
    assert.equal((await send(app.createBrowser())).status, 200);
  }

  const closed = await send(app.createBrowser());
  assert.equal(closed.status, 429);
  assert.deepEqual(closed.data, {
    error: "Chat has reached its limit for today. Try again in 24 hours."
  });
  assert.equal(geminiCalls, 20);
  clock += DAY;
  assert.equal((await send(app.createBrowser())).status, 200);
});
