"use strict";

// Every tunable number lives here; docs/recommendation-algorithm.md explains each one.
const WEIGHTS = Object.freeze({
  // How two movies are compared. These five add up to 1.
  themes: 0.42,
  genres: 0.24,
  people: 0.16,
  audience: 0.1,
  era: 0.08,
  // How much each lower-ranked pick counts next to the best-matching one.
  bridgeDecay: 0.75,
  // How the final score is assembled.
  relevance: 0.8,
  quality: 0.14,
  tasteLiked: 0.12,
  tasteDisliked: 0.16,
  blockbusterPenalty: 0.05,
  sequelPenalty: 0.07,
  sameSeriesPenalty: 0.3,
  // How strongly the final list avoids repeating itself.
  diversity: 0.22,
  pickCoverage: 0.05,
  // Rating shrinkage: pretend every movie also has this many average votes.
  priorVotes: 400,
  priorRating: 6.4
});

// Request limits keep one recommendation fast and polite to TMDB.
const LIMITS = Object.freeze({
  picks: 6,
  tasteLiked: 6,
  tasteDisliked: 5,
  keywordProbes: 16,
  detailLookups: 26,
  concurrency: 22,
  callsPerRequest: 90,
  requestTimeoutMs: 3500,
  // Each stage moves on after this long once it has enough to work with.
  firstWaveMs: 1000,
  secondWaveMs: 600,
  detailsMs: 1100,
  results: 12
});

const API_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p/w342";
const CACHE_MAX_ENTRIES = 1500;
// TMDB allows caching for up to six months; one day keeps ratings and streaming data fresh.
const CACHE_DURATION_MS = 1000 * 60 * 60 * 24;
const DEFAULT_KEYWORD_RARITY = 0.45;
const MIN_THEME_COUNT = 12;
const MIN_SECOND_THEME_RARITY = 0.35;
const MIN_FEATURE_RUNTIME = 60;
const EARLIEST_DECADE = 1900;
const ALLOWED_CERTIFICATIONS = ["G", "PG", "PG-13", "R"];
const BLOCKED_CERTIFICATIONS = new Set(["NC-17", "X"]);
const DOCUMENTARY = 99;
const TV_MOVIE = 10770;
const ANIMATION = 16;
const FAMILY = 10751;

// Broad genres say little about a movie, so they count less than narrow ones.
const GENRES = new Map([
  [28, { name: "action", weight: 0.55 }],
  [12, { name: "adventure", weight: 0.55 }],
  [16, { name: "animated", weight: 1 }],
  [35, { name: "comedy", weight: 0.6 }],
  [80, { name: "crime", weight: 0.75 }],
  [99, { name: "documentary", weight: 1 }],
  [18, { name: "drama", weight: 0.35 }],
  [10751, { name: "family", weight: 0.75 }],
  [14, { name: "fantasy", weight: 0.75 }],
  [36, { name: "historical", weight: 0.8 }],
  [27, { name: "horror", weight: 0.95 }],
  [10402, { name: "music", weight: 0.95 }],
  [9648, { name: "mystery", weight: 0.8 }],
  [10749, { name: "romantic", weight: 0.75 }],
  [878, { name: "science fiction", weight: 0.8 }],
  [10770, { name: "TV movie", weight: 0.3 }],
  [53, { name: "thriller", weight: 0.55 }],
  [10752, { name: "war", weight: 0.9 }],
  [37, { name: "western", weight: 1 }]
]);

// These tags describe production trivia or a reviewer's mood, not what a movie is about.
const GENERIC_KEYWORDS = new Set([
  "woman director", "sequel", "prequel", "remake", "reboot", "spin off", "part of trilogy",
  "trilogy", "live action and animation", "live action remake", "anthology", "independent film",
  "indie", "low budget", "3d", "imax", "black and white", "duringcreditsstinger",
  "aftercreditsstinger", "blockbuster", "cult film", "cult classic", "short film", "directorial debut",
  "male protagonist", "female protagonist", "strong female lead", "ensemble cast", "shared universe",
  "title directed by female", "new york city", "los angeles california", "london england", "usa",
  "admiring", "adoring", "aggressive", "amused", "angry", "antagonistic", "anxious", "appreciative",
  "approving", "arrogant", "assertive", "audacious", "awestruck", "baffled", "bewildered", "bold",
  "callous", "candid", "cautionary", "celebratory", "cheerful", "clinical", "comforting",
  "commanding", "compassionate", "complex", "complicated", "conceited", "condescending",
  "confused", "contemptuous", "critical", "cruel", "curious", "cynical", "defiant", "demeaning",
  "depressing", "derisive", "desperate", "detached", "didactic", "disdainful", "disheartening",
  "disrespectful", "distressing", "dramatic", "earnest", "egotistical", "empathetic", "enchant",
  "enthusiastic", "euphoric", "excited", "exhilarated", "exuberant", "factual", "familiar",
  "farcical", "foreboding", "forceful", "formal", "frantic", "frightened", "frustrated",
  "ghoulish", "gloomy", "grand", "harsh", "hilarious", "hopeful", "hopeless", "horrified",
  "hostile", "inflammatory", "informative", "inspirational", "intense", "introspective",
  "ironic", "joyful", "joyous", "judgmental", "lighthearted", "loving", "malicious", "matter of fact",
  "mean spirited", "meditative", "melodramatic", "mischievous", "mocking", "narcissistic",
  "nostalgic", "objective", "ominous", "optimistic", "ordinary", "outrageous", "passionate",
  "pathetic", "patronizing", "perplexed", "persuasive", "pessimistic", "philosophical", "playful",
  "powerful", "praising", "pretentious", "provocative", "questioning", "reflective", "relaxed",
  "respectful", "romantic", "sarcastic", "sardonic", "scathing", "sceptical", "sentimental",
  "serious", "shocking", "sincere", "skeptical", "somber", "straightforward", "suspenseful",
  "suspense", "sympathetic", "taunting", "tense", "thoughtful", "tragic", "vibrant", "whimsical",
  "wistful", "witty", "wonder", "zealous", "bitter", "grim", "ambivalent", "apathetic", "incredulous",
  "vindictive", "biting", "absurd", "ridiculous", "urgent", "authoritarian", "evocative",
  "comedy", "drama", "thriller", "action", "horror", "romance", "musical", "fantasy", "mystery",
  "science fiction", "adventure", "crime", "western", "animation", "family", "psychological thriller",
  "dreary", "disturbed", "cliche", "narration", "flashback", "blonde", "alcohol", "victim", "friends", "pixar", "disney", "computer animation", "cartoon", "3d animation", "cgi animation"
]);

// Tags that score normally but read badly inside a sentence.
const UNSPOKEN_KEYWORD_PATTERN =
  /\b(and|hate|sadis\w*|brutality|torture|sex|sexual|nudity|rape|incest|porn|erotic\w*|gore|bdsm|fetish|genital\w*|prostitut\w*|suicid\w*|molest\w*|pedoph\w*|female|male)\b|based on|inspired by|adaptation|stinger|\d{4}|\bvs\b|&|\//i;

