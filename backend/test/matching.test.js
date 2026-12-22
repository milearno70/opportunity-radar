const test = require('node:test');
const assert = require('node:assert/strict');
const { scoreOpportunity, evaluateEligibility } = require('../src/services/matching');

test('matching score is bounded and exposes explainable metadata', () => {
  const result = scoreOpportunity(
    { skills: ['JavaScript', 'Figma'], interests: ['UI/UX'], country: 'Azerbaijan', field_of_study: 'IT', education_level: 'Bachelor' },
    { skills: ['JavaScript', 'CSS'], category: 'internship', title: 'Frontend internship', description: 'UI/UX and web design', country: 'Azerbaijan', format: 'Hybrid', status: 'verified' }
  );
  assert.ok(result.score >= 0 && result.score <= 100);
  assert.equal(result.method, 'transparent-rule-based-v2');
  assert.deepEqual(result.missingSkills, ['CSS']);
  assert.equal(result.eligibility.status, 'potentially_eligible');
});

test('missing mandatory profile data is unknown, not eligible', () => {
  const result = evaluateEligibility({}, { eligibility: { education_levels: ['Bachelor'], countries: ['Azerbaijan'] } });
  assert.equal(result.status, 'potentially_eligible');
  assert.equal(result.eligible, false);
  assert.equal(result.mandatoryUnknown, 2);
});

test('a failed mandatory requirement overrides a high match score', () => {
  const result = scoreOpportunity(
    { skills: ['Python', 'SQL'], interests: ['research'], country: 'Azerbaijan', education_level: 'Bachelor' },
    { skills: ['Python', 'SQL'], category: 'research', title: 'Research fellowship', description: 'Python SQL research', country: 'Azerbaijan', format: 'Hybrid', status: 'verified', eligibility: { education_levels: ['Master'] } }
  );
  assert.equal(result.eligibility.status, 'not_eligible');
  assert.equal(result.eligibility.eligible, false);
  assert.ok(result.reasons.some(reason => reason.includes('məcburi')));
});

test('learnable skills and languages are separated from fixed eligibility rules', () => {
  const result = evaluateEligibility(
    { skills: ['JavaScript'], languages: ['Azerbaijani'], citizenship: 'Azerbaijan' },
    { eligibility: { required_skills: ['Python'], languages: ['English'], citizenships: ['Azerbaijan'] } }
  );
  assert.equal(result.status, 'not_eligible');
  assert.ok(result.checks.find(check => check.key === 'required_skills').learnable);
  assert.ok(result.checks.find(check => check.key === 'languages').learnable);
  assert.equal(result.checks.find(check => check.key === 'citizenships').passed, true);
});

test('age eligibility treats unknown age as unknown and checks numeric boundaries', () => {
  assert.equal(evaluateEligibility({}, { eligibility: { min_age: 18, max_age: 25 } }).status, 'potentially_eligible');
  assert.equal(evaluateEligibility({ age: 17 }, { eligibility: { min_age: 18 } }).status, 'not_eligible');
  assert.equal(evaluateEligibility({ age: 18 }, { eligibility: { min_age: 18, max_age: 25 } }).status, 'eligible');
});

test('matching without profile data remains safe and low-confidence', () => {
  const result = scoreOpportunity({}, { skills: ['Python'], category: 'training', title: 'Python training', description: 'Learn Python', country: 'Online', format: 'Online', status: 'pending' });
  assert.ok(result.score >= 0 && result.score <= 100);
  assert.equal(result.eligibility.status, 'potentially_eligible');
  assert.ok(result.disclaimer);
});

test('all mandatory skills must be present, not just one', () => {
  const result = evaluateEligibility({ skills: ['Python'] }, { eligibility: { required_skills: ['Python', 'SQL'] } });
  assert.equal(result.status, 'not_eligible');
  assert.equal(result.checks[0].passed, false);
});
