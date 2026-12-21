// Core Node modules provide HTTP serving, cryptography, file access, and path handling for the custom server.
const http = require("http");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { createClient } = require("@libsql/client");
const { createAccountRoutes, parseMovieId } = require("./account");
const { createAccountMerge } = require("./account-merge");
const { initializeSchema } = require("./database");
const { CALLBACK_PATH, createGoogleOAuth, isValidRedirectUri } = require("./google-oauth");
const {
  HttpError,
  getCookie,
  isAllowedOrigin,
  readJsonBody,
  sendHttpError,
  sendJson,
  sendText,
  setCookie,
  setSecurityHeaders
} = require("./http");
const { PASSWORD_RULE, createPasswordRoutes } = require("./password-routes");
const {
  createRecoveryCodes,
  hashPassword,
  hashRecoveryCode,
  sanitizePassword,
  verifyPassword
} = require("./passwords");
const { createRateLimits } = require("./rate-limit");
const { createRecommender, sanitizeFilters } = require("./recommender");
const { createSiteLock } = require("./site-lock");

// Project paths keep static file serving anchored to the repository root.
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");

loadEnvFile(path.join(ROOT, ".env"));

// Environment values configure the external services while treating placeholder secrets as missing.
const PORT = Number(process.env.PORT || 3000);
const GEMINI_API_KEY = cleanSecret(
  process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
);
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const TMDB_API_KEY = cleanSecret(process.env.TMDB_API_KEY);
const TMDB_ACCESS_TOKEN = cleanSecret(
  process.env.TMDB_ACCESS_TOKEN || process.env.TMDB_READ_ACCESS_TOKEN
);
const YOUTUBE_API_KEY = cleanSecret(process.env.YOUTUBE_API_KEY);
const TURSO_DATABASE_URL = cleanSecret(process.env.TURSO_DATABASE_URL);
const TURSO_AUTH_TOKEN = cleanSecret(process.env.TURSO_AUTH_TOKEN);
const SESSION_SECRET = cleanSecret(process.env.SESSION_SECRET);
const SITE_PIN = process.env.SITE_PIN;
const AUTH_INVITE_CODE = cleanSecret(process.env.AUTH_INVITE_CODE);
const GOOGLE_CLIENT_ID = cleanSecret(process.env.GOOGLE_CLIENT_ID);
const GOOGLE_CLIENT_SECRET = cleanSecret(process.env.GOOGLE_CLIENT_SECRET);
const GOOGLE_REDIRECT_URI = cleanSecret(process.env.GOOGLE_REDIRECT_URI);
const CONTACT_EMAIL = sanitizeContactEmail(process.env.CONTACT_EMAIL);
const CHAT_DAILY_LIMIT = readCount(process.env.CHAT_DAILY_LIMIT, 500);
const TRUST_PROXY_HOPS = readCount(process.env.TRUST_PROXY_HOPS, 0);

// Fallback posters keep the landing wall populated when TMDB credentials are unavailable.
const FALLBACK_POSTER_WALL = [
  {
    title: "The Matrix",
    posterUrl: "https://image.tmdb.org/t/p/w342/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg"
  },
  {
    title: "Inception",
    posterUrl: "https://image.tmdb.org/t/p/w342/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg"
  },
  {
    title: "Interstellar",
    posterUrl: "https://image.tmdb.org/t/p/w342/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg"
  },
  {
    title: "Arrival",
    posterUrl: "https://image.tmdb.org/t/p/w342/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg"
  },
  {
    title: "Parasite",
    posterUrl: "https://image.tmdb.org/t/p/w342/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg"
  },
  {
    title: "Knives Out",
    posterUrl: "https://image.tmdb.org/t/p/w342/pThyQovXQrw2m0s9x82twj48Jq4.jpg"
  },
  {
    title: "La La Land",
    posterUrl: "https://image.tmdb.org/t/p/w342/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg"
  },
  {
    title: "The Grand Budapest Hotel",
    posterUrl: "https://image.tmdb.org/t/p/w342/eWdyYQreja6JGCzqHWXpWHDrrPo.jpg"
  },
  {
    title: "Blade Runner 2049",
    posterUrl: "https://image.tmdb.org/t/p/w342/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg"
  },
  {
    title: "Whiplash",
    posterUrl: "https://image.tmdb.org/t/p/w342/7fn624j5lj3xTme2SgiLCeuedmO.jpg"
  }
];

// Editorial picks guarantee strong media for known titles and can be expanded without changing the UI.
const CURATED_MOVIE_MEDIA = new Map([
  [
    "1847",
    {
      trailer: {
        id: "fAYheZweypk",
        title: "The Long Goodbye Official Trailer #1",
        url: "https://www.youtube.com/watch?v=fAYheZweypk",
        embedUrl: "https://www.youtube-nocookie.com/embed/fAYheZweypk",
        thumbnailUrl: "https://i.ytimg.com/vi/fAYheZweypk/hqdefault.jpg"
      },
      essay: {
        id: "v8DjRnCP9iE",
        title: "Why the Poster Matters | The Long Goodbye Video Essay",
        channelTitle: "FilmsInFocus",
        url: "https://www.youtube.com/watch?v=v8DjRnCP9iE",
        embedUrl: "https://www.youtube-nocookie.com/embed/v8DjRnCP9iE",
        thumbnailUrl: "https://i.ytimg.com/vi/v8DjRnCP9iE/hqdefault.jpg"
      }
    }
  ]
]);

// Shared constants centralize image sizing, session lifetime, password hashing, and feedback vocabulary.
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w342";
const POSTER_WALL_PAGE_SAMPLE_COUNT = 12;
const POSTER_WALL_LIMIT = 240;
const SESSION_COOKIE_NAME = "movie_match_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30;
const TASTE_PROMPT_LIMIT = 12;
const TASTE_ENGINE_LIMIT = 500;
const EXCLUDE_IDS_LIMIT = 500;
const TMDB_REQUEST_TIMEOUT_MS = 10_000;
const MOVIE_MEDIA_CACHE_DURATION_MS = 1000 * 60 * 60 * 6;
const YOUTUBE_ESSAY_SEARCH_MAX_RESULTS = 25;
const YOUTUBE_ESSAY_GOOD_SCORE = 85;
const YOUTUBE_ESSAY_MIN_SCORE = 60;
const YOUTUBE_VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{6,20}$/;
const FEEDBACK_STATUS_VALUES = new Set([
  "liked",
  "disliked",
  "watched",
  "want_to_watch"
]);

// Account queries also report whether Google is linked and how many recovery codes are left.
const USER_COLUMNS = [
  "users.*, EXISTS (SELECT 1 FROM oauth_identities",
  "WHERE provider = 'google' AND user_id = users.id) AS google_linked,",
  "(SELECT COUNT(*) FROM recovery_codes WHERE user_id = users.id) AS recovery_codes_remaining"
].join(" ");

// Database client state is cached so Turso setup happens once per server process.
let dbClient = null;
let databaseReadyPromise = null;
const movieMediaCache = new Map();

// TMDB genre ids are kept locally so casual genre searches can become discover requests.
const TMDB_MOVIE_GENRES = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 99, name: "Documentary" },
  { id: 18, name: "Drama" },
  { id: 10751, name: "Family" },
  { id: 14, name: "Fantasy" },
  { id: 36, name: "History" },
  { id: 27, name: "Horror" },
  { id: 10402, name: "Music" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Science Fiction" },
  { id: 10770, name: "TV Movie" },
  { id: 53, name: "Thriller" },
  { id: 10752, name: "War" },
  { id: 37, name: "Western" }
];

// Genre aliases translate common user phrases into one or more TMDB genre ids.
const GENRE_ALIASES = new Map([
  ["sci fi", { name: "Science Fiction", ids: [878] }],
  ["sci-fi", { name: "Science Fiction", ids: [878] }],
  ["scifi", { name: "Science Fiction", ids: [878] }],
  ["science fiction", { name: "Science Fiction", ids: [878] }],
  ["rom com", { name: "Romantic Comedy", ids: [35, 10749] }],
  ["rom-com", { name: "Romantic Comedy", ids: [35, 10749] }],
  ["romcom", { name: "Romantic Comedy", ids: [35, 10749] }],
  ["romantic comedy", { name: "Romantic Comedy", ids: [35, 10749] }],
  ["neo noir", { name: "Neo-noir", ids: [80, 9648, 53] }],
  ["neo-noir", { name: "Neo-noir", ids: [80, 9648, 53] }],
  ["noir", { name: "Noir", ids: [80, 9648, 53] }],
  ["superhero", { name: "Superhero", ids: [28, 12, 878] }],
  ["kids", { name: "Family", ids: [10751] }],
  ["musical", { name: "Music", ids: [10402] }]
]);

// Clean page addresses map to the HTML files behind them.
const PAGE_FILES = new Map([
  ["/", "/index.html"],
  ["/privacy", "/privacy.html"],
  ["/accessibility", "/accessibility.html"]
]);

// Static MIME types make the tiny file server return useful content headers.
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

// The chat system prompt defines the assistant voice and recommendation boundaries for Gemini.
const movieSystemPrompt = [
  "You are Movie Match, a friendly movie recommendation assistant.",
  "Help the user find movies based on taste, mood, genre, era, language, runtime, favorite films, or people they like.",
  "Recommend 1 or 2 movies at a time unless the user explicitly asks for more.",
  "For each recommendation, include the title, year, genre or style, why it fits, and a brief content note when relevant.",
  "Keep replies concise and complete; prefer short finished sentences over long lists.",
  "If the user is vague and has not provided favorite picks, ask one concise follow-up question before recommending.",
  "Do not claim exact streaming availability unless the user provides it; suggest they check their preferred services."
].join(" ");

