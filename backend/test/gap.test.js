const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeGaps, buildPlan } = require('../src/services/gap');

const opp = { title: 'Fellowship', description: 'Applicants need IELTS 6.5 or higher.', skills: ['Python'], eligibility: {} };
test('B1 vs IELTS 6.5 produces a language gap and a plan', () => {
  const a = analyzeGaps({ languages: ['English B1'], skills: [] }, opp);
  const lang = a.gaps.find(g => g.type === 'language');
  assert.equal(lang.required, 'IELTS 6.5'); assert.equal(lang.current, 'B1');
  assert.equal(lang.missing, '2.0 bal fərq');
  const plan = buildPlan(a, '2027-02-01', new Date('2026-12-18'));
  assert.ok(plan.totalWeeks >= 24); assert.ok(plan.warnings.some(w => w.includes('həftə')));
});
test('met requirements are not gaps; unknown level is flagged', () => {
  assert.equal(analyzeGaps({ languages: ['English IELTS 7'], skills: ['python'] }, opp).gaps.length, 0);
  assert.equal(analyzeGaps({}, opp).gaps.find(g => g.type === 'language').status, 'unknown');
});

test('a skill mentioned in experience counts as owned', () => {
  const a = analyzeGaps({ skills: [], languages: ['English IELTS 7'], experience: [{ title: 'Intern', description: 'Built dashboards with Python' }] }, opp);
  assert.equal(a.gaps.length, 0);
});
