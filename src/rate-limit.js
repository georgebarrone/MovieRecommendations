// In-memory rate limits. Counters belong to one server process and reset when it restarts.
const net = require("node:net");
const { HttpError } = require("./http");

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MAX_KEYS = 10_000;
const PRUNE_INTERVAL_MS = 10 * MINUTE;

// Allowances refill steadily, so a visitor who hits one waits only for the next slot.
const ALLOWANCES = {
  register: { capacity: 20, windowMs: HOUR },
  googleStart: { capacity: 20, windowMs: 10 * MINUTE },
  googleCallback: { capacity: 20, windowMs: 10 * MINUTE },
  chatBurst: { capacity: 8, windowMs: MINUTE },
  chatHourly: { capacity: 60, windowMs: HOUR },
  engine: { capacity: 30, windowMs: MINUTE },
  lookup: { capacity: 120, windowMs: MINUTE },
  media: { capacity: 30, windowMs: MINUTE },
  posterWall: { capacity: 20, windowMs: MINUTE }
};

// Failed tries are free at first, then each one doubles the wait up to a short maximum.
const ACCOUNT_BACKOFF = { free: 5, baseMs: 5 * SECOND, maxMs: 5 * MINUTE, forgetMs: 30 * MINUTE };
const IP_BACKOFF = { free: 20, baseMs: 5 * SECOND, maxMs: 5 * MINUTE, forgetMs: 30 * MINUTE };
const USERNAME_BACKOFF = { free: 50, baseMs: SECOND, maxMs: MINUTE, forgetMs: HOUR };
// Bounds PIN guesses across all addresses, with short waits so the owner is never shut out for long.
const UNLOCK_BACKOFF = { free: 50, baseMs: SECOND, maxMs: MINUTE, forgetMs: HOUR };
const KNOWN_LOGIN_MS = 7 * DAY;

// Keeps a bounded set of entries, dropping expired ones first and then the least recently used.
function createStore(now) {
  const entries = new Map();

  // Drops expired entries wherever they sit.
  function prune() {
    for (const [key, entry] of entries) {
      if (entry.expiresAt <= now()) {
        entries.delete(key);
      }
    }
  }

  return {
    prune,
    size: () => entries.size,
    delete: (key) => entries.delete(key),
    get(key) {
      const entry = entries.get(key);
      return entry && entry.expiresAt > now() ? entry : null;
    },
    set(key, entry) {
      entries.delete(key);

      if (entries.size >= MAX_KEYS) {
        entries.delete(entries.keys().next().value);
      }

      entries.set(key, entry);
    }
  };
}

// Creates a token bucket: a full allowance up front that refills evenly over the window.
function createAllowance({ capacity, windowMs }, now) {
  const store = createStore(now);

  // Works out how many uses a key has left right now.
  function getTokens(key) {
    const entry = store.get(key);
    return entry
      ? Math.min(capacity, entry.tokens + ((now() - entry.at) * capacity) / windowMs)
      : capacity;
  }

  return {
    store,
    wait: (key) => Math.max(0, Math.ceil(((1 - getTokens(key)) * windowMs) / capacity)),
    take(key) {
      store.set(key, { tokens: getTokens(key) - 1, at: now(), expiresAt: now() + windowMs });
    }
  };
}

// Creates a failure counter whose waits grow. Tries count up front so parallel guesses cannot slip past.
function createBackoff({ free, baseMs, maxMs, forgetMs }, now) {
  const store = createStore(now);

  return {
    store,
    clear: (key) => store.delete(key),
    wait: (key) => Math.max(0, (store.get(key)?.blockedUntil || 0) - now()),
    take(key) {
      const failures = (store.get(key)?.failures || 0) + 1;
      const delay = failures < free ? 0 : Math.min(maxMs, baseMs * 2 ** (failures - free));
      store.set(key, {
        failures,
        blockedUntil: delay ? now() + delay : 0,
        expiresAt: now() + forgetMs
      });
    },
    // Takes back one try that turned out to be correct.
    refund(key) {
      const entry = store.get(key);

      if (entry) {
        store.set(key, { ...entry, failures: Math.max(0, entry.failures - 1), blockedUntil: 0 });
      }
    }
  };
}