// Builds the HTTP server. Tests pass a stub recommender, fake Google endpoints, and a clock; production passes nothing.
function createServer({
  recommender = createRecommender({ fetchTmdbJson }),
  googleEndpoints,
  now
} = {}) {
  const limits = createRateLimits({
    now,
    chatDailyLimit: CHAT_DAILY_LIMIT,
    trustProxyHops: TRUST_PROXY_HOPS
  });
  const lock = createSiteLock({ sitePin: SITE_PIN, secret: SESSION_SECRET, limits, now });

  if (lock.needsPin) {
    console.log("The site is locked. Set SITE_PIN to 4 to 12 digits, or to off to open it to everyone.");
  }

  const google = isGoogleConfigured()
    ? createGoogleOAuth({
        clientId: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
        redirectUri: GOOGLE_REDIRECT_URI,
        signingSecret: SESSION_SECRET,
        endpoints: googleEndpoints
      })
    : null;
  const passwords = createPasswordRoutes({
    getDb: getDbClient,
    requireCurrentUser,
    ensureAuthReady,
    getUserById,
    serializeUser,
    getSessionId,
    createSessionHash,
    setSessionCookie,
    limits,
    secret: SESSION_SECRET
  });
  const merge = createAccountMerge({
    getDb: getDbClient,
    requireCurrentUser,
    getSessionId
  });
  const account = createAccountRoutes({
    getDb: getDbClient,
    requireCurrentUser,
    getOptionalCurrentUser,
    ensureAuthReady,
    createSession,
    setSessionCookie,
    clearSessionCookie,
    getSessionId,
    confirmIdentity: passwords.confirmIdentity,
    merge,
    limits,
    isUniqueConstraintError,
    formatFeedbackRow,
    google,
    inviteCode: AUTH_INVITE_CODE
  });

  // Wraps a route so each call uses one slot of a named allowance.
  const limited = (name, route) => (url, req, res) => {
    limits.useAllowance(name, req);
    return route(url, req, res);
  };

  // Each route is keyed by method and exact path.
  const routes = new Map([
    ["POST /api/unlock", (url, req, res) => lock.unlock(req, res)],
    ["GET /api/site-config", (url, req, res) => handleSiteConfig(res)],
    ["GET /api/auth/me", (url, req, res) => handleAuthMe(req, res)],
    ["POST /api/auth/register", (url, req, res) => handleAuthRegister(limits, req, res)],
    ["POST /api/auth/login", (url, req, res) => handleAuthLogin(limits, req, res)],
    ["POST /api/auth/reset-password", (url, req, res) => passwords.resetPassword(req, res)],
    ["POST /api/auth/logout", (url, req, res) => handleAuthLogout(req, res)],
    ["POST /api/auth/google/start", (url, req, res) => account.startGoogle(req, res)],
    [`GET ${CALLBACK_PATH}`, account.finishGoogle],
    ["DELETE /api/auth/google", (url, req, res) => account.unlinkGoogle(req, res)],
    ["GET /api/account/export", (url, req, res) => account.exportData(req, res)],
    ["DELETE /api/account/taste-data", (url, req, res) => account.clearTasteData(req, res)],
    ["POST /api/account/password", (url, req, res) => passwords.changePassword(req, res)],
    [
      "POST /api/account/recovery-codes",
      (url, req, res) => passwords.renewRecoveryCodes(req, res)
    ],
    ["DELETE /api/account", (url, req, res) => account.deleteAccount(req, res)],
    ["GET /api/account/merge", (url, req, res) => merge.showMerge(req, res)],
    ["POST /api/account/merge", (url, req, res) => merge.confirmMerge(req, res)],
    ["DELETE /api/account/merge", (url, req, res) => merge.cancelMerge(req, res)],
    ["GET /api/profile", (url, req, res) => handleProfile(req, res)],
    ["GET /api/movies/feedback", handleGetMovieFeedback],
    ["POST /api/movies/feedback", (url, req, res) => handleSaveMovieFeedback(req, res)],
    ["DELETE /api/movies/feedback", handleDeleteMovieFeedback],
    ["GET /api/movies/hidden", (url, req, res) => account.listHidden(req, res)],
    ["POST /api/movies/hidden", (url, req, res) => account.saveHidden(req, res)],
    ["DELETE /api/movies/hidden", account.deleteHidden],
    ["POST /api/chat", (url, req, res) => handleChat(limits, req, res)],
    [
      "POST /api/movies/recommendations",
      limited("engine", (url, req, res) => handlePickRecommendations(recommender, req, res))
    ],
    [
      "POST /api/movies/more-like",
      limited("engine", (url, req, res) => handleMoreLike(recommender, req, res))
    ],
    [
      "POST /api/movies/surprise",
      limited("engine", (url, req, res) => handleSurprise(recommender, req, res))
    ],
    [
      "GET /api/movies/related",
      limited("engine", (url, req, res) => handleRelatedMovies(recommender, url, req, res))
    ],
    ["GET /api/movies/search", limited("lookup", (url, req, res) => handleMovieSearch(url, res))],
    [
      "GET /api/movies/providers",
      limited("lookup", (url, req, res) => handleMovieProviders(url, res))
    ],
    ["GET /api/movies/media", (url, req, res) => handleMovieMedia(limits, url, req, res)],
    ["GET /api/movies/poster-wall", limited("posterWall", (url, req, res) => handlePosterWall(res))]
  ]);

  // API routes are tried first, then static files for the browser app.
  return http.createServer(async (req, res) => {
    setSecurityHeaders(res);

    try {
      const url = parseRequestUrl(req);

      if (!isAllowedOrigin(req)) {
        throw new HttpError(403, "That request did not come from this site.");
      }

      if (lock.block(url.pathname, req, res, serveStatic)) {
        return;
      }

      const route = routes.get(`${req.method} ${url.pathname}`);

      if (route) {
        await route(url, req, res);
      } else if (req.method !== "GET") {
        throw new HttpError(405, "Method not allowed.");
      } else if (url.pathname.startsWith("/api/")) {
        throw new HttpError(404, "Not found.");
      } else {
        serveStatic(url.pathname, res);
      }
    } catch (error) {
      if (!(error instanceof HttpError)) {
        console.error(error);
      }

      if (res.headersSent) {
        res.destroy();
      } else if (error instanceof HttpError) {
        sendHttpError(res, error);
      } else {
        sendJson(res, 500, { error: "Something went wrong on the server." });
      }
    }
  });
}

// Starts listening and logs which optional services still need setup.
function startServer() {
  createServer().listen(PORT, () => {
    console.log(`MovieRecommendations is running at http://localhost:${PORT}`);

    if (!GEMINI_API_KEY) {
      console.log("Add GEMINI_API_KEY to .env before chatting with Gemini.");
    }

    if (!isTmdbConfigured()) {
      console.log("Add TMDB_API_KEY to .env before using movie search.");
    }

    if (!isDatabaseConfigured()) {
      console.log("Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN to enable accounts.");
    } else {
      ensureDatabaseReady()
        .then(() => console.log("Account database is ready."))
        .catch((error) => {
          console.error("Could not initialize the account database.");
          console.error(error);
        });
    }

    if (isDatabaseConfigured() && !SESSION_SECRET) {
      console.log("Add SESSION_SECRET before using login sessions.");
    }

    if (
      (GOOGLE_CLIENT_ID || GOOGLE_CLIENT_SECRET || GOOGLE_REDIRECT_URI) &&
      !isGoogleConfigured()
    ) {
      console.log(
        `Google sign-in is off. It needs accounts, all three GOOGLE_ values, and a redirect URI ending in ${CALLBACK_PATH}.`
      );
    }
  });
}

// Parses the request path against a fixed base so a bad Host header cannot break routing.
function parseRequestUrl(req) {
  try {
    return new URL(`http://localhost${req.url.startsWith("/") ? "" : "/"}${req.url}`);
  } catch (error) {
    throw new HttpError(400, "That address is not valid.");
  }
}

// Tells the browser which optional features and contact details this site has.
function handleSiteConfig(res) {
  sendJson(res, 200, {
    contactEmail: CONTACT_EMAIL,
    googleEnabled: isGoogleConfigured(),
    inviteRequired: Boolean(AUTH_INVITE_CODE),
    authConfigured: isAuthConfigured()
  });
}

// Handles free-form chat by combining recent messages, selected picks, and saved taste data into one Gemini request.
async function handleChat(limits, req, res) {
  if (!GEMINI_API_KEY) {
    sendJson(res, 500, {
      error: "Missing GEMINI_API_KEY. Add it to a .env file in the project root."
    });
    return;
  }

  const body = await readJsonBody(req);
  const messages = sanitizeMessages(body.messages);
  const favoriteMovies = sanitizeFavoriteMovies(body.favoriteMovies);
  const currentUser = await getOptionalCurrentUser(req);
  const tasteProfile = currentUser
    ? await getTasteProfile(currentUser.id, TASTE_PROMPT_LIMIT)
    : createEmptyTasteProfile();

  if (!messages.length) {
    sendJson(res, 400, { error: "Send at least one message." });
    return;
  }

  limits.useChat(req, currentUser);
  const systemPrompt = buildChatSystemPrompt(favoriteMovies, tasteProfile);

  const geminiResponse = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      GEMINI_MODEL
    )}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: messages.map((message) => ({
          role: message.role,
          parts: [{ text: message.text }]
        })),
        generationConfig: {
          temperature: 0.85,
          maxOutputTokens: 1200
        }
      })
    }
  );

  const data = await geminiResponse.json().catch(() => ({}));

  if (!geminiResponse.ok) {
    const detail =
      data.error?.message ||
      `Gemini returned ${geminiResponse.status} ${geminiResponse.statusText}`;
    console.error("Gemini chat failed:", detail);
    throw new HttpError(
      geminiResponse.status === 429 ? 503 : 502,
      "Chat is unavailable right now. Try again in a few minutes."
    );
  }

  const reply = extractGeminiText(data) || "I could not generate a recommendation. Try again?";

  sendJson(res, 200, { reply });
}

