// /recalls/ and /recalls/<year>/ (v2 design, owner mockup "Recalls · wide", 2026-12-23). CSS: static/css/lay-recalls.css
// (body.lay-rc), filter and search: static/js/recalls.js. Real data only: every number comes from data/out/recalls.json.
// "Active" is FSIS's own flag (field_active_notice), never a guess from the date.
import { esc, fmtDate } from './util.mjs';
import { STATES } from './states.mjs';
import { chev } from './icons.mjs';

const CODE_BY_NAME = Object.fromEntries(Object.entries(STATES).map(([c, n]) => [n.toLowerCase(), c]));
const num = (n) => Number(n).toLocaleString('en-US');

// Class key for the dot, chip colour and filter: c1, c2, c3, pha (else other).
export function recallKind(r) {
  const c = String(r.classification || r.type || '');
  if (/public health alert/i.test(c)) return 'pha';
  if (/class iii\b/i.test(c)) return 'c3';
  if (/class ii\b/i.test(c)) return 'c2';
  if (/class i\b/i.test(c)) return 'c1';
  return 'other';
}
const KIND_LABEL = { c1: 'Class I', c2: 'Class II', c3: 'Class III', pha: 'Public health alert' };
const isAlert = (r) => recallKind(r) === 'pha';

// FSIS titles start "FSIS Issues Public Health Alert For ..." (the chip already says so): keep the rest.
function shortTitle(t) {
  const s = String(t || '').replace(/^FSIS Issues Public Health Alert (for|For)\s+/, '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
// Reasons as FSIS lists them, comma separated; sentence case, "Unreported Allergens" as "Undeclared allergens".
function reasons(r) {
  return [...new Set(String(r.reason || '').split(/\s*,\s*/).filter((x) => x && x !== 'null').map((x) => {
    if (/^unreported allergens$/i.test(x)) return 'Undeclared allergens';
    const l = x.toLowerCase();
    return l.charAt(0).toUpperCase() + l.slice(1);
  }))].slice(0, 3);
}
// More than one state: two-letter codes (the mockup's "AZ, AR, CO"); one state or "Nationwide": as written.
function statesText(s) {
  const parts = String(s || '').split(/\s*,\s*/).filter(Boolean);
  if (parts.length < 2) return parts[0] ?? '';
  return parts.map((x) => CODE_BY_NAME[x.toLowerCase()] ?? x).join(', ');
}

export function recallRow(r, { facByKey, cfg }) {
  const k = recallKind(r);
  const url = r.url || cfg.fsis.recallsPage;
  const plantChip = (f) => `<a class="rc-plant" href="${f.url}"><span class="mono">${esc(f.primary)}</span> ${esc(f.company)}${f.inactive ? ' <span class="rc-gone">(no longer active)</span>' : ''}<span aria-hidden="true"> ›</span></a>`;
  const plants = (keys) => keys.map((x) => facByKey.get(x)).filter(Boolean);
  const byNum = plants(r.numberMatches ?? []);
  const byName = plants(r.nameMatches ?? []);
  const chips = [
    r.active ? '<span class="rc-tag rc-tag-act">Active</span>' : '',
    KIND_LABEL[k] ? `<span class="rc-tag rc-tag-${k}">${KIND_LABEL[k]}</span>` : (r.type ? `<span class="rc-tag">${esc(r.type)}</span>` : ''),
    ...reasons(r).map((x) => `<span class="rc-tag">${esc(x)}</span>`),
  ].join('');
  const metaLine = [r.date ? fmtDate(r.date) : '', statesText(r.states), r.number ? `FSIS ${r.number}` : ''].filter(Boolean).map(esc).join(' · ');
  const search = [r.title, r.company, r.number, r.states, r.reason, ...(r.estNumbersInText ?? []), ...[...byNum, ...byName].flatMap((f) => [f.company, ...f.numbers])].filter(Boolean).join(' ').toLowerCase();
  return `<li class="rc-row" data-k="${k}"${r.active ? ' data-a="1"' : ''} data-s="${esc(search)}">
<span class="rc-dot rc-dot-${k}" aria-hidden="true"></span>
<div class="rc-body">
<p class="rc-tags">${chips}</p>
<h3 class="rc-t"><a href="${esc(url)}" rel="nofollow noopener" target="_blank">${esc(shortTitle(r.title))}</a></h3>
${metaLine ? `<p class="rc-meta">${metaLine}</p>` : ''}
${byNum.length ? `<p class="rc-plants"><span class="rc-plab">Recall notice lists this EST number:</span> ${byNum.map(plantChip).join(' ')}</p>` : ''}
${byName.length ? `<p class="rc-plants"><span class="rc-plab rc-maybe">Possibly related (company name match):</span> ${byName.map(plantChip).join(' ')}</p>` : ''}
</div>${chev()}
</li>`;
}

// List block: filter chips, count line, rows, empty state. Search box is in the hero (/recalls/) or the head (year pages).
function listBlock(rows, list, { scope, ctx, title, search = '', foot = '' }) {
  const btn = (f, label, on = false) => `<button type="button" class="rc-f" data-f="${f}" aria-pressed="${on}">${label}</button>`;
  return `<section class="rc-list" aria-labelledby="rc-latest">
<div class="rc-lhead">
<h2 id="rc-latest">${title}</h2>
<div class="rc-fs rc-js" role="group" aria-label="Show">${btn('', 'All', true)}${btn('active', 'Active')}${btn('c1', 'Class I')}${btn('pha', 'Alerts')}</div>
<p class="rc-count" id="rc-count" aria-live="polite" data-scope="${esc(scope)}">Showing ${num(rows.length)} of ${num(rows.length)} ${esc(scope)} · newest first</p>
</div>
${search}
<ul class="rc-rows" id="rc-rows">${rows.map((r) => recallRow(r, ctx)).join('')}</ul>
<p class="rc-none" id="rc-none" hidden>No notices here match. Try another word, or look through <a href="#by-year">other years</a>.</p>
${foot}
</section>`;
}

function sideHtml(years, counts, cur, cfgLink) {
  const defs = [
    ['c1', 'Class I', 'A health hazard situation where there is a reasonable probability that using the product will cause serious, adverse health consequences or death.'],
    ['c2', 'Class II', 'A health hazard situation where there is a remote probability of adverse health consequences from using the product.'],
    ['c3', 'Class III', 'A situation where using the product will not cause adverse health consequences.'],
    ['pha', 'Public health alert', 'Issued to inform the public about a possible health risk when a recall can\'t be recommended, often because the product is no longer for sale.'],
  ];
  return `<aside class="rc-side" aria-label="About recalls">
<section class="rc-sec"><h2 class="rc-sh">What the labels mean</h2><ul class="rc-card rc-defs">${defs.map(([k, n, d]) => `<li><span class="rc-dot rc-dot-${k}" aria-hidden="true"></span><div><b>${n}</b><p>${esc(d)}</p></div></li>`).join('')}</ul>
<p class="rc-src">Definitions from <a href="${esc(cfgLink)}" rel="nofollow noopener" target="_blank">FSIS</a>.</p></section>
<section class="rc-sec" id="by-year"><h2 class="rc-sh">By year</h2><ul class="rc-years">${years.map((y) => `<li><a href="/recalls/${y}/"${y === cur ? ' aria-current="page"' : ''}>${y}<span class="sr-only"> (${num(counts.get(y))} notices)</span></a></li>`).join('')}</ul></section>
<section class="rc-sec"><h2 class="rc-sh">Check a plant</h2><ul class="rc-card"><li><a class="rc-link" href="/#lookup"><span>Look up an EST number</span>${chev()}</a></li><li><a class="rc-link" href="/state/"><span>Processors by state</span>${chev()}</a></li></ul></section>
</aside>`;
}

const NOTE_LONG = '<p class="rc-fine">"Possibly related (company name match)" means only the company name matched, and the link may be wrong. A notice that lists no EST number is never linked to a plant. Recalls come from FSIS recall data; each title opens the official FSIS notice.</p>';

export function recallsPages({ recalls, facByKey, cfg, meta }) {
  const ctx = { facByKey, cfg };
  const years = [...new Set(recalls.map((r) => r.year).filter(Boolean))].sort((a, b) => b - a);
  const counts = new Map(years.map((y) => [y, recalls.filter((r) => r.year === y).length]));
  const cur = years[0] ?? null;
  const yearList = recalls.filter((r) => r.year === cur);
  const first = years[years.length - 1];
  const stale = meta.recallsStale ? `<p class="callout">Recalls were not refreshed at the last data update, so this list may be missing recent recalls. See <a href="${esc(cfg.fsis.recallsPage)}" rel="nofollow noopener" target="_blank">FSIS recalls</a> for the latest.</p>` : '';
  const searchBox = (cls) => `<form class="rc-search ${cls}" action="/search/" method="get" role="search"><label class="sr-only" for="rc-q">Search these recalls</label><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input id="rc-q" name="q" type="search" autocomplete="off" placeholder="Product, company, or EST number"></form>`;
  const NOTE = '<p class="rc-note">A notice that lists an EST number doesn\'t always mean that plant was at fault. Read the official FSIS notice for details.</p>';
  const pages = [];

  // ----- /recalls/ -----
  // Few notices so far this year (early January): show the 30 newest instead and say "latest".
  const useYear = yearList.length >= 20;
  const rows = useYear ? yearList : recalls.slice(0, 30);
  const stat = (n, label) => `<li class="rc-stat"><b>${num(n)}</b><span>${label}</span></li>`;
  const yr = (r) => r.year === cur;
  const stats = cur ? `<ul class="rc-stats" aria-label="Recall numbers">
${stat(recalls.filter((r) => r.active).length, 'active notices <small>(marked active by FSIS)</small>')}
${stat(recalls.filter((r) => yr(r) && !isAlert(r)).length, `recalls in ${cur}`)}
${stat(recalls.filter((r) => yr(r) && isAlert(r)).length, `public health alerts in ${cur}`)}
${stat(recalls.filter((r) => yr(r) && recallKind(r) === 'c1').length, `Class I recalls in ${cur}`)}
${stat(recalls.length, `notices since ${first}`)}
</ul>` : '';
  const hero = `<section class="rc-hero">
<img class="rc-hero-img" src="/img/sections/recalls-1344.webp" srcset="/img/sections/recalls-800.webp 800w, /img/sections/recalls-1344.webp 1324w" sizes="100vw" width="1324" height="530" alt="Watercolor painting of a sunny kitchen with wrapped meat on a wooden island" fetchpriority="high" decoding="async">
<div class="rc-hcard">
<p class="rc-total">FSIS · ${num(recalls.length)} notices</p>
<p class="rc-kick">Safety</p>
<h1>Meat &amp; poultry recalls</h1>
<p class="rc-lede">The latest FSIS recalls and public health alerts, matched to the plants their notices list. Each one links to the official notice.</p>
${searchBox('rc-search-hero')}
${NOTE}
</div>
</section>`;
  const foot = `<a class="rc-all" href="#by-year"><span>All recalls and alerts, by year</span><span class="rc-all-n">${num(recalls.length)}</span>${chev()}</a>${NOTE_LONG}`;
  pages.push({
    url: '/recalls/',
    title: 'Recent USDA Meat & Poultry Recalls',
    description: 'Recent FSIS meat, poultry and egg product recalls and public health alerts, linked to the facilities whose EST numbers the notices list.',
    crumbs: [{ name: 'Recalls', url: '/recalls/' }],
    body: `${hero}${stale}${stats}<div class="rc-grid">${listBlock(rows, recalls, { scope: useYear ? 'this year' : 'latest', ctx, title: 'Latest', foot })}${sideHtml(years, counts, null, cfg.fsis.recallsPage)}</div>`,
  });

  // ----- /recalls/<year>/ -----
  for (const y of years) {
    const list = recalls.filter((r) => r.year === y);
    const nRec = list.filter((r) => !isAlert(r)).length;
    pages.push({
      url: `/recalls/${y}/`,
      title: `USDA Meat & Poultry Recalls in ${y} (${list.length})`,
      description: `All ${list.length} FSIS meat, poultry and egg product recalls and public health alerts from ${y}.`,
      crumbs: [{ name: 'Recalls', url: '/recalls/' }, { name: String(y), url: `/recalls/${y}/` }],
      body: `<header class="rc-yhead"><p class="rc-kick">Safety</p><h1>Meat and poultry recalls in ${y}</h1>
<p class="rc-lede">${num(nRec)} recall${nRec === 1 ? '' : 's'} and ${num(list.length - nRec)} public health alert${list.length - nRec === 1 ? '' : 's'} from FSIS in ${y}. Each title opens the official notice.</p>${NOTE}</header>
${stale}<div class="rc-grid">${listBlock(list, recalls, { scope: `in ${y}`, ctx, title: `All of ${y}`, search: searchBox('rc-search-list'), foot: NOTE_LONG })}${sideHtml(years, counts, y, cfg.fsis.recallsPage)}</div>`,
    });
  }
  return pages;
}
