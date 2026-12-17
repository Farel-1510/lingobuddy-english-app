import test from 'node:test';
import assert from 'node:assert/strict';
import { UNITS, CONVERSATION_PACKS, ASSESSMENT_TESTS } from '../src/data/curriculum.js';

test('curriculum contains 5 units with 3 lessons each and study guides', () => {
  assert.equal(UNITS.length, 5);
  const lessonIds = new Set();

  for (const unit of UNITS) {
    assert.ok(unit.id);
    assert.ok(unit.title);
    assert.ok(unit.guide && Array.isArray(unit.guide.patterns) && unit.guide.patterns.length >= 2);
    assert.equal(unit.lessons.length, 3, `Unit ${unit.id} should have 3 lessons`);

    for (const lesson of unit.lessons) {
      assert.ok(!lessonIds.has(lesson.id), `Duplicate lesson id: ${lesson.id}`);
      lessonIds.add(lesson.id);
      assert.ok(lesson.exercises.length >= 2, `Lesson ${lesson.id} should have at least 2 exercises`);

      for (const ex of lesson.exercises) {
        assert.ok(['listen_speak', 'dialogue_choice', 'listen_arrange'].includes(ex.type));
        assert.ok(ex.english && ex.indonesian);

        if (ex.type === 'dialogue_choice') {
          const correctCount = ex.options.filter((o) => o.correct).length;
          assert.equal(correctCount, 1, `Lesson ${lesson.id} choice must have exactly 1 correct option`);
        }
        if (ex.type === 'listen_arrange') {
          assert.ok(ex.english.split(/\s+/).length >= 3);
        }
      }
    }
  }
});

test('conversation packs have valid speaker lines and phonetics', () => {
  assert.ok(CONVERSATION_PACKS.length >= 4);
  for (const pack of CONVERSATION_PACKS) {
    assert.ok(pack.lines.length >= 3);
    for (const line of pack.lines) {
      assert.ok(line.speaker && line.english && line.indonesian && line.phonetic);
    }
  }
});

test('assessment tests have valid listening and reading check questions', () => {
  assert.ok(ASSESSMENT_TESTS.length >= 2);
  for (const t of ASSESSMENT_TESTS) {
    assert.ok(t.questions.length >= 4);
    for (const q of t.questions) {
      assert.ok(['blind_listening_choice', 'reading_check'].includes(q.type));
      assert.ok(q.english);
      if (q.type === 'blind_listening_choice') {
        assert.equal(q.options.filter((o) => o.correct).length, 1);
      } else {
        assert.ok(q.indonesian && q.phonetic);
      }
    }
  }
});
