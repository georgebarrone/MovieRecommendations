// Starts the real server on a free port against a temporary file database, with every outside service blanked.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const v8 = require("node:v8");
const vm = require("node:vm");
const { createClient } = require("@libsql/client");

const BLANK_ENV = [
  "GEMINI_API_KEY",
  "GOOGLE_API_KEY",
  "TMDB_ACCESS_TOKEN",
  "TMDB_READ_ACCESS_TOKEN",
  "YOUTUBE_API_KEY",
  "TURSO_AUTH_TOKEN",
  "AUTH_INVITE_CODE",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REDIRECT_URI",
  "CONTACT_EMAIL",
  "CHAT_DAILY_LIMIT"
];

// Prepares the environment before the server module reads it, then listens.
async function startApp({ env = {}, options = {}, prepareDatabase } = {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "need-a-rec-test-"));
  const databaseUrl = `file:${path.join(directory, "test.db").replace(/\\/g, "/")}`;

  BLANK_ENV.forEach((name) => {
    process.env[name] = "";
  });
  Object.assign(process.env, {
    TURSO_DATABASE_URL: databaseUrl,
    SESSION_SECRET: "test-session-secret",
    TMDB_API_KEY: "test-tmdb-key",
    TRUST_PROXY_HOPS: "1",
    SITE_PIN: "off",
    ...env
  });

  const db = createClient({ url: databaseUrl });

  if (prepareDatabase) {
    await prepareDatabase(db);
  }

  const { closeDatabase, createServer } = require("../../src/server");
  const server = createServer(options);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    db,
    port,
    createBrowser: (address) => createBrowser(baseUrl, address),
    async stop() {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
      db.close();
      closeDatabase();
      await removeDirectory(directory);
    }
  };
}

// The database driver releases its file only when collected, which Windows needs before a delete.
async function removeDirectory(directory) {
  v8.setFlagsFromString("--expose-gc");
  const collectGarbage = vm.runInNewContext("gc");

  for (let attempt = 0; attempt < 5; attempt += 1) {
    collectGarbage();
    await new Promise((resolve) => setTimeout(resolve, 50));

    try {
      fs.rmSync(directory, { recursive: true, force: true });
      return;
    } catch (error) {
      // The file is still held, so try once more.
    }
  }

  console.warn(`Left a temporary test folder behind: ${directory}`);
}

let lastAddress = 0;

// Gives each browser its own address so rate limits stay separate unless a test shares one.
function createAddress() {
  lastAddress += 1;
  return `10.0.${lastAddress >> 8}.${lastAddress & 255}`;
}

// Acts like one browser behind a proxy: keeps cookies and sends the site's own Origin.
function createBrowser(baseUrl, address = createAddress()) {
  const cookies = new Map();

  async function request(method, pathname, body, headers = {}) {
    const response = await fetch(baseUrl + pathname, {
      method,
      redirect: "manual",
      headers: {
        "X-Forwarded-For": address,
        ...(method === "GET" ? {} : { Origin: baseUrl }),
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join("; "),
        ...headers
      },
      body: body === undefined || typeof body === "string" ? body : JSON.stringify(body)
    });

    response.headers.getSetCookie().forEach((line) => {
      const [, name, value] = line.match(/^([^=]+)=([^;]*)/);

      if (/Max-Age=0/.test(line)) {
        cookies.delete(name);
      } else {
        cookies.set(name, value);
      }
    });

    const text = await response.text();
    const isJson = /json/.test(response.headers.get("content-type") || "");
    return {
      status: response.status,
      headers: response.headers,
      text,
      data: isJson ? JSON.parse(text) : null
    };
  }

  return {
    cookies,
    request,
    get: (pathname) => request("GET", pathname),
    post: (pathname, body = {}) => request("POST", pathname, body),
    delete: (pathname, body) => request("DELETE", pathname, body),
    register: (username, password = "password-1") =>
      request("POST", "/api/auth/register", { username, password })
  };
}

module.exports = { startApp };
