#!/usr/bin/env node
/*
 * Local Reading Buddy server.
 * Serves the static app from the project root and mounts the worker API on /api/*.
 * Run: node backend/server.mjs   (or PORT=4173 node backend/server.mjs)
 */
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { DatabaseSync } from 'node:sqlite';
import { handleRequest, parseDuckResults, parseBraveResults } from './worker.js';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const BACKEND_DIR = path.dirname(__filename);
const ROOT = path.resolve(BACKEND_DIR, '..');
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

async function loadDevVars() {
  const file = path.join(BACKEND_DIR, '.dev.vars');
  try {
    const text = await fs.readFile(file, 'utf8');
    const out = {};
    text.split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const index = trimmed.indexOf('=');
      if (index < 1) return;
      const key = trimmed.slice(0, index).trim();
      let value = trimmed.slice(index + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      out[key] = value;
    });
    return out;
  } catch (_error) {
    return {};
  }
}

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

/*
 * Node's built-in fetch gets an anti-bot 202 from DuckDuckGo, while curl's TLS
 * fingerprint gets the HTML results. Local development uses curl so the keyless
 * search path behaves like it does on a normal home network.
 */
async function curlSearch(query) {
  const { stdout } = await execFileAsync(
    'curl',
    [
      '-sS', '-L', '-m', '16',
      '-A', UA,
      '-H', 'Accept-Language: en-US,en;q=0.9',
      '-X', 'POST',
      '--data-urlencode', 'q=' + query,
      '--data', 'kl=us-en',
      'https://html.duckduckgo.com/html/',
    ],
    { timeout: 19000, maxBuffer: 6 * 1024 * 1024 }
  );
  const duck = parseDuckResults(stdout);
  if (duck.length) return duck;

  // DuckDuckGo sometimes rate-limits bursty use. Brave's HTML results are a
  // second keyless option; snippets alone are often enough for the quiz writer.
  const brave = await execFileAsync(
    'curl',
    [
      '-sS', '-L', '-m', '16',
      '-A', UA,
      '-H', 'Accept-Language: en-US,en;q=0.9',
      '--get', '--data-urlencode', 'q=' + query,
      'https://search.brave.com/search',
    ],
    { timeout: 19000, maxBuffer: 8 * 1024 * 1024 }
  );
  return parseBraveResults(brave.stdout);
}

function createD1Shim(file) {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL,
    pin_salt TEXT NOT NULL,
    pin_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS auth_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    token_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
  CREATE INDEX IF NOT EXISTS idx_auth_sessions_token ON auth_sessions(token_hash);
  CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth_sessions(user_id);
  CREATE TABLE IF NOT EXISTS reading_log (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    book_title TEXT NOT NULL,
    author TEXT NOT NULL DEFAULT '',
    page_from TEXT NOT NULL DEFAULT '',
    page_to TEXT NOT NULL DEFAULT '',
    minutes INTEGER NOT NULL DEFAULT 0,
    score INTEGER NOT NULL DEFAULT 0,
    correct INTEGER NOT NULL DEFAULT 0,
    question_count INTEGER NOT NULL DEFAULT 0,
    points INTEGER NOT NULL DEFAULT 0,
    passed INTEGER NOT NULL DEFAULT 1,
    source_note TEXT NOT NULL DEFAULT '',
    details_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
  CREATE INDEX IF NOT EXISTS idx_reading_log_user_created ON reading_log(user_id, created_at DESC);`);

  const prepare = (sql) => {
    const stmt = db.prepare(sql);
    const runBound = (args) => stmt.run(...args);
    const getBound = (args) => stmt.get(...args) || null;
    const allBound = (args) => ({ results: stmt.all(...args) });
    return {
      bind(...args) {
        return {
          run: async () => runBound(args),
          first: async () => getBound(args),
          all: async () => allBound(args),
        };
      },
      run: async () => runBound([]),
      first: async () => getBound([]),
      all: async () => allBound([]),
    };
  };

  return { prepare };
}

const devVars = await loadDevVars();
const dbFile = process.env.READING_BUDDY_DB || path.join(BACKEND_DIR, '.local-db.sqlite');
const workerEnv = {
  ...process.env,
  ...devVars,
  DISABLE_RATE_LIMIT: process.env.DISABLE_RATE_LIMIT || '1',
  SEARCH_FN: process.env.READING_BUDDY_NO_LOCAL_SEARCH === '1' ? undefined : curlSearch,
  DB: createD1Shim(dbFile),
};

function safeStaticPath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch (_error) {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const relative = decoded.replace(/^\/+/, '');
  if (relative === 'backend' || relative.startsWith('backend/')) return null;
  if (relative.split('/').some((part) => part.startsWith('.') && part !== '.well-known')) return null;
  const resolved = path.resolve(ROOT, relative);
  if (resolved !== ROOT && !resolved.startsWith(ROOT + path.sep)) return null;
  return resolved;
}

async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end('Method not allowed');
    return;
  }
  let pathname = url.pathname;
  if (pathname === '/') pathname = '/index.html';
  let resolved = safeStaticPath(pathname);
  if (!resolved) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  let stat = null;
  try {
    stat = await fs.stat(resolved);
    if (stat.isDirectory()) {
      resolved = path.join(resolved, 'index.html');
      stat = await fs.stat(resolved);
    }
  } catch (_error) {
    stat = null;
  }
  if (!stat || !stat.isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  };
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  const data = await fs.readFile(resolved);
  res.end(data);
}

async function readRequestBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 60000) throw new Error('Request body too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://' + (req.headers.host || '127.0.0.1:' + PORT));

    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      if (req.method === 'GET' || req.method === 'HEAD') {
        const headers = new Headers();
        Object.entries(req.headers).forEach(([key, value]) => {
          if (key === 'host' || key === 'connection' || key === 'content-length') return;
          if (Array.isArray(value)) value.forEach((item) => headers.append(key, item));
          else if (value != null) headers.set(key, value);
        });
        const request = new Request(url.href, { method: req.method, headers });
        const response = await handleRequest(request, workerEnv);
        res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
        if (req.method === 'HEAD') res.end();
        else res.end(await response.text());
        return;
      }

      const raw = await readRequestBody(req);
      const headers = new Headers();
      Object.entries(req.headers).forEach(([key, value]) => {
        if (key === 'host' || key === 'connection' || key === 'content-length' || key === 'transfer-encoding') return;
        if (Array.isArray(value)) value.forEach((item) => headers.append(key, item));
        else if (value != null) headers.set(key, value);
      });
      const request = new Request(url.href, {
        method: req.method,
        headers,
        body: raw.length ? raw : undefined,
      });
      const response = await handleRequest(request, workerEnv);
      res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
      res.end(await response.text());
      return;
    }

    await serveStatic(req, res, url);
  } catch (error) {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    }
    res.end(JSON.stringify({ ok: false, error: { code: 'local-server-error', message: String(error.message || error) } }));
  }
});

server.listen(PORT, HOST, () => {
  const ai = Boolean(workerEnv.GROQ_API_KEY || workerEnv.LLM_API_KEY || workerEnv.OPENAI_API_KEY);
  console.log('Reading Buddy running at http://' + HOST + ':' + PORT);
  console.log('API: /api/health | AI key loaded: ' + (ai ? 'yes' : 'no') + ' | Search: ' + (workerEnv.SEARCH_FN ? 'local curl' : 'built-in'));
});

export { server, curlSearch };
