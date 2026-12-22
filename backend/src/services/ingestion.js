const Parser = require('rss-parser');
const pool = require('../db/pool');
const { allowedUrl } = require('../config/sources');
const { clean, guessCategory, extractLinks } = require('../lib/extract-links');
const parser = new Parser();
const headers = { 'User-Agent': 'OpportunityRadarBot/1.0 (+contact: admin@opportunityradar.az)' };

// Hər yönləndirmə addımında host yenidən yoxlanılır.
async function fetchPage(value) {
  let url = allowedUrl(value);
  for (let hop = 0; url && hop < 4; hop++) {
    const res = await fetch(url, { headers, redirect: 'manual', signal: AbortSignal.timeout(12000) });
    if (res.status >= 300 && res.status < 400) { url = allowedUrl(new URL(res.headers.get('location') || '', url).href); continue; }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { body: (await res.text()).slice(0, 2_000_000), url: url.href };
  }
  throw new Error('Mənbə URL-i və ya yönləndirmə icazə verilən siyahıda deyil.');
}
const fromFeed = async xml => ((await parser.parseString(xml)).items || []).slice(0, 40).map(i => ({
  title: clean(i.title, 240), link: i.link, externalId: i.guid || i.id,
  description: clean(i.contentSnippet || i.content || i.summary, 3000),
  category: guessCategory(`${i.title} ${i.link}`) || 'training',
  publishedAt: i.isoDate
}));

// Köhnə elanlar: başlıqdakı bütün illər keçmişdədir və ya RSS tarixi 1 ildən köhnədir.
function isStale(item, now = new Date()) {
  const years = (item.title.match(/\b20\d{2}\b/g) || []).map(Number);
  if (years.length) return Math.max(...years) < now.getFullYear();
  return !!item.publishedAt && now - new Date(item.publishedAt) > 365 * 864e5;
}

async function readItems(source) {
  const page = await fetchPage(source.url);
  if (source.source_type === 'rss') return fromFeed(page.body);
  const feedTag = page.body.match(/<link\b[^>]*application\/(?:rss|atom)\+xml[^>]*>/i)?.[0];
  const feedHref = feedTag?.match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
  if (feedHref) {
    try {
      const items = await fromFeed((await fetchPage(new URL(feedHref, page.url).href)).body);
      const relevant = items.filter(i => guessCategory(`${i.title} ${i.link}`));
      if (relevant.length) return relevant;
    } catch { /* RSS işləmirsə HTML linklərinə keçilir */ }
  }
  return extractLinks(page.body, page.url);
}

async function ingestSource(source) {
  const items = await readItems(source);
  let created = 0;
  for (const item of items) {
    const link = allowedUrl(item.link);
    if (!link || item.title.length < 8 || isStale(item)) continue;
    const result = await pool.query(
      `INSERT INTO opportunities(title,organization,category,description,country,format,application_url,source_id,source_url,external_id,status)
       VALUES($1,$2,$3,$4,$8,NULL,$5,$6,$5,$7,'pending') ON CONFLICT(source_id,external_id) DO NOTHING`,
      [item.title, source.name, item.category, item.description || 'Mənbədən avtomatik toplanmış elan. Şərtləri orijinal səhifədə yoxlayın.', link.href, source.id, String(item.externalId || link.href).slice(0, 500), link.hostname.endsWith('.az') ? 'Azerbaijan' : null]);
    created += result.rowCount;
  }
  const found = items.length;
  await pool.query("UPDATE sources SET last_synced_at=NOW(),last_status='success',last_error=NULL WHERE id=$1", [source.id]);
  await pool.query("INSERT INTO ingestion_logs(source_id,status,items_found,items_created,message) VALUES($1,'success',$2,$3,'Sinxronizasiya tamamlandı')", [source.id, found, created]);
  return { found, created };
}

async function ingestAll() {
  const q = await pool.query("SELECT * FROM sources WHERE active=true AND source_type IN ('rss','html')");
  const results = [];
  for (const source of q.rows) {
    try { results.push({ source: source.name, ...await ingestSource(source) }); }
    catch (e) {
      const message = clean(e.message, 500);
      await pool.query("UPDATE sources SET last_synced_at=NOW(),last_status='error',last_error=$2 WHERE id=$1", [source.id, message]);
      await pool.query("INSERT INTO ingestion_logs(source_id,status,message) VALUES($1,'error',$2)", [source.id, message]);
      results.push({ source: source.name, error: message });
    }
  }
  return results;
}
module.exports = { ingestAll, ingestSource, isStale };
