'use strict';
const { evaluateEligibility } = require('./matching');

const norm = v => String(v ?? '').normalize('NFKC').toLocaleLowerCase().trim();
const list = v => Array.isArray(v) ? v : [];
// CEFR səviyyəsinin təxmini IELTS ekvivalenti (ümumi şkala kimi istifadə olunur).
const SCALE = { A1: 2.5, A2: 3.5, B1: 4.5, B2: 6.0, C1: 7.5, C2: 8.5, NATIVE: 9 };
const WEEKS_PER_BAND = 12; // kobud qiymət: 1 bal ≈ 12 həftə müntəzəm hazırlıq

function parseLanguage(entry) {
  const s = String(entry || '').trim();
  let m = s.match(/^(.+?)\s+IELTS\s+(\d(?:\.\d)?)$/i);
  if (m) return { language: m[1], ielts: Number(m[2]) };
  m = s.match(/^(.+?)\s+(A1|A2|B1|B2|C1|C2|native)$/i);
  if (m) return { language: m[1], level: m[2].toUpperCase() };
  return { language: s };
}
const requiredScore = r => r.ielts ?? SCALE[String(r.level || '').toUpperCase()] ?? null;
const requiredLabel = r => r.ielts ? `IELTS ${r.ielts}` : r.level;

function studentScore(profile, language) {
  const scores = list(profile.languages).map(parseLanguage)
    .filter(l => norm(l.language) === norm(language))
    .map(l => l.ielts ?? SCALE[l.level] ?? null).filter(v => v !== null);
  return scores.length ? Math.max(...scores) : null;
}
function studentLabel(profile, language) {
  const items = list(profile.languages).map(parseLanguage).filter(l => norm(l.language) === norm(language));
  return items.map(l => l.ielts ? `IELTS ${l.ielts}` : l.level).filter(Boolean).join(', ') || null;
}

// Elanın strukturlaşdırılmış şərtlərini və mətndə yazılmış IELTS/CEFR tələbini birləşdirir.
function languageRequirements(opp) {
  const rules = opp.eligibility && typeof opp.eligibility === 'object' ? opp.eligibility : {};
  const reqs = list(rules.language_requirements).filter(r => r && r.language && requiredScore(r) !== null);
  const text = `${opp.title || ''} ${opp.description || ''}`;
  const ielts = text.match(/IELTS[^0-9]{0,25}(\d(?:\.\d)?)/i);
  if (ielts && +ielts[1] >= 4 && +ielts[1] <= 9 && !reqs.some(r => r.ielts)) reqs.push({ language: 'English', ielts: +ielts[1], derived: true });
  const cefr = text.match(/(?:English|İngilis)[^.]{0,30}\b([ABC][12])\b/i);
  if (cefr && !reqs.length) reqs.push({ language: 'English', level: cefr[1].toUpperCase(), derived: true });
  return reqs;
}

function analyzeGaps(profile = {}, opp = {}) {
  const gaps = [], met = [];
  for (const r of languageRequirements(opp)) {
    const need = requiredScore(r), have = studentScore(profile, r.language);
    const item = { type: 'language', label: `${r.language}`, required: requiredLabel(r), current: studentLabel(profile, r.language), needScore: need, derived: !!r.derived };
    if (have === null) gaps.push({ ...item, status: 'unknown', missing: 'Profilinizdə bu dil üzrə səviyyə yoxdur' });
    else if (have >= need) met.push(item);
    else gaps.push({ ...item, status: 'gap', haveScore: have, missing: `${(need - have).toFixed(1)} bal fərq` });
  }
  const rules = opp.eligibility && typeof opp.eligibility === 'object' ? opp.eligibility : {};
  const own = new Set(list(profile.skills).map(norm));
  const expText = norm(list(profile.experience).map(e => `${e.title} ${e.description}`).join(' '));
  const mandatory = new Set(list(rules.required_skills).map(norm));
  for (const skill of [...new Set([...list(rules.required_skills), ...list(opp.skills)])]) {
    const item = { type: 'skill', label: skill, required: mandatory.has(norm(skill)) ? 'məcburi' : 'tövsiyə olunur', current: null };
    if (own.has(norm(skill))) met.push(item);
    else if (norm(skill).length > 2 && expText.includes(norm(skill))) met.push({ ...item, current: 'təcrübənizdə qeyd olunub' }); else gaps.push({ ...item, status: 'gap', missing: 'Bacarıq profilinizdə yoxdur' });
  }
  const eligibility = evaluateEligibility(profile, opp);
  const blockers = eligibility.checks.filter(c => c.passed === false && !c.learnable)
    .map(c => ({ label: c.label, expected: c.expected, actual: c.actual }));
  const total = gaps.length + met.length;
  return { gaps, met, blockers, eligibility,
    readiness: total ? Math.round(met.length / total * 100) : null,
    note: total ? null : 'Elanda strukturlaşdırılmış dil və ya bacarıq tələbi tapılmadı. Şərtləri rəsmi səhifədə yoxlayın.' };
}

