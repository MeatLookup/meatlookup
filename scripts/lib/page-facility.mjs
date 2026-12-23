// Facility page body + sidebar (layout v2 2026-12-23, owner mockups "Facility · wide-2" and "Facility · Barry's Barbeque-2").
// Every value comes from data/out; a block with no data behind it is left out. CSS: static/css/lay-facility.css
// (class prefix fx-), linked only on facility pages through page({ head }).
import { esc, fmtDate, fmtPhone } from './util.mjs';
import { icon, chev } from './icons.mjs';
import { speciesArtKey, ANIMAL_ART } from './art.mjs';

const PREFIX = { M: 'Meat', P: 'Poultry', G: 'Egg products', I: 'Import', V: 'Voluntary' };
export const SIZE_CHIP = { 'Very small': 'chip-vsmall', Small: 'chip-small', Large: 'chip-large' };
// Dot colour per animal row (decorative; the label always carries the meaning). Keys: group slug or speciesArtKey.
const DOT = { beef: '#a8432a', pork: '#de8a8f', lamb: '#b49a6a', goat: '#8e8e93', bison: '#6e4a32', chicken: '#d4a02a', turkey: '#b8662f', duck: '#4f8db0', rabbit: '#9c8fb5', eggs: '#e0bd52', catfish: '#5b8193' };
const RELIGIOUS = { halal: 'Halal (religious) slaughter exemption', kosher: 'Kosher (religious) slaughter exemption', religious: 'Religious slaughter exemption' };

// Header badge. Deliberately NOT the USDA mark of inspection (CLAUDE.md hard rule): no round seal, no
// "U.S. INSPECTED", no "USDA". A plain rounded-square tile with "EST." and the number (the painting has its own card).
const headArt = (f) => `<span class="fx-art fx-tile" aria-hidden="true"><small>EST.</small><b class="mono">${esc(f.primary)}</b></span>`;

// Painting card (first image of the page: eager, high priority). The plant's main animal painting; no animal: the
// port scene for import (I) numbers, else the processing room. Illustrations, never a picture of this plant.
// Scene alts copied from art.mjs SCENES (not exported there).
const SCENES = {
  processing: { alt: 'Watercolor painting of a bright processing room with workers in hairnets at steel tables', pos: '50% 60%' },
  port: { alt: 'Watercolor of a container ship at a port with cranes and stacked shipping containers', pos: '50% 60%' },
};
function picCard(f, group) {
  const a = group && ANIMAL_ART[group];
  const scene = /^I/.test(f.primary) ? 'port' : 'processing';
  const src = (w) => a ? `/img/animals/${a.file}-${w}.webp` : `/img/scenes/${scene}-${w}.webp`;
  const { alt, pos } = a ?? SCENES[scene];
  return `<figure class="fx-pic"><img src="${src(960)}" srcset="${src(480)} 480w, ${src(960)} 960w, ${src(1344)} 1344w" sizes="(min-width: 900px) 620px, calc(100vw - 24px)" width="1344" height="538" alt="${esc(alt)}" style="object-position:${pos}" fetchpriority="high" decoding="async"></figure>`;
}

const bandBar = (n) => `<span class="fx-band" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
const row = (label, val) => `<li class="row"><span class="row-main">${label}</span><span class="row-val">${val}</span></li>`;
const sec = (cls, id, title, inner) => `<section class="fx-sec ${cls}"${id ? ` id="${id}"` : ''} aria-labelledby="h-${cls}"><h2 class="sec-h" id="h-${cls}">${title}</h2>${inner}</section>`;
const numsInline = (f) => f.numbers.map((n) => `${PREFIX[n[0]] ?? 'EST.'} <span class="mono">${esc(n)}</span>`).join(' · ');
const numCards = (f) => `<div class="fx-nums">${f.numbers.map((n) => `<div class="fx-num"><span>${PREFIX[n[0]] ?? 'EST.'}</span><b class="mono">${esc(n)}</b></div>`).join('')}</div>`;
const andList = (arr) => arr.length < 2 ? arr.join('') : `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`;
const saveAttrs = (f, cityLine) => `data-save="${esc(f.key)}" data-name="${esc(f.company)}" data-city="${esc(cityLine(f))}" aria-pressed="false"`;

// Phone top line: back link (crumb parent) + share and save icons.
function topNav(back, crumbsHtml, f, cityLine) {
  return `<div class="pg-nav fx-nav">
