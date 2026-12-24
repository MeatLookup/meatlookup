// /changes/ ("New & closed"), list pages v3 look (2026-12-23, branch changesv3; owner mockup "Beef processors ·
// Alabama · wide"): the section painting full width with the white card (chip, crumbs, h1, lede, filters), number
// cards, one table grouped New / No longer active (tbody#new-grants, tbody#inactive), newest first, and an aside
// (notice, CSV, print, by-state counts). Reuses listHero and the lay-state.css table; extra CSS in
// static/css/lay-changes.css, filters/Save/CSV/print in static/js/changes.js. Real data only.
import { esc, fmtDate, fmtPhone } from './util.mjs';
import { icon, chev } from './icons.mjs';
import { listHero } from './page-list.mjs';
import { sectionLhImg } from './art.mjs';

const fmt = (n) => Number(n).toLocaleString('en-US');
const plants = (n) => `${fmt(n)} ${n === 1 ? 'plant' : 'plants'}`;
const PRINT_ICO = '<svg class="ico" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>';
const SEARCH_ICO = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>';

function rowHtml(f, i, kind) {
  const isNew = kind === 'n';
  const date = isNew ? f.grantDate : f.inactiveDate;
  const sl = isNew && f.animals?.slaughter.length > 0;
  const pr = isNew && f.animals?.processing.length > 0;
  const phone = isNew ? fmtPhone(f.phone) : null;
  const hay = [f.company, ...(f.dbas ?? []), ...(f.numbers ?? [f.primary]), f.city, f.stateName, f.state, f.county].filter(Boolean).join(' ').toLowerCase();
  return `<tr data-i="${i}" data-k="${kind}" data-st="${esc(f.state ?? '')}" data-s="${esc(hay)}">
<td class="c-fac"><a class="fac" href="${f.url}">${esc(f.company)}</a><span class="mono est">${esc(f.primary)}</span></td>
<td class="c-city"><span class="ci">${esc(f.city ?? '')}</span>${f.state ? ` · <span class="cs">${esc(f.state)}</span>` : ''}</td>
<td class="c-date"><span class="dl">${isNew ? 'Granted' : 'Inactive'}</span> <time datetime="${date}">${fmtDate(date)}</time></td>
<td class="c-work">${sl ? '<span class="chip chip-slaughter">Slaughter</span>' : ''}${pr ? '<span class="chip chip-processing">Processing</span>' : ''}${isNew && !sl && !pr ? '<span class="muted ch-nowork">No animals recorded</span>' : ''}</td>
<td class="c-phone">${phone ? `<a class="tel" href="tel:${phone.tel}">${esc(phone.display)}</a>` : `<span class="muted">${isNew ? 'No phone listed' : 'Not active'}</span>`}</td>
<td class="c-save"></td>
</tr>`;
}

const bandHead = (id, cls, label, n, note) => `<tr class="band"><th colspan="6" scope="rowgroup" id="${id}"><span class="chip ${cls}">${label}</span><span class="bn">${plants(n)}</span><span class="bnote">${note}</span></th></tr>`;

