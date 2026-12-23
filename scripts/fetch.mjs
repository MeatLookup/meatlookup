// Download this week's FSIS files into data/raw/ (blueprint §2).
//
//   node scripts/fetch.mjs                 live: read the FSIS directory page, find the CSV links by label
//   node scripts/fetch.mjs --docs          also save the FSIS documentation PDFs into docs/
//   node scripts/fetch.mjs --local <dir>   use files you downloaded yourself (mpi.csv, supplement.csv, recalls.json)
//
// Polite: one request at a time, a pause between requests, retries with backoff.
// Exit 1 (keep last week's site) if either CSV can't be found or doesn't look like a CSV.
// A failed recall download is NOT fatal: build-data falls back to last week's recalls.
import fs from 'node:fs';
import path from 'node:path';
import { p, loadConfig, parseArgs, readJSON, writeJSON, decodeEntities, stripHtml, fail } from './lib/util.mjs';
import { looksLikeCSV } from './lib/csv.mjs';

const args = parseArgs();
const cfg = loadConfig();
const RAW = p('data', 'raw');
fs.mkdirSync(RAW, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lastRequest = 0;

async function politeFetch(url, { tries = 4, accept = '*/*' } = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= tries; attempt++) {
    const wait = 1500 - (Date.now() - lastRequest);
    if (wait > 0) await sleep(wait);
    lastRequest = Date.now();
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': cfg.userAgent, Accept: accept, 'Accept-Language': 'en-US,en;q=0.8' },
        redirect: 'follow',
        signal: AbortSignal.timeout(180_000),
      });
      if (res.ok) return res;
      lastErr = new Error(`HTTP ${res.status} for ${url}`);
      if (res.status === 404 || res.status === 403) break; // retrying won't help
    } catch (e) {
      lastErr = e;
    }
    if (attempt < tries) {
      const backoff = 2000 * 2 ** (attempt - 1);
      console.warn(`  retry ${attempt}/${tries - 1} in ${backoff / 1000}s: ${lastErr.message}`);
      await sleep(backoff);
    }
  }
  throw lastErr;
}

// Find every link on the page with the text around it, so we can pick CSVs by their label
// ("Numerically by Establishment Number | CSV") instead of by file name, which FSIS changes.
function findLinks(html, baseUrl) {
  const links = [];
  const re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1];
    const href = attrs.match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    let url;
    try { url = new URL(decodeEntities(href), baseUrl); } catch { continue; }
    const extra = [attrs.match(/aria-label\s*=\s*["']([^"']+)["']/i)?.[1], attrs.match(/title\s*=\s*["']([^"']+)["']/i)?.[1]].filter(Boolean).join(' ');
    const label = `${stripHtml(m[2])} ${decodeEntities(extra)}`.replace(/\s+/g, ' ').trim();
    const before = stripHtml(html.slice(Math.max(0, m.index - 1500), m.index)).replace(/\s+/g, ' ');
    links.push({ url: url.href, ext: path.extname(url.pathname).toLowerCase(), label, context: before.slice(-200) });
  }
  return links;
}

export function pickCsvLinks(links) {
  const csvs = links.filter((l) => l.ext === '.csv');
  const SUP = /demographic|supplement/i;
  const DIR = /establishment\s*number|numerically/i;
  const nearest = (l, re) => { // distance from the end of the context to the last keyword hit (smaller = closer)
    const all = [...`${l.context} ${l.label}`.matchAll(new RegExp(re.source, 'gi'))];
    return all.length ? `${l.context} ${l.label}`.length - all.at(-1).index : Infinity;
  };
  const supplement = csvs.filter((l) => SUP.test(l.label)).concat(csvs.filter((l) => !SUP.test(l.label) && SUP.test(l.context)))
    .sort((a, b) => (SUP.test(b.label) - SUP.test(a.label)) || nearest(a, SUP) - nearest(b, SUP))[0] ?? null;
  const directory = csvs.filter((l) => l !== supplement && (DIR.test(l.label) || DIR.test(l.context)) && !SUP.test(l.label))
    .filter((l) => nearest(l, DIR) <= nearest(l, SUP)) // the heading closest to the link is the directory one
    .sort((a, b) => (DIR.test(b.label) - DIR.test(a.label)) || nearest(a, DIR) - nearest(b, DIR))[0]
    ?? csvs.find((l) => l !== supplement && /establishment_?number|by_?est/i.test(l.url)) ?? null;
  return { directory, supplement };
}

