"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createRecommender, sanitizeFilters } = require("../src/recommender");

const TODAY = new Date("2026-06-15T12:00:00Z");
const PERSON = { mann: 900, scott: 901, star: 902, nobody: 903 };
const TAG = { heist: 1, robot: 2, space: 3, wedding: 4, sequel: 5, director: 6, nudity: 7, common: 8 };
const TAG_NAMES = {
  1: "heist", 2: "robot", 3: "space travel", 4: "wedding", 5: "sequel", 6: "woman director", 7: "nudity", 8: "friendship"
};
const GENRE_NAMES = {
  16: "Animation", 18: "Drama", 27: "Horror", 28: "Action", 35: "Comedy", 53: "Thriller", 80: "Crime",
  99: "Documentary", 878: "Science Fiction", 10749: "Romance", 10751: "Family"
};

// Builds one fake TMDB movie record with safe defaults.
function movie(id, title, overrides = {}) {
  return {
    id, title, year: 2005, genres: [18], tags: [], director: 1000 + id, cast: [], rating: 7.2, votes: 1500,
    runtime: 110, certs: ["PG-13"], providers: [], language: "en", adult: false, poster: "/p.jpg",
    collection: null, status: "Released", ...overrides
  };
}

// Serves the small part of the TMDB API the engine uses, honoring filters the way TMDB does.
function createFakeTmdb(movies, { fail = () => false, looseFilters = false } = {}) {
  const calls = [];
  const byId = new Map(movies.map((item) => [item.id, item]));
  const split = (value, mark) => String(value || "").split(mark).filter(Boolean).map(Number);
  // A pipe means "any of" and a comma means "all of", as in TMDB.
  const matches = (value, owned) => {
    if (!value) return true;
    return value.includes("|")
      ? split(value, "|").some((id) => owned.includes(id))
      : split(value, ",").every((id) => owned.includes(id));
  };
  const date = (item) => item.date || `${item.year}-06-01`;

  async function fetchTmdbJson(url) {
    calls.push(url.pathname + url.search);
    if (fail(url)) throw new Error("fake outage");
    // The real fetcher adds the key to the URL, so the fake does too.
    url.searchParams.set("api_key", "test-only");
    const params = Object.fromEntries(url.searchParams);

    if (url.pathname.endsWith("/discover/movie")) {
      const found = movies.filter((item) =>
        matches(params.with_keywords, item.tags) &&
        matches(params.with_genres, item.genres) &&
        matches(params.with_crew, [item.director]) &&
        matches(params.with_cast, item.cast) &&
        !split(params.without_genres, ",").some((id) => item.genres.includes(id)) &&
        (looseFilters || (
          (!params["with_runtime.lte"] || item.runtime <= Number(params["with_runtime.lte"])) &&
          (!params["primary_release_date.gte"] || date(item) >= params["primary_release_date.gte"]) &&
          date(item) <= params["primary_release_date.lte"] &&
          matches(params.with_watch_providers, item.providers)
        ))
      );
      const page = Number(params.page);
      return {
        page, total_results: found.length, total_pages: Math.ceil(found.length / 20) || 1,
        results: found.slice((page - 1) * 20, page * 20).map((item) => ({
          id: item.id, title: item.title, release_date: date(item), genre_ids: item.genres,
          vote_average: item.rating, vote_count: item.votes, poster_path: item.poster,
          original_language: item.language, adult: item.adult
        }))
      };
    }

    if (url.pathname.endsWith("/search/movie")) {
      const found = movies.filter((item) => item.title.toLowerCase() === params.query.toLowerCase());
      return { results: found.map((item) => ({ id: item.id, title: item.title, release_date: date(item) })) };
    }

    const item = byId.get(Number(url.pathname.split("/").pop()));
    if (!item) throw new Error("not found");
    return {
      id: item.id, title: item.title, release_date: date(item), status: item.status, overview: `About ${item.title}.`,
      poster_path: item.poster, original_language: item.language, adult: item.adult, runtime: item.runtime,
      vote_average: item.rating, vote_count: item.votes,
      genres: item.genres.map((id) => ({ id, name: GENRE_NAMES[id] })),
      belongs_to_collection: item.collection ? { id: item.collection } : null,
      keywords: { keywords: item.tags.map((id) => ({ id, name: TAG_NAMES[id] || `topic ${id}` })) },
      credits: {
        crew: [{ id: item.director, name: `Director ${item.director}`, job: "Director" }],
        cast: item.cast.map((id, order) => ({ id, name: `Actor ${id}`, order }))
      },
      release_dates: {
        results: [{ iso_3166_1: "US", release_dates: item.certs.map((certification) => ({ certification })) }]
      },
      "watch/providers": { results: { US: { flatrate: item.providers.map((id) => ({ provider_id: id })) } } }
    };
  }

  return { fetchTmdbJson, calls };
}