// grants, closed: newest first. stateUrl(code) = the state page URL or null. weeklyHtml: the weekly diffs (may be '').
export function changesBody({ grants, closed, weeklyHtml = '', crumbsHtml, stateUrl }) {
  const nN = grants.length, nI = closed.length;
  const byState = new Map();
  for (const [f, k] of [...grants.map((f) => [f, 'n']), ...closed.map((f) => [f, 'i'])]) {
    if (!f.state) continue;
    const s = byState.get(f.state) ?? { code: f.state, name: f.stateName ?? f.state, url: stateUrl(f.state), n: 0, i: 0 };
    s[k]++;
    byState.set(f.state, s);
  }
  const states = [...byState.values()].sort((a, b) => (b.n + b.i) - (a.n + a.i) || a.name.localeCompare(b.name));
  const net = nN - nI;
  const seg = `<div class="seg no-print" role="group" aria-label="Show"><button type="button" data-ck="" aria-pressed="true">All</button><button type="button" data-ck="n" aria-pressed="false">New</button><button type="button" data-ck="i" aria-pressed="false">No longer active</button></div>`;
  const tools = `<div class="lst-filters ch-filters ch-js">${seg}
<div class="ch-row"><div class="ch-search"><label class="sr-only" for="ch-q">Search these plants</label>${SEARCH_ICO}<input id="ch-q" type="search" autocomplete="off" placeholder="Name, city or EST number"></div>
<label class="sr-only" for="ch-st">State</label><select id="ch-st" class="ch-st"><option value="">All states</option>${[...states].sort((a, b) => a.name.localeCompare(b.name)).map((s) => `<option value="${esc(s.code)}">${esc(s.name)} (${fmt(s.n + s.i)})</option>`).join('')}</select></div>
</div>`;
  const lede = `${fmt(nN)} ${nN === 1 ? 'plant' : 'plants'} got a new grant of inspection in the past 90 days and ${fmt(nI)} went inactive. A plant counts as new when its FSIS grant date falls in the past 90 days; no longer active means it is on FSIS's inactive establishment list with an inactive date in the past 90 days.`;
  let i = 0;
  const body = [
    `<tbody class="bd" id="new-grants">\n${bandHead('new', 'ch-new', 'New', nN, 'Granted inspection in the past 90 days')}\n${grants.map((f) => rowHtml(f, i++, 'n')).join('\n')}\n</tbody>`,
    nI ? `<tbody class="bd" id="inactive">\n${bandHead('inactive-h', 'ch-gone', 'No longer active', nI, 'On FSIS\'s inactive list, inactive in the past 90 days')}\n${closed.map((f) => rowHtml(f, i++, 'i')).join('\n')}\n</tbody>` : '',
  ].filter(Boolean).join('\n');
  const total = nN + nI;
  return `${listHero({
    img: sectionLhImg('changes'), crumbsHtml,
    chip: `Past 90 days · ${fmt(nN)} new · ${fmt(nI)} inactive`,
    titleHtml: 'New and no-longer-listed facilities',
    ledeHtml: lede,
    toolsHtml: tools,
    cards: [[nN, 'new grants of inspection'], [nI, 'gone inactive'], [Math.abs(net), net >= 0 ? 'net gain, new minus inactive' : 'net loss, new minus inactive'], [states.length, states.length === 1 ? 'state affected' : 'states affected']],
  })}
<div class="pp pp-list pp-sub pp-ch">
<section class="lst lst-v3" data-order="newest first" aria-labelledby="lst-h">
<div class="lst-main">
<div class="lst-tools"><h2 class="lst-h sr-only" id="lst-h">New and no longer active · ${plants(total)}</h2></div>
<div class="lst-bar"><p class="sec-h count-line" id="row-count" aria-live="polite">Showing ${fmt(total)} of ${fmt(total)} · newest first</p><p class="lst-hint">Tap a name for the plant · phone calls from your device</p></div>
<p id="nearme-status" class="group-foot no-print" aria-live="polite"></p>
<div class="group list-wrap"><table class="plist banded ch-list">
<caption class="sr-only">USDA facilities with a new grant of inspection or gone inactive in the past 90 days</caption>
<thead><tr><th scope="col">Facility</th><th scope="col">City · State</th><th scope="col">Date</th><th scope="col">Work</th><th scope="col">Phone</th><th scope="col" class="c-sv"><span class="sr-only">Save</span></th></tr></thead>
${body}
</table></div>
<p class="ch-none" id="ch-none" hidden>No plant here matches. Try another word or state.</p>
<div class="lst-foot"><p class="group-foot">New grants come from the grant date in FSIS's directory; no longer active from FSIS's inactive establishment list. Work is what FSIS recorded in the past 360 days. A plant that went inactive keeps its page here with its last details.</p></div>
${weeklyHtml}
</div>
</section>
<div class="lst-aside">
<div class="notice lst-notice">${icon('info')}<p>A new grant can also mean a new owner or a new number for an existing plant. Gone inactive can mean a plant closed, merged or changed numbers. <strong>Call to check availability and prices</strong> before you book.</p></div>
<div class="lst-more">
<div class="group lst-acts no-print"><button type="button" class="row" id="export-csv" hidden>${icon('download')}<span class="row-main"><span class="row-title">Export this list as CSV</span></span></button><button type="button" class="row" id="print-list" hidden>${PRINT_ICO}<span class="row-main"><span class="row-title">Print-friendly list</span></span></button></div>
<h2 class="sec-h" id="by-state">By state</h2>
<div class="group ch-states">${states.map((s) => { const inner = `<span class="row-main"><span class="row-title">${esc(s.name)}</span><span class="row-sub">${[s.n && `${fmt(s.n)} new`, s.i && `${fmt(s.i)} inactive`].filter(Boolean).join(' · ')}</span></span><span class="row-val">${fmt(s.n + s.i)}</span>`; return s.url ? `<a class="row" href="${s.url}">${inner}${chev()}</a>` : `<div class="row">${inner}</div>`; }).join('')}</div>
<p class="group-foot">Past 90 days, most changes first.</p>
</div>
</div>
</div>`;
}
