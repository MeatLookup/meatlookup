// Facility page body + sidebar (redesign 2026-12-23, owner mockups "Facility" phone and desktop).
// Every value comes from data/out; a block with no data behind it is left out.
import { esc, fmtDate, fmtPhone } from './util.mjs';
import { icon, chev } from './icons.mjs';
import { thumbImg, speciesArtKey } from './art.mjs';

const PREFIX = { M: 'Meat', P: 'Poultry', G: 'Egg products', I: 'Import', V: 'Voluntary' };
export const SIZE_CHIP = { 'Very small': 'chip-vsmall', Small: 'chip-small', Large: 'chip-large' };
// Dot colours per animal group (decorative; the label always carries the meaning).
const DOT = { beef: '#a8381f', pork: '#d98b8b', lamb: '#8e8e93', goat: '#7a5a3a', bison: '#5b4632', chicken: '#d9a21b', turkey: '#c0661c', duck: '#3d7ea6', rabbit: '#9c8fb5' };
const RELIGIOUS = { halal: 'Halal (religious) slaughter exemption', kosher: 'Kosher (religious) slaughter exemption', religious: 'Religious slaughter exemption' };

// Round badge with the EST number. Deliberately NOT the USDA mark of inspection (CLAUDE.md hard rule):
// no "U.S. INSPECTED", no "USDA", no department wording.
export function estSeal(num) {
  const fit = num.length > 6 ? ' textLength="62" lengthAdjust="spacingAndGlyphs"' : '';
  return `<svg class="fac-seal" viewBox="0 0 88 88" width="88" height="88" role="img" aria-label="Establishment number ${esc(num)}">
<circle cx="44" cy="44" r="41" fill="#fff" stroke="currentColor" stroke-width="3"/><circle cx="44" cy="44" r="35" fill="none" stroke="currentColor" stroke-width="1"/>
<text x="44" y="38" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="13" font-weight="700" fill="currentColor">EST.</text>
<text x="44" y="56" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="14" font-weight="700" fill="currentColor"${fit}>${esc(num)}</text></svg>`;
}