// Places are real links but weak ones: sharing a country rarely means sharing a feel.
const PLACE_KEYWORDS = new Set(
  (
    "south korea|north korea|japan|china|hong kong|india|france|paris|germany|berlin|italy|rome|venice|" +
    "spain|england|london|scotland|ireland|united kingdom|russia|moscow|soviet union|mexico|canada|" +
    "australia|new zealand|brazil|africa|south africa|egypt|europe|asia|iraq|iran|israel|afghanistan|" +
    "vietnam|thailand|tokyo|seoul|austria|vienna|switzerland|sweden|norway|denmark|iceland|poland|" +
    "greece|turkey|cuba|colombia|argentina|new york|new york state|manhattan|brooklyn|los angeles|" +
    "hollywood|san francisco|chicago|boston|las vegas|miami|philadelphia|detroit|seattle|new orleans|" +
    "washington dc|washington d c|alabama|alaska|arizona|california|colorado|connecticut|florida|" +
    "georgia|hawaii|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|" +
    "michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|" +
    "new mexico|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|south carolina|" +
    "south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming"
  ).split("|")
);
const PLACE_WEIGHT = 0.35;

// TMDB tags arrive in lowercase, so names and acronyms get their capitals back.
const KEYWORD_CAPITALS = [
  [/\b(fbi|cia|nasa|dea|ufo|nypd|lapd|mi6|kgb|dna|ai|vr|swat|nba|nfl|usa|u\.?s\.?)\b/gi, (word) => word.toUpperCase()],
  [
    /\b(irish|american|african|british|english|french|german|italian|russian|chinese|japanese|korean|mexican|jewish|christian|catholic|muslim|nazi|christmas|halloween|thanksgiving|valentine|vietnam|korea|mars|moon landing|viking|roman|greek|victorian)(?=\b|s\b)/gi,
    (word) => word.charAt(0).toUpperCase() + word.slice(1)
  ],
  [/\bnew year('s)? (eve|day)\b/gi, (_, suffix, day) => `New Year${suffix || ""} ${day.charAt(0).toUpperCase()}${day.slice(1)}`],
  [/\bvalentine's day\b/gi, () => "Valentine's Day"],
  [/\bworld war (i+)\b/gi, (_, numeral) => `World War ${numeral.toUpperCase()}`],
  [/\bcold war\b/gi, () => "Cold War"]
];

// Turns untrusted filter input into the exact shape the engine expects.
function sanitizeFilters(raw) {
  const input = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const runtimeMax = toWholeNumber(input.runtimeMax);
  const decade = toWholeNumber(input.decade);
  const latestDecade = Math.floor(new Date().getUTCFullYear() / 10) * 10;
  const providers = Array.isArray(input.providers) ? input.providers.slice(0, 100) : [];

  return {
    runtimeMax: runtimeMax !== null && runtimeMax <= 600 ? runtimeMax : null,
    decade:
      decade !== null && decade >= EARLIEST_DECADE && decade % 10 === 0 && decade <= latestDecade
        ? decade
        : null,
    providers: [
      ...new Set(
        providers
          .map(toWholeNumber)
          .filter((id) => id !== null && id < 100000)
      )
    ].slice(0, 20)
  };
}

// Accepts positive whole numbers or their plain string form, and nothing else.
function toWholeNumber(value) {
  if (typeof value === "string" && /^\s*\d{1,12}\s*$/.test(value)) {
    value = Number(value);
  }

  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}

// Creates the recommendation engine around an injected TMDB fetcher.
function createRecommender({ fetchTmdbJson, random = Math.random, now = () => new Date() }) {
  const cache = new Map();
  const runLimited = createLimiter(LIMITS.concurrency);

  // Tracks call budget, failures, and shared inputs for one recommendation request.
  function createRun({ picks = [], taste, filters, excludeIds }) {
    const tasteLists = normalizeTaste(taste);
    const excluded = { ids: new Set(), titles: new Map() };

    (Array.isArray(excludeIds) ? excludeIds : []).forEach((id) => {
      const safeId = toWholeNumber(id);
      if (safeId) {
        excluded.ids.add(safeId);
      }
    });
    [...picks, ...tasteLists.seen].forEach((movie) => addExcludedMovie(excluded, movie));

    return {
      filters: sanitizeFilters(filters),
      tasteLists,
      excluded,
      today: now().toISOString().slice(0, 10),
      calls: 0,
      succeeded: 0,
      discoverTried: 0,
      discoverSucceeded: 0,
      rarity: new Map()
    };
  }

  // Loads one TMDB resource through the cache, sharing requests that are already in flight.
  async function load(run, pathname, params, compact) {
    const url = new URL(`${API_BASE}${pathname}`);
    Object.keys(params)
      .sort()
      .forEach((key) => url.searchParams.set(key, String(params[key])));
    // The key is taken before fetching because the fetcher may add credentials to the URL.
    const key = url.toString();
    const time = now().getTime();
    const cached = cache.get(key);

    if (cached && cached.expiresAt > time) {
      cache.delete(key);
      cache.set(key, cached);
      const value = await cached.promise;
      run.succeeded += 1;
      return value;
    }

    if (run.calls >= LIMITS.callsPerRequest) {
      throw new Error("Recommendation request budget reached.");
    }

    run.calls += 1;
    const promise = runLimited(() => withTimeout(fetchTmdbJson(url), LIMITS.requestTimeoutMs)).then(
      compact
    );
    const entry = { promise, expiresAt: time + CACHE_DURATION_MS };
    cache.delete(key);
    cache.set(key, entry);

    while (cache.size > CACHE_MAX_ENTRIES) {
      cache.delete(cache.keys().next().value);
    }

    try {
      const value = await promise;
      run.succeeded += 1;
      return value;
    } catch (error) {
      if (cache.get(key) === entry) {
        cache.delete(key);
      }
      run.lastStatus = error?.status;
      throw error;
    }
  }

  // Loads the facts for one movie in a single request.
  function loadMovie(run, id) {
    return load(
      run,
      `/movie/${id}`,
      { append_to_response: "keywords,credits,release_dates,watch/providers", language: "en-US" },
      compactMovie
    );
  }

  // Loads several movies and silently drops the ones that fail.
  async function loadMovies(run, ids, deadlineMs, enough = 1) {
    const movies = ids.map(() => null);
    await settleBy(
      ids.map(async (id, index) => {
        movies[index] = await loadMovie(run, id);
      }),
      deadlineMs,
      () => movies.filter(Boolean).length >= enough
    );
    return [...movies];
  }

  // Runs one discover query with the site's safety rules and the user's filters always applied.
  async function discover(run, params, { minVotes = 80, minRating = 5.5, sortBy = "vote_count.desc" } = {}) {
    run.discoverTried += 1;
    const data = await load(
      run,
      "/discover/movie",
      createDiscoverParams(run, { minVotes, minRating, sortBy, params }),
      compactDiscover
    );
    run.discoverSucceeded += 1;
    return data;
  }

  // Finds the TMDB id of a pick that arrived without a usable one.
  async function resolvePickId(run, pick) {
    const id = toWholeNumber(pick?.id ?? pick?.tmdbId);
    const title = String(pick?.title || "").trim().slice(0, 200);

    if (id || !title) {
      return id;
    }

    const params = { query: title, include_adult: "false", language: "en-US", page: 1 };
    const year = getYear(pick.year);
    if (year) {
      params.year = year;
    }

    try {
      const data = await load(run, "/search/movie", params, compactDiscover);
      const wanted = normalizeText(title);
      const match = data.movies.find((movie) => normalizeText(movie.title) === wanted);
      return match ? match.id : null;
    } catch (error) {
      return null;
    }
  }

  // Loads the movies behind the user's saved taste, with a signed strength for each.
  async function loadTaste(run) {
    const { liked, disliked } = run.tasteLists;
    const entries = [
      ...liked.slice(0, LIMITS.tasteLiked),
      ...disliked.slice(0, LIMITS.tasteDisliked)
    ];
    const movies = await loadMovies(run, entries.map((entry) => entry.id));

    return entries
      .map((entry, index) => ({ ...entry, movie: movies[index] }))
      .filter((entry) => entry.movie);
  }

  // Gathers candidates from discover queries built on the seeds' own traits.
  async function gatherCandidates(run, seeds) {
    const pool = new Map();
    const seedGenres = new Set(seeds.flatMap((seed) => seed.genreIds));
    const withoutGenres = [DOCUMENTARY, TV_MOVIE].filter((id) => !seedGenres.has(id));
    const shared = withoutGenres.length ? { without_genres: withoutGenres.join(",") } : {};

    // Records which trait led to each candidate so the shortlist can be ranked before detail lookups.
    const collect = (data, trait) => {
      data.movies.forEach((movie) => {
        if (!isListingAllowed(run, movie)) {
          return;
        }
        if (!pool.has(movie.id)) {
          pool.set(movie.id, { movie, traits: [] });
        }
        if (trait) {
          pool.get(movie.id).traits.push(trait);
        }
      });
    };
    const query = async (params, options, trait) => {
      const data = await discover(run, { ...shared, ...params }, options);
      collect(data, trait);
      return data;
    };

    const probes = chooseKeywordProbes(seeds);
    const totalPromise = discover(run, shared).catch(() => null);
    const firstWave = [
      ...probes.map(async (keywordId) => {
        const trait = { type: "theme", id: keywordId };
        const data = await query({ with_keywords: keywordId }, {}, trait);
        return { keywordId, count: data.total };
      }),
      ...chooseCrewProbes(seeds).map((personId) =>
        query({ with_crew: personId }, { minVotes: 50 }, { type: "crew", id: personId })
      ),
      ...seeds
        .filter((seed) => seed.cast.length && !isAnimated(seed))
        .map((seed) =>
          query(
            { with_cast: seed.cast.slice(0, 3).map((person) => person.id).join("|") },
            { minVotes: 100, minRating: 6 }
          )
        ),
      ...seeds
        .filter((seed) => seed.genreIds.length)
        .map((seed) =>
          query(
            { with_genres: getDefiningGenres(seed).slice(0, 3).join(",") },
            { minVotes: 400, minRating: 6.5, sortBy: "vote_average.desc" }
          )
        )
    ];
    const themeCounts = new Map();
    let catalogSize = 1000;
    await settleBy(
      [
        totalPromise.then((data) => {
          catalogSize = Math.max(data?.total || 0, catalogSize);
        }),
        ...firstWave.map(async (task) => {
          const result = await task;
          if (result.keywordId) {
            themeCounts.set(result.keywordId, result.count);
          }
        })
      ],
      LIMITS.firstWaveMs,
      () => pool.size >= 40
    );
    const placeIds = new Set(
      seeds.flatMap((seed) => seed.keywords.filter((item) => item.isPlace).map((item) => item.id))
    );
    themeCounts.forEach((count, id) =>
      run.rarity.set(id, getRarity(count, catalogSize) * (placeIds.has(id) ? PLACE_WEIGHT : 1))
    );

    const secondWave = [];
    const seedThemes = seeds.map((seed) =>
      seed.keywords
        .filter((keyword) => run.rarity.has(keyword.id))
        .sort((first, second) => run.rarity.get(second.id) - run.rarity.get(first.id))
        .slice(0, 8)
        .map((keyword) => keyword.id)
    );

    seeds.forEach((seed, index) => {
      if (!seedThemes[index].length || !seed.genreIds.length) {
        return;
      }

      const themes = seedThemes[index].join("|");
      secondWave.push(
        query(
          { with_keywords: themes, with_genres: getDefiningGenres(seed).slice(0, 2).join(",") },
          { minVotes: 60, minRating: 6.3, sortBy: "vote_average.desc" }
        )
      );

      // Bridge queries look for one pick's themes told in the next pick's genre.
      const other = seeds[(index + 1) % seeds.length];
      if (other !== seed && other.genreIds.length) {
        secondWave.push(
          query(
            { with_keywords: themes, with_genres: getDefiningGenres(other)[0] },
            { minVotes: 60, minRating: 6 }
          )
        );
      }
    });
    await settleBy(secondWave, LIMITS.secondWaveMs, () => pool.size >= 40);

    // Obscure seeds and tight filters get a wider net; the filters themselves never loosen.
    if (pool.size < 25) {
      await Promise.allSettled([
        ...seeds.slice(0, 3).map((seed) =>
          query(
            seed.genreIds.length ? { with_genres: seed.genreIds.join("|") } : {},
            { minVotes: 20, minRating: 5 }
          )
        ),
        query({}, { minVotes: 20, minRating: 5 })
      ]);
    }

    if (!pool.size && !run.discoverSucceeded) {
      throw new Error("TMDB discovery is unavailable right now.");
    }

    return [...pool.values()];
  }

  // Loads details for the shortlist and enforces every hard rule against the real data.
  async function loadEligible(run, listings) {
    const movies = await loadMovies(
      run,
      listings.slice(0, LIMITS.detailLookups).map((listing) => listing.id),
      LIMITS.detailsMs,
      12
    );

    if (listings.length && !movies.some(Boolean)) {
      throw new Error("TMDB movie details are unavailable right now.");
    }

    return movies.filter((movie) => movie && isMovieAllowed(run, movie));
  }

  // Scores the whole candidate pool against a set of seed movies.
  async function scoreFromSeeds(run, seeds) {
    const tastePromise = loadTaste(run);
    const candidates = await gatherCandidates(run, seeds);
    const shortlist = candidates
      .map((candidate) => ({
        id: candidate.movie.id,
        score: scoreListing(run, candidate, seeds)
      }))
      .sort((first, second) => second.score - first.score);
    const [taste, movies] = await Promise.all([tastePromise, loadEligible(run, shortlist)]);

    return movies
      .map((movie) => scoreMovie(run, movie, seeds, taste))
      .sort((first, second) => second.score - first.score);
  }

  // Loads the picks themselves, failing only when none of them can be read.
  async function loadSeeds(run, picks) {
    const ids = await Promise.all(picks.slice(0, LIMITS.picks).map((pick) => resolvePickId(run, pick)));
    const uniqueIds = [...new Set(ids.filter(Boolean))];
    const seeds = (await loadMovies(run, uniqueIds)).filter(Boolean);

    if (uniqueIds.length ? !seeds.length : run.calls && !run.succeeded) {
      const error = new Error("TMDB movie details are unavailable right now.");
      // Passing on a 404 lets the server say "not found" instead of reporting an outage.
      if (run.lastStatus) {
        error.status = run.lastStatus;
      }
      throw error;
    }

    seeds.forEach((seed) => addExcludedMovie(run.excluded, seed));
    return seeds;
  }

  // Recommends movies that fit one or more picks.
  async function recommendFromPicks({ picks, taste, filters, excludeIds, limit = 3 } = {}) {
    const safePicks = (Array.isArray(picks) ? picks : []).filter(Boolean);
    const run = createRun({ picks: safePicks, taste, filters, excludeIds });
    const seeds = await loadSeeds(run, safePicks);

    if (!seeds.length) {
      return { results: [] };
    }

    const scored = await scoreFromSeeds(run, seeds);
    const chosen = selectDiverse(run, scored, clampLimit(limit), seeds.length);
    return {
      results: chosen.map((entry) => formatResult(entry, explainFromSeeds(run, entry, "pick")))
    };
  }

  // Recommends movies close to a single title.
  async function moreLikeThis({ movieId, taste, filters, excludeIds, limit = 3 } = {}) {
    const id = toWholeNumber(movieId);

    if (!id) {
      return { results: [], seed: null };
    }

    const run = createRun({ picks: [{ id }], taste, filters, excludeIds });
    const seeds = await loadSeeds(run, [{ id }]);
    const scored = await scoreFromSeeds(run, seeds);
    const chosen = selectDiverse(run, scored, clampLimit(limit), 1);
    return {
      results: chosen.map((entry) => formatResult(entry, explainFromSeeds(run, entry, "pick"))),
      seed: { id: seeds[0].id, title: seeds[0].title, year: seeds[0].year }
    };
  }

  // Draws one movie at random, weighted toward the user's taste when there is any.
  async function surprise({ taste, filters, excludeIds } = {}) {
    const run = createRun({ taste, filters, excludeIds });
    const liked = drawWeighted(
      run.tasteLists.liked,
      (entry) => entry.strength,
      2,
      random
    );
    const seeds = liked.length
      ? (await loadMovies(run, liked.map((entry) => entry.id))).filter(Boolean)
      : [];

    if (seeds.length) {
      const scored = (await scoreFromSeeds(run, seeds)).slice(0, 14);
      const best = scored[0]?.score || 0;
      const [entry] = drawWeighted(scored, (item) => Math.exp((item.score - best) * 9), 1, random);

      if (entry) {
        return { results: [formatResult(entry, explainFromSeeds(run, entry, "taste"))] };
      }
    }

    return surpriseWithoutTaste(run);
  }

  // Picks a well-regarded movie outside the usual blockbusters.
  async function surpriseWithoutTaste(run) {
    const pool = new Map();
    const options = { minVotes: 300, minRating: 7, sortBy: "vote_average.desc" };
    const params = { "vote_count.lte": 6000, without_genres: `${DOCUMENTARY},${TV_MOVIE}` };
    const collect = (data) =>
      data.movies
        .filter((movie) => isListingAllowed(run, movie))
        .forEach((movie) => pool.set(movie.id, movie));
    const first = await discover(run, params, options);
    collect(first);
    const pages = drawPages(first.pages, 3, random);
    const more = await Promise.allSettled(
      pages.map((page) => discover(run, { ...params, page }, options))
    );
    more.filter((item) => item.status === "fulfilled").forEach((item) => collect(item.value));

    if (pool.size < 5) {
      const wider = await Promise.allSettled([
        discover(run, { without_genres: params.without_genres }, { minVotes: 50, minRating: 6 })
      ]);
      wider.filter((item) => item.status === "fulfilled").forEach((item) => collect(item.value));
    }

    const drawn = drawWeighted([...pool.values()], (movie) => 0.2 + getQuality(movie), 8, random);
    const movies = await loadEligible(run, drawn);
    // Disliked movies still push similar ones away when there is nothing liked to build on.
    const taste = await loadTaste(run);
    const entries = movies.map((movie) => scoreMovie(run, movie, [], taste));
    const [entry] = drawWeighted(entries, (item) => Math.exp(item.score * 14), 1, random);
    return { results: entry ? [formatResult(entry, explainAlone(entry.movie))] : [] };
  }

  // Ranks a genre or actor search by quality, focus, and taste, with a little variety.
  async function rankDiscovery({ genreIds, castId, taste, filters, excludeIds, limit = 3 } = {}) {
    const run = createRun({ taste, filters, excludeIds });
    const genres = [
      ...new Set((Array.isArray(genreIds) ? genreIds : []).map(toWholeNumber).filter(Boolean))
    ].slice(0, 5);
    const actorId = toWholeNumber(castId);

    if (!genres.length && !actorId) {
      return { results: [] };
    }

    const without = [DOCUMENTARY, TV_MOVIE].filter((id) => !genres.includes(id));
    const params = { without_genres: without.join(",") };
    if (!params.without_genres) {
      delete params.without_genres;
    }
    if (genres.length) {
      params.with_genres = genres.join(",");
    }
    if (actorId) {
      params.with_cast = actorId;
    }

    const pool = new Map();
    const collect = (data) =>
      data.movies
        .filter((movie) => isListingAllowed(run, movie))
        .forEach((movie) => pool.set(movie.id, movie));
    const options = { minVotes: 40, minRating: 5 };
    const tastePromise = loadTaste(run);
    const firstPages = await Promise.allSettled([
      discover(run, params, options),
      discover(run, params, { minVotes: actorId ? 80 : 300, minRating: 6.3, sortBy: "vote_average.desc" })
    ]);
    const ready = firstPages.filter((item) => item.status === "fulfilled").map((item) => item.value);

    if (!ready.length) {
      throw new Error("TMDB discovery is unavailable right now.");
    }

    ready.forEach(collect);
    const more = await Promise.allSettled(
      ready.flatMap((data, index) =>
        drawPages(data.pages, 2, random).map((page) =>
          discover(
            run,
            { ...params, page },
            firstPages[0].status === "fulfilled" && index === 0
              ? options
              : { minVotes: actorId ? 80 : 300, minRating: 6.3, sortBy: "vote_average.desc" }
          )
        )
      )
    );
    more.filter((item) => item.status === "fulfilled").forEach((item) => collect(item.value));

    const drawn = drawWeighted(
      [...pool.values()],
      (movie) => 0.05 + Math.max(getQuality(movie), 0) ** 2,
      LIMITS.detailLookups,
      random
    );
    const [movies, tasteMovies] = await Promise.all([loadEligible(run, drawn), tastePromise]);
    const entries = movies
      .filter((movie) => genres.every((id) => movie.genreIds.includes(id)))
      .map((movie) => {
        const entry = scoreMovie(run, movie, [], tasteMovies);
        const focus = genres.length ? genres.length / Math.max(movie.genreIds.length, 1) : 0;
        const role = actorId ? movie.cast.find((person) => person.id === actorId) : null;
        entry.score += 0.12 * focus + (role ? 0.16 - role.order * 0.02 : 0);
        entry.actor = role;
        // The displayed match is fixed before the shuffle that keeps repeat searches fresh.
        entry.matchScore = toMatchScore(
          entry.score,
          0.17 + (genres.length ? 0.12 : 0) + (actorId ? 0.16 : 0)
        );
        entry.score += 0.1 * random();
        return entry;
      })
      .sort((first, second) => second.score - first.score);
    const chosen = selectDiverse(run, entries, clampLimit(limit), 0);
    return {
      results: chosen.map((entry) => formatResult(entry, explainDiscovery(run, entry)))
    };
  }

  return { recommendFromPicks, moreLikeThis, surprise, rankDiscovery };
}

// Builds discover parameters; safety rules and filters are written last so nothing can override them.
function createDiscoverParams(run, { minVotes, minRating, sortBy, params }) {
  const { runtimeMax, decade, providers } = run.filters;
  const result = {
    page: 1,
    sort_by: sortBy,
    "vote_count.gte": minVotes,
    "vote_average.gte": minRating,
    ...params,
    include_adult: "false",
    include_video: "false",
    language: "en-US",
    with_original_language: "en",
    certification_country: "US",
    "certification.gte": "G",
    "certification.lte": "R",
    "primary_release_date.lte": run.today
  };

  if (runtimeMax === null || runtimeMax >= MIN_FEATURE_RUNTIME) {
    result["with_runtime.gte"] = MIN_FEATURE_RUNTIME;
  }
  if (runtimeMax !== null) {
    result["with_runtime.lte"] = runtimeMax;
  }
  if (decade !== null) {
    const lastDay = `${decade + 9}-12-31`;
    result["primary_release_date.gte"] = `${decade}-01-01`;
    result["primary_release_date.lte"] = lastDay < run.today ? lastDay : run.today;
  }
  if (providers.length) {
    result.watch_region = "US";
    result.with_watch_providers = providers.join("|");
    result.with_watch_monetization_types = "flatrate";
  }

  return result;
}

// Keeps only the discover fields the engine reads.
function compactDiscover(data) {
  const movies = Array.isArray(data?.results) ? data.results : [];
  return {
    total: Number(data?.total_results) || 0,
    pages: Number(data?.total_pages) || 1,
    movies: movies
      .filter((movie) => toWholeNumber(movie?.id))
      .map((movie) => ({
        id: movie.id,
        title: String(movie.title || movie.original_title || ""),
        year: String(movie.release_date || "").slice(0, 4),
        releaseDate: String(movie.release_date || ""),
        genreIds: Array.isArray(movie.genre_ids) ? movie.genre_ids : [],
        voteAverage: Number(movie.vote_average) || 0,
        voteCount: Number(movie.vote_count) || 0,
        hasPoster: Boolean(movie.poster_path),
        language: movie.original_language,
        adult: Boolean(movie.adult)
      }))
  };
}

// Reduces a full TMDB movie record to the traits the scorer compares.
function compactMovie(data) {
  if (!toWholeNumber(data?.id)) {
    throw new Error("TMDB returned an unreadable movie.");
  }

  const keywords = data.keywords?.keywords || data.keywords?.results || [];
  const crew = Array.isArray(data.credits?.crew) ? data.credits.crew : [];
  const cast = Array.isArray(data.credits?.cast) ? data.credits.cast : [];
  const usReleases =
    (data.release_dates?.results || []).find((item) => item.iso_3166_1 === "US")?.release_dates || [];
  const certifications = [
    ...new Set(usReleases.map((item) => String(item.certification || "").trim()).filter(Boolean))
  ];
  const genres = (Array.isArray(data.genres) ? data.genres : []).filter((genre) => genre?.id);

  return {
    id: data.id,
    title: String(data.title || data.original_title || ""),
    year: String(data.release_date || "").slice(0, 4),
    releaseDate: String(data.release_date || ""),
    status: String(data.status || ""),
    overview: String(data.overview || ""),
    posterPath: String(data.poster_path || ""),
    hasPoster: Boolean(data.poster_path),
    language: data.original_language,
    adult: Boolean(data.adult),
    runtime: Number(data.runtime) || 0,
    voteAverage: Number(data.vote_average) || 0,
    voteCount: Number(data.vote_count) || 0,
    genreIds: genres.map((genre) => genre.id),
    genreNames: genres.map((genre) => String(genre.name || "")).filter(Boolean),
    keywords: keywords
      .filter((keyword) => keyword?.id && isMeaningfulKeyword(keyword.name))
      .map((keyword) => ({
        id: keyword.id,
        name: cleanKeyword(keyword.name),
        isPlace: PLACE_KEYWORDS.has(normalizeText(keyword.name)) || /, /.test(keyword.name)
      })),
    isSequel: keywords.some((keyword) => /^sequel$/i.test(keyword?.name || "")),
    directors: uniquePeople(crew.filter((person) => person?.job === "Director")),
    writers: uniquePeople(
      crew.filter((person) => ["Screenplay", "Writer", "Story"].includes(person?.job))
    ).slice(0, 4),
    cast: cast
      .filter((person) => person?.id && person.name)
      .sort((first, second) => (first.order ?? 99) - (second.order ?? 99))
      .slice(0, 8)
      .map((person, order) => ({ id: person.id, name: String(person.name), order })),
    collectionId: data.belongs_to_collection?.id || null,
    certifications,
    streamingIds: (data["watch/providers"]?.results?.US?.flatrate || []).map(
      (provider) => provider.provider_id
    )
  };
}

// Removes repeated credits for the same person.
function uniquePeople(people) {
  const unique = new Map();
  people.forEach((person) => {
    if (person.id && person.name && !unique.has(person.id)) {
      unique.set(person.id, { id: person.id, name: String(person.name) });
    }
  });
  return [...unique.values()];
}

// Lowercases text and strips accents and punctuation for comparisons.
function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// Drops tags that are trivia, mood labels, or source-material notes.
function isMeaningfulKeyword(name) {
  const text = normalizeText(name);
  return Boolean(
    text && !GENERIC_KEYWORDS.has(text) && !/stinger|^based on|^inspired by/.test(text)
  );
}

// Tidies TMDB's occasional parentheses, underscores, and doubled spaces.
function cleanKeyword(name) {
  const text = String(name)
    .replace(/\([^)]*\)/g, " ")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return KEYWORD_CAPITALS.reduce((result, [pattern, fix]) => result.replace(pattern, fix), text);
}

// Reads a four-digit year or returns null.
function getYear(value) {
  const match = /^\d{4}/.exec(String(value || ""));
  return match ? Number(match[0]) : null;
}

// Sorts saved movies into positive and negative signals; an explicit rating beats the like button.
function normalizeTaste(taste) {
  const lists = { liked: [], disliked: [], seen: [] };
  const read = (key) => (Array.isArray(taste?.[key]) ? taste[key].filter(Boolean) : []);
  const known = new Set();

  [
    ["liked", 1],
    ["disliked", -1],
    ["watched", 0],
    ["wantToWatch", 0.4]
  ].forEach(([key, defaultStrength]) => {
    read(key).forEach((movie) => {
      const id = toWholeNumber(movie.tmdbId);
      if (key !== "wantToWatch") {
        lists.seen.push({ id, title: movie.title, year: movie.year });
      }
      if (!id || known.has(id)) {
        return;
      }

      const rating = toWholeNumber(movie.rating);
      const byRating = { 1: -1.2, 2: -0.8, 3: 0, 4: 1, 5: 1.3 };
      const strength = byRating[rating] ?? defaultStrength;
      // A plain "watched" entry says nothing, but a later list may still rate the same movie.
      if (strength === 0) {
        return;
      }
      known.add(id);
      lists[strength > 0 ? "liked" : "disliked"].push({
        id,
        strength: Math.abs(strength),
        saved: key === "wantToWatch"
      });
    });
  });

  return lists;
}

// Remembers a movie by id and by title so entries without an id are still excluded.
function addExcludedMovie(excluded, movie) {
  const id = toWholeNumber(movie?.id ?? movie?.tmdbId);
  const title = normalizeText(movie?.title);

  if (id) {
    excluded.ids.add(id);
  }
  if (title) {
    const years = excluded.titles.get(title) || [];
    excluded.titles.set(title, [...years, getYear(movie.year)]);
  }
}

// Checks ids first, then same-title entries from the same year or with no known year.
function isExcluded(excluded, movie) {
  if (excluded.ids.has(movie.id)) {
    return true;
  }

  const years = excluded.titles.get(normalizeText(movie.title));
  const year = getYear(movie.year);
  return Boolean(years?.some((known) => !known || !year || Math.abs(known - year) <= 1));
}

// Applies the rules that a discover listing already carries enough data to check.
function isListingAllowed(run, movie) {
  const { decade } = run.filters;
  return Boolean(
    movie.title &&
      movie.hasPoster &&
      !movie.adult &&
      movie.language === "en" &&
      /^\d{4}-\d{2}-\d{2}$/.test(movie.releaseDate) &&
      movie.releaseDate <= run.today &&
      (decade === null || Math.floor(Number(movie.year) / 10) * 10 === decade) &&
      !isExcluded(run.excluded, movie)
  );
}

// Re-checks every safety rule and user filter against the full movie record.
function isMovieAllowed(run, movie) {
  const { runtimeMax, providers } = run.filters;
  return (
    isListingAllowed(run, movie) &&
    (!movie.status || movie.status === "Released") &&
    movie.certifications.some((value) => ALLOWED_CERTIFICATIONS.includes(value)) &&
    !movie.certifications.some((value) => BLOCKED_CERTIFICATIONS.has(value)) &&
    (runtimeMax === null || (movie.runtime > 0 && movie.runtime <= runtimeMax)) &&
    (!providers.length || movie.streamingIds.some((id) => providers.includes(id)))
  );
}

// Chooses which seed keywords to look up, taking shared ones first and then each seed in turn.
function chooseKeywordProbes(seeds) {
  const counts = new Map();
  seeds.forEach((seed) =>
    seed.keywords.forEach((keyword) => counts.set(keyword.id, (counts.get(keyword.id) || 0) + 1))
  );
  const chosen = new Set([...counts].filter(([, count]) => count > 1).map(([id]) => id));
  const longest = Math.max(0, ...seeds.map((seed) => seed.keywords.length));

  for (let index = 0; index < longest; index += 1) {
    seeds.forEach((seed) => {
      if (seed.keywords[index]) {
        chosen.add(seed.keywords[index].id);
      }
    });
  }

  return [...chosen].slice(0, LIMITS.keywordProbes);
}

// Chooses each seed's director, plus its first writer when that is someone else.
function chooseCrewProbes(seeds) {
  const directors = seeds.map((seed) => seed.directors[0]?.id);
  const writers = seeds.map((seed) => seed.writers[0]?.id);
  return [...new Set([...directors, ...writers].filter(Boolean))].slice(0, 8);
}

// Orders a movie's genres from most to least telling.
function getDefiningGenres(movie) {
  return [...movie.genreIds].sort((first, second) => getGenreWeight(second) - getGenreWeight(first));
}

// Reads the hand-set weight for a genre.
function getGenreWeight(id) {
  return GENRES.get(id)?.weight ?? 0.5;
}

// Turns "how many movies carry this tag" into a 0-1 rarity score (inverse document frequency).
function getRarity(count, catalogSize) {
  // Tags used on only a few movies are often incidental, so extreme rarity earns nothing extra.
  const rarity = Math.log((catalogSize + 1) / (Math.max(count, MIN_THEME_COUNT) + 1)) / Math.log(catalogSize + 1);
  return Math.min(Math.max(rarity, 0.05), 1);
}

// Pulls ratings with few votes toward the average, then maps them to 1 (superb) or below 0 (weak).
function getQuality(movie) {
  const { priorVotes, priorRating } = WEIGHTS;
  const shrunk =
    (movie.voteAverage * movie.voteCount + priorRating * priorVotes) /
    (movie.voteCount + priorVotes);
  return Math.min(Math.max((shrunk - 6) / 2.2, -0.6), 1);
}

// Grows from 0 to 1 as a movie moves from well known to unavoidable.
function getBlockbusterLevel(movie) {
  return clamp((Math.log10(Math.max(movie.voteCount, 1)) - 3.7) / 0.8);
}

// Compares genre lists by the weight they share.
function getGenreSimilarity(first, second) {
  const union = new Set([...first.genreIds, ...second.genreIds]);
  let shared = 0;
  let total = 0;
  union.forEach((id) => {
    const weight = getGenreWeight(id);
    total += weight;
    if (first.genreIds.includes(id) && second.genreIds.includes(id)) {
      shared += weight;
    }
  });
  return total ? shared / total : 0;
}

// Fades from 1 for the same year to nearly 0 for movies many decades apart.
function getEraSimilarity(first, second) {
  const gap = Math.abs(Number(first.year) - Number(second.year));
  return Number.isFinite(gap) && first.year && second.year ? Math.exp(-gap / 16) : 0.4;
}

// Compares US certifications so family movies and hard R movies stay apart.
function getAudienceSimilarity(first, second) {
  const levels = [first, second].map((movie) =>
    Math.max(...movie.certifications.map((value) => ALLOWED_CERTIFICATIONS.indexOf(value)), -1)
  );
  return levels.includes(-1) ? 0.5 : 1 - Math.abs(levels[0] - levels[1]) / 3;
}

// Compares two full records and keeps the shared traits so they can be explained later.
function compareMovies(run, seed, movie) {
  const seedIds = new Set(seed.keywords.map((keyword) => keyword.id));
  const themes = movie.keywords
    .filter((keyword) => seedIds.has(keyword.id))
    .map((keyword) => ({
      ...keyword,
      rarity:
        run.rarity.get(keyword.id) ?? DEFAULT_KEYWORD_RARITY * (keyword.isPlace ? PLACE_WEIGHT : 1)
    }))
    .sort((first, second) => second.rarity - first.rarity);
  const directors = findShared(seed.directors, movie.directors);
  const writers = findShared(seed.writers, movie.writers);
  const cast = findShared(seed.cast.slice(0, 5), movie.cast.slice(0, 5));
  const themeTotal = themes.reduce((sum, theme) => sum + theme.rarity ** 1.5, 0);
  const peopleTotal = directors.length * 1.1 + writers.length * 0.5 + cast.length * 0.45;
  const parts = {
    // Both curves saturate: the third shared theme matters less than the first.
    themes: 1 - Math.exp(-themeTotal / 0.9),
    people: 1 - Math.exp(-peopleTotal),
    genres: getGenreSimilarity(seed, movie),
    audience: getAudienceSimilarity(seed, movie),
    era: getEraSimilarity(seed, movie)
  };
  const similarity = Object.keys(parts).reduce((sum, key) => sum + WEIGHTS[key] * parts[key], 0);
  return { seed, similarity, parts, themes, directors, writers, cast };
}

// Finds people who appear in both lists.
function findShared(first, second) {
  const ids = new Set(first.map((person) => person.id));
  return second.filter((person) => ids.has(person.id));
}

// Blends per-pick similarity so the best match leads and every extra match still helps.
function combineSimilarities(similarities) {
  let total = 0;
  let weightTotal = 0;
  [...similarities]
    .sort((first, second) => second - first)
    .forEach((similarity, index) => {
      const weight = WEIGHTS.bridgeDecay ** index;
      total += similarity * weight;
      weightTotal += weight;
    });
  return weightTotal ? total / weightTotal : 0;
}

// Estimates a score from discover data alone, to decide which movies deserve a detail lookup.
function scoreListing(run, { movie, traits }, seeds) {
  const similarities = seeds.map((seed) => {
    const seedThemes = new Set(seed.keywords.map((keyword) => keyword.id));
    const seedCrew = new Set([...seed.directors, ...seed.writers].map((person) => person.id));
    let themeTotal = 0;
    let crewTotal = 0;
    traits.forEach((trait) => {
      if (trait.type === "theme" && seedThemes.has(trait.id)) {
        themeTotal += (run.rarity.get(trait.id) ?? DEFAULT_KEYWORD_RARITY) ** 1.5;
      } else if (trait.type === "crew" && seedCrew.has(trait.id)) {
        crewTotal += 0.8;
      }
    });
    return (
      WEIGHTS.themes * (1 - Math.exp(-themeTotal / 0.9)) +
      WEIGHTS.people * (1 - Math.exp(-crewTotal)) +
      WEIGHTS.genres * getGenreSimilarity(seed, movie) +
      WEIGHTS.era * getEraSimilarity(seed, movie)
    );
  });
  return (
    WEIGHTS.relevance * combineSimilarities(similarities) +
    WEIGHTS.quality * getQuality(movie) -
    WEIGHTS.blockbusterPenalty * getBlockbusterLevel(movie)
  );
}

// Compares taste through themes and people first, so disliking one movie never bans its genre.
function getTasteMatch(comparison) {
  const { themes, people, genres } = comparison.parts;
  return 0.55 * themes + 0.3 * people + 0.15 * genres;
}

// Produces the final score for one movie along with the evidence behind it.
function scoreMovie(run, movie, seeds, taste) {
  const comparisons = seeds
    .map((seed) => compareMovies(run, seed, movie))
    .sort((first, second) => second.similarity - first.similarity);
  const tasteMatches = taste
    .filter((entry) => entry.movie.id !== movie.id)
    .map((entry) => {
      const comparison = compareMovies(run, entry.movie, movie);
      return { ...entry, comparison, match: getTasteMatch(comparison) * entry.strength };
    })
    .sort((first, second) => second.match - first.match);
  const dislikedIds = new Set(run.tasteLists.disliked.map((entry) => entry.id));
  const strongest = (wanted) =>
    tasteMatches.find((entry) => dislikedIds.has(entry.id) === wanted) || null;
  const liked = strongest(false);
  const disliked = strongest(true);
  const inSeedSeries =
    movie.collectionId && seeds.some((seed) => seed.collectionId === movie.collectionId);
  const isRemake = seeds.some((seed) => normalizeText(seed.title) === normalizeText(movie.title));
  const isSequel = movie.collectionId && (movie.isSequel || hasSequelTitle(movie.title));
  const relevance = combineSimilarities(comparisons.map((item) => item.similarity));

  return {
    movie,
    comparisons,
    liked,
    relevance,
    score:
      WEIGHTS.relevance * relevance +
      WEIGHTS.quality * getQuality(movie) +
      WEIGHTS.tasteLiked * (liked?.match || 0) -
      WEIGHTS.tasteDisliked * (disliked?.match || 0) -
      WEIGHTS.blockbusterPenalty * getBlockbusterLevel(movie) -
      (inSeedSeries || isRemake
        ? WEIGHTS.sameSeriesPenalty
        : isSequel
          ? WEIGHTS.sequelPenalty
          : 0)
  };
}

// Spots numbered follow-ups such as "Part II" or "Alien 3".
function hasSequelTitle(title) {
  return /\b(part|chapter|vol\.?|volume)\s+([2-9]|ii+|iv|two|three)\b|\s([2-9]|ii|iii|iv)(:|$)/i.test(title);
}

// Builds the final list one movie at a time, trading score against similarity to earlier choices.
function selectDiverse(run, entries, limit, pickCount) {
  const remaining = [...entries];
  const chosen = [];

  while (chosen.length < limit && remaining.length) {
    let bestIndex = 0;
    let bestValue = -Infinity;
    const covered = new Set(chosen.map((entry) => entry.comparisons[0]?.seed.id));

    remaining.forEach((entry, index) => {
      const overlap = Math.max(
        0,
        ...chosen.map((other) => {
          const comparison = compareMovies(run, other.movie, entry.movie);
          const sameSeries =
            entry.movie.collectionId && entry.movie.collectionId === other.movie.collectionId;
          return sameSeries ? 2 : comparison.similarity + (comparison.directors.length ? 0.2 : 0);
        })
      );
      const repeatsPick =
        pickCount > 1 && covered.size < pickCount && covered.has(entry.comparisons[0]?.seed.id);
      const value =
        entry.score - WEIGHTS.diversity * overlap - (repeatsPick ? WEIGHTS.pickCoverage : 0);
      if (value > bestValue) {
        bestValue = value;
        bestIndex = index;
      }
    });

    chosen.push(remaining.splice(bestIndex, 1)[0]);
  }

  return chosen.sort((first, second) => second.score - first.score);
}

// Draws items without replacement, with the chance of each set by its weight.
function drawWeighted(items, getWeight, count, random) {
  const remaining = items.map((item) => ({ item, weight: Math.max(getWeight(item), 0) }));
  const drawn = [];

  while (drawn.length < count && remaining.length) {
    let target = random() * remaining.reduce((sum, entry) => sum + entry.weight, 0);
    let index = remaining.findIndex((entry) => (target -= entry.weight) < 0);
    if (index === -1) {
      index = remaining.length - 1;
    }
    drawn.push(remaining.splice(index, 1)[0].item);
  }

  return drawn;
}

// Picks extra result pages after the first, staying within the better-known range.
function drawPages(pageCount, count, random) {
  const last = Math.min(pageCount, 15);
  const pages = Array.from({ length: Math.max(last - 1, 0) }, (_, index) => index + 2);
  return drawWeighted(pages, () => 1, count, random);
}

// Explains a match using only traits recorded while scoring.
function explainFromSeeds(run, entry, mode) {
  const [best, next] = entry.comparisons;
  const lead = describeMatch(best, mode, entry.movie);

  if (next && hasStrongLink(next)) {
    const spoken = new Set(getSpokenThemes(best).map((theme) => theme.id));
    const second = describeLink(next, spoken);
    if (second && hasStrongLink(best)) {
      return `${lead}, and it shares ${second} with ${endSentence(next.seed.title)}`;
    }
  }

  return endSentence(lead);
}

// Adds a full stop unless a title already ends the sentence with one.
function endSentence(text) {
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

// Decides whether two movies share something more specific than a genre.
function hasStrongLink(comparison) {
  return Boolean(
    comparison.directors.length ||
      comparison.writers.length ||
      comparison.cast.length ||
      getSpokenThemes(comparison).length
  );
}

// Keeps the most distinctive shared themes that read well in a sentence.
function getSpokenThemes(comparison) {
  const chosen = [];
  comparison.themes
    .filter((theme) => !theme.isPlace && isSpeakable(theme.name))
    .forEach((theme) => {
      // Near-duplicates such as "robot" and "robots" are said once.
      const words = normalizeText(theme.name).split(" ").map((word) => word.replace(/s$/, ""));
      const repeats = chosen.some((other) =>
        normalizeText(other.name)
          .split(" ")
          .some((word) => words.includes(word.replace(/s$/, "")))
      );
      if (!repeats && chosen.length < 2) {
        chosen.push(theme);
      }
    });
  return chosen;
}

// Rejects tags that would read oddly or uncomfortably as a theme.
function isSpeakable(name) {
  return (
    name.length >= 3 &&
    name.length <= 32 &&
    name.split(" ").length <= 4 &&
    !name.includes(",") &&
    !UNSPOKEN_KEYWORD_PATTERN.test(name)
  );
}

// Writes the main clause about the closest pick.
function describeMatch(comparison, mode, movie) {
  const title = comparison.seed.title;
  const opening = 
    mode === "taste" ? `From your saved taste: like ${title}, it` : `Like ${title}, it`;
  const themes = getSpokenThemes(comparison);
  const themeText = themes.length ? describeThemes(themes) : "";

  if (comparison.directors.length) {
    const names = joinWords(comparison.directors.slice(0, 2).map((person) => person.name));
    return `${opening} is directed by ${names}${themeText ? ` and features ${themeText}` : ""}`;
  }
  if (themeText) {
    const [star] = comparison.cast;
    return `${opening} features ${themeText}${star ? ` and stars ${star.name}` : ""}`;
  }
  if (comparison.cast.length) {
    return `${opening} stars ${joinWords(comparison.cast.slice(0, 2).map((person) => person.name))}`;
  }
  if (comparison.writers.length) {
    return `${opening} is written by ${comparison.writers[0].name}`;
  }

  const sharedGenres = getDefiningGenres(movie).filter((id) => comparison.seed.genreIds.includes(id));
  if (sharedGenres.length) {
    return `${opening} is ${describeGenres(sharedGenres)}`;
  }
  return explainAlone(movie).replace(/\.$/, "");
}

// Names the strongest specific link to a second pick.
function describeLink(comparison, spokenIds) {
  if (comparison.directors.length) {
    return `director ${comparison.directors[0].name}`;
  }
  const themes = getSpokenThemes(comparison).filter(
    (theme) => !spokenIds.has(theme.id) && theme.rarity >= MIN_SECOND_THEME_RARITY
  );
  if (themes.length) {
    return describeThemes(themes);
  }
  if (comparison.cast.length) {
    return `star ${comparison.cast[0].name}`;
  }
  return comparison.writers.length ? `writer ${comparison.writers[0].name}` : "";
}

// Chooses "a" or "an", allowing for spelled-out acronyms such as FBI.
function getArticle(phrase) {
  return /^([aeio]|u(?!ni|se|fo\b)|(?=[A-Z]{2})[FHLMNRSX])/.test(phrase) || /^[AEIO]/.test(phrase)
    ? "an"
    : "a";
}

// Phrases TMDB tags as themes, for example "heist and betrayal themes".
function describeThemes(themes) {
  const names = themes.map((theme) => theme.name);
  return names.length > 1
    ? `${joinWords(names)} themes`
    : `${getArticle(names[0])} ${names[0]} theme`;
}

// Turns genre ids into a phrase such as "a science fiction thriller".
function describeGenres(genreIds) {
  const nouns = new Map([
    [28, "action movie"], [12, "adventure"], [16, "animated movie"], [35, "comedy"],
    [80, "crime movie"], [99, "documentary"], [18, "drama"], [10751, "family movie"],
    [14, "fantasy"], [36, "historical movie"], [27, "horror movie"], [10402, "music movie"],
    [9648, "mystery"], [10749, "romance"], [878, "science fiction movie"], [10770, "TV movie"],
    [53, "thriller"], [10752, "war movie"], [37, "western"]
  ]);
  // These read best as the describing word: "historical war movie", not "war historical movie".
  const leading = [ANIMATION, 36, 878, 10749];
  const rank = (id) => (leading.includes(id) ? leading.indexOf(id) : leading.length);
  const known = genreIds
    .filter((id) => GENRES.has(id))
    .slice(0, 2)
    .sort((first, second) => rank(first) - rank(second));
  if (!known.length) {
    return "a movie";
  }

  const noun = nouns.get(known[known.length - 1]);
  const phrase = known.length > 1 ? `${GENRES.get(known[0]).name} ${noun}` : noun;
  return `${getArticle(phrase)} ${phrase}`;
}

// Describes a movie on its own merits when there is nothing to compare it with.
function explainAlone(movie) {
  const names = movie.directors.slice(0, 2).map((person) => person.name);
  const director = names.length
    ? ` from ${names.length > 1 ? "directors" : "director"} ${joinWords(names)}`
    : "";
  const kind = describeGenres(getDefiningGenres(movie));
  const rating =
    movie.voteCount >= 50 && movie.voteAverage > 0
      ? `, rated ${movie.voteAverage.toFixed(1)} out of 10 by TMDB users`
      : "";
  return `${kind.charAt(0).toUpperCase()}${kind.slice(1)}${director}${rating}.`;
}

// Explains a genre or actor search result, mentioning saved taste only when the link is specific.
function explainDiscovery(run, entry) {
  const { liked, actor, movie } = entry;
  const base = explainAlone(movie).replace(/\.$/, "");
  const start = actor ? `${actor.name} ${actor.order < 3 ? "stars" : "appears"} in ${base.charAt(0).toLowerCase()}${base.slice(1)}` : base;

  if (liked && hasStrongLink(liked.comparison)) {
    const link = describeLink(liked.comparison, new Set());
    const reason = liked.saved ? "which is on your watch list" : "which you enjoyed";
    if (link) {
      return `${start}; it shares ${link} with ${liked.movie.title}, ${reason}.`;
    }
  }
  return `${start}.`;
}

// Joins words with commas and a final "and".
function joinWords(words) {
  return words.length < 2
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

// Converts a scored movie into the card shape shared with the browser.
function formatResult(entry, fitReason) {
  const { movie } = entry;
  return {
    id: movie.id,
    title: movie.title,
    year: movie.year,
    overview: movie.overview,
    description: movie.overview,
    posterUrl: `${IMAGE_BASE}${movie.posterPath}`,
    tmdbUrl: `https://www.themoviedb.org/movie/${movie.id}`,
    tmdbWatchUrl: `https://www.themoviedb.org/movie/${movie.id}/watch`,
    voteAverage: movie.voteAverage,
    runtime: movie.runtime || null,
    genres: movie.genreNames,
    fitReason,
    matchScore:
      entry.matchScore ?? toMatchScore(entry.score, entry.comparisons.length ? 0.8 : 0.17),
    source: "engine"
  };
}

// Maps a raw score onto 0-100, where `best` is about the highest score seen in practice.
function toMatchScore(score, best) {
  return Math.round(100 * clamp(score / best));
}

// Recognizes animated movies, whose voice casts are a weak signal.
function isAnimated(movie) {
  return movie.genreIds.includes(ANIMATION) || movie.genreIds.includes(FAMILY);
}

// Keeps a number between 0 and 1.
function clamp(value) {
  return Math.min(Math.max(value, 0), 1);
}

// Keeps the requested result count sensible.
function clampLimit(limit) {
  return Math.min(toWholeNumber(limit) || 3, LIMITS.results);
}

// Allows only a fixed number of tasks to run at once.
function createLimiter(maximum) {
  const waiting = [];
  let active = 0;
  const release = () => {
    active -= 1;
    waiting.shift()?.();
  };

  return async (task) => {
    if (active >= maximum) {
      await new Promise((resolve) => waiting.push(resolve));
    }
    active += 1;
    try {
      return await task();
    } finally {
      release();
    }
  };
}

// Waits for every task, but gives up on stragglers after the deadline once there is enough to use.
async function settleBy(tasks, milliseconds, hasEnough) {
  const everything = Promise.allSettled(tasks);

  if (!milliseconds) {
    await everything;
    return;
  }

  let timer;
  let late = false;
  const enoughInTime = new Promise((resolve) => {
    const check = () => {
      if (late && hasEnough()) {
        resolve();
      }
    };
    timer = setTimeout(() => {
      late = true;
      check();
    }, milliseconds);
    // After the deadline, each late arrival may be the one that makes the set big enough.
    tasks.forEach((task) => task.then(check, () => {}));
  });
  await Promise.race([everything, enoughInTime]);
  clearTimeout(timer);
}

// Rejects when a request takes too long, so one slow call cannot stall the page.
function withTimeout(promise, milliseconds) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("TMDB took too long to answer.")), milliseconds);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

module.exports = { createRecommender, sanitizeFilters, WEIGHTS };
