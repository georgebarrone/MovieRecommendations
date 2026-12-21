const assert = require("node:assert/strict");
const http = require("node:http");
const { after, before, test } = require("node:test");
const { initializeSchema } = require("../src/database");
const { startApp } = require("./support/app");

let app;

// Creates the schema as it was before ratings, hidden movies, and Google sign-in existed.
async function createOldDatabase(db) {
  await db.batch(
    [
      "CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE COLLATE NOCASE, display_name TEXT NOT NULL, password_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)",
      "CREATE TABLE sessions (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)",
      "CREATE TABLE movie_feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, tmdb_id TEXT, title TEXT NOT NULL, normalized_title TEXT NOT NULL, year TEXT, poster_url TEXT, tmdb_url TEXT, status TEXT NOT NULL CHECK (status IN ('liked', 'disliked', 'watched', 'want_to_watch')), source TEXT NOT NULL DEFAULT 'manual', note TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)",
      "INSERT INTO users (username, display_name, password_hash) VALUES ('veteran', 'Veteran', 'scrypt$aa$bb')",
      "INSERT INTO movie_feedback (user_id, tmdb_id, title, normalized_title, year, status, note) VALUES (1, '603', 'The Matrix', 'the matrix', '1999', 'liked', 'old note')"
    ],
    "write"
  );
}

before(async () => {
  app = await startApp({ prepareDatabase: createOldDatabase });
});

after(() => app.stop());

test("the migration keeps old rows and can run again", async () => {
  await app.createBrowser().register("migrator");
  await initializeSchema(app.db);
  await initializeSchema(app.db);
  const { rows } = await app.db.execute("SELECT * FROM movie_feedback WHERE user_id = 1");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].note, "old note");
  assert.equal(rows[0].rating, null);
  const users = await app.db.execute("SELECT * FROM users WHERE id = 1");
  assert.equal(users.rows[0].password_hash, "scrypt$aa$bb");
});

test("register, log out, and log in", async () => {
  const browser = app.createBrowser();
  const registered = await browser.register("casey");
  assert.equal(registered.status, 201);
  assert.equal(registered.data.user.hasPassword, true);
  assert.equal(registered.data.user.googleLinked, false);
  assert.equal((await browser.get("/api/auth/me")).data.user.username, "casey");
  assert.equal((await app.createBrowser().register("Casey")).status, 409);

  assert.equal((await browser.post("/api/auth/logout")).status, 200);
  assert.equal((await browser.get("/api/auth/me")).data.user, null);

  const login = (password) =>
    browser.post("/api/auth/login", { username: "casey", password });
  assert.equal((await login("wrong-password")).status, 401);
  assert.equal((await login("password-1")).status, 200);
  assert.equal((await browser.get("/api/auth/me")).data.user.username, "casey");
});

test("logging in purges expired sessions", async () => {
  await app.db.execute(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES ('stale', 1, datetime('now', '-1 day'))"
  );
  await app.createBrowser().register("purger");
  const { rows } = await app.db.execute("SELECT id FROM sessions WHERE id = 'stale'");
  assert.equal(rows.length, 0);
});

test("feedback accepts a rating, keeps it when omitted, and clears it on null", async () => {
  const browser = app.createBrowser();
  await browser.register("rater");
  const movie = { tmdbId: 27205, title: "Inception", year: "2010", status: "watched" };
  const save = (extra) => browser.post("/api/movies/feedback", { ...movie, ...extra });

  const created = await save({ rating: 4, posterUrl: "https://image.tmdb.org/p.jpg" });
  assert.equal(created.status, 201);
  assert.equal(created.data.feedback.rating, 4);

  const kept = await save({ status: "liked" });
  assert.equal(kept.data.feedback.rating, 4);
  assert.equal(kept.data.feedback.status, "liked");
  assert.equal(kept.data.feedback.posterUrl, "https://image.tmdb.org/p.jpg");

  for (const rating of [0, 6, 2.5, "4", true]) {
    assert.equal((await save({ rating })).status, 400, `rating ${rating}`);
  }

  assert.equal((await save({ rating: null })).data.feedback.rating, null);
});

test("feedback can be read by a comma list of statuses", async () => {
  const browser = app.createBrowser();
  await browser.register("lister");

  for (const [tmdbId, status] of [[1, "liked"], [2, "disliked"], [3, "want_to_watch"]]) {
    await browser.post("/api/movies/feedback", { tmdbId, title: `Movie ${tmdbId}`, status });
  }

  const read = async (query) =>
    (await browser.get(`/api/movies/feedback${query}`)).data.feedback
      .map((movie) => movie.tmdbId)
      .sort();
  assert.deepEqual(await read("?status=liked,want_to_watch"), [1, 3]);
  assert.deepEqual(await read("?status=disliked"), [2]);
  assert.deepEqual(await read(""), [1, 2, 3]);
});

