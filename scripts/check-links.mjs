#!/usr/bin/env node
// Link check for dist/: every internal link must lead somewhere real.
// Errors (exit 1): missing target file, #fragment with no such id on the target page, a link back to the page it
// is on ("clicked and nothing happened"; only aria-current="page" "you are here" links and #anchors to an existing id
// are fine, a ?query to the same page never is), empty href, href="#", javascript:.
// External links are only counted per domain, never fetched.
// Intentional cases go in scripts/check-links-allow.json (see the reason field of each entry).
// Usage: node scripts/check-links.mjs [distDir] [--list-external] [--max N]
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const args = process.argv.slice(2);
const dist = args.find(a => !a.startsWith('--') && !/^\d+$/.test(a)) || join(root, 'dist');
const listExternal = args.includes('--list-external');
const maxIdx = args.indexOf('--max');
const maxShow = maxIdx >= 0 ? Number(args[maxIdx + 1]) : 40;
const siteUrl = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8')).siteUrl.replace(/\/$/, '');
const siteHost = new URL(siteUrl).host;
const allow = loadAllow();

if (!existsSync(join(dist, 'index.html'))) { console.error(`✖ check-links: no ${dist}/index.html, build first`); process.exit(1); }

const t0 = Date.now();
const htmlFiles = [];
const allFiles = new Set();
walk(dist);

// pass 1: read every page once, keep its ids and its links
const ids = new Map();   // page path -> Set of ids
const pages = [];        // { path, links }
for (const f of htmlFiles) {
  const html = readFileSync(f, 'utf8');
  const path = pagePath(f);
  ids.set(path, idsOf(html));
  pages.push({ path, links: linksOf(html) });
}

const problems = { missing: [], fragment: [], deadEnd: [], empty: [], allowed: [] };
const external = new Map();
const schemes = new Map();
let internalCount = 0;
let hereCount = 0;

for (const { path, links } of pages) {
  for (const l of links) checkLink(path, l);
}
checkSitemap();
checkJsLiterals();

const ms = Date.now() - t0;
const errors = problems.missing.length + problems.fragment.length + problems.deadEnd.length + problems.empty.length;
console.log(`check-links: ${htmlFiles.length} pages, ${internalCount} internal links, ${[...external.values()].reduce((a, b) => a + b, 0)} external links, ${ms} ms`);
report('Missing target (file not in dist)', problems.missing);
report('#fragment with no matching id on the target page', problems.fragment);
report('Dead end (link back to the page it is on)', problems.deadEnd);
report('Empty href, href="#" or javascript:', problems.empty);
console.log(`  "you are here" self links (aria-current="page", not errors): ${hereCount}`);
if (problems.allowed.length) console.log(`  allowed by scripts/check-links-allow.json: ${problems.allowed.length} (${[...new Set(problems.allowed.map(p => p.allow))].join('; ')})`);
const unusedAllow = allow.filter(a => !a.used);
for (const a of unusedAllow) console.log(`  ! allowlist entry never matched (remove it?): ${JSON.stringify(a.raw)}`);
const ext = [...external].sort((a, b) => b[1] - a[1]);
console.log(`  external domains: ${ext.length}${listExternal ? '' : ' (top 10; --list-external for all)'}`);
for (const [d, n] of listExternal ? ext : ext.slice(0, 10)) console.log(`    ${String(n).padStart(7)}  ${d}`);
if (schemes.size) console.log(`  other schemes: ${[...schemes].map(([s, n]) => `${s} ${n}`).join(', ')}`);
if (errors) { console.error(`✖ check-links: ${errors} broken or dead-end link(s)`); process.exit(1); }
console.log('✔ check-links: every internal link leads somewhere');

// ---------- helpers ----------

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p);
    else {
      allFiles.add('/' + relative(dist, p).split(sep).join('/'));
      if (name.endsWith('.html')) htmlFiles.push(p);
    }
  }
}

// dist/a/b/index.html -> /a/b/ ; dist/404.html -> /404.html
function pagePath(f) {
  const rel = '/' + relative(dist, f).split(sep).join('/');
  return rel.endsWith('/index.html') ? rel.slice(0, -'index.html'.length) : rel;
}

// the file a URL path is served from, or null
function fileFor(p) {
  let path;
  try { path = decodeURIComponent(p); } catch { path = p; }
  if (path.endsWith('/')) return allFiles.has(path + 'index.html') ? path + 'index.html' : null;
  if (allFiles.has(path)) return path;
  if (allFiles.has(path + '/index.html')) return path + '/index.html'; // GitHub Pages redirects /x to /x/
  if (allFiles.has(path + '.html')) return path + '.html';
  return null;
}

function pageOfFile(file) { return file.endsWith('/index.html') ? file.slice(0, -'index.html'.length) : file; }

