import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDatabase } from './src/db/database.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const COOKIE_NAME = 'lingobuddy_sid';

const db = createDatabase(process.env.DB_PATH);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function getLanUrls(port) {
  const nets = os.networkInterfaces();
  const urls = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        urls.push(`http://${net.address}:${port}`);
      }
    }
  }
  return urls;
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(JSON.stringify(data));
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 64) {
        reject(new Error('Payload terlalu besar'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Format JSON tidak valid'));
      }
    });
    req.on('error', reject);
  });
}

function makeSessionCookie(token, maxAgeSeconds = 60 * 60 * 24 * 14) {
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

async function handleApi(req, res, reqPath) {
  const method = req.method || 'GET';
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];

  if (reqPath === '/api/health' && method === 'GET') {
    return sendJson(res, 200, { ok: true, db: 'sqlite' });
  }

  if (reqPath === '/api/auth/register' && method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const result = db.registerUser(body);
      if (!result.ok) {
        return sendJson(res, result.status, { error: result.error });
      }
      return sendJson(
        res,
        201,
        { user: result.user, progress: result.progress, recentTests: result.recentTests },
        { 'Set-Cookie': makeSessionCookie(result.token) }
      );
    } catch (err) {
      return sendJson(res, 400, { error: err.message || 'Permintaan tidak valid' });
    }
  }

  if (reqPath === '/api/auth/login' && method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const result = db.loginUser(body);
      if (!result.ok) {
        return sendJson(res, result.status, { error: result.error });
      }
      return sendJson(
        res,
        200,
        { user: result.user, progress: result.progress, recentTests: result.recentTests },
        { 'Set-Cookie': makeSessionCookie(result.token) }
      );
    } catch (err) {
      return sendJson(res, 400, { error: err.message || 'Permintaan tidak valid' });
    }
  }

  if (reqPath === '/api/auth/logout' && method === 'POST') {
    db.deleteSession(token);
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': makeSessionCookie('', 0) });
  }

  if (reqPath === '/api/auth/me' && method === 'GET') {
    const sessionData = db.getSessionUser(token);
    if (!sessionData) {
      return sendJson(res, 401, { error: 'Belum login' });
    }
    return sendJson(res, 200, sessionData);
  }

  // Protected progress & test routes
  const sessionData = db.getSessionUser(token);
  if (!sessionData) {
    return sendJson(res, 401, { error: 'Sesi berakhir. Silakan login kembali.' });
  }

  if (reqPath === '/api/progress' && method === 'PUT') {
    try {
      const body = await readJsonBody(req);
      const saved = db.saveProgressForUser(sessionData.user.id, body);
      return sendJson(res, 200, { progress: saved });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (reqPath === '/api/progress/reset' && method === 'POST') {
    const fresh = db.resetProgressForUser(sessionData.user.id);
    return sendJson(res, 200, { progress: fresh });
  }

  if (reqPath === '/api/tests' && method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const recentTests = db.saveTestAttempt(sessionData.user.id, body);
      return sendJson(res, 201, { recentTests });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  return sendJson(res, 404, { error: 'Endpoint tidak ditemukan' });
}

const server = http.createServer((req, res) => {
  const reqPath = (req.url || '/').split('?')[0];

  if (reqPath.startsWith('/api/')) {
    handleApi(req, res, reqPath).catch(() => {
      sendJson(res, 500, { error: 'Terjadi kesalahan pada server' });
    });
    return;
  }

  // Block private server/db directories from static serving
  if (
    reqPath.startsWith('/data/') ||
    reqPath.startsWith('/src/db/') ||
    reqPath.startsWith('/tests/') ||
    reqPath === '/server.js' ||
    reqPath === '/package.json'
  ) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(__dirname, safePath === '/' || safePath === '\\' ? 'index.html' : safePath);

  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      filePath = path.join(__dirname, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        res.writeHead(500);
        res.end('Internal Server Error');
        return;
      }
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      });
      res.end(data);
    });
  });
});

server.listen(PORT, () => {
  console.log(`LingoBuddy server running at http://localhost:${PORT}`);
  const lanUrls = getLanUrls(PORT);
  if (lanUrls.length > 0) {
    console.log(`Akses dari HP / laptop lain (Wi-Fi yang sama): ${lanUrls.join(', ')}`);
  }
});
