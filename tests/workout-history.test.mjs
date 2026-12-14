import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateStreakDays,
  getLocalDayKey,
  loadWorkoutHistory,
  saveWorkoutHistory,
} from '../src/utils/storage.ts';

test('unrated and previously rated workouts survive reload and count toward the streak', () => {
  const previousWindow = globalThis.window;
  const values = new Map();
  globalThis.window = { localStorage: {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  } };
  try {
    const now = new Date();
    const base = {
      dateISO: now.toISOString(), dayKey: getLocalDayKey(now), title: 'Комплекс',
      zoneName: 'Спина', mode: 'sos', durationMinutes: 5, exerciseCount: 3,
    };
    const records = [
      { ...base, id: 'new', feeling: null },
      { ...base, id: 'existing', feeling: 'much_better' },
    ];
    saveWorkoutHistory(records);
    assert.deepEqual(loadWorkoutHistory(), records);
    assert.equal(calculateStreakDays(loadWorkoutHistory()), 1);
    saveWorkoutHistory(records.map(record => record.id === 'new' ? { ...record, feeling: 'no_change' } : record));
    const updated = loadWorkoutHistory();
    assert.equal(updated.length, 2);
    assert.equal(updated[0].feeling, 'no_change');
    assert.equal(updated[1].feeling, 'much_better');
  } finally {
    globalThis.window = previousWindow;
  }
});