function idsOf(html) {
  const s = new Set();
  const re = /\s(?:id|name)\s*=\s*["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(html))) s.add(m[1]);
  return s;
}

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? decode(m[1] ?? m[2] ?? m[3] ?? '') : null;
}

function decode(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

function textOf(inner, tag) {
  const t = decode(inner.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  return (t || attr(tag, 'aria-label') || attr(tag, 'title') || '(no text)').slice(0, 70);
}

function linksOf(html) {
  const out = [];
  // strip scripts' bodies (JSON-LD and inline JS) and comments so their strings are not read as tags
  const body = html.replace(/<!--[\s\S]*?-->/g, '').replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>');
  let m;
  const aRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  while ((m = aRe.exec(body))) {
    const tag = m[1];
    const href = attr(tag, 'href');
    if (href === null) continue; // <a> without href is not a link
    out.push({ kind: 'a', url: href, text: textOf(m[2], tag), tag });
  }
  const tagRe = /<(link|img|script|source|iframe|form|video|audio|use|image)\b([^>]*)>/gi;
  while ((m = tagRe.exec(body))) {
    const el = m[1].toLowerCase(), tag = m[2];
    if (el === 'link') {
      const href = attr(tag, 'href');
      const rel = (attr(tag, 'rel') || '').toLowerCase();
      if (href !== null && !/preconnect|dns-prefetch/.test(rel)) out.push({ kind: `link[${rel}]`, url: href, text: '' });
      continue;
    }
    if (el === 'form') {
      const action = attr(tag, 'action');
      if (action !== null) out.push({ kind: 'form', url: action, text: attr(tag, 'class') || attr(tag, 'id') || '' });
      continue;
    }
    for (const a of ['src', 'href', 'xlink:href', 'poster']) {
      const v = attr(tag, a);
      if (v !== null && v !== '') out.push({ kind: el, url: v, text: '' });
    }
    const srcset = attr(tag, 'srcset');
    if (srcset) for (const part of srcset.split(',')) {
      const u = part.trim().split(/\s+/)[0];
      if (u) out.push({ kind: `${el}[srcset]`, url: u, text: '' });
    }
  }
  // og:image / og:url and similar meta pointing at our own site
  const metaRe = /<meta\b([^>]*)>/gi;
  while ((m = metaRe.exec(body))) {
    const c = attr(m[1], 'content');
    if (c && c.startsWith(siteUrl + '/')) out.push({ kind: 'meta', url: c, text: attr(m[1], 'property') || attr(m[1], 'name') || '' });
  }
  // JSON-LD "url"/"item" values on our own site
  const ldRe = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  while ((m = ldRe.exec(html))) {
    const r = /"(?:url|item|contentUrl)"\s*:\s*"([^"]+)"/g;
    let u;
    while ((u = r.exec(m[1]))) if (u[1].startsWith(siteUrl + '/') || u[1] === siteUrl) out.push({ kind: 'json-ld', url: u[1], text: '' });
  }
  return out;
}