${crumbsHtml}
${back ? `<a class="pg-back" href="${back.url}">${icon('back')}${esc(back.name)}</a>` : '<span></span>'}
<span class="fx-tools">
  <button type="button" class="fx-ibtn" data-share aria-label="Share this page">${icon('share')}</button>
  <button type="button" class="fx-ibtn" ${saveAttrs(f, cityLine)} aria-label="Save this facility on this device">${icon('bookmark')}</button>
</span>
</div>`;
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
  return [...rows.values()].map((r) => {
    const art = r.group || speciesArtKey(null, r.label);
    return `<li class="row"><span class="fx-dot" style="background:${DOT[art] ?? '#8e8e93'}" aria-hidden="true"></span><span class="row-main"><span class="row-title">${esc(r.label)}</span>${r.kinds.size > 1 ? `<span class="row-sub">${esc([...r.kinds].join(', '))}</span>` : ''}</span><span class="row-val">${['Slaughter', 'Processing'].filter((w) => r.work.has(w)).join(' · ')}</span></li>`;
  }).join('');
}

const miText = (mi) => mi < 0.1 ? 'same location' : `${mi < 10 ? mi.toFixed(1) : Math.round(mi)} mi`;
function nearbyCards(list) {
  return `<ul class="fx-near">${list.map((n) => `<li><a class="fx-card" href="${n.url}"><b>${esc(n.company)}</b><span>${esc(n.city)}${n.state ? `, ${esc(n.state)}` : ''} · ${miText(n.mi)}${n.size ? ` · ${esc(n.size)}` : ''}</span><span class="mono">${esc(n.primary)}</span></a></li>`).join('')}</ul>`;
}

export function facilityPage(f, ctx) {
  const { meta, aliases, recallById, recallItem, RECALL_NOTE, groupLabel, allGroups, cityLine, nearby, recallsSince, SLAUGHTER_BANDS, crumbsHtml = '', back = null, mainGroup = null, recentSince = null } = ctx;
  const isNew = Boolean(recentSince && f.grantDate && f.grantDate >= recentSince);
  const phone = fmtPhone(f.phone);
  const place = [f.city, f.stateName ?? f.state].filter(Boolean).join(', ');
  const mapQuery = f.addressHidden || !f.street ? `${f.company}, ${cityLine(f)}` : `${f.company}, ${f.street}, ${cityLine(f)} ${f.zip ?? ''}`;
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery.trim())}`;
  const linked = f.recalls.map((x) => ({ ...x, r: recallById.get(x.id) })).filter((x) => x.r);
  const byNumber = linked.filter((x) => x.match === 'number');
  const byName = linked.filter((x) => x.match === 'name');
  const recallChip = byNumber.length ? '<span class="chip chip-slaughter">Recall notice lists this number</span>'
    : byName.length ? '<span class="chip chip-processing">Possibly related (company name match)</span>'
      : '<span class="chip chip-exempt">No recalls matched</span>';
  const religious = f.exemptions.religious.map((k) => RELIGIOUS[k]);
  const sizeNote = f.size ? aliases.sizes[f.size.toLowerCase()]?.note : null;
  const groupsHere = allGroups(f);
  const hasActs = f.activities.length || f.exemptions.custom || religious.length || f.cellCultured;
  const ext = ' rel="nofollow noopener" target="_blank"';
  const tile = (href, ic, label, extra = '') => `<a class="fx-act" href="${href}"${extra}>${icon(ic)}<span>${label}</span></a>`;

  const contact = sec('g-contact', '', 'Contact', `<ul class="group">
${row('Phone', phone ? `<a class="fx-acc" href="tel:${phone.tel}">${esc(phone.display)}</a>` : 'Not listed')}
${row('Address', f.addressHidden ? 'Not shown' : f.street ? `${esc(f.street)}${f.zip ? `<br>${esc(f.zip)}` : ''}` : 'Not listed')}
${f.city ? row('City', esc(cityLine(f))) : ''}
${f.county ? row('County', esc(f.county)) : ''}
</ul>
<p class="group-foot">${f.addressHidden ? 'Street address withheld: it may be a home or farm. Call before you drive out. ' : ''}Call to check availability and prices. MeatLookup has no booking information.</p>`);

  const acts = sec('g-act', '', 'Approved activities', `<div class="group group-pad">${hasActs ? `<p class="chips-row no-m">${f.activities.map((a) => `<span class="chip">${esc(a)}</span>`).join('')}${f.exemptions.custom ? '<span class="chip chip-exempt">Custom-exempt</span>' : ''}${religious.map((t) => `<span class="chip chip-exempt">${t}</span>`).join('')}${f.cellCultured ? '<span class="chip chip-large">Cell-cultured grant</span>' : ''}</p>` : '<p class="muted no-m">Not listed.</p>'}</div>
${f.productTypes.length || f.onlyNote || f.exemptions.custom || religious.length || f.cellCultured ? `<p class="group-foot">${f.productTypes.length ? `Product types: ${f.productTypes.map(esc).join(', ')}. ` : ''}${f.onlyNote ? `${esc(f.onlyNote)} ` : ''}${f.exemptions.custom ? 'Custom exemption on file: may also process animals for the owner\'s own household use (<a href="/help/inspected-vs-custom-exempt/">what this means</a>). ' : ''}${religious.length ? 'This is an exemption, not a certification. ' : ''}${f.cellCultured ? '<a href="/cell-cultured/">All cell-cultured facilities</a>.' : ''}</p>` : ''}`);

  const bands = f.volume.slaughter || f.volume.processing;
  const insp = sec('g-insp', '', 'Inspection details', `<ul class="group">
${f.size ? row('Size', esc(f.size)) : ''}
${f.grantDate ? `<li class="row"><span class="row-main">${isNew ? '<span class="row-title">Grant of inspection</span><span class="row-sub">New: granted in the past 90 days. <a href="/changes/#new-grants">All new plants</a></span>' : 'Grant of inspection'}</span><span class="row-val">${fmtDate(f.grantDate)}</span></li>` : ''}
${f.district ? row('FSIS district', esc(f.district)) : ''}
${f.circuit ? row('FSIS circuit', `<span class="mono">${esc(f.circuit)}</span>`) : ''}
${f.volume.slaughter ? `<li class="row fx-bandrow"><span class="row-main"><span class="row-title">Slaughter volume</span><span class="row-sub">${esc(SLAUGHTER_BANDS[f.volume.slaughter])} in the past 360 days</span></span><span class="row-val">Band ${f.volume.slaughter} of 5</span>${bandBar(f.volume.slaughter)}</li>` : ''}
${f.volume.processing ? `<li class="row fx-bandrow"><span class="row-main">Processing volume</span><span class="row-val">Band ${f.volume.processing} of 5</span>${bandBar(f.volume.processing)}</li>` : ''}
${f.latestActive ? row('Last active in FSIS data', fmtDate(f.latestActive)) : ''}
</ul>
${bands || sizeNote ? `<p class="group-foot">${bands ? 'Volume bands come from FSIS\'s MPI supplement and run from 1 (smallest) to 5 (largest). They are ranges, not exact amounts. ' : ''}${sizeNote ? esc(sizeNote) : ''}</p>` : ''}`);

  const recallsSec = sec('g-recalls', 'recalls', 'Recalls', `${linked.length ? `${byNumber.length ? `<div class="group group-pad"><h3 class="fx-grp-h">Recall notice lists this EST number</h3><ul class="recall-list">${byNumber.map((x) => recallItem(x.r, { showFacilities: false })).join('')}</ul></div>` : ''}
${byName.length ? `<div class="group group-pad"><h3 class="fx-grp-h">Possibly related (company name match)</h3><ul class="recall-list">${byName.map((x) => recallItem(x.r, { showFacilities: false })).join('')}</ul></div>` : ''}
<div class="group-foot">${RECALL_NOTE}</div>`
    : `<ul class="group"><li class="row"><span class="fx-ok">${icon('check')}</span><span class="row-main">No recalls matched</span>${recallsSince ? `<span class="row-val">Since ${recallsSince}</span>` : ''}</li></ul>`}
<p class="group-foot">Matched on EST. ${andList(f.numbers.map(esc))} in FSIS recall notices${byName.length ? ', and on the company name when a notice prints an EST number that is not in the directory' : ''}.</p>
${meta.recallsStale ? '<p class="group-foot">Recalls were not refreshed at the last data update, so recent recalls may be missing.</p>' : ''}`);

  const animals = sec('g-animals', '', 'Animals · past 360 days', `${f.slaughter.length || f.processing.length ? `<ul class="group">${animalRows(f, groupLabel)}</ul>` : `<div class="group group-pad"><p class="muted no-m">${f.supplementJoined ? 'No animals reported in the past 360 days.' : 'FSIS\'s supplement data has no species details for this establishment this week.'}</p></div>`}`);

  const help = `<section class="fx-sec g-help report no-print" id="report" data-report="${esc(f.primary)}" aria-labelledby="h-g-help">
  <h2 class="sec-h" id="h-g-help">Help us keep it right</h2>
  <ul class="group">
    <li><button type="button" class="row row-link" data-reason="closed">Report closed or not answering</button></li>
    <li><button type="button" class="row row-link" data-reason="wrong_info">Wrong number or details</button></li>
    <li><a class="row row-link" href="/about/contact/">I own this facility</a></li>
  </ul>
  <p class="group-foot">Anonymous: a report sends only the EST number and the reason.</p>
  <p class="group-foot report-thanks" hidden>Thanks. We'll check it against next week's FSIS data. For corrections, see <a href="/about/contact/">contact</a>.</p>
</section>`;

  const nearLabel = mainGroup ? `Other ${esc(groupLabel(mainGroup).toLowerCase())} plants near ${esc(f.city || f.stateName || '')}` : `Other plants near ${esc(f.city || f.stateName || '')}`;
  const body = `<div class="pp fx">
${topNav(back, crumbsHtml, f, cityLine)}
<header class="fx-head">
  ${headArt(f)}
  <div class="fx-id">
    <h1>${esc(f.company)}</h1>
    <p class="fx-place">${esc(place)}${f.county ? ` · ${esc(f.county)} County` : ''}<span class="fx-dt"> · ${numsInline(f)}</span></p>
    ${f.dbas.length ? `<p class="fx-dba">Also does business as: ${f.dbas.map(esc).join('; ')}</p>` : ''}
    <p class="chips-row fx-chips">${f.size ? `<span class="chip ${SIZE_CHIP[f.size] ?? ''}">${esc(f.size)} plant</span>` : ''}<span class="chip chip-exempt"><span class="fx-live" aria-hidden="true"></span>Active</span>${isNew ? '<span class="chip chip-small">New</span>' : ''}<span class="fx-dt">${recallChip}</span>${f.exemptions.custom ? '<span class="chip fx-dt">Custom-exempt</span>' : ''}</p>
  </div>
  <div class="fx-btns">
    ${phone ? `<a class="fx-btn fx-btn-main" href="tel:${phone.tel}">${icon('phone')}<span>${esc(phone.display)}</span></a>` : ''}
    <a class="fx-btn" href="${directions}"${ext}>${icon('directions')}<span>Directions</span></a>
    <button type="button" class="fx-btn" ${saveAttrs(f, cityLine)} aria-label="Save this facility on this device">${icon('bookmark')}<span data-save-label>Save</span></button>
    <button type="button" class="fx-btn fx-btn-ico" data-share aria-label="Share this page">${icon('share')}</button>
  </div>
</header>
<p class="fx-status" data-share-status aria-live="polite"></p>
<div class="fx-grid">
<div class="fx-col">${picCard(f, mainGroup)}${contact}${acts}</div>
${numCards(f)}
<nav class="fx-acts" aria-label="Actions">
  ${phone ? tile(`tel:${phone.tel}`, 'phone', 'Call') : ''}
  ${tile(directions, 'directions', 'Directions', ext)}
  ${tile('#recalls', 'alert', 'Recalls')}
  ${tile('#report', 'flag', 'Report')}
</nav>
<div class="fx-col">${insp}${recallsSec}</div>
<div class="fx-col">${animals}${help}</div>
</div>
${nearby.length ? `<section class="fx-sec fx-nearsec" aria-labelledby="h-near"><h2 class="sec-h" id="h-near">${nearLabel}</h2>${nearbyCards(nearby)}<p class="group-foot">Straight-line distance between FSIS map points${nearby.some((n) => n.mi < 0.1) ? '; "same location" means the same map point' : ''}.</p></section>` : ''}
${groupsHere.length && f.stateSlug ? `<section class="fx-sec" aria-labelledby="h-more"><h2 class="sec-h" id="h-more">More ${esc(f.stateName)} processors</h2><ul class="group">${groupsHere.map((g) => `<li><a class="row" href="/state/${f.stateSlug}/${g}/"><span class="row-main">${esc(groupLabel(g))} processors in ${esc(f.stateName)}</span>${chev()}</a></li>`).join('')}<li><a class="row" href="/state/${f.stateSlug}/"><span class="row-main">All ${esc(f.stateName)} facilities</span>${chev()}</a></li></ul></section>` : ''}
</div>`;

  const side = `<section class="side-sec"><h2 class="side-h">Search again</h2>
<form class="sfield side-search" action="/search/" method="get" role="search" data-est-search data-results="side-results"><label class="sr-only" for="side-q">EST number</label><input id="side-q" name="q" type="search" autocomplete="off" placeholder="EST number"></form><div id="side-results" class="results side-results" aria-live="polite"></div></section>`;
  return { body, side };
}