// Recommends movies from the selected picks with the site's own engine.
async function handlePickRecommendations(recommender, req, res) {
  const body = await readJsonBody(req);
  const picks = sanitizeFavoriteMovieDetails(body.favoriteMovies);

  if (!picks.length) {
    throw new HttpError(400, "Add at least one movie pick first.");
  }

  const { results } = await runEngine(req, body, (options) =>
    recommender.recommendFromPicks({ picks, ...options })
  );

  sendJson(res, 200, {
    query: picks.map(formatFavoriteMovieLabel).join(", "),
    matchType: "picks",
    matchName: "your picks",
    source: "engine",
    results
  });
}

// Finds movies similar to one seed movie.
async function handleMoreLike(recommender, req, res) {
  const body = await readJsonBody(req);
  const movieId = parseMovieId(body.movieId);

  if (!movieId) {
    throw new HttpError(400, "Send a valid movie id.");
  }

  const { results, seed } = await runEngine(req, body, (options) =>
    recommender.moreLikeThis({ movieId, ...options })
  );

  sendJson(res, 200, {
    matchType: "similar",
    matchName: seed?.title || "this movie",
    source: "engine",
    results
  });
}

// Picks one movie for tonight.
async function handleSurprise(recommender, req, res) {
  const body = await readJsonBody(req);
  const { results } = await runEngine(req, body, (options) => recommender.surprise(options));

  sendJson(res, 200, {
    matchType: "surprise",
    matchName: "tonight",
    source: "engine",
    results
  });
}

// Runs one engine call with the visitor's filters, saved taste, and exclusions.
async function runEngine(req, input, callEngine) {
  if (!isTmdbConfigured()) {
    throw new HttpError(500, "Missing TMDB_API_KEY. Add it to a .env file in the project root.");
  }

  const user = await getOptionalCurrentUser(req);
  const { taste, savedIds } = await getEngineTaste(user);
  const requestedIds = (Array.isArray(input.excludeIds) ? input.excludeIds : [])
    .slice(-EXCLUDE_IDS_LIMIT)
    .map(parseMovieId)
    .filter(Boolean);

  try {
    return await callEngine({
      taste,
      filters: sanitizeFilters(input.filters),
      excludeIds: [...new Set([...requestedIds, ...savedIds])]
    });
  } catch (error) {
    if (error.status === 404) {
      throw new HttpError(404, "That movie could not be found.");
    }

    console.error(error);
    throw new HttpError(502, "Movie recommendations are unavailable right now.");
  }
}

// Loads recent taste signals, plus every hidden or already judged movie id however old it is.
async function getEngineTaste(user) {
  if (!user) {
    return { taste: null, savedIds: [] };
  }

  const [profile, saved] = await Promise.all([
    getTasteProfile(user.id, TASTE_ENGINE_LIMIT),
    getDbClient().execute({
      sql: [
        "SELECT tmdb_id FROM hidden_movies WHERE user_id = ?",
        "UNION SELECT tmdb_id FROM movie_feedback",
        "WHERE user_id = ? AND status IN ('liked', 'disliked', 'watched')"
      ].join(" "),
      args: [user.id, user.id]
    })
  ]);
  const pickSignals = (movies) =>
    movies.map(({ tmdbId, title, year, rating }) => ({ tmdbId, title, year, rating }));

  return {
    taste: {
      liked: pickSignals(profile.liked),
      disliked: pickSignals(profile.disliked),
      watched: pickSignals(profile.watched.filter((movie) => movie.status === "watched")),
      wantToWatch: pickSignals(profile.wantToWatch)
    },
    savedIds: saved.rows.map((row) => parseMovieId(row.tmdb_id)).filter(Boolean)
  };
}

// Searches TMDB by title and returns compact movie cards for the picker UI.
async function handleMovieSearch(url, res) {
  if (!isTmdbConfigured()) {
    sendJson(res, 500, {
      error:
        "Missing TMDB_API_KEY. Add it to a .env file in the project root."
    });
    return;
  }

  const query = String(url.searchParams.get("query") || "")
    .trim()
    .slice(0, 120);

  if (query.length < 2) {
    sendJson(res, 400, { error: "Search with at least two characters." });
    return;
  }

  const tmdbUrl = new URL("https://api.themoviedb.org/3/search/movie");
  tmdbUrl.searchParams.set("query", query);
  tmdbUrl.searchParams.set("include_adult", "false");
  tmdbUrl.searchParams.set("language", "en-US");
  tmdbUrl.searchParams.set("page", "1");

  let tmdbResponse;

  try {
    tmdbResponse = await fetch(tmdbUrl, getTmdbRequestOptions(tmdbUrl));
  } catch (error) {
    sendJson(res, 502, { error: "TMDB search is unavailable right now." });
    return;
  }

  const data = await tmdbResponse.json().catch(() => ({}));

  if (!tmdbResponse.ok) {
    const detail =
      data.status_message ||
      data.error?.message ||
      `TMDB returned ${tmdbResponse.status} ${tmdbResponse.statusText}`;
    sendJson(res, tmdbResponse.status, { error: detail });
    return;
  }

  const results = Array.isArray(data.results)
    ? data.results
        .slice(0, 8)
        .map((movie) => ({
          id: movie.id,
          title: movie.title || movie.original_title || "Untitled",
          year: movie.release_date ? movie.release_date.slice(0, 4) : "",
          overview: movie.overview || "",
          posterPath: movie.poster_path || "",
          posterUrl: movie.poster_path
            ? `https://image.tmdb.org/t/p/w342${movie.poster_path}`
            : "",
          tmdbUrl: movie.id
            ? `https://www.themoviedb.org/movie/${movie.id}`
            : "",
          voteAverage: Number(movie.vote_average || 0)
        }))
        .filter((movie) => movie.id && movie.title)
    : [];

  sendJson(res, 200, { results });
}

// Resolves a genre or actor query and ranks the matching movies with the engine.
async function handleRelatedMovies(recommender, url, req, res) {
  if (!isTmdbConfigured()) {
    throw new HttpError(500, "Missing TMDB_API_KEY. Add it to a .env file in the project root.");
  }

  const query = String(url.searchParams.get("query") || "")
    .trim()
    .slice(0, 120);

  if (query.length < 2) {
    throw new HttpError(400, "Search with at least two characters.");
  }

  const genreMatch = findGenreMatch(query);
  let actor = null;

  if (!genreMatch) {
    try {
      actor = await findActor(query);
    } catch (error) {
      console.error(error);
      throw new HttpError(502, "TMDB search is unavailable right now.");
    }

    if (!actor) {
      sendJson(res, 200, { query, matchType: "none", matchName: query, results: [] });
      return;
    }
  }

  const readList = (name) =>
    String(url.searchParams.get(name) || "")
      .split(",")
      .map(Number)
      .filter((value) => value > 0);
  const input = {
    filters: {
      runtimeMax: Number(url.searchParams.get("runtimeMax")) || null,
      decade: Number(url.searchParams.get("decade")) || null,
      providers: readList("providers")
    },
    excludeIds: readList("excludeIds")
  };
  const { results } = await runEngine(req, input, (options) =>
    recommender.rankDiscovery({
      genreIds: genreMatch ? genreMatch.ids : [],
      castId: actor ? actor.id : null,
      ...options
    })
  );

  sendJson(res, 200, {
    query,
    matchType: genreMatch ? "genre" : "actor",
    matchName: genreMatch ? genreMatch.name : actor.name,
    source: "engine",
    results
  });
}

// Builds the animated poster wall from TMDB discovery results or the local fallback set.
async function handlePosterWall(res) {
  if (!isTmdbConfigured()) {
    sendJson(res, 200, { posters: FALLBACK_POSTER_WALL });
    return;
  }

  try {
    const posters = await discoverPosterWallMovies();
    sendJson(res, 200, {
      posters: posters.length ? posters : FALLBACK_POSTER_WALL
    });
  } catch (error) {
    sendJson(res, 200, { posters: FALLBACK_POSTER_WALL });
  }
}

