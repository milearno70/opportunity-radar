const test = require('node:test');
const assert = require('node:assert/strict');
const { allowedUrl } = require('../src/config/sources');
const { extractLinks } = require('../src/lib/extract-links');

test('only listed HTTPS sites are allowed', () => {
  assert.ok(allowedUrl('https://www.edumap.az/a'));
  assert.ok(allowedUrl('https://www.daad.de/en/'));
  assert.equal(allowedUrl('https://edumap.az.evil.com/'), null);
  assert.equal(allowedUrl('http://boss.az/'), null);
});
test('opportunity links are extracted and categorised', () => {
  const items = extractLinks('<a href="/p/1">Yay təcrübə proqramı 2027</a><a href="/about">Haqqımızda ətraflı məlumat</a>', 'https://edumap.az');
  assert.deepEqual(items.map(i => [i.link, i.category]), [['https://edumap.az/p/1', 'internship']]);
});
