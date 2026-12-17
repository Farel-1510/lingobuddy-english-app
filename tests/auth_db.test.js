import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase, isValidUserId } from '../src/db/database.js';

function makeTempDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lingobuddy-db-'));
  const dbPath = path.join(dir, 'test.db');
  const db = createDatabase(dbPath);
  return {
    db,
    cleanup: () => {
      db.close();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
}

test('valid User IDs are accepted and emails/spaces/short IDs are rejected', () => {
  assert.equal(isValidUserId('Fareldewa34'), true);
  assert.equal(isValidUserId('farel1510'), true);
  assert.equal(isValidUserId('nadia_01.id'), true);
  assert.equal(isValidUserId('ab'), false); // too short
  assert.equal(isValidUserId('farel 1510'), false); // contains space
  assert.equal(isValidUserId('farel@gmail.com'), false); // contains @
  assert.equal(isValidUserId(''), false);
});

test('register, login, session lookup, and progress persistence with User ID in SQLite', () => {
  const { db, cleanup } = makeTempDb();
  try {
    // Reject invalid ID (email/space)
    const badReg = db.registerUser({
      name: 'Farel',
      userId: 'farel@gmail.com',
      password: 'password123'
    });
    assert.equal(badReg.ok, false);
    assert.equal(badReg.status, 400);

    // Register valid User ID preserving display case
    const reg = db.registerUser({
      name: 'Farel Dewa',
      userId: 'Fareldewa34',
      password: 'secret123'
    });
    assert.equal(reg.ok, true);
    assert.equal(reg.status, 201);
    assert.equal(reg.user.userId, 'Fareldewa34');
    assert.ok(reg.token);

    // Case-insensitive duplicate ID blocked
    const dup = db.registerUser({
      name: 'Farel 2',
      userId: 'fareldewa34',
      password: 'secret123'
    });
    assert.equal(dup.ok, false);
    assert.equal(dup.status, 409);

    // Wrong password rejected
    const badLogin = db.loginUser({
      userId: 'Fareldewa34',
      password: 'wrongpassword'
    });
    assert.equal(badLogin.ok, false);
    assert.equal(badLogin.status, 401);

    // Valid login succeeds even with different letter case
    const login = db.loginUser({
      userId: 'fareldewa34',
      password: 'secret123'
    });
    assert.equal(login.ok, true);
    assert.equal(login.user.name, 'Farel Dewa');
    assert.equal(login.user.userId, 'Fareldewa34');

    // Save progress & verify persistence
    db.saveProgressForUser(login.user.id, {
      xp: 120,
      streak: 3,
      hearts: 4,
      todayXp: 45,
      completedLessons: ['u1-l1', 'u1-l2']
    });
    db.saveTestAttempt(login.user.id, {
      testId: 'test-basic-1',
      avgScore: 90,
      grade: 'A',
      weakWords: ['thank']
    });

    const sessionData = db.getSessionUser(login.token);
    assert.ok(sessionData);
    assert.equal(sessionData.user.userId, 'Fareldewa34');
    assert.equal(sessionData.progress.xp, 120);
    assert.equal(sessionData.progress.streak, 3);
    assert.deepEqual(sessionData.progress.completedLessons, ['u1-l1', 'u1-l2']);
    assert.equal(sessionData.recentTests.length, 1);
    assert.equal(sessionData.recentTests[0].grade, 'A');

    // Logout removes session
    db.deleteSession(login.token);
    assert.equal(db.getSessionUser(login.token), null);
  } finally {
    cleanup();
  }
});