// Builds every limit the server uses around one clock.
function createRateLimits({ now = Date.now, chatDailyLimit, trustProxyHops = 0 }) {
  const allowances = Object.fromEntries(
    Object.entries(ALLOWANCES).map(([name, options]) => [name, createAllowance(options, now)])
  );
  const passwordChecks = createBackoff(ACCOUNT_BACKOFF, now);
  const unlockAddresses = createBackoff(ACCOUNT_BACKOFF, now);
  const unlockSite = createBackoff(UNLOCK_BACKOFF, now);
  const login = createCredentialLimit(now);
  const reset = createCredentialLimit(now);
  const chatDay = { day: 0, used: 0 };

  // Finds the visitor's address key for this request.
  function getAddress(req) {
    return getClientKey(req, trustProxyHops);
  }

  // Uses one slot of a named allowance for this visitor.
  function useAllowance(name, req) {
    takeAll([[allowances[name], getAddress(req)]]);
  }

  // Uses one chat slot for the address, the account, and the whole site's day.
  function useChat(req, user) {
    const keys = [`ip:${getAddress(req)}`, ...(user ? [`user:${user.id}`] : [])];
    const day = Math.floor(now() / DAY);

    if (chatDay.day !== day) {
      Object.assign(chatDay, { day, used: 0 });
    }

    takeAll([
      ...keys.flatMap((key) => [
        [allowances.chatBurst, key],
        [allowances.chatHourly, key]
      ]),
      [
        {
          wait: () => (chatDay.used < chatDailyLimit ? 0 : (day + 1) * DAY - now()),
          take: () => {
            chatDay.used += 1;
          }
        },
        "",
        "Chat has reached its limit for today."
      ]
    ]);
  }

  // Counts a password check on a signed-in account and returns the function to call when it was right.
  function startPasswordCheck(user) {
    takeAll([[passwordChecks, user.id]]);
    return () => passwordChecks.clear(user.id);
  }

  // Counts a try at the site PIN and returns the function to call when it was right.
  function startUnlock(req) {
    const address = getAddress(req);
    takeAll([
      [unlockAddresses, address],
      [unlockSite, "site"]
    ]);
    return () => {
      unlockAddresses.clear(address);
      unlockSite.refund("site");
    };
  }

  const stores = [
    ...Object.values(allowances).map((allowance) => allowance.store),
    passwordChecks.store,
    unlockAddresses.store,
    unlockSite.store,
    ...login.stores,
    ...reset.stores
  ];

  // Forgets addresses and usernames once they no longer matter.
  function prune() {
    stores.forEach((store) => store.prune());
  }

  setInterval(prune, PRUNE_INTERVAL_MS).unref();

  return {
    useAllowance,
    useChat,
    startPasswordCheck,
    startUnlock,
    startLogin: (req, username) => login.start(getAddress(req), username),
    startReset(req, username) {
      const succeed = reset.start(getAddress(req), username);
      return () => {
        succeed();
        login.forgive(getAddress(req), username);
      };
    },
    prune,
    countKeys: () => stores.reduce((total, store) => total + store.size(), 0)
  };
}