// Adds unrelated movies so rarity and ranking have something to work against.
function filler(count, overrides = {}) {
  return Array.from({ length: count }, (_, index) =>
    movie(5000 + index, `Filler ${index}`, { tags: [TAG.common], rating: 6.6, ...overrides })
  );
}

// Repeats a fixed cycle of values in place of Math.random.
function sequence(...values) {
  let index = 0;
  return () => values[index++ % values.length];
}

function build(movies, options = {}) {
  const tmdb = createFakeTmdb(movies, options);
  const engine = createRecommender({
    fetchTmdbJson: tmdb.fetchTmdbJson, random: options.random || sequence(0.5), now: options.now || (() => TODAY)
  });
  return { engine, calls: tmdb.calls };
}

const heat = movie(1, "Heat", { genres: [80, 53], tags: [TAG.heist], director: PERSON.mann, certs: ["R"] });
const alien = movie(2, "Alien", { genres: [27, 878], tags: [TAG.space, TAG.robot], director: PERSON.scott, certs: ["R"] });
const pick = ({ id, title, year }) => ({ id, title, year });
const saved = (item, rating = null) => ({ tmdbId: item.id, title: item.title, year: String(item.year), rating });
const ids = (response) => response.results.map((item) => item.id);

test("ranks a movie sharing themes and director above unrelated movies, in the agreed shape", async () => {
  const match = movie(10, "Second Score", { genres: [80, 53], tags: [TAG.heist], director: PERSON.mann, certs: ["R"] });
  const { engine } = build([heat, match, ...filler(30)]);
  const { results } = await engine.recommendFromPicks({ picks: [pick(heat)] });
  assert.equal(results[0].id, 10);
  assert.equal(results.length, 3);
  assert.deepEqual(Object.keys(results[0]).sort(), [
    "description", "fitReason", "genres", "id", "matchScore", "overview", "posterUrl", "runtime", "source",
    "title", "tmdbUrl", "tmdbWatchUrl", "voteAverage", "year"
  ]);
  assert.equal(results[0].source, "engine");
  results.forEach((item) => assert.ok(item.matchScore >= 0 && item.matchScore <= 100));
  assert.ok(results[0].matchScore > results[2].matchScore);
});

test("a rare shared theme beats a common one", async () => {
  const seed = movie(3, "Seed", { tags: [TAG.robot, TAG.common] });
  const rare = movie(10, "Rare", { tags: [TAG.robot] });
  const { engine } = build([seed, rare, ...filler(40, { rating: 7.2 })]);
  const { results } = await engine.recommendFromPicks({ picks: [pick(seed)] });
  assert.equal(results[0].id, 10);
});