// Looks up US watch-provider names for a TMDB movie so detail cards can show streaming, rental, and purchase options.
async function handleMovieProviders(url, res) {
  if (!isTmdbConfigured()) {
    sendJson(res, 500, {
      error: "Missing TMDB_API_KEY. Add it to a .env file in the project root."
    });
    return;
  }

  const movieId = String(url.searchParams.get("movieId") || "").trim();
  if (!movieId) {
    sendJson(res, 400, { error: "Missing movieId parameter." });
    return;
  }

  try {
    const tmdbUrl = new URL(
      `https://api.themoviedb.org/3/movie/${encodeURIComponent(
        movieId
      )}/watch/providers`
    );

    const data = await fetchTmdbJson(tmdbUrl);
    const results = data.results || {};
    const country = "US";
    const countryData = results[country] || {};

    const streamingProviders = [
      ...(Array.isArray(countryData.flatrate) ? countryData.flatrate : []),
      ...(Array.isArray(countryData.free) ? countryData.free : []),
      ...(Array.isArray(countryData.ads) ? countryData.ads : [])
    ]
      .map((provider) => provider.provider_name)
      .filter(Boolean);

    const rentProviders = (Array.isArray(countryData.rent) ? countryData.rent : [])
      .map((provider) => provider.provider_name)
      .filter(Boolean);

    const buyProviders = (Array.isArray(countryData.buy) ? countryData.buy : [])
      .map((provider) => provider.provider_name)
      .filter(Boolean);

    const uniqueNames = (names) => [...new Set(names)];

    sendJson(res, 200, {
      country,
      streaming: uniqueNames(streamingProviders),
      rent: uniqueNames(rentProviders),
      buy: uniqueNames(buyProviders)
    });
  } catch (error) {
    console.error(error);
    sendJson(res, 502, { error: "TMDB provider lookup failed." });
  }
}

// Finds an official TMDB trailer and, when configured, a YouTube video essay for a movie detail view.
async function handleMovieMedia(limits, url, req, res) {
  const movieId = String(url.searchParams.get("movieId") || "").trim();
  const title = String(url.searchParams.get("title") || "").trim().slice(0, 120);
  const yearMatch = String(url.searchParams.get("year") || "").match(/\d{4}/);
  const year = yearMatch ? yearMatch[0] : "";

  if (!movieId && !title) {
    sendJson(res, 400, { error: "Send a movie id or title for media lookup." });
    return;
  }

  const cacheKey = `${movieId}:${normalizeSearchTerm(title)}:${year}`;
  const cached = movieMediaCache.get(cacheKey);

  if (cached && Date.now() - cached.savedAt < MOVIE_MEDIA_CACHE_DURATION_MS) {
    sendJson(res, 200, cached.data);
    return;
  }

  // Cached answers are free, so only real lookups count.
  limits.useAllowance("media", req);

  const essaySearchUrl = createYouTubeEssaySearchUrl(title, year);
  const curatedMedia = CURATED_MOVIE_MEDIA.get(movieId);
  const [trailerResult, essayResult] = await Promise.allSettled([
    curatedMedia?.trailer
      ? Promise.resolve(curatedMedia.trailer)
      : movieId && isTmdbConfigured()
      ? findTmdbTrailer(movieId)
      : Promise.resolve(null),
    curatedMedia?.essay
      ? Promise.resolve(curatedMedia.essay)
      : title && YOUTUBE_API_KEY
      ? findYouTubeVideoEssay(title, year)
      : Promise.resolve(null)
  ]);

  if (trailerResult.status === "rejected") {
    console.error("TMDB trailer lookup failed:", trailerResult.reason);
  }

  if (essayResult.status === "rejected") {
    console.error("YouTube essay lookup failed:", essayResult.reason);
  }

  const data = {
    trailer: trailerResult.status === "fulfilled" ? trailerResult.value : null,
    essay: essayResult.status === "fulfilled" ? essayResult.value : null,
    essaySearchUrl,
    essayLookupEnabled: Boolean(YOUTUBE_API_KEY || curatedMedia?.essay)
  };

  movieMediaCache.set(cacheKey, { savedAt: Date.now(), data });
  if (movieMediaCache.size > 250) {
    movieMediaCache.delete(movieMediaCache.keys().next().value);
  }

  sendJson(res, 200, data);
}

// Chooses the best English-language YouTube trailer or teaser returned by TMDB.
async function findTmdbTrailer(movieId) {
  const tmdbUrl = new URL(
    `https://api.themoviedb.org/3/movie/${encodeURIComponent(movieId)}/videos`
  );
  const data = await fetchTmdbJson(tmdbUrl);
  const videos = (Array.isArray(data.results) ? data.results : [])
    .filter(
      (video) =>
        video.site === "YouTube" &&
        ["Trailer", "Teaser"].includes(video.type) &&
        /^[a-zA-Z0-9_-]{6,20}$/.test(String(video.key || ""))
    )
    .sort((first, second) => scoreTmdbTrailer(second) - scoreTmdbTrailer(first));

  const trailer = videos[0];
  if (!trailer) {
    return null;
  }

  return {
    id: trailer.key,
    title: trailer.name || "Official trailer",
    url: `https://www.youtube.com/watch?v=${trailer.key}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${trailer.key}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${trailer.key}/hqdefault.jpg`
  };
}

function scoreTmdbTrailer(video) {
  let score = video.type === "Trailer" ? 100 : 40;
  score += video.official ? 30 : 0;
  score += video.iso_639_1 === "en" ? 15 : 0;
  score += /official/i.test(video.name || "") ? 8 : 0;
  return score;
}

// Uses YouTube's supported search API to select a relevant essay-style result.
async function findYouTubeVideoEssay(title, year) {
  const candidates = new Map();

  for (const query of createYouTubeEssayQueries(title, year)) {
    const items = await searchYouTubeEssayVideos(query);

    for (const item of items) {
      const videoId = String(item.id?.videoId || "");

      if (YOUTUBE_VIDEO_ID_PATTERN.test(videoId) && !candidates.has(videoId)) {
        candidates.set(videoId, item);
      }
    }

    const bestEssay = selectBestYouTubeEssay([...candidates.values()], title, year);
    if (bestEssay && bestEssay.score >= YOUTUBE_ESSAY_GOOD_SCORE) {
      return formatYouTubeEssay(bestEssay.item, title);
    }
  }

  const bestEssay = selectBestYouTubeEssay([...candidates.values()], title, year);
  if (!bestEssay || bestEssay.score < YOUTUBE_ESSAY_MIN_SCORE) {
    return null;
  }

  return formatYouTubeEssay(bestEssay.item, title);
}

function createYouTubeEssayQueries(title, year) {
  const cleanTitle = String(title || "").trim().replace(/\s+/g, " ");
  const baseTitle = getReliableBaseMovieTitle(cleanTitle);
  const quotedTitle = quoteYouTubeQuery(cleanTitle);
  const queries = [
    `${quotedTitle} film video essay analysis`,
    `${quotedTitle} movie analysis explained`,
    year ? `${quotedTitle} ${year} film analysis` : "",
    baseTitle && baseTitle !== cleanTitle
      ? `${quoteYouTubeQuery(baseTitle)} ${year || ""} film video essay analysis`
      : "",
    `${cleanTitle} film video essay analysis`
  ];

  return [...new Set(queries.map((query) => query.trim()).filter(Boolean))];
}

async function searchYouTubeEssayVideos(query) {
  const youtubeUrl = new URL("https://www.googleapis.com/youtube/v3/search");
  youtubeUrl.searchParams.set("part", "snippet");
  youtubeUrl.searchParams.set("type", "video");
  youtubeUrl.searchParams.set("maxResults", String(YOUTUBE_ESSAY_SEARCH_MAX_RESULTS));
  youtubeUrl.searchParams.set("videoEmbeddable", "true");
  youtubeUrl.searchParams.set("safeSearch", "moderate");
  youtubeUrl.searchParams.set("relevanceLanguage", "en");
  youtubeUrl.searchParams.set("order", "relevance");
  youtubeUrl.searchParams.set("q", query);
  youtubeUrl.searchParams.set("key", YOUTUBE_API_KEY);

  const response = await fetch(youtubeUrl);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error?.message ||
        `YouTube returned ${response.status} ${response.statusText}`
    );
  }

  return Array.isArray(data.items) ? data.items : [];
}

function selectBestYouTubeEssay(items, title, year) {
  const scoredItems = items
    .map((item) => ({
      item,
      score: scoreYouTubeEssay(item, title, year)
    }))
    .filter((candidate) => candidate.score > 0)
    .sort((first, second) => second.score - first.score);

  return scoredItems[0] || null;
}

