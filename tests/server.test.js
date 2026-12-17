import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('all core frontend and backend files exist and reference valid relative paths', () => {
  const requiredFiles = [
    'index.html',
    'styles.css',
    'server.js',
    'src/app.js',
    'src/db/database.js',
    'src/data/curriculum.js',
    'src/utils/pronunciation.js',
    'src/utils/speech.js',
    'src/utils/storage.js'
  ];

  for (const rel of requiredFiles) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Missing file: ${rel}`);
  }

  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('id="auth-screen"'));
  assert.ok(html.includes('href="styles.css'));
  assert.ok(html.includes('src="src/app.js'));
  assert.ok(html.includes('id="tab-test"'));
  assert.ok(html.includes('data-toggle-pw="login-password"'));
  assert.ok(html.includes('data-toggle-pw="reg-password"'));
  assert.ok(html.includes('data-toggle-pw="reg-password-confirm"'));
  assert.ok(html.includes('Fareldewa34'));
  assert.ok(!html.includes('uinsgd'));
  assert.ok(!html.includes('@gmail.com'));
});

test('server.js serves static files, blocks private DB files, and handles auth API flow', async () => {
  const { spawn } = await import('node:child_process');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lingobuddy-srv-'));
  const tempDbPath = path.join(tempDir, 'srv-test.db');
  const testPort = 3199;

  const proc = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(testPort), DB_PATH: tempDbPath },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Server start timeout')), 5000);
    proc.stdout.on('data', (chunk) => {
      if (chunk.toString().includes(String(testPort))) {
        clearTimeout(timer);
        resolve();
      }
    });
    proc.stderr.on('data', (chunk) => {
      clearTimeout(timer);
      reject(new Error(chunk.toString()));
    });
  });

  try {
    const base = `http://127.0.0.1:${testPort}`;

    // Static assets
    const resHtml = await fetch(`${base}/`);
    assert.equal(resHtml.status, 200);
    assert.match(resHtml.headers.get('content-type') || '', /text\/html/);

    const resHealth = await fetch(`${base}/api/health`);
    assert.equal(resHealth.status, 200);
    const healthJson = await resHealth.json();
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.db, 'sqlite');

    // Private files blocked
    const resPrivate = await fetch(`${base}/src/db/database.js`);
    assert.equal(resPrivate.status, 403);

    // Unauthenticated /api/auth/me returns 401
    const resUnauth = await fetch(`${base}/api/auth/me`);
    assert.equal(resUnauth.status, 401);

    // Invalid ID (with @ or space) rejected
    const resBadId = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test', userId: 'test@gmail.com', password: 'password123' })
    });
    assert.equal(resBadId.status, 400);

    // Register with valid User ID succeeds and sets cookie
    const resReg = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Farel', userId: 'farel1510', password: 'password123' })
    });
    assert.equal(resReg.status, 201);
    const setCookie = resReg.headers.get('set-cookie') || '';
    assert.ok(setCookie.includes('lingobuddy_sid='));
    const cookieHeader = setCookie.split(';')[0];

    // Authenticated progress update persists
    const resPut = await fetch(`${base}/api/progress`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ xp: 80, streak: 2, hearts: 5, todayXp: 30, completedLessons: ['u1-l1'] })
    });
    assert.equal(resPut.status, 200);

    const resMe = await fetch(`${base}/api/auth/me`, { headers: { Cookie: cookieHeader } });
    assert.equal(resMe.status, 200);
    const meJson = await resMe.json();
    assert.equal(meJson.user.userId, 'farel1510');
    assert.equal(meJson.progress.xp, 80);
  } finally {
    proc.kill();
    await new Promise((r) => setTimeout(r, 250));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