test("a movie that bridges two picks beats equal movies matching one", async () => {
  const bridge = movie(10, "Bridge", { genres: [80, 878], tags: [TAG.heist, TAG.space] });
  const crimeOnly = movie(11, "Crime Only", { genres: [80, 53], tags: [TAG.heist] });
  const spaceOnly = movie(12, "Space Only", { genres: [27, 878], tags: [TAG.space] });
  const { engine } = build([heat, alien, crimeOnly, spaceOnly, bridge, ...filler(30)]);
  const { results } = await engine.recommendFromPicks({ picks: [pick(heat), pick(alien)] });
  assert.equal(results[0].id, 10);
  assert.match(results[0].fitReason, /Heat/);
  assert.match(results[0].fitReason, /Alien/);
});

test("unrelated picks each get represented", async () => {
  const wedding = movie(3, "Wedding", { genres: [35, 10749], tags: [TAG.wedding], certs: ["PG-13"] });
  const { engine } = build([
    alien, wedding,
    movie(10, "Space A", { genres: [27, 878], tags: [TAG.space, TAG.robot], certs: ["R"] }),
    movie(11, "Space B", { genres: [27, 878], tags: [TAG.space, TAG.robot], certs: ["R"] }),
    movie(12, "Wedding A", { genres: [35, 10749], tags: [TAG.wedding] }),
    ...filler(30)
  ]);
  const { results } = await engine.recommendFromPicks({ picks: [pick(alien), pick(wedding)] });
  assert.ok(ids({ results }).includes(12));
  assert.ok([10, 11].some((id) => ids({ results }).includes(id)));
});

test("never returns picks, excluded ids, or anything already seen", async () => {
  const like = (id, title) => movie(id, title, { genres: [80, 53], tags: [TAG.heist], certs: ["R"] });
  const pool = [10, 11, 12, 13, 14].map((id) => like(id, `Job ${id}`));
  const { engine } = build([heat, ...pool]);
  const response = await engine.recommendFromPicks({
    picks: [pick(heat)],
    excludeIds: ["10", "junk", null],
    taste: {
      liked: [saved(pool[1])], disliked: [saved(pool[2])],
      watched: [{ tmdbId: null, title: "Job 13", year: "2005", rating: null }], wantToWatch: []
    }
  });
  assert.deepEqual(ids(response), [14]);
});

test("filters are never relaxed, even when discover returns movies that break them", async () => {
  const base = { genres: [80, 53], tags: [TAG.heist], certs: ["R"] };
  const good = movie(10, "Good", { ...base, year: 1995, runtime: 95, providers: [8] });
  const movies = [
    heat, good,
    movie(11, "Too Long", { ...base, year: 1995, runtime: 140, providers: [8] }),
    movie(12, "No Runtime", { ...base, year: 1995, runtime: 0, providers: [8] }),
    movie(13, "Wrong Decade", { ...base, year: 2001, runtime: 95, providers: [8] }),
    movie(14, "Wrong Service", { ...base, year: 1995, runtime: 95, providers: [9] })
  ];
  const { engine } = build(movies, { looseFilters: true });
  const filters = { runtimeMax: 100, decade: 1990, providers: [8] };
  assert.deepEqual(ids(await engine.recommendFromPicks({ picks: [pick(heat)], filters })), [10]);
  assert.deepEqual(ids(await engine.rankDiscovery({ genreIds: [80], filters })), [10]);
  assert.deepEqual(ids(await engine.surprise({ filters })), [10]);
  assert.deepEqual(ids(await engine.recommendFromPicks({ picks: [pick(heat)], filters: { decade: 1920 } })), []);
});