function formatYouTubeEssay(essay, title) {
  const videoId = String(essay.id?.videoId || "");
  if (!YOUTUBE_VIDEO_ID_PATTERN.test(videoId)) {
    return null;
  }

  return {
    id: videoId,
    title: decodeHtmlEntities(essay.snippet?.title || `${title} video essay`),
    channelTitle: decodeHtmlEntities(essay.snippet?.channelTitle || "YouTube"),
    url: `https://www.youtube.com/watch?v=${videoId}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    thumbnailUrl:
      essay.snippet?.thumbnails?.high?.url ||
      essay.snippet?.thumbnails?.medium?.url ||
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
  };
}

function scoreYouTubeEssay(item, movieTitle, year) {
  const resultTitle = decodeHtmlEntities(item.snippet?.title || "");
  const resultDescription = decodeHtmlEntities(item.snippet?.description || "");
  const channelTitle = decodeHtmlEntities(item.snippet?.channelTitle || "");
  const resultText = `${resultTitle} ${resultDescription}`;
  const titleMatchScore = scoreYouTubeTitleMatch(resultTitle, resultText, movieTitle);

  if (!titleMatchScore || isRejectedYouTubeEssayCandidate(resultTitle)) {
    return 0;
  }

  let score = 0;
  score += titleMatchScore;
  score += /video essay/i.test(resultTitle) ? 55 : 0;
  score += /video essay/i.test(resultDescription) ? 20 : 0;
  score += /\b(analysis|analyzing|essay|cinema|film|meaning|theme|themes|masterpiece|exploring|explained|retrospective|breakdown|deep dive|cinematography|screenplay|symbolism|philosophy|aesthetic|visuals)\b/i.test(
    resultText
  )
    ? 28
    : 0;
  score += /\b(why|how)\b/i.test(resultTitle) ? 10 : 0;
  score += /\b(movie|film|cinema|director|screenplay|cinematography)\b/i.test(resultText)
    ? 12
    : 0;
  score += year && resultText.includes(year) ? 8 : 0;
  score += isTrustedVideoEssayChannel(channelTitle) ? 12 : 0;
  score -= /\b(review|recap|ranking|ranked|ending explained)\b/i.test(resultTitle)
    ? 24
    : 0;
  return score;
}

function scoreYouTubeTitleMatch(resultTitle, resultText, movieTitle) {
  const normalizedMovieTitle = normalizeSearchTerm(movieTitle);
  const normalizedBaseTitle = normalizeSearchTerm(getReliableBaseMovieTitle(movieTitle));
  const normalizedResultTitle = normalizeSearchTerm(resultTitle);
  const normalizedResultText = normalizeSearchTerm(resultText);
  const isShortTitle = normalizedMovieTitle.length <= 3;

  if (containsNormalizedPhrase(normalizedResultTitle, normalizedMovieTitle)) {
    return isShortTitle ? 15 : 48;
  }

  if (
    normalizedBaseTitle &&
    normalizedBaseTitle !== normalizedMovieTitle &&
    containsNormalizedPhrase(normalizedResultTitle, normalizedBaseTitle)
  ) {
    return normalizedBaseTitle.length <= 3 ? 12 : 34;
  }

  if (containsNormalizedPhrase(normalizedResultText, normalizedMovieTitle)) {
    return isShortTitle ? 0 : 26;
  }

  if (
    normalizedBaseTitle &&
    normalizedBaseTitle !== normalizedMovieTitle &&
    containsNormalizedPhrase(normalizedResultText, normalizedBaseTitle)
  ) {
    return normalizedBaseTitle.length <= 3 ? 0 : 18;
  }

  return 0;
}

function isRejectedYouTubeEssayCandidate(resultTitle) {
  const title = String(resultTitle || "");
  if (/\b(trailer|teaser|reaction|watch ?along|full movie|soundtrack|music video)\b/i.test(title)) {
    return true;
  }

  return (
    /\b(clip|scene|interview|behind the scenes|bts)\b/i.test(title) &&
    !/\b(video essay|analysis|essay|explained|breakdown)\b/i.test(title)
  );
}

function isTrustedVideoEssayChannel(channelTitle) {
  return /\b(every frame a painting|lessons from the screenplay|nerdwriter|thomas flight|like stories of old|cinemastix|accented cinema|royal ocean film society|broey deschanel|patrick h willems|just write|wisecrack|studio ?binder|now you see it|the take|fandor|movies with mikey|lindsay ellis|cinema cartography)\b/i.test(
    channelTitle
  );
}

function getBaseMovieTitle(title) {
  return String(title || "")
    .replace(/\s*\([^)]*\)\s*$/g, "")
    .split(":")[0]
    .trim();
}

function getReliableBaseMovieTitle(title) {
  const normalizedTitle = normalizeSearchTerm(title);
  const baseTitle = getBaseMovieTitle(title);
  const normalizedBaseTitle = normalizeSearchTerm(baseTitle);
  const baseTokens = normalizedBaseTitle.split(" ").filter(Boolean);

  if (!normalizedBaseTitle || normalizedBaseTitle === normalizedTitle) {
    return "";
  }

  return baseTokens.length >= 2 ? baseTitle : "";
}

function quoteYouTubeQuery(value) {
  return `"${String(value || "").replace(/"/g, "").trim()}"`;
}