async function saveCsv(link, name) {
  console.log(`→ ${name}: ${link.url}\n  label: "${link.label || link.context.slice(-80)}"`);
  const res = await politeFetch(link.url, { accept: 'text/csv,*/*' });
  const buf = Buffer.from(await res.arrayBuffer());
  const text = buf.toString('utf8');
  if (!looksLikeCSV(text)) throw new Error(`${name} download is not a CSV (got ${text.slice(0, 80).replace(/\s+/g, ' ')}…)`);
  fs.writeFileSync(path.join(RAW, name), buf);
  const rows = text.split('\n').length - 1;
  console.log(`  saved ${(buf.length / 1024).toFixed(0)} KB, ~${rows} rows`);
  return { url: link.url, label: link.label, lastModified: res.headers.get('last-modified'), bytes: buf.length };
}

async function saveRecalls() {
  try {
    console.log(`→ recalls.json: ${cfg.fsis.recallApi}`);
    const res = await politeFetch(cfg.fsis.recallApi, { accept: 'application/json' });
    const text = await res.text();
    const data = JSON.parse(text);
    const n = Array.isArray(data) ? data.length : (data?.data?.length ?? 0);
    if (!n) throw new Error('recall feed parsed but was empty');
    fs.writeFileSync(path.join(RAW, 'recalls.json'), text);
    console.log(`  saved ${n} recall records`);
    return { ok: true, url: cfg.fsis.recallApi, count: n };
  } catch (e) {
    console.warn(`⚠ recall feed failed (${e.message}). build-data will reuse last week's recalls.`);
    try { fs.unlinkSync(path.join(RAW, 'recalls.json')); } catch {}
    return { ok: false, error: e.message };
  }
}

async function saveDocs(links) {
  const pdfs = links.filter((l) => l.ext === '.pdf' && /document|dictionary|definition|data|supplement|demographic|directory/i.test(`${l.label} ${l.url}`));
  fs.mkdirSync(p('docs'), { recursive: true });
  for (const l of pdfs) {
    try {
      const res = await politeFetch(l.url, { accept: 'application/pdf' });
      const name = path.basename(new URL(l.url).pathname);
      fs.writeFileSync(p('docs', name), Buffer.from(await res.arrayBuffer()));
      console.log(`  doc saved: docs/${name}`);
    } catch (e) { console.warn(`  doc failed: ${l.url} (${e.message})`); }
  }
}