// Limits guesses at one kind of credential by username plus address, by address, and by username.
function createCredentialLimit(now) {
  const pairs = createBackoff(ACCOUNT_BACKOFF, now);
  const addresses = createBackoff(IP_BACKOFF, now);
  const usernames = createBackoff(USERNAME_BACKOFF, now);
  const known = createStore(now);

  // Remembers a proven address so guesses from elsewhere cannot hold up the real user there.
  function forgive(address, username) {
    const name = normalizeUsername(username);
    pairs.clear(`${name}|${address}`);
    known.set(`${name}|${address}`, { expiresAt: now() + KNOWN_LOGIN_MS });
  }

  // Counts one try and returns the function to call when the credential was right.
  function start(address, username) {
    const name = normalizeUsername(username);
    const pair = `${name}|${address}`;
    const isKnown = Boolean(known.get(pair));

    takeAll([
      [pairs, pair],
      [addresses, address],
      ...(isKnown ? [] : [[usernames, name]])
    ]);

    return () => {
      addresses.refund(address);

      if (!isKnown) {
        usernames.refund(name);
      }

      forgive(address, username);
    };
  }

  return {
    start,
    forgive,
    stores: [pairs.store, addresses.store, usernames.store, known]
  };
}

// Checks every limit before using any, so a refused request costs nothing.
function takeAll(uses) {
  const waits = uses.map(([limit, key, message]) => ({ milliseconds: limit.wait(key), message }));
  const longest = waits.reduce((first, second) =>
    second.milliseconds > first.milliseconds ? second : first
  );

  if (longest.milliseconds > 0) {
    throw createLimitError(longest.milliseconds, longest.message);
  }

  uses.forEach(([limit, key]) => limit.take(key));
}

// Builds the 429 error with its Retry-After value and a sentence that says when to come back.
function createLimitError(milliseconds, reason = "Too many tries.") {
  const seconds = Math.ceil(milliseconds / SECOND);
  return new HttpError(429, `${reason} Try again in ${formatWait(seconds)}.`, {
    headers: { "Retry-After": String(seconds) }
  });
}

// Writes a wait in the largest natural unit.
function formatWait(seconds) {
  const [amount, unit] =
    seconds < 60
      ? [seconds, "second"]
      : seconds < 60 * 60
      ? [Math.ceil(seconds / 60), "minute"]
      : [Math.ceil(seconds / 3600), "hour"];
  return `${amount} ${unit}${amount === 1 ? "" : "s"}`;
}

// Usernames ignore case, and anything past a valid length cannot match an account anyway.
function normalizeUsername(username) {
  return String(username).trim().toLowerCase().slice(0, 64);
}

// Reads the visitor's address, trusting X-Forwarded-For only as deep as the configured proxies.
function getClientKey(req, trustProxyHops) {
  const socketAddress = req.socket?.remoteAddress || "";

  if (!trustProxyHops) {
    return groupAddress(socketAddress);
  }

  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",");
  const address = stripPort(String(forwarded[forwarded.length - trustProxyHops] || "").trim());
  return groupAddress(net.isIP(address) ? address : socketAddress);
}

// Removes the port that some proxies add to forwarded addresses.
function stripPort(value) {
  return value.replace(/^\[(.+)\](?::\d+)?$/, "$1").replace(/^(\d+\.\d+\.\d+\.\d+):\d+$/, "$1");
}

// Returns an IPv4 address as is and an IPv6 address as its /64 network, which one visitor usually holds.
function groupAddress(value) {
  const address = value.replace(/%.*$/, "");

  if (net.isIPv4(address)) {
    return address;
  }

  if (!net.isIPv6(address)) {
    return "unknown";
  }

  // The URL parser rewrites every spelling of an IPv6 address into one short hexadecimal form.
  const [head, tail] = new URL(`http://[${address}]`).hostname.slice(1, -1).split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const groups = [...start, ...Array(8 - start.length - end.length).fill("0"), ...end];

  if (groups.slice(0, 5).every((group) => group === "0") && groups[5] === "ffff") {
    const [high, low] = groups.slice(6).map((group) => parseInt(group, 16));
    return [high >> 8, high & 255, low >> 8, low & 255].join(".");
  }

  return `${groups.slice(0, 4).join(":")}::/64`;
}

module.exports = { createRateLimits, getClientKey };