function createYouTubeEssaySearchUrl(title, year) {
  const query = [title, year, "film video essay analysis"].filter(Boolean).join(" ");
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

// YouTube snippet text encodes a small set of HTML entities even though it is rendered as plain text.
function decodeHtmlEntities(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

// Reports whether account auth is configured and which user, if any, owns the current session.
async function handleAuthMe(req, res) {
  if (!isAuthConfigured()) {
    sendJson(res, 200, { authConfigured: false, user: null });
    return;
  }

  const user = await getOptionalCurrentUser(req);
  sendJson(res, 200, { authConfigured: true, user: serializeUser(user) });
}

// Creates a new account, stores a hashed password and recovery codes, and opens a login session.
async function handleAuthRegister(limits, req, res) {
  if (!(await ensureAuthReady(res))) {
    return;
  }

  const body = await readJsonBody(req);
  const authInput = sanitizeAuthInput(body);

  if (!authInput.username) {
    sendJson(res, 400, {
      error: "Choose a username with 3-32 letters, numbers, underscores, or dashes."
    });
    return;
  }

  if (!authInput.password) {
    sendJson(res, 400, { error: PASSWORD_RULE });
    return;
  }

  limits.useAllowance("register", req);
  const inviteCode = String(body.inviteCode || body.invite_code || "");

  if (AUTH_INVITE_CODE && inviteCode !== AUTH_INVITE_CODE) {
    sendJson(res, 403, { error: "That invite code is not valid." });
    return;
  }

  const db = getDbClient();
  const existingUser = await db.execute({
    sql: "SELECT id FROM users WHERE username = ? COLLATE NOCASE LIMIT 1",
    args: [authInput.username]
  });

  if (existingUser.rows.length) {
    sendJson(res, 409, { error: "That username is already taken." });
    return;
  }

  const passwordHash = await hashPassword(authInput.password);
  const recoveryCodes = createRecoveryCodes();

  try {
    const [result] = await db.batch(
      [
        {
          sql: "INSERT INTO users (username, display_name, password_hash) VALUES (?, ?, ?)",
          args: [authInput.username, authInput.displayName, passwordHash]
        },
        ...recoveryCodes.map((code) => ({
          sql: "INSERT INTO recovery_codes (user_id, code_hash) SELECT id, ? FROM users WHERE username = ?",
          args: [hashRecoveryCode(code, SESSION_SECRET), authInput.username]
        }))
      ],
      "write"
    );
    const userId = Number(result.lastInsertRowid);
    const user = await getUserById(userId);
    const token = await createSession(userId);

    setSessionCookie(req, res, token);
    sendJson(res, 201, { user: serializeUser(user), recoveryCodes });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      sendJson(res, 409, { error: "That username is already taken." });
      return;
    }

    throw error;
  }
}

// Verifies submitted credentials and replaces any old session with a fresh authenticated session.
async function handleAuthLogin(limits, req, res) {
  if (!(await ensureAuthReady(res))) {
    return;
  }

  const body = await readJsonBody(req);
  const username = String(body.username || "").trim();
  const password = String(body.password || "");

  if (!username || !password) {
    sendJson(res, 400, { error: "Enter your username and password." });
    return;
  }

  const succeed = limits.startLogin(req, username);

  const db = getDbClient();
  const result = await db.execute({
    sql: `SELECT ${USER_COLUMNS} FROM users WHERE username = ? COLLATE NOCASE LIMIT 1`,
    args: [username]
  });
  const row = result.rows[0];

  const isCorrect = await verifyPassword(password, row?.password_hash);
  // No token means the password changed or the account went away during the check.
  const token = isCorrect ? await createSession(row.id, row.password_hash) : "";

  if (!token) {
    sendJson(res, 401, { error: "Username or password is incorrect." });
    return;
  }

  succeed();
  setSessionCookie(req, res, token);
  sendJson(res, 200, { user: serializeUser(formatUserRow(row)) });
}

// Deletes the current session token and clears the browser cookie.
async function handleAuthLogout(req, res) {
  if (isAuthConfigured()) {
    const token = getCookie(req, SESSION_COOKIE_NAME);

    if (token) {
      await ensureDatabaseReady();
      await getDbClient().execute({
        sql: "DELETE FROM sessions WHERE id = ?",
        args: [getSessionId(req)]
      });
    }
  }

  clearSessionCookie(req, res);
  sendJson(res, 200, { ok: true });
}

// Returns the signed-in user's saved taste profile for the profile modal and recommendation prompts.
async function handleProfile(req, res) {
  const user = await requireCurrentUser(req, res);

  if (!user) {
    return;
  }

  const tasteProfile = await getTasteProfile(user.id, 100);
  sendJson(res, 200, {
    user: serializeUser(user),
    tasteProfile
  });
}

// Reads saved movie feedback for the current user, optionally filtered by a comma list of statuses.
async function handleGetMovieFeedback(url, req, res) {
  const user = await requireCurrentUser(req, res);

  if (!user) {
    return;
  }

  const statuses = String(url.searchParams.get("status") || "")
    .split(",")
    .map(normalizeFeedbackStatus)
    .filter(Boolean);
  const limit = clampNumber(Number(url.searchParams.get("limit") || 100), 1, 200);
  const db = getDbClient();
  const args = [user.id];
  let sql = "SELECT * FROM movie_feedback WHERE user_id = ?";

  if (statuses.length) {
    sql += ` AND status IN (${statuses.map(() => "?").join(", ")})`;
    args.push(...statuses);
  }

  sql += " ORDER BY updated_at DESC LIMIT ?";
  args.push(limit);

  const result = await db.execute({ sql, args });
  sendJson(res, 200, {
    feedback: result.rows.map(formatFeedbackRow)
  });
}

// Upserts a movie feedback record so watchlist and taste actions stay idempotent.
async function handleSaveMovieFeedback(req, res) {
  const user = await requireCurrentUser(req, res);

  if (!user) {
    return;
  }

  const body = await readJsonBody(req);
  const feedback = sanitizeMovieFeedback(body);

  if (!feedback.title) {
    sendJson(res, 400, { error: "Send a movie title to save feedback." });
    return;
  }

  if (!feedback.status) {
    sendJson(res, 400, {
      error: "Use one of these statuses: liked, disliked, watched, want_to_watch."
    });
    return;
  }

  if (Number.isNaN(feedback.rating)) {
    sendJson(res, 400, { error: "Use a whole number from 1 to 5 for the rating." });
    return;
  }

  const db = getDbClient();
  const existingFeedback = await findExistingFeedback(user.id, feedback);

  if (existingFeedback) {
    await db.execute({
      sql: [
        "UPDATE movie_feedback",
        "SET tmdb_id = COALESCE(?, tmdb_id), title = ?, normalized_title = ?, year = ?,",
        "poster_url = COALESCE(NULLIF(?, ''), poster_url),",
        "tmdb_url = COALESCE(NULLIF(?, ''), tmdb_url), status = ?, source = ?, note = ?,",
        "rating = CASE WHEN ? THEN ? ELSE rating END,",
        "updated_at = CURRENT_TIMESTAMP",
        "WHERE id = ? AND user_id = ?"
      ].join(" "),
      args: [
        feedback.tmdbId,
        feedback.title,
        feedback.normalizedTitle,
        feedback.year,
        feedback.posterUrl,
        feedback.tmdbUrl,
        feedback.status,
        feedback.source,
        feedback.note,
        feedback.rating === undefined ? 0 : 1,
        feedback.rating ?? null,
        existingFeedback.id,
        user.id
      ]
    });

    const savedFeedback = await getFeedbackById(user.id, existingFeedback.id);
    sendJson(res, 200, { feedback: savedFeedback });
    return;
  }

  const result = await db.execute({
    sql: [
      "INSERT INTO movie_feedback",
      "(user_id, tmdb_id, title, normalized_title, year, poster_url, tmdb_url, status, source, note, rating)",
      "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ].join(" "),
    args: [
      user.id,
      feedback.tmdbId,
      feedback.title,
      feedback.normalizedTitle,
      feedback.year,
      feedback.posterUrl,
      feedback.tmdbUrl,
      feedback.status,
      feedback.source,
      feedback.note,
      feedback.rating ?? null
    ]
  });
  const savedFeedback = await getFeedbackById(user.id, Number(result.lastInsertRowid));

  sendJson(res, 201, { feedback: savedFeedback });
}

// Deletes one saved feedback record by id, TMDB id, or title/year fallback.
async function handleDeleteMovieFeedback(url, req, res) {
  const user = await requireCurrentUser(req, res);

  if (!user) {
    return;
  }

  const id = Number(url.searchParams.get("id") || 0);
  const tmdbId = sanitizeTmdbId(url.searchParams.get("tmdbId"));
  const title = String(url.searchParams.get("title") || "").trim();
  const yearMatch = String(url.searchParams.get("year") || "").match(/\d{4}/);
  const year = yearMatch ? yearMatch[0] : "";
  const db = getDbClient();
  let result;

  if (Number.isFinite(id) && id > 0) {
    result = await db.execute({
      sql: "DELETE FROM movie_feedback WHERE id = ? AND user_id = ?",
      args: [id, user.id]
    });
  } else if (tmdbId) {
    result = await db.execute({
      sql: "DELETE FROM movie_feedback WHERE tmdb_id = ? AND user_id = ?",
      args: [tmdbId, user.id]
    });
  } else if (title) {
    result = await db.execute({
      sql:
        "DELETE FROM movie_feedback WHERE normalized_title = ? AND year = ? AND user_id = ?",
      args: [normalizeSearchTerm(title), year, user.id]
    });
  } else {
    sendJson(res, 400, { error: "Send a feedback id, tmdbId, or title to delete." });
    return;
  }

  sendJson(res, 200, {
    ok: true,
    deleted: Number(result.rowsAffected || 0)
  });
}

// Samples popular TMDB pages to gather enough poster art for the moving background.
async function discoverPosterWallMovies() {
  const firstPage = await fetchTmdbJson(createDiscoverUrl({ page: 1 }));
  const pageCount = Math.min(Number(firstPage.total_pages || 1), 20);
  const pages = getRandomPages(pageCount, POSTER_WALL_PAGE_SAMPLE_COUNT, [1]);
  const pageResults = [
    firstPage,
    ...(await Promise.all(
      pages.map((page) => fetchTmdbJson(createDiscoverUrl({ page })))
    ))
  ];

  return uniqueMovies(
    pageResults.flatMap((page) => (Array.isArray(page.results) ? page.results : []))
  )
    .filter(isUsableEnglishMovie)
    .sort(() => Math.random() - 0.5)
    .slice(0, POSTER_WALL_LIMIT)
    .map(formatPosterMovie);
}

// Finds the first matching TMDB person record for an actor search query.
async function findActor(query) {
  const tmdbUrl = new URL("https://api.themoviedb.org/3/search/person");
  tmdbUrl.searchParams.set("query", query);
  tmdbUrl.searchParams.set("include_adult", "false");
  tmdbUrl.searchParams.set("language", "en-US");
  tmdbUrl.searchParams.set("page", "1");

  const data = await fetchTmdbJson(tmdbUrl);
  const people = Array.isArray(data.results) ? data.results : [];

  return (
    people.find((person) => person.known_for_department === "Acting") ||
    people.find((person) =>
      Array.isArray(person.known_for)
        ? person.known_for.some((item) => item.media_type === "movie")
        : false
    ) ||
    null
  );
}

// Creates a TMDB discover URL for poster wall pages with shared defaults for language, region, and sorting.
function createDiscoverUrl({ page }) {
  const tmdbUrl = new URL("https://api.themoviedb.org/3/discover/movie");
  tmdbUrl.searchParams.set("include_adult", "false");
  tmdbUrl.searchParams.set("include_video", "false");
  tmdbUrl.searchParams.set("language", "en-US");
  tmdbUrl.searchParams.set("with_original_language", "en");
  tmdbUrl.searchParams.set("page", String(page));
  tmdbUrl.searchParams.set("sort_by", "popularity.desc");
  tmdbUrl.searchParams.set("vote_count.gte", "200");
  tmdbUrl.searchParams.set("vote_average.gte", "5.5");
  tmdbUrl.searchParams.set("certification_country", "US");
  tmdbUrl.searchParams.set("certification.gte", "G");
  tmdbUrl.searchParams.set("certification.lte", "R");
  tmdbUrl.searchParams.set(
    "primary_release_date.lte",
    new Date().toISOString().slice(0, 10)
  );
  tmdbUrl.searchParams.set("with_genres", "18|53|9648|80|878|10749|35|28|12");
  return tmdbUrl;
}

// Fetches TMDB JSON with the configured auth strategy and turns API errors into exceptions with a status.
async function fetchTmdbJson(tmdbUrl) {
  const tmdbResponse = await fetch(tmdbUrl, {
    ...getTmdbRequestOptions(tmdbUrl),
    signal: AbortSignal.timeout(TMDB_REQUEST_TIMEOUT_MS)
  });
  const data = await tmdbResponse.json().catch(() => ({}));

  if (!tmdbResponse.ok) {
    const detail =
      data.status_message ||
      data.error?.message ||
      `TMDB returned ${tmdbResponse.status} ${tmdbResponse.statusText}`;
    throw Object.assign(new Error(detail), { status: tmdbResponse.status });
  }

  return data;
}

// Checks for a database URL and its token; local file databases need no token.
function isDatabaseConfigured() {
  return Boolean(
    TURSO_DATABASE_URL && (TURSO_AUTH_TOKEN || TURSO_DATABASE_URL.startsWith("file:"))
  );
}

// Checks whether TMDB credentials are present.
function isTmdbConfigured() {
  return Boolean(TMDB_API_KEY || TMDB_ACCESS_TOKEN);
}

// Checks whether Google sign-in has everything it needs, including account storage.
function isGoogleConfigured() {
  return Boolean(
    isAuthConfigured() &&
      GOOGLE_CLIENT_ID &&
      GOOGLE_CLIENT_SECRET &&
      isValidRedirectUri(GOOGLE_REDIRECT_URI)
  );
}

// Checks whether database sessions also have the secret needed for secure token hashing.
function isAuthConfigured() {
  return isDatabaseConfigured() && Boolean(SESSION_SECRET);
}

// Ensures auth dependencies are ready before an account-only endpoint continues.
async function ensureAuthReady(res) {
  if (!isDatabaseConfigured()) {
    sendJson(res, 503, {
      error: "Accounts are not configured. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN."
    });
    return false;
  }

  if (!SESSION_SECRET) {
    sendJson(res, 503, {
      error: "Login sessions are not configured. Add SESSION_SECRET."
    });
    return false;
  }

  await ensureDatabaseReady();
  return true;
}

// Returns the memoized Turso client or creates it from environment configuration.
function getDbClient() {
  if (!isDatabaseConfigured()) {
    throw new Error("Turso database is not configured.");
  }

  if (!dbClient) {
    dbClient = createClient({
      url: TURSO_DATABASE_URL,
      authToken: TURSO_AUTH_TOKEN || undefined
    });
  }

  return dbClient;
}

// Closes the database so tests can remove their temporary files.
function closeDatabase() {
  dbClient?.close();
  dbClient = null;
  databaseReadyPromise = null;
}

// Shares the one-time database initialization promise across concurrent requests.
function ensureDatabaseReady() {
  if (!databaseReadyPromise) {
    databaseReadyPromise = initializeSchema(getDbClient()).catch((error) => {
      databaseReadyPromise = null;
      throw error;
    });
  }

  return databaseReadyPromise;
}

// Requires a valid session user and writes the correct auth error response when missing.
async function requireCurrentUser(req, res) {
  if (!(await ensureAuthReady(res))) {
    return null;
  }

  const user = await getOptionalCurrentUser(req);

  if (!user) {
    sendJson(res, 401, { error: "Log in to use this endpoint." });
    return null;
  }

  return user;
}

// Reads the current user from the session cookie without forcing the request to be authenticated.
async function getOptionalCurrentUser(req) {
  if (!isAuthConfigured()) {
    return null;
  }

  const token = getCookie(req, SESSION_COOKIE_NAME);

  if (!token) {
    return null;
  }

  await ensureDatabaseReady();

  const result = await getDbClient().execute({
    sql: [
      `SELECT ${USER_COLUMNS} FROM sessions`,
      "JOIN users ON users.id = sessions.user_id",
      "WHERE sessions.id = ? AND sessions.expires_at > CURRENT_TIMESTAMP",
      "LIMIT 1"
    ].join(" "),
    args: [createSessionHash(token)]
  });

  return result.rows[0] ? formatUserRow(result.rows[0]) : null;
}

// Looks up one user by primary key and formats it for server-side use.
async function getUserById(userId) {
  const result = await getDbClient().execute({
    sql: `SELECT ${USER_COLUMNS} FROM users WHERE id = ? LIMIT 1`,
    args: [userId]
  });

  return result.rows[0] ? formatUserRow(result.rows[0]) : null;
}

// Converts a database user row into the camelCase shape used by the app.
function formatUserRow(row) {
  return {
    id: Number(row.id),
    username: String(row.username || ""),
    displayName: String(row.display_name || row.displayName || row.username || ""),
    createdAt: String(row.created_at || row.createdAt || ""),
    hasPassword: Boolean(row.password_hash),
    googleLinked: Boolean(row.google_linked),
    recoveryCodesRemaining: Number(row.recovery_codes_remaining || 0)
  };
}

// Strips server-only account fields before sending user data to the browser.
function serializeUser(user) {
  if (!user) {
    return null;
  }

  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    createdAt: user.createdAt,
    hasPassword: user.hasPassword,
    googleLinked: user.googleLinked,
    recoveryCodesRemaining: user.recoveryCodesRemaining
  };
}

// Validates and trims account form input into safe username, display name, and password values.
function sanitizeAuthInput(body) {
  const username = String(body.username || "")
    .trim()
    .toLowerCase();
  const displayName = String(body.displayName || body.display_name || username)
    .trim()
    .slice(0, 40);
  const validUsername = /^[a-z0-9_-]{3,32}$/.test(username) ? username : "";

  return {
    username: validUsername,
    displayName: displayName || validUsername,
    password: sanitizePassword(body.password)
  };
}

// Creates a session while the account, and the checked password if given, still exist. Returns the raw token or "".
async function createSession(userId, passwordHash = null) {
  const token = crypto.randomBytes(32).toString("base64url");

  const [, inserted] = await getDbClient().batch(
    [
      "DELETE FROM sessions WHERE expires_at <= CURRENT_TIMESTAMP",
      {
        sql: [
          "INSERT INTO sessions (id, user_id, expires_at)",
          "SELECT ?, id, datetime('now', '+30 days') FROM users",
          "WHERE id = ? AND password_hash = COALESCE(?, password_hash)"
        ].join(" "),
        args: [createSessionHash(token), userId, passwordHash]
      }
    ],
    "write"
  );

  return Number(inserted.rowsAffected) ? token : "";
}

// Returns the stored id of the session this request's cookie belongs to.
function getSessionId(req) {
  return createSessionHash(getCookie(req, SESSION_COOKIE_NAME));
}

// Hashes session tokens with the app secret before they touch persistent storage.
function createSessionHash(token) {
  return crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(String(token || ""))
    .digest("hex");
}

// Writes the 30-day session cookie.
function setSessionCookie(req, res, token) {
  setCookie(req, res, SESSION_COOKIE_NAME, token, {
    maxAgeSeconds: Math.floor(SESSION_DURATION_MS / 1000)
  });
}

// Expires the session cookie in the browser after logout or account deletion.
function clearSessionCookie(req, res) {
  setCookie(req, res, SESSION_COOKIE_NAME, "", { maxAgeSeconds: 0 });
}

// Loads recent feedback and groups it into liked, disliked, watched, and watchlist buckets.
async function getTasteProfile(userId, limit = TASTE_PROMPT_LIMIT) {
  const result = await getDbClient().execute({
    sql:
      "SELECT * FROM movie_feedback WHERE user_id = ? ORDER BY updated_at DESC LIMIT ?",
    args: [userId, limit]
  });
  const feedback = result.rows.map(formatFeedbackRow);

  return {
    feedback,
    liked: feedback.filter((movie) => movie.status === "liked"),
    disliked: feedback.filter((movie) => movie.status === "disliked"),
    watched: feedback.filter((movie) =>
      ["liked", "disliked", "watched"].includes(movie.status)
    ),
    wantToWatch: feedback.filter((movie) => movie.status === "want_to_watch")
  };
}

// Provides an empty taste profile shape for anonymous requests.
function createEmptyTasteProfile() {
  return {
    feedback: [],
    liked: [],
    disliked: [],
    watched: [],
    wantToWatch: []
  };
}

// Formats a movie feedback database row into the browser-facing shape.
function formatFeedbackRow(row) {
  const tmdbId = Number(row.tmdb_id || row.tmdbId || 0);

  return {
    id: Number(row.id),
    tmdbId: Number.isFinite(tmdbId) && tmdbId > 0 ? tmdbId : null,
    title: String(row.title || ""),
    year: String(row.year || ""),
    posterUrl: String(row.poster_url || row.posterUrl || ""),
    tmdbUrl: String(row.tmdb_url || row.tmdbUrl || ""),
    status: String(row.status || ""),
    source: String(row.source || ""),
    note: String(row.note || ""),
    rating: row.rating ? Number(row.rating) : null,
    createdAt: String(row.created_at || row.createdAt || ""),
    updatedAt: String(row.updated_at || row.updatedAt || "")
  };
}

// Sanitizes movie feedback input before it is inserted or updated in Turso.
function sanitizeMovieFeedback(body) {
  const title = String(body.title || body.movie?.title || "")
    .trim()
    .slice(0, 120);
  const yearMatch = String(body.year || body.movie?.year || "").match(/\d{4}/);
  const year = yearMatch ? yearMatch[0] : "";
  const status = normalizeFeedbackStatus(body.status || body.reaction);
  const source = String(body.source || "manual")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .slice(0, 40);

  return {
    tmdbId: sanitizeTmdbId(body.tmdbId ?? body.tmdb_id ?? body.id ?? body.movie?.id),
    title,
    normalizedTitle: normalizeSearchTerm(title),
    year,
    posterUrl: sanitizeOptionalUrl(body.posterUrl || body.poster_url || ""),
    tmdbUrl: sanitizeOptionalUrl(body.tmdbUrl || body.tmdb_url || ""),
    status,
    source: source || "manual",
    note: String(body.note || "").trim().slice(0, 280),
    rating: sanitizeRating(body.rating)
  };
}

// Keeps undefined (leave the rating alone) and null (clear it) apart, and returns NaN for invalid ratings.
function sanitizeRating(value) {
  if (value === undefined || value === null) {
    return value;
  }

  return Number.isInteger(value) && value >= 1 && value <= 5 ? value : NaN;
}

// Normalizes UI feedback labels into the finite set stored in the database.
function normalizeFeedbackStatus(value) {
  const status = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/-/g, "_");

  if (["success", "watched_liked", "watch_liked"].includes(status)) {
    return "liked";
  }

  if (["watched_disliked", "watch_disliked"].includes(status)) {
    return "disliked";
  }

  return FEEDBACK_STATUS_VALUES.has(status) ? status : "";
}