test("safety limits hold in every mode", async () => {
  const base = { genres: [80], tags: [TAG.heist], cast: [PERSON.star], certs: ["R"] };
  const unsafe = [
    movie(20, "Adult", { ...base, adult: true }),
    movie(21, "Nc17", { ...base, certs: ["NC-17"] }),
    movie(22, "Mixed", { ...base, certs: ["R", "NC-17"] }),
    movie(23, "Unrated", { ...base, certs: ["NR"] }),
    movie(24, "No Certificate", { ...base, certs: [] }),
    movie(25, "No Poster", { ...base, poster: null }),
    movie(26, "Future", { ...base, year: 2027 }),
    movie(27, "Unreleased", { ...base, status: "Post Production" }),
    movie(28, "Foreign", { ...base, language: "fr" })
  ];
  const { engine } = build([heat, movie(10, "Safe", base), ...unsafe], { looseFilters: true });
  assert.deepEqual(ids(await engine.recommendFromPicks({ picks: [pick(heat)], limit: 12 })), [10]);
  assert.deepEqual(ids(await engine.moreLikeThis({ movieId: 1, limit: 12 })), [10]);
  assert.deepEqual(ids(await engine.rankDiscovery({ castId: PERSON.star, limit: 12 })), [10]);
  assert.deepEqual(ids(await engine.surprise({ excludeIds: [1] })), [10]);
});

test("disliked and low-rated movies push similar ones down without banning the genre", async () => {
  const base = { genres: [80, 53], tags: [TAG.heist], certs: ["R"] };
  const robotCrime = movie(10, "Robot Crime", { ...base, tags: [TAG.heist, TAG.robot], rating: 7.3 });
  const plainCrime = movie(11, "Plain Crime", base);
  const badRobot = movie(30, "Bad Robot", { genres: [80], tags: [TAG.robot], director: 1010 });
  const movies = [heat, robotCrime, plainCrime, badRobot];
  const neutral = await build(movies).engine.recommendFromPicks({ picks: [pick(heat)], excludeIds: [30] });
  assert.deepEqual(ids(neutral), [10, 11]);
  for (const taste of [
    { disliked: [saved(badRobot)] },
    { liked: [saved(badRobot, 1)] },
    { watched: [saved(badRobot, 2)] }
  ]) {
    const response = await build(movies).engine.recommendFromPicks({ picks: [pick(heat)], taste });
    assert.deepEqual(ids(response), [11, 10]);
  }
});

test("liked movies pull similar ones up", async () => {
  const base = { genres: [80, 53], tags: [TAG.heist], certs: ["R"] };
  const first = movie(10, "Robot Crime", { ...base, tags: [TAG.heist, TAG.robot] });
  const second = movie(11, "Plain Crime", { ...base, rating: 7.4 });
  const loved = movie(30, "Loved", { genres: [80], tags: [TAG.robot], director: 1010 });
  const movies = [heat, first, second, loved];
  const neutral = await build(movies).engine.recommendFromPicks({ picks: [pick(heat)], excludeIds: [30] });
  assert.deepEqual(ids(neutral), [11, 10]);
  const nudged = await build(movies).engine.recommendFromPicks({ picks: [pick(heat)], taste: { watched: [saved(loved, 5)] } });
  assert.deepEqual(ids(nudged), [10, 11]);
});

test("demotes sequels in a pick's series and avoids two movies from one series", async () => {
  const seed = movie(1, "Robot One", { genres: [878], tags: [TAG.robot], collection: 77 });
  const sibling = movie(10, "Robot Two", { genres: [878], tags: [TAG.robot, TAG.sequel], collection: 77, rating: 8.5, votes: 9000 });
  const outsider = movie(11, "Other Robot", { genres: [878], tags: [TAG.robot] });
  const seriesA = movie(12, "Saga", { genres: [878], tags: [TAG.robot], collection: 88, rating: 7.6 });
  const seriesB = movie(13, "Saga Again", { genres: [878], tags: [TAG.robot], collection: 88, rating: 7.6 });
  const { engine } = build([seed, sibling, outsider, seriesA, seriesB]);
  const chosen = ids(await engine.recommendFromPicks({ picks: [pick(seed)], limit: 2 }));
  assert.ok(chosen.includes(11));
  assert.ok(!chosen.includes(10));
  assert.equal(chosen.filter((id) => id === 12 || id === 13).length, 1);
});

