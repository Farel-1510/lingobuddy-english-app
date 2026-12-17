import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDatabase, isValidUinsgdEmail } from '../src/db/database.js';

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

test('only @student.uinsgd.ac.id emails are accepted', () => {
  assert.equal(isValidUinsgdEmail('nadia@student.uinsgd.ac.id'), true);
  assert.equal(isValidUinsgdEmail('  1227050001@STUDENT.UINSGD.AC.ID '), true);
  assert.equal(isValidUinsgdEmail('nadia@gmail.com'), false);
  assert.equal(isValidUinsgdEmail('nadia@uinsgd.ac.id'), false);
  assert.equal(isValidUinsgdEmail('nadia@student.uinsgd.ac.id.evil.com'), false);
  assert.equal(isValidUinsgdEmail('@student.uinsgd.ac.id'), false);
});

test('register, login, session lookup, and progress persistence in SQLite', () => {
  const { db, cleanup } = makeTempDb();
  try {
    // Reject non-uinsgd domain
    const badReg = db.registerUser({
      name: 'Budi',
      email: 'budi@gmail.com',
      password: 'password123'
    });
    assert.equal(badReg.ok, false);
    assert.equal(badReg.status, 400);

    // Register valid @student.uinsgd.ac.id account
    const reg = db.registerUser({
      name: 'Nadia Putri',
      email: 'Nadia@student.uinsgd.ac.id',
      password: 'secret123'
    });
    assert.equal(reg.ok, true);
    assert.equal(reg.status, 201);
    assert.equal(reg.user.email, 'nadia@student.uinsgd.ac.id');
    assert.ok(reg.token);

    // Duplicate registration blocked
    const dup = db.registerUser({
      name: 'Nadia 2',
      email: 'nadia@student.uinsgd.ac.id',
      password: 'secret123'
    });
    assert.equal(dup.ok, false);
    assert.equal(dup.status, 409);

    // Wrong password rejected
    const badLogin = db.loginUser({
      email: 'nadia@student.uinsgd.ac.id',
      password: 'wrongpassword'
    });
    assert.equal(badLogin.ok, false);
    assert.equal(badLogin.status, 401);

    // Valid login succeeds and loads user + progress
    const login = db.loginUser({
      email: 'nadia@student.uinsgd.ac.id',
      password: 'secret123'
    });
    assert.equal(login.ok, true);
    assert.equal(login.user.name, 'Nadia Putri');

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