// Accepts only positive integer TMDB ids and returns them as strings for storage.
function sanitizeTmdbId(value) {
  const tmdbId = Number(value);

  if (!Number.isFinite(tmdbId) || tmdbId <= 0) {
    return null;
  }

  return String(Math.trunc(tmdbId));
}

// Allows only http and https URLs for poster and TMDB link fields.
function sanitizeOptionalUrl(value) {
  const url = String(value || "").trim().slice(0, 500);
  return /^https?:\/\//i.test(url) ? url : "";
}

// Finds an existing feedback row by TMDB id first, then by normalized title and year.
async function findExistingFeedback(userId, feedback) {
  if (feedback.tmdbId) {
    const byTmdbId = await getDbClient().execute({
      sql: "SELECT id FROM movie_feedback WHERE user_id = ? AND tmdb_id = ? LIMIT 1",
      args: [userId, feedback.tmdbId]
    });

    if (byTmdbId.rows[0]) {
      return byTmdbId.rows[0];
    }
  }

  const byTitle = await getDbClient().execute({
    sql: [
      "SELECT id FROM movie_feedback",
      "WHERE user_id = ? AND normalized_title = ? AND year = ?",
      "LIMIT 1"
    ].join(" "),
    args: [userId, feedback.normalizedTitle, feedback.year]
  });

  return byTitle.rows[0] || null;
}

// Loads one feedback record for the current user after a write confirms its id.
async function getFeedbackById(userId, feedbackId) {
  const result = await getDbClient().execute({
    sql: "SELECT * FROM movie_feedback WHERE user_id = ? AND id = ? LIMIT 1",
    args: [userId, feedbackId]
  });

  return result.rows[0] ? formatFeedbackRow(result.rows[0]) : null;
}