test("a handful of perfect votes does not beat a proven rating", async () => {
  const base = { genres: [80, 53], tags: [TAG.heist], certs: ["R"] };
  const { engine } = build([
    heat, movie(10, "Tiny Sample", { ...base, rating: 10, votes: 60 }), movie(11, "Proven", { ...base, rating: 8.1, votes: 4000 })
  ]);
  assert.deepEqual(ids(await engine.recommendFromPicks({ picks: [pick(heat)] })), [11, 10]);
});

test("fit reasons name only traits both movies really have", async () => {
  const seed = movie(3, "Seed", { tags: [TAG.robot, TAG.director, TAG.nudity], director: PERSON.scott, cast: [PERSON.star] });
  const cases = [
    [movie(10, "Same Director", { director: PERSON.scott, tags: [TAG.robot] }), /directed by Director 901 and features a robot theme/, /wedding|Actor/],
    [movie(11, "Same Star", { cast: [PERSON.star, PERSON.nobody] }), /stars Actor 902/, /robot|903|directed/],
    [movie(12, "Odd Tags", { tags: [TAG.director, TAG.nudity] }), /is a drama/, /nudity|woman director|theme/]
  ];
  for (const [candidate, expected, forbidden] of cases) {
    const { results } = await build([seed, candidate]).engine.recommendFromPicks({ picks: [pick(seed)] });
    assert.match(results[0].fitReason, expected);
    assert.match(results[0].fitReason, /\.$/);
    assert.doesNotMatch(results[0].fitReason, forbidden);
  }
});

test("survives partial failures and throws only on a full outage", async () => {
  const match = movie(10, "Match", { genres: [80, 53], tags: [TAG.heist], certs: ["R"] });
  let count = 0;
  const flaky = build([heat, alien, match, ...filler(30)], {
    fail: (url) => url.pathname.endsWith("/movie/2") || (url.pathname.includes("discover") && count++ % 3 === 2)
  });
  const response = await flaky.engine.recommendFromPicks({ picks: [pick(heat), pick(alien)] });
  assert.equal(response.results.length, 3);
  assert.ok(!ids(response).includes(2));

  const down = build([heat, match], { fail: () => true });
  await assert.rejects(down.engine.recommendFromPicks({ picks: [pick(heat)] }));
  await assert.rejects(down.engine.moreLikeThis({ movieId: 1 }));
  await assert.rejects(down.engine.surprise({}));
  await assert.rejects(down.engine.rankDiscovery({ genreIds: [80] }));
});

test("an unknown movie keeps its 404 status", async () => {
  const engine = createRecommender({
    fetchTmdbJson: async () => {
      throw Object.assign(new Error("not found"), { status: 404 });
    }
  });
  await assert.rejects(engine.moreLikeThis({ movieId: 1 }), { status: 404 });
});

test("failed requests are not cached, good ones are, and credentials stay out of the cache key", async () => {
  let down = true;
  let time = TODAY.getTime();
  const { engine, calls } = build([heat, movie(10, "Match", { genres: [80], tags: [TAG.heist] })], {
    fail: () => down, now: () => new Date(time)
  });
  await assert.rejects(engine.moreLikeThis({ movieId: 1 }));
  down = false;
  assert.deepEqual(ids(await engine.moreLikeThis({ movieId: 1 })), [10]);
  const before = calls.length;
  await engine.moreLikeThis({ movieId: 1 });
  assert.equal(calls.length, before);
  time += 1000 * 60 * 60 * 25;
  await engine.moreLikeThis({ movieId: 1 });
  assert.ok(calls.length > before);
});

test("never calls TMDB's own recommendation endpoints and stays inside the call budget", async () => {
  const picks = Array.from({ length: 6 }, (_, index) =>
    movie(100 + index, `Pick ${index}`, { tags: Array.from({ length: 20 }, (_, tag) => 100 + index * 20 + tag) })
  );
  const { engine, calls } = build([...picks, ...filler(80)]);
  await engine.recommendFromPicks({ picks: picks.map(pick) });
  await engine.moreLikeThis({ movieId: 100 });
  assert.ok(calls.every((call) => !/\/(similar|recommendations)\b/.test(call)));
  assert.ok(calls.length <= 180);
});