function bandBar(n) {
  return `<span class="band-bar" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
}

// One row per animal group: what the plant did with it in the past 360 days.
function animalRows(f, groupLabel) {
  const rows = new Map();
  for (const kind of ['slaughter', 'processing']) {
    for (const s of f[kind]) {
      const k = s.group || `x:${s.label}`;
      if (!rows.has(k)) rows.set(k, { label: s.group ? groupLabel(s.group) : s.label, group: s.group, work: new Set(), kinds: new Set() });
      const r = rows.get(k);
      r.work.add(kind === 'slaughter' ? 'Slaughter' : 'Processing');
      if (s.group) r.kinds.add(s.label);
    }
  }
  return [...rows.values()].map((r) => `<li class="row">${(speciesArtKey(r.group, r.label) && thumbImg(speciesArtKey(r.group, r.label))) || `<span class="dot" style="background:${DOT[r.group] ?? '#8e8e93'}" aria-hidden="true"></span>`}<span class="row-main"><span class="row-title">${esc(r.label)}</span>${r.kinds.size > 1 ? `<span class="row-sub">${esc([...r.kinds].join(', '))}</span>` : ''}</span><span class="row-val">${['Slaughter', 'Processing'].filter((w) => r.work.has(w)).join(' · ')}</span></li>`).join('');
}

const andList = (arr) => arr.length < 2 ? arr.join('') : `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`;

export function facilityPage(f, ctx) {
  const { meta, aliases, recallById, recallItem, RECALL_NOTE, groupLabel, allGroups, cityLine, nearby, recallsSince, SLAUGHTER_BANDS, crumbsHtml = '', recentSince = null } = ctx;
  // "New": FSIS grant date in the 90 days before the data date (same window as /changes/).
  const isNew = Boolean(recentSince && f.grantDate && f.grantDate >= recentSince);
  const phone = fmtPhone(f.phone);
  const place = [f.city, f.stateName ?? f.state].filter(Boolean).join(', ');
  const mapQuery = f.addressHidden ? `${f.company}, ${cityLine(f)}` : `${f.company}, ${f.street ?? ''}, ${cityLine(f)} ${f.zip ?? ''}`;
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
  const linked = f.recalls.map((x) => ({ ...x, r: recallById.get(x.id) })).filter((x) => x.r);
  const byNumber = linked.filter((x) => x.match === 'number');
  const byName = linked.filter((x) => x.match === 'name');
  const recallChip = byNumber.length ? '<span class="chip chip-slaughter">Recall notice lists this number</span>'
    : byName.length ? '<span class="chip chip-processing">Possibly related (company name match)</span>'
      : '<span class="chip chip-exempt">No recalls matched</span>';
  const religious = f.exemptions.religious.map((k) => RELIGIOUS[k]);
  const numsText = f.numbers.map((n) => `${PREFIX[n[0]] ?? 'EST.'} <span class="mono">${esc(n)}</span>`).join(' · ');
  const sizeNote = f.size ? aliases.sizes[f.size.toLowerCase()]?.note : null;
  const groupsHere = allGroups(f);
  const saveAttrs = `data-save="${esc(f.key)}" data-name="${esc(f.company)}" data-city="${esc(cityLine(f))}" aria-pressed="false" aria-label="Save this facility on this device"`;
  const act = (href, ic, label, extra = '') => `<a class="act" href="${href}"${extra}>${icon(ic)}<span>${label}</span></a>`;
  const hasActs = f.activities.length || f.exemptions.custom || religious.length || f.cellCultured;

  const body = `<div class="pp pp-fac">
<div class="pg-nav">
${crumbsHtml}
${f.stateSlug ? `<a class="pg-back" href="/state/${f.stateSlug}/">${icon('back')}${esc(f.stateName)}</a>` : '<span></span>'}
<span class="fac-tools">
  <button type="button" class="icon-btn" data-share aria-label="Share this page">${icon('share')}</button>
  <button type="button" class="icon-btn" ${saveAttrs}>${icon('bookmark')}</button>
</span>
</div>
<header class="fac-head">
  ${estSeal(f.primary)}
  <div class="fac-id">
    <h1>${esc(f.company)}</h1>
    <p class="fac-place">${esc(place)}${f.county ? ` · ${esc(f.county)} County` : ''}<span class="fac-nums-inline"> · ${numsText}</span></p>
    ${f.dbas.length ? `<p class="fac-dba">Also does business as: ${f.dbas.map(esc).join('; ')}</p>` : ''}
    <p class="chips-row">${f.size ? `<span class="chip ${SIZE_CHIP[f.size] ?? 'chip-processing'}">${esc(f.size)} plant</span>` : ''}<span class="chip chip-exempt"><span class="dot dot-live" aria-hidden="true"></span>Active</span>${isNew ? '<span class="chip chip-small">New</span>' : ''}<span class="fac-recall-chip">${recallChip}</span></p>
  </div>
  <div class="fac-hbtns">
    ${phone ? `<a class="hbtn" href="tel:${phone.tel}">${icon('phone')}<span>${esc(phone.display)}</span></a>` : ''}
    <a class="hbtn" href="${directions}" rel="nofollow noopener" target="_blank">${icon('directions')}<span>Directions</span></a>
    <button type="button" class="hbtn hbtn-icon" data-share aria-label="Share this page">${icon('share')}</button>
    <button type="button" class="hbtn hbtn-icon" ${saveAttrs}>${icon('bookmark')}</button>
  </div>
</header>
<p class="fac-status" data-share-status aria-live="polite"></p>

<div class="num-cards">${f.numbers.map((n) => `<div class="num-card"><span>${PREFIX[n[0]] ?? 'EST.'}</span><b class="mono">${esc(n)}</b></div>`).join('')}</div>
<nav class="acts" aria-label="Actions">
  ${phone ? act(`tel:${phone.tel}`, 'phone', 'Call') : ''}
  ${act(directions, 'directions', 'Directions', ' rel="nofollow noopener" target="_blank"')}
  ${act('#recalls', 'alert', 'Recalls')}
  ${act('#report', 'flag', 'Report')}
</nav>

<div class="fac-grid">
<section class="g-contact" aria-labelledby="h-contact">
  <h2 class="sec-h" id="h-contact">Contact</h2>
  <ul class="group">
    <li class="row"><span class="row-main">Phone</span>${phone ? `<a class="row-val acc" href="tel:${phone.tel}">${esc(phone.display)}</a>` : '<span class="row-val">Not listed</span>'}</li>
    <li class="row"><span class="row-main">Address</span><span class="row-val">${f.addressHidden ? 'Not shown' : `${esc(f.street ?? '')}<br>${esc(cityLine(f))} ${esc(f.zip ?? '')}`}</span></li>
    ${f.county ? `<li class="row"><span class="row-main">County</span><span class="row-val">${esc(f.county)}</span></li>` : ''}
  </ul>
  <p class="group-foot">${f.addressHidden ? 'Street address withheld: it may be a home or farm. Call before you drive out. ' : ''}Call to check availability and prices. MeatLookup has no booking information.</p>
</section>

<section class="g-insp" aria-labelledby="h-insp">
  <h2 class="sec-h" id="h-insp">Inspection details</h2>
  <ul class="group">
    ${f.size ? `<li class="row"><span class="row-main"><span class="row-title">Size</span>${sizeNote ? `<span class="row-sub">${esc(sizeNote)}</span>` : ''}</span><span class="row-val">${esc(f.size)}</span></li>` : ''}
    ${f.grantDate ? `<li class="row"><span class="row-main">${isNew ? '<span class="row-title">Grant of inspection</span><span class="row-sub">New: granted in the past 90 days. <a href="/changes/#new-grants">All new plants</a></span>' : 'Grant of inspection'}</span><span class="row-val">${fmtDate(f.grantDate)}</span></li>` : ''}
    ${f.district ? `<li class="row"><span class="row-main">FSIS district</span><span class="row-val">${esc(f.district)}</span></li>` : ''}
    ${f.volume.slaughter ? `<li class="row row-band"><span class="row-main"><span class="row-title">Slaughter volume</span><span class="row-sub">${esc(SLAUGHTER_BANDS[f.volume.slaughter])} in the past 360 days</span></span><span class="row-val">Band ${f.volume.slaughter} of 5</span>${bandBar(f.volume.slaughter)}</li>` : ''}
    ${f.volume.processing ? `<li class="row row-band"><span class="row-main">Processing volume</span><span class="row-val">Band ${f.volume.processing} of 5</span>${bandBar(f.volume.processing)}</li>` : ''}
    ${f.latestActive ? `<li class="row"><span class="row-main">Last active in FSIS data</span><span class="row-val">${fmtDate(f.latestActive)}</span></li>` : ''}
  </ul>
  ${f.volume.slaughter || f.volume.processing ? '<p class="group-foot">FSIS volume bands run from 1 (smallest) to 5 (largest). They are ranges, not exact amounts. Size is based on employees and sales, and doesn\'t track volume closely.</p>' : ''}
</section>

<section class="g-act" aria-labelledby="h-act">
  <h2 class="sec-h" id="h-act">Approved activities</h2>
  <div class="group group-pad">${hasActs ? `<p class="chips-row">${f.activities.map((a) => `<span class="chip chip-processing">${esc(a)}</span>`).join('')}${f.exemptions.custom ? '<span class="chip chip-exempt">Custom-exempt</span>' : ''}${religious.map((t) => `<span class="chip chip-exempt">${t}</span>`).join('')}${f.cellCultured ? '<span class="chip chip-large">Cell-cultured grant</span>' : ''}</p>` : '<p class="muted no-m">Not listed.</p>'}</div>
  ${f.onlyNote || f.exemptions.custom || religious.length || f.cellCultured ? `<p class="group-foot">${f.onlyNote ? `${esc(f.onlyNote)} ` : ''}${f.exemptions.custom ? 'Custom exemption on file: may also process animals for the owner\'s own household use (<a href="/help/inspected-vs-custom-exempt/">what this means</a>). ' : ''}${religious.length ? 'This is an exemption, not a certification. ' : ''}${f.cellCultured ? '<a href="/cell-cultured/">All cell-cultured facilities</a>.' : ''}</p>` : ''}
</section>

<section class="g-animals" aria-labelledby="h-animals">
  <h2 class="sec-h" id="h-animals">Animals · past 360 days</h2>
  ${f.slaughter.length || f.processing.length ? `<ul class="group">${animalRows(f, groupLabel)}</ul>` : `<div class="group group-pad"><p class="muted no-m">${f.supplementJoined ? 'No animals reported in the past 360 days.' : 'FSIS\'s supplement data has no species details for this establishment this week.'}</p></div>`}
  ${f.productTypes.length ? `<p class="group-foot">Product types: ${f.productTypes.map(esc).join(', ')}.</p>` : ''}
</section>

<section class="g-recalls" id="recalls" aria-labelledby="h-recalls">
  <h2 class="sec-h" id="h-recalls">Recalls</h2>
  ${linked.length ? `${byNumber.length ? `<div class="group group-pad"><h3 class="grp-h">Recall notice lists this EST number</h3><ul class="recall-list">${byNumber.map((x) => recallItem(x.r, { showFacilities: false })).join('')}</ul></div>` : ''}
  ${byName.length ? `<div class="group group-pad"><h3 class="grp-h">Possibly related (company name match)</h3><ul class="recall-list">${byName.map((x) => recallItem(x.r, { showFacilities: false })).join('')}</ul></div>` : ''}
  <div class="group-foot">${RECALL_NOTE}</div>`
    : `<ul class="group"><li class="row"><span class="ok-ico">${icon('check')}</span><span class="row-main">No recalls matched</span>${recallsSince ? `<span class="row-val">Since ${recallsSince}</span>` : ''}</li></ul>
  <p class="group-foot">Matched on EST. ${andList(f.numbers.map(esc))} in FSIS recall notices.</p>`}
  ${meta.recallsStale ? '<p class="group-foot">Recalls were not refreshed at the last data update, so recent recalls may be missing.</p>' : ''}
</section>

<section class="g-help report no-print" id="report" data-report="${esc(f.primary)}" aria-labelledby="h-report">
  <h2 class="sec-h" id="h-report">Help us keep it right</h2>
  <ul class="group">
    <li><button type="button" class="row row-link" data-reason="closed">Report closed or not answering</button></li>
    <li><button type="button" class="row row-link" data-reason="no_outside_animals">Doesn't take outside animals</button></li>
    <li><button type="button" class="row row-link" data-reason="wrong_info">Wrong number or details</button></li>
    <li><a class="row row-link" href="/about/contact/">I own this facility</a></li>
  </ul>
  <p class="group-foot">Anonymous: a report sends only the EST number and the reason.</p>
  <p class="group-foot report-thanks" hidden>Thanks. We'll check it against next week's FSIS data. For corrections, see <a href="/about/contact/">contact</a>.</p>
</section>
</div>

${groupsHere.length && f.stateSlug ? `<section class="fac-more" aria-labelledby="h-more"><h2 class="sec-h" id="h-more">More ${esc(f.stateName)} processors</h2><ul class="group">${groupsHere.map((g) => `<li><a class="row" href="/state/${f.stateSlug}/${g}/"><span class="row-main">${esc(groupLabel(g))} processors in ${esc(f.stateName)}</span>${chev()}</a></li>`).join('')}<li><a class="row" href="/state/${f.stateSlug}/"><span class="row-main">All ${esc(f.stateName)} facilities</span>${chev()}</a></li></ul></section>` : ''}
</div>`;

  const side = `<section class="side-sec"><h2 class="side-h">Search again</h2>
<form class="sfield side-search" action="/search/" method="get" role="search" data-est-search data-results="side-results"><label class="sr-only" for="side-q">EST number</label><input id="side-q" name="q" type="search" autocomplete="off" placeholder="EST number"></form><div id="side-results" class="results side-results" aria-live="polite"></div></section>
${nearby.length ? `<section class="side-sec"><h2 class="side-h">Nearby plants</h2>${nearby.map((n) => `<a class="side-row side-row-2" href="${n.url}"><span>${esc(n.company)}<span class="side-sub">${esc(n.city)}, ${esc(n.state)} · ${n.mi < 0.1 ? 'same location' : `about ${n.mi < 10 ? n.mi.toFixed(1) : Math.round(n.mi)} mi`}</span></span></a>`).join('')}</section>` : ''}`;
  return { body, side };
}