async function main() {
  const manifest = { fetchedAt: new Date().toISOString(), mode: 'live', sources: {} };

  if (args.local) {
    // Files downloaded by hand (e.g. in a browser when FSIS blocks automated clients), or test fixtures.
    const dir = path.resolve(String(args.local));
    manifest.mode = 'local';
    manifest.localDir = dir;
    for (const name of ['mpi.csv', 'supplement.csv']) {
      const src = path.join(dir, name);
      if (!fs.existsSync(src)) fail(`--local: ${src} not found. Keeping last week's site.`);
      const text = fs.readFileSync(src, 'utf8');
      if (!looksLikeCSV(text)) fail(`--local: ${src} doesn't look like a CSV.`);
      fs.copyFileSync(src, path.join(RAW, name));
      manifest.sources[name] = { file: src, lastModified: fs.statSync(src).mtime.toUTCString(), bytes: text.length };
    }
    const rec = path.join(dir, 'recalls.json');
    if (fs.existsSync(rec)) {
      fs.copyFileSync(rec, path.join(RAW, 'recalls.json'));
      manifest.recalls = { ok: true, file: rec };
    } else {
      try { fs.unlinkSync(path.join(RAW, 'recalls.json')); } catch {}
      manifest.recalls = { ok: false, error: 'no recalls.json in local dir' };
    }
    if (fs.existsSync(path.join(dir, 'FIXTURE'))) manifest.fixture = true;
    writeJSON(path.join(RAW, 'manifest.json'), manifest);
    console.log(`✔ copied local files from ${dir}${manifest.fixture ? ' (TEST FIXTURES: not real data)' : ''}`);
    return;
  }

  // 1. The directory page gives us both CSV links (picked by label). If it's blocked, carry on with fallbacks.
  console.log(`→ directory page: ${cfg.fsis.directoryPage}`);
  let links = [], picked = { directory: null, supplement: null };
  try {
    const html = await (await politeFetch(cfg.fsis.directoryPage, { accept: 'text/html' })).text();
    links = findLinks(html, cfg.fsis.directoryPage);
    picked = pickCsvLinks(links);
  } catch (e) {
    console.warn(`⚠ directory page failed (${e.message}); trying fallbacks.`);
  }
  // Emergency overrides, then the last links that worked (data/state/sources.json).
  const known = readJSON(p('data', 'state', 'sources.json'), {});
  if (process.env.MPI_CSV_URL) picked.directory = { url: process.env.MPI_CSV_URL, label: 'MPI_CSV_URL override', context: '' };
  if (process.env.SUPPLEMENT_CSV_URL) picked.supplement = { url: process.env.SUPPLEMENT_CSV_URL, label: 'SUPPLEMENT_CSV_URL override', context: '' };
  if (!picked.supplement && known.supplement) picked.supplement = { url: known.supplement, label: 'last known supplement link', context: '' };

  // 2. Directory: the CSV, else the MPI API (JSON, GET only).
  try {
    if (!picked.directory) throw new Error('no directory CSV link found');
    manifest.sources['mpi.csv'] = await saveCsv(picked.directory, 'mpi.csv');
  } catch (e) {
    console.warn(`⚠ directory CSV: ${e.message}. Trying the MPI API.`);
    try { manifest.sources['mpi.csv'] = await saveMpiApi(); }
    catch (e2) { fail(`MPI Directory unavailable (CSV and API: ${e2.message}). Keeping last week's site.\n  Download the CSVs in a browser and use --local, or commit them to data/manual/.`); }
  }

  // 3. Supplement (Establishment Demographic Data): CSV only, no API.
  if (!picked.supplement) fail("Could not find the Establishment Demographic (supplement) CSV link. Keeping last week's site.");
  try { manifest.sources['supplement.csv'] = await saveCsv(picked.supplement, 'supplement.csv'); }
  catch (e) { fail(`Supplement CSV failed (${e.message}). Keeping last week's site.`); }

  manifest.recalls = await saveRecalls();
  if (args.docs && links.length) await saveDocs(links);
  writeJSON(path.join(RAW, 'manifest.json'), manifest);
  writeJSON(p('data', 'state', 'sources.json'), {
    directory: manifest.sources['mpi.csv'].url, supplement: manifest.sources['supplement.csv'].url, savedAt: manifest.fetchedAt,
  });
  console.log('✔ fetch done');
}

// MPI API -> mpi.csv, so build-data reads it like the CSV. Field names are taken as the API gives them;
// build-data matches them by name pattern and check.mjs stops the build if required ones are missing.
export function apiToCsv(json) {
  const rows = Array.isArray(json) ? json : (json?.data ?? json?.establishments ?? json?.results ?? json?.items);
  if (!Array.isArray(rows) || !rows.length) throw new Error('API returned no establishment list');
  const flat = rows.map((r) => {
    const o = {};
    for (const [k, v] of Object.entries(r ?? {})) o[k] = Array.isArray(v) ? v.join('; ') : v && typeof v === 'object' ? JSON.stringify(v) : (v ?? '');
    return o;
  });
  const headers = [...new Set(flat.flatMap((o) => Object.keys(o)))];
  const cell = (v) => { const t = String(v); return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  return [headers.map(cell).join(','), ...flat.map((o) => headers.map((h) => cell(o[h] ?? '')).join(','))].join('\n') + '\n';
}

async function saveMpiApi() {
  console.log(`→ mpi.csv from API: ${cfg.fsis.mpiApi}`);
  const res = await politeFetch(cfg.fsis.mpiApi, { accept: 'application/json' });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { throw new Error(`API did not return JSON (got ${text.slice(0, 60).replace(/\s+/g, ' ')}…)`); }
  fs.writeFileSync(path.join(RAW, 'mpi-api.json'), text); // kept for inspection
  const csv = apiToCsv(json);
  fs.writeFileSync(path.join(RAW, 'mpi.csv'), csv);
  console.log(`  saved ${csv.split('\n').length - 2} establishments from the API`);
  return { url: cfg.fsis.mpiApi, label: 'MPI API', lastModified: res.headers.get('last-modified'), bytes: text.length };
}

if (process.argv[1] && import.meta.url === new URL(`file://${path.resolve(process.argv[1])}`).href) {
  main().catch((e) => fail(e.stack || e.message));
}