test("hidden movies are saved once, listed, and brought back", async () => {
  const browser = app.createBrowser();
  assert.equal((await browser.get("/api/movies/hidden")).status, 401);
  await browser.register("hider");

  const movie = { tmdbId: 11, title: "Star Wars", year: "1977" };
  await browser.post("/api/movies/hidden", movie);
  await browser.post("/api/movies/hidden", movie);
  await browser.post("/api/movies/hidden", { tmdbId: 12, title: "Finding Nemo", year: "2003" });
  const { hidden } = (await browser.get("/api/movies/hidden")).data;
  assert.equal(hidden.length, 2);
  assert.deepEqual(hidden.find((item) => item.tmdbId === 11), movie);

  assert.equal((await browser.post("/api/movies/hidden", { tmdbId: "x" })).status, 400);
  assert.equal((await browser.delete("/api/movies/hidden")).status, 400);
  assert.equal((await browser.delete("/api/movies/hidden?tmdbId=11")).data.deleted, 1);
  assert.equal((await browser.delete("/api/movies/hidden?all=1")).data.deleted, 1);
});

// Fills an account with one row of everything.
async function createFullAccount(username) {
  const browser = app.createBrowser();
  const { data } = await browser.register(username);
  await browser.post("/api/movies/feedback", { tmdbId: 5, title: "Heat", status: "liked", rating: 5 });
  await browser.post("/api/movies/hidden", { tmdbId: 6, title: "Cats", year: "2019" });
  await app.db.execute({
    sql: "INSERT INTO oauth_identities (provider, subject, user_id) VALUES ('google', ?, ?)",
    args: [`subject-${username}`, data.user.id]
  });
  return { browser, userId: data.user.id };
}

// Counts a user's rows in every table.
async function countRows(userId) {
  const counts = {};

  for (const table of ["users", "sessions", "movie_feedback", "hidden_movies", "oauth_identities", "recovery_codes"]) {
    const column = table === "users" ? "id" : "user_id";
    const { rows } = await app.db.execute({
      sql: `SELECT COUNT(*) AS total FROM ${table} WHERE ${column} = ?`,
      args: [userId]
    });
    counts[table] = Number(rows[0].total);
  }

  return counts;
}

test("the export holds everything about the user and no secrets", async () => {
  const { browser, userId } = await createFullAccount("exporter");
  await createFullAccount("bystander");
  const result = await browser.get("/api/account/export");

  assert.equal(result.status, 200);
  assert.match(result.headers.get("content-disposition"), /^attachment/);
  assert.equal(result.headers.get("cache-control"), "no-store");
  assert.equal(result.data.account.username, "exporter");
  assert.equal(result.data.movieFeedback[0].rating, 5);
  assert.equal(result.data.hiddenMovies[0].title, "Cats");
  assert.equal(result.data.linkedProviders[0].provider, "google");
  assert.ok(result.data.sessions[0].expiresAt);

  const secrets = await app.db.execute({
    sql: "SELECT users.password_hash, sessions.id FROM users JOIN sessions ON user_id = users.id WHERE users.id = ?",
    args: [userId]
  });
  assert.ok(!result.text.includes(secrets.rows[0].password_hash));
  assert.ok(!result.text.includes(secrets.rows[0].id));
  assert.ok(!result.text.includes(browser.cookies.get("movie_match_session")));
  assert.ok(!result.text.includes("scrypt"));
  assert.ok(!result.text.includes("bystander"));
});

test("clearing taste data keeps the account", async () => {
  const { browser, userId } = await createFullAccount("clearer");
  assert.equal((await browser.delete("/api/account/taste-data")).status, 200);
  assert.deepEqual(await countRows(userId), {
    users: 1,
    sessions: 1,
    movie_feedback: 0,
    hidden_movies: 0,
    oauth_identities: 1,
    recovery_codes: 8
  });
});