// Inactive (no longer listed) establishment: same header and sections, from the inactive file's fields only
// (no phone, street, species or supplement data there).
export function inactiveFacilityPage(f, ctx) {
  const { recallById, recallItem, RECALL_NOTE, cityLine, crumbsHtml = '', back = null } = ctx;
  const linked = f.recalls.map((x) => ({ ...x, r: recallById.get(x.id) })).filter((x) => x.r);
  const place = [f.city, f.stateName ?? f.state].filter(Boolean).join(', ');
  const body = `<div class="pp fx fx-gone">
${topNav(back, crumbsHtml, f, cityLine)}
<header class="fx-head">
  ${headArt(f)}
  <div class="fx-id">
    <h1>${esc(f.company)}</h1>
    <p class="fx-place">${esc(place)}${f.county ? ` · ${esc(f.county)} County` : ''}<span class="fx-dt"> · ${numsInline(f)}</span></p>
    <p class="chips-row fx-chips">${f.size ? `<span class="chip ${SIZE_CHIP[f.size] ?? ''}">${esc(f.size)} plant</span>` : ''}<span class="chip">No longer active</span></p>
  </div>
  <div class="fx-btns">
    <button type="button" class="fx-btn" ${saveAttrs(f, cityLine)} aria-label="Save this facility on this device">${icon('bookmark')}<span data-save-label>Save</span></button>
    <button type="button" class="fx-btn fx-btn-ico" data-share aria-label="Share this page">${icon('share')}</button>
  </div>
</header>
<p class="fx-status" data-share-status aria-live="polite"></p>
<p class="callout fx-callout"><strong>No longer active.</strong> FSIS lists this establishment as inactive${f.inactiveDate ? ` since ${fmtDate(f.inactiveDate)}` : ''}. A package with this number was made while the plant was still operating. FSIS can give a number to a different plant later, so check the date on your package.</p>
<div class="fx-grid">
<div class="fx-col">${picCard(f, null)}${sec('g-insp', '', 'Inspection details', `<ul class="group">
${f.size ? row('Size', esc(f.size)) : ''}
${f.grantDate ? row('First inspected', fmtDate(f.grantDate)) : ''}
${f.inactiveDate ? row('Inactive since', fmtDate(f.inactiveDate)) : ''}
${f.city ? row('City', esc(cityLine(f))) : ''}
${f.county ? row('County', esc(f.county)) : ''}
</ul>
${f.reusedNumbers?.length ? `<p class="group-foot">Its former number${f.reusedNumbers.length > 1 ? 's' : ''} ${f.reusedNumbers.map((n) => `<a href="/est/${n.toLowerCase()}/">${esc(n)}</a>`).join(', ')} now belong${f.reusedNumbers.length > 1 ? '' : 's'} to an active establishment.</p>` : ''}`)}</div>
${numCards(f)}
${f.activities.length ? `<div class="fx-col">${sec('g-act', '', 'Activities when it closed', `<div class="group group-pad"><p class="chips-row no-m">${f.activities.map((a) => `<span class="chip">${esc(a)}</span>`).join('')}</p></div>`)}</div>` : ''}
<div class="fx-col">${sec('g-recalls', 'recalls', 'Recalls', linked.length ? `<div class="group group-pad"><ul class="recall-list">${linked.map((x) => recallItem(x.r, { showFacilities: false })).join('')}</ul></div><div class="group-foot">${RECALL_NOTE}</div>`
    : `<ul class="group"><li class="row"><span class="fx-ok">${icon('check')}</span><span class="row-main">No recalls matched</span></li></ul><p class="group-foot">Matched on EST. ${andList(f.numbers.map(esc))} in FSIS recall notices.</p>`)}</div>
</div>
${f.stateSlug ? `<section class="fx-sec" aria-labelledby="h-more"><h2 class="sec-h" id="h-more">Elsewhere</h2><ul class="group"><li><a class="row" href="/state/${f.stateSlug}/"><span class="row-main">Active USDA facilities in ${esc(f.stateName)}</span>${chev()}</a></li><li><a class="row" href="/changes/"><span class="row-main">New and closed facilities</span>${chev()}</a></li></ul></section>` : ''}
</div>`;
  return { body };
}
