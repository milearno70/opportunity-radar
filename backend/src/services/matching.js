'use strict';

const norm = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase().trim();
const list = value => Array.isArray(value) ? value : [];
const EDU = { bakalavr: 'bachelor', magistr: 'master', doktorantura: 'phd', 'orta təhsil': 'high school' };
const canon = v => EDU[norm(v)] || v;
const langNames = v => list(v).map(x => String(x).replace(/\s+(IELTS\s+[\d.]+|[ABC][12]|native)$/i, ''));
const contains = (values, expected) => list(values).some(value => norm(value) === norm(expected));

/**
 * Evaluate only explicitly declared mandatory criteria. Missing profile data is
 * UNKNOWN, never a pass. This result is advisory and cannot replace the source's
 * official eligibility decision.
 */
function evaluateEligibility(rawProfile = {}, opportunity = {}) {
  const profile = { ...rawProfile, education_level: canon(rawProfile.education_level), languages: langNames(rawProfile.languages) };
  const rules = opportunity.eligibility && typeof opportunity.eligibility === 'object'
    ? opportunity.eligibility : {};
  const checks = [];
  const addListRule = (key, actual, label, learnable = false) => {
    const expected = list(rules[key]).map(key.endsWith('_levels') ? canon : x => x);
    if (!expected.length) return;
    const known = actual !== undefined && actual !== null && actual !== '' && (!Array.isArray(actual) || actual.length > 0);
    const passed = known ? (Array.isArray(actual)
      ? (key === 'required_skills'
        ? expected.every(item => actual.some(value => norm(value) === norm(item)))
        : expected.some(item => actual.some(value => norm(value) === norm(item))))
      : expected.some(item => norm(item) === norm(actual))) : null;
    checks.push({ key, label, mandatory: true, passed, expected, actual: known ? actual : null, learnable });
  };

  addListRule('education_levels', profile.education_level, 'Təhsil səviyyəsi');
  addListRule('degree_levels', profile.education_level, 'Dərəcə səviyyəsi');
  addListRule('countries', profile.country, 'Yaşayış ölkəsi');
  addListRule('citizenships', profile.citizenship, 'Vətəndaşlıq');
  addListRule('languages', profile.languages, 'Dil biliyi', true);
  addListRule('required_skills', profile.skills, 'Məcburi bacarıqlar', true);

  if (Number.isFinite(Number(rules.min_age)) || Number.isFinite(Number(rules.max_age))) {
    const ageKnown = profile.age !== undefined && profile.age !== null && profile.age !== '' && Number.isFinite(Number(profile.age));
    let passed = null;
    if (ageKnown) passed = (rules.min_age == null || Number(profile.age) >= Number(rules.min_age)) &&
      (rules.max_age == null || Number(profile.age) <= Number(rules.max_age));
    checks.push({ key: 'age', label: 'Yaş tələbi', mandatory: true, passed,
      expected: { min: rules.min_age ?? null, max: rules.max_age ?? null }, actual: ageKnown ? Number(profile.age) : null, learnable: false });
  }

  const failed = checks.filter(check => check.passed === false);
  const unknown = checks.filter(check => check.passed === null);
  const status = failed.length ? 'not_eligible' : (unknown.length || checks.length === 0) ? 'potentially_eligible' : 'eligible';
  return {
    status,
    eligible: status === 'eligible',
    checks,
    mandatoryPassed: checks.filter(c => c.passed === true).length,
    mandatoryFailed: failed.length,
    mandatoryUnknown: unknown.length + (checks.length === 0 ? 1 : 0),
    disclaimer: 'Bu avtomatik ilkin qiymətləndirmədir. Rəsmi uyğunluq qərarı təşkilata məxsusdur.'
  };
}

function scoreOpportunity(profile = {}, opportunity = {}) {
  const skills = list(profile.skills).map(norm);
  const interests = list(profile.interests).map(norm);
  const wanted = [...new Set([...skills, ...interests].filter(value => value.length > 1))];
  const target = [...list(opportunity.skills), opportunity.category, opportunity.title, opportunity.description]
    .map(norm).join(' ');
  const matched = wanted.filter(value => target.includes(value));
  const matchedSkills = matched.filter(value => skills.includes(value));
  const skillScore = skills.length ? Math.min(40, matchedSkills.length / skills.length * 40) : 0;
  const matchedInterests = matched.filter(value => interests.includes(value));
  const interestScore = interests.length ? Math.min(25, matchedInterests.length / interests.length * 25) : 0;
  const country = norm(profile.country);
  const opportunityCountry = norm(opportunity.country);
  const remote = ['online', 'remote'].includes(norm(opportunity.format)) || ['online', 'remote'].includes(opportunityCountry);
  const countryFit = remote || (country && country === opportunityCountry) ? 15 : 0;
  const field = norm(profile.field_of_study);
  const fieldFit = field && target.includes(field) ? 10 : 0;
  const levelFit = profile.education_level ? 5 : 0;
  const verificationFit = opportunity.status === 'verified' ? 5 : 0;
  const eligibility = evaluateEligibility(profile, opportunity);
  const score = Math.max(0, Math.min(100, Math.round(skillScore + interestScore + countryFit + fieldFit + levelFit + verificationFit)));
  const missingSkills = list(opportunity.skills).filter(skill => !contains(profile.skills, skill));
  const reasons = [];
  if (matchedSkills.length) reasons.push(`Uyğun bacarıqlar: ${matchedSkills.slice(0, 5).join(', ')}.`);
  if (matchedInterests.length) reasons.push(`Maraqlar uyğun gəlir: ${matchedInterests.slice(0, 5).join(', ')}.`);
  if (countryFit) reasons.push('Ölkə və ya uzaqdan iştirak formatı uyğun gəlir.');
  if (eligibility.status === 'not_eligible') reasons.push('Ən azı bir məcburi uyğunluq şərti ödənilmir.');
  if (eligibility.status === 'potentially_eligible') reasons.push('Uyğunluğu təsdiqləmək üçün profil məlumatı çatışmır.');
  if (opportunity.status !== 'verified') reasons.push('Elan rəsmi moderator təsdiqindən keçməyib.');
  return {
    score, matchedSkills, matchedInterests, missingSkills, reasons, eligibility,
    matchLevel: score >= 75 ? 'strong' : score >= 45 ? 'partial' : 'low',
    method: 'transparent-rule-based-v2',
    disclaimer: 'Uyğunluq balı tövsiyə xarakterlidir; məcburi şərtlər ayrıca qiymətləndirilir və yekun qərar təşkilata məxsusdur.'
  };
}

module.exports = { scoreOpportunity, evaluateEligibility };