test("cold start, empty, and malformed input behave", async () => {
  const { engine } = build([heat, movie(10, "Match", { genres: [80, 53], tags: [TAG.heist] })]);
  assert.deepEqual(await engine.recommendFromPicks({ picks: [], taste: null }), { results: [] });
  assert.deepEqual(await engine.recommendFromPicks(), { results: [] });
  assert.deepEqual(await engine.rankDiscovery({}), { results: [] });
  assert.deepEqual(await engine.moreLikeThis({ movieId: "x" }), { results: [], seed: null });
  const byTitle = await engine.recommendFromPicks({ picks: [{ id: "gemini-heat", title: "Heat", year: "2005" }], taste: "junk" });
  assert.deepEqual(ids(byTitle), [10]);
  const more = await engine.moreLikeThis({ movieId: "1", taste: null });
  assert.deepEqual(more.seed, { id: 1, title: "Heat", year: "2005" });
});

test("surprise varies, uses taste when present, and returns at most one movie", async () => {
  const pool = [10, 11, 12, 13, 14, 15].map((id) => movie(id, `Robot ${id}`, { genres: [878], tags: [TAG.robot] }));
  const loved = movie(1, "Loved Robot", { genres: [878], tags: [TAG.robot] });
  const movies = [loved, ...pool, ...filler(20)];
  const seen = new Set();
  for (const value of [0.01, 0.3, 0.6, 0.9]) {
    const { results } = await build(movies, { random: () => value }).engine.surprise({ taste: { liked: [saved(loved, 5)] } });
    assert.equal(results.length, 1);
    assert.match(results[0].fitReason, /like Loved Robot, it/);
    seen.add(results[0].id);
  }
  assert.ok(seen.size > 1);
  const cold = await build(movies).engine.surprise({ taste: null });
  assert.equal(cold.results.length, 1);
  assert.doesNotMatch(cold.results[0].fitReason, /saved|like /);
});

test("genre and actor searches return only true matches and skip documentaries", async () => {
  const { engine } = build([
    movie(10, "Horror", { genres: [27], cast: [PERSON.star] }), movie(11, "Drama", { cast: [PERSON.nobody] }),
    movie(12, "Making Of", { genres: [27, 99], cast: [PERSON.star] })
  ]);
  assert.deepEqual(ids(await engine.rankDiscovery({ genreIds: [27] })), [10]);
  const actor = await engine.rankDiscovery({ castId: PERSON.star });
  assert.deepEqual(ids(actor), [10]);
  assert.match(actor.results[0].fitReason, /^Actor 902 stars in a horror movie/);
});

test("sanitizeFilters turns hostile input into a safe shape", () => {
  const empty = { runtimeMax: null, decade: null, providers: [] };
  [null, undefined, 7, "x", [], () => {}, { runtimeMax: "90; DROP", decade: "1990&x=1", providers: "8" },
    { runtimeMax: -5, decade: 1995, providers: [{}, [8], "8|9", -1, 1.5, NaN, Infinity] },
    { runtimeMax: 1e9, decade: 99990, providers: { length: 5 } },
    { runtimeMax: { valueOf: () => 90 }, decade: [1990], providers: null }
  ].forEach((input) => assert.deepEqual(sanitizeFilters(input), empty));
  assert.deepEqual(sanitizeFilters({ runtimeMax: "120", decade: "1990", providers: ["8", 9, 8], evil: 1 }), {
    runtimeMax: 120, decade: 1990, providers: [8, 9]
  });
  assert.ok(sanitizeFilters({ providers: Array.from({ length: 5000 }, (_, index) => index + 1) }).providers.length <= 20);
  assert.equal(sanitizeFilters(JSON.parse('{"__proto__":{"runtimeMax":90}}')).runtimeMax, null);
});