test("deleting an account needs confirmation and removes only that user's rows", async () => {
  const leaver = await createFullAccount("leaver");
  const stayer = await createFullAccount("stayer");
  const remove = (body) => leaver.browser.delete("/api/account", body);

  assert.equal((await remove({ confirmUsername: "stayer", password: "password-1" })).status, 400);
  assert.equal((await remove({ confirmUsername: "leaver" })).status, 403);
  assert.equal((await remove({ confirmUsername: "leaver", password: "nope-nope" })).status, 403);
  assert.equal((await countRows(leaver.userId)).users, 1);

  // Foreign keys are off on this connection, so the test fails if deletion leans on cascades.
  assert.equal((await remove({ confirmUsername: "Leaver", password: "password-1" })).status, 200);
  assert.equal(leaver.browser.cookies.size, 0);
  assert.deepEqual(await countRows(leaver.userId), {
    users: 0,
    sessions: 0,
    movie_feedback: 0,
    hidden_movies: 0,
    oauth_identities: 0,
    recovery_codes: 0
  });
  assert.deepEqual(await countRows(stayer.userId), {
    users: 1,
    sessions: 1,
    movie_feedback: 1,
    hidden_movies: 1,
    oauth_identities: 1,
    recovery_codes: 8
  });
});

test("state-changing requests from other origins are refused", async () => {
  const browser = app.createBrowser();
  await browser.register("origins");
  const attempt = (headers) => browser.request("POST", "/api/auth/logout", {}, headers);

  for (const origin of ["https://evil.example", "null", `${app.baseUrl}.evil.example`]) {
    assert.equal((await attempt({ Origin: origin })).status, 403, origin);
  }

  assert.notEqual((await browser.get("/api/auth/me")).data.user, null);
  assert.equal((await attempt({})).status, 200);

  const withoutOrigin = (fetchSite) =>
    sendRaw("POST", "/api/auth/logout", fetchSite ? { "Sec-Fetch-Site": fetchSite } : {});
  assert.equal((await withoutOrigin("cross-site")).status, 403);
  assert.equal((await withoutOrigin("same-origin")).status, 200);
  assert.equal((await withoutOrigin("")).status, 200);
});

// Sends a request without fetch's own path cleanup or added headers.
function sendRaw(method, path, headers = {}) {
  return new Promise((resolve, reject) => {
    http
      .request({ host: "127.0.0.1", port: app.port, method, path, headers }, (res) => {
        let text = "";
        res.on("data", (chunk) => (text += chunk));
        res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, text }));
      })
      .on("error", reject)
      .end();
  });
}

test("bad and oversized bodies get 400 and 413", async () => {
  const browser = app.createBrowser();
  const login = (body) => browser.post("/api/auth/login", body);
  assert.equal((await login("{nope")).status, 400);
  assert.equal((await login("null")).status, 400);
  assert.equal((await login("[]")).status, 400);
  const large = await login(JSON.stringify({ username: "x".repeat(200_000) }));
  assert.equal(large.status, 413);
  assert.equal(typeof large.data.error, "string");
});

test("static files stay inside public and survive malformed paths", async () => {
  assert.equal((await sendRaw("GET", "/")).status, 200);
  assert.equal((await sendRaw("GET", "/%E0%A4%A")).status, 400);
  assert.equal((await sendRaw("GET", "/%00")).status, 403);

  for (const path of ["/..%2f.env.example", "/..%5cpackage.json", "/%2e%2e%2fsrc/server.js"]) {
    const result = await sendRaw("GET", path);
    assert.ok([403, 404].includes(result.status), path);
  }

  const missing = await sendRaw("GET", "/api/nothing");
  assert.equal(missing.status, 404);
  assert.equal(JSON.parse(missing.text).error, "Not found.");
});

test("every response carries security headers", async () => {
  for (const path of ["/", "/api/site-config"]) {
    const { headers } = await sendRaw("GET", path);
    assert.equal(headers["x-content-type-options"], "nosniff");
    assert.equal(headers["referrer-policy"], "strict-origin-when-cross-origin");
    assert.match(headers["content-security-policy"], /frame-ancestors 'none'/);
    assert.match(headers["content-security-policy"], /image\.tmdb\.org/);
    assert.match(headers["content-security-policy"], /youtube-nocookie\.com/);
  }
});

test("Google sign-in stays off until it is configured", async () => {
  const browser = app.createBrowser();
  assert.deepEqual((await browser.get("/api/site-config")).data, {
    contactEmail: "",
    googleEnabled: false,
    inviteRequired: false,
    authConfigured: true
  });
  assert.equal((await browser.post("/api/auth/google/start", { mode: "login" })).status, 503);
  const callback = await browser.get("/api/auth/google/callback?code=x&state=y");
  assert.equal(callback.headers.get("location"), "/?auth=google-failed");
});
