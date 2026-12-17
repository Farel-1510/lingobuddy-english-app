import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePronunciation } from '../src/utils/pronunciation.js';

test('exact match returns 100% and all correct (green)', () => {
  const res = evaluatePronunciation('Hello, good morning! How are you today?', 'hello good morning how are you today');
  assert.equal(res.score, 100);
  assert.equal(res.overallStatus, 'correct');
  assert.ok(res.words.every((w) => w.status === 'correct'));
});

test('close pronunciation marks similar words as close (yellow) and mismatched as wrong (red)', () => {
  const res = evaluatePronunciation('Hello good morning', 'halo good banana');
  assert.equal(res.words[0].status, 'close'); // halo vs Hello
  assert.equal(res.words[1].status, 'correct'); // good vs good
  assert.equal(res.words[2].status, 'wrong'); // banana vs morning
  assert.equal(res.overallStatus, 'close');
});

test('contractions match expanded spoken words cleanly', () => {
  const res = evaluatePronunciation("I'm fine, thank you.", 'I am fine thank you');
  assert.equal(res.score, 100);
  assert.ok(res.words.every((w) => w.status === 'correct'));
});

test("negative contractions like didn't and isn't align with expanded forms", () => {
  const res = evaluatePronunciation("I didn't hear you clearly.", 'I did not hear you clearly');
  assert.equal(res.score, 100);
  assert.ok(res.words.every((w) => w.status === 'correct'));
});

test('homophones recognized by speech-to-text still grade as green', () => {
  const res = evaluatePronunciation('Nice to meet you', 'Nice two meat you');
  assert.equal(res.score, 100);
  assert.ok(res.words.every((w) => w.status === 'correct'));
});

test('number digits match spelled-out number words', () => {
  const res = evaluatePronunciation('Walk straight for two blocks', 'walk straight for 2 blocks');
  assert.equal(res.score, 100);
  assert.ok(res.words.every((w) => w.status === 'correct'));
});

test('skipping one word keeps alignment for subsequent words', () => {
  const res = evaluatePronunciation('Nice to meet you', 'Nice meet you');
  assert.equal(res.words[0].status, 'correct'); // Nice
  assert.equal(res.words[1].status, 'wrong'); // to (skipped)
  assert.equal(res.words[2].status, 'correct'); // meet
  assert.equal(res.words[3].status, 'correct'); // you
});

test('empty spoken transcript gives 0% and marks all words wrong (red)', () => {
  const res = evaluatePronunciation('Good morning', '');
  assert.equal(res.score, 0);
  assert.equal(res.overallStatus, 'wrong');
  assert.ok(res.words.every((w) => w.status === 'wrong'));
});
