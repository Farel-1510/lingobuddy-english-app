import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_PATH = path.resolve(__dirname, '../../data/lingobuddy.db');

export function normalizeUserId(userId) {
  return String(userId || '').trim().toLowerCase();
}

export function isValidUserId(userId) {
  const trimmed = String(userId || '').trim();
  return /^[a-zA-Z0-9._-]{3,24}$/.test(trimmed);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createDatabase(dbPath = process.env.DB_PATH || DEFAULT_DB_PATH) {
  const dir = path.dirname(dbPath);
  fs.mkdirSync(dir, { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      username TEXT,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_progress (
      user_id INTEGER PRIMARY KEY,
      xp INTEGER NOT NULL DEFAULT 0,
      streak INTEGER NOT NULL DEFAULT 1,
      hearts INTEGER NOT NULL DEFAULT 5,
      max_hearts INTEGER NOT NULL DEFAULT 5,
      daily_goal_xp INTEGER NOT NULL DEFAULT 50,
      today_xp INTEGER NOT NULL DEFAULT 0,
      last_active_date TEXT,
      completed_lessons_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS test_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      test_id TEXT NOT NULL,
      avg_score INTEGER NOT NULL,
      grade TEXT NOT NULL,
      weak_words_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  try {
    db.exec('ALTER TABLE users ADD COLUMN username TEXT');
  } catch {
    // Column already exists on fresh or migrated DB
  }

  function formatProgressRow(row) {
    if (!row) {
      return {
        xp: 0,
        streak: 1,
        hearts: 5,
        maxHearts: 5,
        dailyGoalXp: 50,
        todayXp: 0,
        lastActiveDate: todayKey(),
        completedLessons: []
      };
    }

    let completedLessons = [];
    try {
      completedLessons = JSON.parse(row.completed_lessons_json || '[]');
    } catch {
      completedLessons = [];
    }

    return {
      xp: row.xp,
      streak: row.streak,
      hearts: row.hearts,
      maxHearts: row.max_hearts,
      dailyGoalXp: row.daily_goal_xp,
      todayXp: row.today_xp,
      lastActiveDate: row.last_active_date || todayKey(),
      completedLessons
    };
  }

  function getProgressForUser(userId) {
    const row = db.prepare('SELECT * FROM user_progress WHERE user_id = ?').get(userId);
    const formatted = formatProgressRow(row);
    const today = todayKey();

    if (row && formatted.lastActiveDate !== today) {
      const prev = new Date(formatted.lastActiveDate);
      const curr = new Date(today);
      const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        formatted.streak = (formatted.streak || 1) + 1;
      } else if (diffDays > 1) {
        formatted.streak = 1;
      }
      formatted.todayXp = 0;
      formatted.hearts = formatted.maxHearts;
      formatted.lastActiveDate = today;
      saveProgressForUser(userId, formatted);
    }

    return formatted;
  }

  function saveProgressForUser(userId, state) {
    const now = new Date().toISOString();
    const completedJson = JSON.stringify(Array.isArray(state.completedLessons) ? state.completedLessons : []);
    const xp = Math.max(0, Math.floor(Number(state.xp) || 0));
    const streak = Math.max(1, Math.floor(Number(state.streak) || 1));
    const maxHearts = Math.max(1, Math.floor(Number(state.maxHearts) || 5));
    const hearts = Math.min(maxHearts, Math.max(0, Math.floor(Number(state.hearts ?? maxHearts))));
    const dailyGoalXp = Math.max(10, Math.floor(Number(state.dailyGoalXp) || 50));
    const todayXp = Math.max(0, Math.floor(Number(state.todayXp) || 0));
    const lastActiveDate = state.lastActiveDate || todayKey();

    db.prepare(`
      INSERT INTO user_progress (
        user_id, xp, streak, hearts, max_hearts, daily_goal_xp, today_xp, last_active_date, completed_lessons_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        xp = excluded.xp,
        streak = excluded.streak,
        hearts = excluded.hearts,
        max_hearts = excluded.max_hearts,
        daily_goal_xp = excluded.daily_goal_xp,
        today_xp = excluded.today_xp,
        last_active_date = excluded.last_active_date,
        completed_lessons_json = excluded.completed_lessons_json,
        updated_at = excluded.updated_at
    `).run(userId, xp, streak, hearts, maxHearts, dailyGoalXp, todayXp, lastActiveDate, completedJson, now);

    return {
      xp,
      streak,
      hearts,
      maxHearts,
      dailyGoalXp,
      todayXp,
      lastActiveDate,
      completedLessons: JSON.parse(completedJson)
    };
  }

  function resetProgressForUser(userId) {
    return saveProgressForUser(userId, {
      xp: 0,
      streak: 1,
      hearts: 5,
      maxHearts: 5,
      dailyGoalXp: 50,
      todayXp: 0,
      lastActiveDate: todayKey(),
      completedLessons: []
    });
  }

  function createSession(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    const now = new Date();
    const expires = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 14); // 14 days
    db.prepare('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
      token,
      userId,
      expires.toISOString(),
      now.toISOString()
    );
    return { token, expiresAt: expires.toISOString() };
  }

  function registerUser({ name, userId, email, password }) {
    const cleanName = String(name || '').trim();
    const displayId = String(userId ?? email ?? '').trim();
    const idKey = normalizeUserId(displayId);
    const rawPassword = String(password || '');

    if (cleanName.length < 2) {
      return { ok: false, status: 400, error: 'Nama lengkap minimal 2 karakter.' };
    }
    if (!isValidUserId(displayId)) {
      return {
        ok: false,
        status: 400,
        error: 'ID harus 3–24 karakter dan hanya boleh huruf, angka, titik (.), garis bawah (_), atau strip (-), tanpa spasi/@.'
      };
    }
    if (rawPassword.length < 6) {
      return { ok: false, status: 400, error: 'Password minimal 6 karakter.' };
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(idKey);
    if (existing) {
      return { ok: false, status: 409, error: 'ID tersebut sudah dipakai. Coba ID lain atau langsung masuk.' };
    }

    const now = new Date().toISOString();
    const passwordHash = hashPassword(rawPassword);
    const insertRes = db
      .prepare('INSERT INTO users (name, email, username, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(cleanName, idKey, displayId, passwordHash, now);

    const dbUserId = Number(insertRes.lastInsertRowid);
    const progress = resetProgressForUser(dbUserId);
    const session = createSession(dbUserId);

    return {
      ok: true,
      status: 201,
      token: session.token,
      user: { id: dbUserId, name: cleanName, userId: displayId },
      progress,
      recentTests: []
    };
  }

  function loginUser({ userId, email, password }) {
    const rawId = String(userId ?? email ?? '').trim();
    const idKey = normalizeUserId(rawId);
    const rawPassword = String(password || '');

    if (!isValidUserId(rawId)) {
      return { ok: false, status: 400, error: 'Masukkan ID yang valid (3–24 karakter, tanpa spasi/@).' };
    }
    if (!rawPassword) {
      return { ok: false, status: 400, error: 'Password wajib diisi.' };
    }

    const user = db.prepare('SELECT id, name, email, username, password_hash FROM users WHERE email = ?').get(idKey);
    if (!user || !verifyPassword(rawPassword, user.password_hash)) {
      return { ok: false, status: 401, error: 'ID atau password salah.' };
    }

    const session = createSession(user.id);
    const progress = getProgressForUser(user.id);
    const recentTests = getRecentTestsForUser(user.id);

    return {
      ok: true,
      status: 200,
      token: session.token,
      user: { id: user.id, name: user.name, userId: user.username || user.email },
      progress,
      recentTests
    };
  }

  function getSessionUser(token) {
    if (!token) return null;
    const row = db
      .prepare(`
        SELECT s.token, s.expires_at, u.id, u.name, u.email, u.username
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token = ?
      `)
      .get(token);

    if (!row) return null;
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
      return null;
    }

    return {
      user: { id: row.id, name: row.name, userId: row.username || row.email },
      progress: getProgressForUser(row.id),
      recentTests: getRecentTestsForUser(row.id)
    };
  }

  function deleteSession(token) {
    if (!token) return;
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  }

  function saveTestAttempt(userId, { testId, avgScore, grade, weakWords }) {
    const now = new Date().toISOString();
    const scoreNum = Math.min(100, Math.max(0, Math.round(Number(avgScore) || 0)));
    const cleanGrade = String(grade || 'C').slice(0, 2);
    const weakJson = JSON.stringify(Array.isArray(weakWords) ? weakWords.slice(0, 30) : []);

    db.prepare(
      'INSERT INTO test_attempts (user_id, test_id, avg_score, grade, weak_words_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(userId, String(testId || 'test'), scoreNum, cleanGrade, weakJson, now);

    return getRecentTestsForUser(userId);
  }

  function getRecentTestsForUser(userId) {
    const rows = db
      .prepare('SELECT id, test_id, avg_score, grade, weak_words_json, created_at FROM test_attempts WHERE user_id = ? ORDER BY id DESC LIMIT 10')
      .all(userId);

    return rows.map((r) => {
      let weakWords = [];
      try {
        weakWords = JSON.parse(r.weak_words_json || '[]');
      } catch {
        weakWords = [];
      }
      return {
        id: r.id,
        testId: r.test_id,
        avgScore: r.avg_score,
        grade: r.grade,
        weakWords,
        createdAt: r.created_at
      };
    });
  }

  function close() {
    db.close();
  }

  return {
    registerUser,
    loginUser,
    getSessionUser,
    deleteSession,
    getProgressForUser,
    saveProgressForUser,
    resetProgressForUser,
    saveTestAttempt,
    getRecentTestsForUser,
    close
  };
}