function checkLink(page, l) {
  const raw = l.url.trim();
  if (l.kind === 'a' || l.kind === 'form') {
    if (raw === '' || raw === '#' || /^javascript:/i.test(raw)) {
      if (l.kind === 'form' && raw === '') return; // empty action = submit to self, JS forms
      return flag('empty', page, l, raw);
    }
  }
  const scheme = raw.match(/^([a-z][a-z0-9+.-]*):/i);
  let path, query = '', frag = null;
  if (scheme && !/^https?$/i.test(scheme[1])) { schemes.set(scheme[1].toLowerCase(), (schemes.get(scheme[1].toLowerCase()) || 0) + 1); return; }
  if (/^(https?:)?\/\//i.test(raw)) {
    let u;
    try { u = new URL(raw, siteUrl); } catch { return flag('missing', page, l, raw, 'bad URL'); }
    if (u.host !== siteHost && u.host !== 'www.' + siteHost) { external.set(u.host, (external.get(u.host) || 0) + 1); return; }
    path = u.pathname; query = u.search; frag = u.hash ? u.hash.slice(1) : null;
  } else {
    const hashAt = raw.indexOf('#');
    let rest = raw;
    if (hashAt >= 0) { frag = raw.slice(hashAt + 1); rest = raw.slice(0, hashAt); }
    const qAt = rest.indexOf('?');
    if (qAt >= 0) { query = rest.slice(qAt); rest = rest.slice(0, qAt); }
    if (rest === '') path = page;
    else if (rest.startsWith('/')) path = rest;
    else path = new URL(rest, siteUrl + page).pathname;
  }
  internalCount++;
  const file = fileFor(path);
  if (!file) return flag('missing', page, l, raw);
  const target = pageOfFile(file);
  if (frag !== null && frag !== '' && file.endsWith('.html')) {
    let f = frag;
    try { f = decodeURIComponent(frag); } catch {}
    const tIds = ids.get(target);
    if (tIds && !tIds.has(f) && f !== 'top') return flag('fragment', page, l, raw, `no id="${f}" on ${target}`);
  }
  if (l.kind !== 'a') return;
  if (target !== page) return;
  // same page: fine as a pure in-page jump to an existing id, or as a "you are here" marker
  // (aria-current="page": current nav tab, tile, year chip). A ?query to the same page reloads it: always an error.
  if (frag && !query) return;
  if (!query && !frag && /\saria-current\s*=\s*["']page["']/i.test(l.tag)) { hereCount++; return; }
  flag('deadEnd', page, l, raw);
}

function flag(type, page, l, href, note = '') {
  const hit = allow.find(a => a.type.includes(type) && a.page.test(page) && a.href.test(href) && (!a.text || a.text.test(l.text || '')));
  if (hit) { hit.used = true; problems.allowed.push({ allow: hit.reason }); return; }
  problems[type].push({ page, href, text: l.text, kind: l.kind, note });
}

function checkSitemap() {
  const sm = join(dist, 'sitemap.xml');
  if (!existsSync(sm)) return flag('missing', '/sitemap.xml', { kind: 'sitemap', text: '' }, '/sitemap.xml', 'no sitemap');
  const xml = readFileSync(sm, 'utf8');
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    internalCount++;
    const u = new URL(decode(m[1]));
    if (u.host !== siteHost) { flag('missing', '/sitemap.xml', { kind: 'sitemap', text: '' }, m[1], 'not our host'); continue; }
    if (!fileFor(u.pathname)) flag('missing', '/sitemap.xml', { kind: 'sitemap', text: '' }, m[1]);
  }
  const robots = join(dist, 'robots.txt');
  if (existsSync(robots)) for (const m of readFileSync(robots, 'utf8').matchAll(/^Sitemap:\s*(\S+)/gim)) {
    const u = new URL(m[1]);
    if (!fileFor(u.pathname)) flag('missing', '/robots.txt', { kind: 'robots', text: '' }, m[1]);
  }
}

// fixed asset paths written as string literals in our JS (fetch('/data/x.json'), '/img/x.webp')
function checkJsLiterals() {
  for (const f of allFiles) {
    if (!f.endsWith('.js')) continue;
    const js = readFileSync(join(dist, f), 'utf8');
    for (const m of js.matchAll(/["'`](\/(?:data|img|js|css|audio)\/[A-Za-z0-9_./-]+\.[a-z0-9]{2,5})["'`]/g)) {
      internalCount++;
      if (!fileFor(m[1])) flag('missing', f, { kind: 'js', text: '' }, m[1]);
    }
  }
}

function report(title, list) {
  if (!list.length) { console.log(`  ${title}: 0`); return; }
  console.log(`  ${title}: ${list.length}`);
  // group identical (href, text) on many pages so thousands of facility pages print as one line
  const groups = new Map();
  for (const p of list) {
    // key: the href with the page's own path (or a state/est/company slug) wildcarded, numbers in the text ignored
    const href = p.href.split(/[?#]/)[0] === p.page ? '(this page)' + p.href.slice(p.page.length) : p.href.replace(/\/(state|est|company)\/[^/?#]+/, '/$1/*');
    const k = `${p.kind}\u0000${href}\u0000${p.text.replace(/[\d,]+/g, 'N')}\u0000${p.note}`;
    const g = groups.get(k) || { ...p, n: 0, pages: [] };
    g.n++; if (g.pages.length < 3) g.pages.push(p.page);
    groups.set(k, g);
  }
  const sorted = [...groups.values()].sort((a, b) => b.n - a.n);
  for (const g of sorted.slice(0, maxShow)) {
    console.log(`    ${g.n > 1 ? `${g.n} pages, e.g. ` : ''}${g.pages.join(' ')}  <${g.kind}> "${g.text}" -> ${g.href}${g.note ? `  (${g.note})` : ''}`);
  }
  if (sorted.length > maxShow) console.log(`    ... ${sorted.length - maxShow} more groups (--max N)`);
}

function loadAllow() {
  const f = join(here, 'check-links-allow.json');
  if (!existsSync(f)) return [];
  const list = JSON.parse(readFileSync(f, 'utf8')).allow || [];
  for (const a of list) if (!a.reason) { console.error(`✖ check-links: allowlist entry without a reason: ${JSON.stringify(a)}`); process.exit(1); }
  return list.map(a => ({
    raw: a,
    type: [].concat(a.type || ['deadEnd']),
    page: new RegExp(a.page || '.*'),
    href: new RegExp(a.href || '.*'),
    text: a.text ? new RegExp(a.text) : null,
    reason: a.reason || '(no reason given)',
    used: false,
  }));
}