// Builds the final Gemini chat prompt from the base instructions, selected picks, and taste history.
function buildChatSystemPrompt(favoriteMovies, tasteProfile) {
  const promptParts = [movieSystemPrompt];
  const tastePrompt = buildTasteProfilePrompt(tasteProfile);

  if (favoriteMovies.length) {
    promptParts.push(
      `The user selected these favorite movies: ${favoriteMovies.join(
        ", "
      )}. Use them as taste signals when they ask for recommendations.`
    );
  }

  if (tastePrompt) {
    promptParts.push(`Saved taste profile: ${tastePrompt}`);
  }

  return promptParts.join(" ");
}

// Converts saved feedback into compact natural-language guidance for Gemini.
function buildTasteProfilePrompt(tasteProfile) {
  if (!tasteProfile?.feedback?.length) {
    return "";
  }

  const watchedOnly = tasteProfile.feedback.filter(
    (movie) => movie.status === "watched"
  );
  const parts = [];

  if (tasteProfile.liked.length) {
    parts.push(`Liked: ${formatProfileMovieList(tasteProfile.liked)}.`);
  }

  if (tasteProfile.disliked.length) {
    parts.push(`Disliked: ${formatProfileMovieList(tasteProfile.disliked)}.`);
  }

  if (watchedOnly.length) {
    parts.push(`Watched: ${formatProfileMovieList(watchedOnly)}.`);
  }

  if (tasteProfile.wantToWatch.length) {
    parts.push(
      `Interested in watching: ${formatProfileMovieList(tasteProfile.wantToWatch)}.`
    );
  }

  if (tasteProfile.watched.length || tasteProfile.disliked.length) {
    parts.push(
      "Avoid recommending disliked or already watched movies unless the user asks for repeats."
    );
  }

  return parts.join(" ");
}

// Joins a limited number of feedback movies into a short prompt-safe list.
function formatProfileMovieList(movies) {
  return movies.slice(0, TASTE_PROMPT_LIMIT).map(formatFeedbackMovieLabel).join(", ");
}

// Formats one saved movie as Title or Title (Year) for prompts and labels.
function formatFeedbackMovieLabel(movie) {
  return movie.year ? `${movie.title} (${movie.year})` : movie.title;
}

// Detects uniqueness errors from Turso without depending on one exact driver message.
function isUniqueConstraintError(error) {
  return /constraint|unique/i.test(String(error?.message || error));
}

// Matches a free-text query against aliases and official TMDB genre names.
function findGenreMatch(query) {
  const normalizedQuery = normalizeSearchTerm(query);

  if (!normalizedQuery) {
    return null;
  }

  for (const [alias, match] of GENRE_ALIASES) {
    const normalizedAlias = normalizeSearchTerm(alias);

    if (
      normalizedQuery === normalizedAlias ||
      containsNormalizedPhrase(normalizedQuery, normalizedAlias)
    ) {
      return match;
    }
  }

  const matchingGenres = TMDB_MOVIE_GENRES.filter((genre) => {
    const normalizedGenre = normalizeSearchTerm(genre.name);
    return (
      normalizedQuery === normalizedGenre ||
      containsNormalizedPhrase(normalizedQuery, normalizedGenre)
    );
  });

  if (!matchingGenres.length) {
    return null;
  }

  return {
    name: matchingGenres.map((genre) => genre.name).join(" + "),
    ids: matchingGenres.map((genre) => genre.id)
  };
}

// Lowercases and strips punctuation so titles, genres, and aliases compare consistently.
function normalizeSearchTerm(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

// Checks whether a normalized phrase appears as a whole phrase within another normalized value.
function containsNormalizedPhrase(value, phrase) {
  return ` ${value} `.includes(` ${phrase} `);
}

// Filters TMDB movies to English-language entries with posters and visible titles.
function isUsableEnglishMovie(movie) {
  return Boolean(
    movie?.id &&
      movie.poster_path &&
      movie.original_language === "en" &&
      !movie.adult &&
      (movie.title || movie.original_title)
  );
}

// Removes duplicate TMDB movies while preserving the first useful ordering.
function uniqueMovies(movies) {
  const seen = new Set();
  const unique = [];

  for (const movie of movies) {
    if (!movie?.id || seen.has(movie.id)) {
      continue;
    }

    seen.add(movie.id);
    unique.push(movie);
  }

  return unique;
}

// Converts a TMDB movie into the small poster-wall tile shape.
function formatPosterMovie(movie) {
  return {
    id: movie.id,
    title: movie.title || movie.original_title || "Movie poster",
    posterUrl: `${TMDB_IMAGE_BASE}${movie.poster_path}`
  };
}

// Extracts the first Gemini candidate text into a plain string.
function extractGeminiText(data) {
  return (
    data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim() || ""
  );
}

// Formats a selected favorite movie as Title or Title (Year) for response metadata.
function formatFavoriteMovieLabel(movie) {
  return movie.year ? `${movie.title} (${movie.year})` : movie.title;
}

// Picks random TMDB page numbers while avoiding already-sampled pages where possible.
function getRandomPages(pageCount, count, excludePages = []) {
  const excluded = new Set(excludePages);
  const pages = new Set();
  const maxAttempts = count * 8;
  let attempts = 0;

  while (
    pages.size < count &&
    pages.size + excluded.size < pageCount &&
    attempts < maxAttempts
  ) {
    const page = 1 + Math.floor(Math.random() * pageCount);
    attempts += 1;

    if (!excluded.has(page)) {
      pages.add(page);
    }
  }

  return [...pages];
}

// Clamps a number into a fixed range and falls back to the minimum for invalid input.
function clampNumber(value, min, max) {
  if (!Number.isFinite(value)) {
    return min;
  }

  return Math.min(Math.max(value, min), max);
}

// Serves files from inside the public directory only, including the clean page addresses.
function serveStatic(pathname, res) {
  let decodedPath;

  try {
    decodedPath = decodeURIComponent(PAGE_FILES.get(pathname) || pathname);
  } catch (error) {
    sendText(res, 400, "Bad request");
    return;
  }

  const filePath = path.join(PUBLIC_DIR, decodedPath);

  if (decodedPath.includes("\0") || !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    sendText(res, 403, "Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      sendText(res, 404, "Not found");
      return;
    }

    const ext = path.extname(filePath);
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream"
    });
    res.end(content);
  });
}

// Sanitizes chat history into the short Gemini-compatible transcript shape.
function sanitizeMessages(messages) {
  if (!Array.isArray(messages)) {
    return [];
  }

  return messages
    .slice(-12)
    .map((message) => ({
      role: message?.role === "model" ? "model" : "user",
      text: String(message?.text || "").trim().slice(0, 2000)
    }))
    .filter((message) => message.text.length > 0);
}

// Sanitizes selected favorite movies into concise prompt labels.
function sanitizeFavoriteMovies(favoriteMovies) {
  if (!Array.isArray(favoriteMovies)) {
    return [];
  }

  return favoriteMovies
    .slice(0, 4)
    .map((movie) => {
      if (typeof movie === "string") {
        return movie.trim().slice(0, 120);
      }

      const title = String(movie?.title || "").trim().slice(0, 100);
      const year = String(movie?.year || "").trim().slice(0, 4);

      if (!title) {
        return "";
      }

      return year ? `${title} (${year})` : title;
    })
    .filter(Boolean);
}

// Sanitizes selected favorite movies into structured data for recommendation logic.
function sanitizeFavoriteMovieDetails(favoriteMovies) {
  if (!Array.isArray(favoriteMovies)) {
    return [];
  }

  return favoriteMovies
    .slice(0, 4)
    .map((movie) => {
      if (typeof movie === "string") {
        const title = movie.trim().slice(0, 120);
        return title ? { id: "", title, year: "" } : null;
      }

      const id = Number(movie?.id);
      const title = String(movie?.title || "").trim().slice(0, 120);
      const yearMatch = String(movie?.year || "").match(/\d{4}/);
      const year = yearMatch ? yearMatch[0] : "";

      if (!title) {
        return null;
      }

      return {
        id: Number.isFinite(id) && id > 0 ? id : "",
        title,
        year
      };
    })
    .filter(Boolean);
}

// Chooses TMDB bearer-token auth when available and otherwise appends the API key query parameter.
function getTmdbRequestOptions(tmdbUrl) {
  const headers = {};

  if (TMDB_ACCESS_TOKEN) {
    headers.Authorization = `Bearer ${TMDB_ACCESS_TOKEN}`;
  } else if (TMDB_API_KEY) {
    tmdbUrl.searchParams.set("api_key", TMDB_API_KEY);
  }

  return { headers };
}

// Treats blank or placeholder environment values as missing secrets.
function cleanSecret(value) {
  const secret = String(value || "").trim();

  if (
    !secret ||
    /^your_.+_here$/i.test(secret) ||
    /^replace_with_/i.test(secret) ||
    /^optional_/i.test(secret)
  ) {
    return "";
  }

  return secret;
}

// Reads a whole number from the environment, falling back when it is blank or not a plain count.
function readCount(value, fallback) {
  const text = String(value ?? "").trim();
  return /^\d{1,9}$/.test(text) ? Number(text) : fallback;
}

// Accepts one plain email address for the public contact, or leaves it blank.
function sanitizeContactEmail(value) {
  const email = cleanSecret(value);
  return /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(email) ? email : "";
}

// Loads simple KEY=value pairs from the local .env file without overriding existing environment variables.
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { closeDatabase, createServer };