function buildPlan(analysis, deadline, now = new Date()) {
  const steps = [], warnings = [];
  const weeksLeft = deadline ? Math.floor((new Date(String(deadline).slice(0, 10) + 'T00:00:00') - now) / 6048e5) : null;
  steps.push({ track: 'Ümumi', title: 'Rəsmi şərtləri təsdiqləyin', detail: 'Elanın orijinal səhifəsində tələb olunan sənədləri, dil sertifikatını və son tarixi yoxlayın.', from: 0, to: 1 });
  let langEnd = 0;
  for (const g of analysis.gaps.filter(g => g.type === 'language')) {
    if (g.status === 'unknown') { steps.push({ track: g.label, title: `${g.label} səviyyənizi müəyyənləşdirin`, detail: `Pulsuz diaqnostik test həll edib nəticəni profilinizə əlavə edin (tələb: ${g.required}).`, from: 0, to: 1 }); continue; }
    const weeks = Math.ceil((g.needScore - g.haveScore) * WEEKS_PER_BAND);
    steps.push({ track: g.label, title: `${g.label}: ${g.current} → ${g.required}`, detail: 'Həftədə 6–8 saat: dinləmə, oxu, yazı və danışıq üzrə növbəli məşq. Zəif bölməni müəyyən edib ona üstünlük verin.', from: 1, to: weeks });
    steps.push({ track: g.label, title: 'Tam həcmli məşq testləri', detail: 'Son 2–3 həftədə vaxt limiti ilə ən azı 2 tam test həll edin; nəticə hədəfdən aşağıdırsa, imtahanı təxirə salın.', from: Math.max(1, weeks - 3), to: weeks });
    steps.push({ track: g.label, title: 'Rəsmi imtahan', detail: 'İmtahan tarixini və nəticənin gəlmə müddətini əvvəlcədən araşdırıb yer ayırın; nəticə son tarixdən əvvəl əlinizdə olmalıdır.', from: weeks, to: weeks + 2 });
    langEnd = Math.max(langEnd, weeks + 2);
  }
  let skillWeeks = 1;
  for (const g of analysis.gaps.filter(g => g.type === 'skill')) {
    steps.push({ track: g.label, title: `${g.label}: əsasları öyrənin`, detail: 'Keyfiyyətli pulsuz kurs və ya rəsmi sənədlər üzrə 2–3 həftə.', from: skillWeeks, to: skillWeeks + 3 });
    steps.push({ track: g.label, title: `${g.label}: kiçik layihə ilə sübut edin`, detail: 'Nəticəni portfelinizə və ya CV-yə əlavə edə biləcəyiniz 1 həftəlik kiçik tapşırıq hazırlayın.', from: skillWeeks + 3, to: skillWeeks + 4 });
    skillWeeks += 4;
  }
  const core = Math.max(langEnd, skillWeeks, 2);
  steps.push({ track: 'Ümumi', title: 'Sənədləri hazırlayın', detail: 'CV, motivasiya məktubu və tövsiyə məktubları. Tövsiyəçilərə ən azı 2 həftə əvvəl müraciət edin.', from: Math.max(1, core - 2), to: core });
  steps.push({ track: 'Ümumi', title: 'Müraciəti göndərin', detail: 'Son tarixdən ən azı bir həftə əvvəl göndərin.', from: core, to: core + 1 });
  const totalWeeks = core + 1;
  if (weeksLeft !== null && weeksLeft < totalWeeks) warnings.push(weeksLeft < 0 ? 'Elanın son tarixi keçib.' : `Son tarixə təxminən ${weeksLeft} həftə qalıb, plan isə təxminən ${totalWeeks} həftə tələb edir. Növbəti dövrə hazırlaşın və ya daha yaxın imkanlara baxın.`);
  for (const b of analysis.blockers) warnings.push(`"${b.label}" şərti ödənilmir və hazırlıqla dəyişdirilə bilməz. Müraciətdən əvvəl təşkilatla dəqiqləşdirin.`);
  return { totalWeeks, weeksLeft, steps, warnings,
    disclaimer: 'Plan qayda əsaslıdır və təxminidir (1 IELTS balı ≈ 12 həftə). Fərdi irəliləyiş fərqli ola bilər.' };
}
module.exports = { analyzeGaps, buildPlan, parseLanguage, languageRequirements };
