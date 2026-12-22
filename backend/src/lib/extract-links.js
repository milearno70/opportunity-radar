const clean = (s, max = 4000) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim().slice(0, max);
const RULES = [
  ['internship', /təcrübə|staj|intern/i],
  ['scholarship', /təqaüd|scholarship|fellowship/i],
  ['exchange', /mübadilə|exchange|erasmus/i],
  ['hackathon', /hakaton|hackathon/i],
  ['volunteer', /könüllü|konullu|volunteer/i],
  ['grant', /qrant|grant/i],
  ['job', /vakansiya|vacanc|iş elanı|\/jobs?\//i],
  ['training', /təlim|training|müsabiqə|competition/i]
];
const guessCategory = text => RULES.find(([, re]) => re.test(text))?.[0] || null;
// HTML səhifədən imkana oxşayan linkləri çıxarır (JavaScript ilə yüklənən məzmun görünmür).
function extractLinks(html, baseUrl, limit = 20) {
  const found = new Map();
  for (const [, href, inner] of String(html).matchAll(/<a\b[^>]*?\shref\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = clean(inner, 240);
    if (title.length < 15) continue;
    let link;
    try { link = new URL(href.replace(/&amp;/g, '&'), baseUrl); } catch { continue; }
    if (link.pathname === '/') continue;
    const category = guessCategory(`${title} ${link.pathname}`);
    if (category) found.set(link.href, { title, link: link.href, category });
    if (found.size >= limit) break;
  }
  return [...found.values()];
}
module.exports = { clean, guessCategory, extractLinks };
