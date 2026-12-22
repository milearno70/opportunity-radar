const test = require('node:test');
const assert = require('node:assert/strict');
const { isStale } = require('../src/services/ingestion');
test('old listings are skipped', () => {
  const now = new Date('2026-12-22');
  assert.ok(isStale({ title: 'Yay təcrübə proqramı 2019' }, now));
  assert.ok(!isStale({ title: 'Təqaüd 2026/2027' }, now));
  assert.ok(isStale({ title: 'Təlim elanı', publishedAt: '2024-01-01' }, now));
});
