const assert = require("node:assert/strict");
const { after, before, beforeEach, test } = require("node:test");
const { startApp } = require("./support/app");

const RESULT = { id: 99, title: "Stub", year: "2001", source: "engine" };
const realFetch = globalThis.fetch;
let app;
let calls;
let failure;
let geminiRequests;

// Records each engine call and returns one fixed movie.
const recommender = Object.fromEntries(
  ["recommendFromPicks", "moreLikeThis", "surprise", "rankDiscovery"].map((name) => [
    name,
    async (input) => {
      calls.push({ name, input });

      if (failure) {
        throw failure;
      }

      return { results: [RESULT], seed: { id: 7, title: "Se7en", year: "1995" } };
    }
  ])
);

before(async () => {
  // Only Gemini chat and TMDB's person search are faked; any other outside call fails the test.
  globalThis.fetch = async (input, init) => {
    const url = new URL(input);

    if (url.hostname === "127.0.0.1") {
      return realFetch(input, init);
    }

    if (url.hostname === "generativelanguage.googleapis.com") {
      geminiRequests.push(JSON.parse(init.body));
      return Response.json({ candidates: [{ content: { parts: [{ text: "Try Heat." }] } }] });
    }

    assert.equal(url.origin + url.pathname, "https://api.themoviedb.org/3/search/person");
    const isKnown = url.searchParams.get("query") === "Tom Hanks";
    return Response.json({
      results: isKnown ? [{ id: 31, name: "Tom Hanks", known_for_department: "Acting" }] : []
    });
  };
  // A Gemini key is set to prove the pick route no longer calls Gemini.
  app = await startApp({ env: { GEMINI_API_KEY: "test-key" }, options: { recommender } });
});

beforeEach(() => {
  calls = [];
  failure = null;
  geminiRequests = [];
});

after(async () => {
  globalThis.fetch = realFetch;
  await app.stop();
});

test("picks go to the engine with clean filters", async () => {
  const response = await app.createBrowser().post("/api/movies/recommendations", {
    favoriteMovies: [{ id: 603, title: "The Matrix", year: "1999" }],
    filters: { runtimeMax: 120, decade: 1990, providers: [8, "bad"] },
    excludeIds: [1, "2", -3, "x"]
  });

  assert.deepEqual(response.data, {
    query: "The Matrix (1999)",
    matchType: "picks",
    matchName: "your picks",
    source: "engine",
    results: [RESULT]
  });
  assert.equal(geminiRequests.length, 0);
  assert.equal(calls[0].name, "recommendFromPicks");
  assert.deepEqual(calls[0].input, {
    picks: [{ id: 603, title: "The Matrix", year: "1999" }],
    taste: null,
    filters: { runtimeMax: 120, decade: 1990, providers: [8] },
    excludeIds: [1, 2]
  });
});

test("saved taste, ratings, and hidden movies reach the engine", async () => {
  const browser = app.createBrowser();
  await browser.register("taster");

  for (const [tmdbId, status, rating] of [
    [10, "liked", 5],
    [20, "disliked", null],
    [30, "watched", 3],
    [40, "want_to_watch", null]
  ]) {
    await browser.post("/api/movies/feedback", { tmdbId, title: `Movie ${tmdbId}`, status, rating });
  }

  await browser.post("/api/movies/hidden", { tmdbId: 50, title: "Hidden" });
  await browser.post("/api/movies/surprise", { excludeIds: [60] });
  const { taste, excludeIds } = calls[0].input;

  assert.deepEqual(taste.liked, [{ tmdbId: 10, title: "Movie 10", year: "", rating: 5 }]);
  assert.deepEqual(taste.disliked.map((movie) => movie.tmdbId), [20]);
  assert.deepEqual(taste.watched.map((movie) => movie.tmdbId), [30]);
  assert.deepEqual(taste.wantToWatch.map((movie) => movie.tmdbId), [40]);
  assert.deepEqual([...excludeIds].sort(), [10, 20, 30, 50, 60]);
});

test("more-like and surprise use the contract shapes", async () => {
  const browser = app.createBrowser();
  const similar = await browser.post("/api/movies/more-like", { movieId: 7 });
  assert.deepEqual(similar.data, {
    matchType: "similar",
    matchName: "Se7en",
    source: "engine",
    results: [RESULT]
  });
  assert.equal(calls[0].input.movieId, 7);
  assert.equal((await browser.post("/api/movies/more-like", {})).status, 400);

  const surprise = await browser.post("/api/movies/surprise");
  assert.equal(surprise.data.matchType, "surprise");
  assert.equal(surprise.data.matchName, "tonight");
});

test("genre and actor searches are ranked by the engine", async () => {
  const browser = app.createBrowser();
  const genre = await browser.get(
    "/api/movies/related?query=horror&runtimeMax=100&decade=1980&providers=8,9&excludeIds=1,2"
  );
  assert.equal(genre.data.matchType, "genre");
  assert.equal(genre.data.matchName, "Horror");
  assert.deepEqual(calls[0].input.genreIds, [27]);
  assert.deepEqual(calls[0].input.filters, { runtimeMax: 100, decade: 1980, providers: [8, 9] });
  assert.deepEqual(calls[0].input.excludeIds, [1, 2]);

  const actor = await browser.get("/api/movies/related?query=Tom%20Hanks");
  assert.equal(actor.data.matchName, "Tom Hanks");
  assert.equal(calls[1].input.castId, 31);

  const nobody = await browser.get("/api/movies/related?query=zzzz");
  assert.equal(nobody.data.matchType, "none");
  assert.equal(calls.length, 2);
});

test("engine failures become plain errors", async (t) => {
  t.mock.method(console, "error", () => {});
  const browser = app.createBrowser();
  failure = new Error("TMDB exploded");
  const broken = await browser.post("/api/movies/surprise");
  assert.equal(broken.status, 502);
  assert.ok(!broken.data.error.includes("exploded"));

  failure = Object.assign(new Error("gone"), { status: 404 });
  assert.equal((await browser.post("/api/movies/more-like", { movieId: 1 })).status, 404);
});

test("chat still answers through Gemini with saved taste", async () => {
  const browser = app.createBrowser();
  await browser.register("chatter");
  await browser.post("/api/movies/feedback", { tmdbId: 949, title: "Ronin", status: "liked" });
  const response = await browser.post("/api/chat", {
    messages: [null, { role: "user", text: "What next?" }],
    favoriteMovies: [{ title: "Collateral", year: "2004" }]
  });
  assert.deepEqual(response.data, { reply: "Try Heat." });
  const prompt = geminiRequests[0].systemInstruction.parts[0].text;
  assert.match(prompt, /Collateral \(2004\)/);
  assert.match(prompt, /Liked: Ronin/);
});
