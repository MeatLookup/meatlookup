// State page, state + animal lists and the special lists (custom, religious, halal, kosher, largest).
// Layout v2 2026-12-23 (owner mockups "State + beef list · wide", "State · Alabama", "Beef processors · Alabama-2"),
// list pages v3 2026-12-23 (owner mockup "Beef processors · Alabama · wide"): the state painting full width with a
// white card over its lower edge (chip, crumbs, h1, intro, filters), four number cards beside it, the tile row, a
// table grouped by FSIS size band (Facility + EST, City · County, Work, Phone pill, Save), and an aside: the animal
// painting, booking notice, CSV export, print, nearby states with that list's own counts.
// The state page (/state/<slug>/) uses the same v3 hero, cards, tiles, table and aside since 2026-12-23
// (the state loop in build-site.mjs, stateLede below); its phone animal rows (.state-grid) stay under the hero.
// Page CSS: static/css/lay-state.css (only on these pages). Every row stays in the HTML; static/js/list.js only
// hides, sorts, adds distance, Save buttons and exports CSV. Nothing invented.
import { esc, fmtPhone } from './util.mjs';
import { icon, chev } from './icons.mjs';
import { SIZE_CHIP } from './page-facility.mjs';
import { animalArt } from './art.mjs';

const fmt = (n) => Number(n).toLocaleString('en-US');
const plants = (n) => `${fmt(n)} ${n === 1 ? 'plant' : 'plants'}`;
const PRINT_ICO = '<svg class="ico" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>';

// FSIS size bands, as the site states them (home "Plant sizes" note, methodology glossary).
const BANDS = {
  0: ['Very small', 'Fewer than 10 employees or under $2.5 million in yearly sales'],
  1: ['Small', '10 to 499 employees'],
  2: ['Large', '500 or more employees'],
  9: ['Size not listed', 'FSIS lists no size for these plants'],
};

// Number cards (list hero, desktop). cards = [[n, label], ...].
const statCards = (cards, phoneCards = true) => `<div class="st-cards${phoneCards ? '' : ' st-cards-dt'}">${cards.map(([n, label]) => `<div class="st-card"><b>${fmt(n)}</b><span>${esc(label)}</span></div>`).join('')}</div>`;

// List pages hero: the state painting (img, from art.mjs stateHero) full width, a white card over its lower edge
// with a plain chip (no seal), the crumb trail, h1, intro and the filters; the number cards beside it (desktop).
// afterTools: extra HTML under the filters (state page: a phone line with the live count that jumps to the list).
export function listHero({ img, chip, crumbsHtml, titleHtml, ledeHtml, toolsHtml, cards, afterTools = '' }) {
  return `<section class="lh">
${img}
<div class="lh-in">
<div class="lh-card">
<p class="lh-chip">${chip}</p>
${crumbsHtml}
<h1>${titleHtml}</h1>
<p class="lh-lede">${ledeHtml}</p>
${toolsHtml}${afterTools}
</div>
${statCards(cards, false)}
</div>
</section>`;
}

// Desktop row of tiles: All plants (the state page), each animal, then Custom-exempt, Religious exempt., Largest by
// volume. cur = current slug, '' on the state page (All plants is then the current tile). all = the state's count.
export function tileRow({ base, animalPages, custom, religious, largest, all, cur = '' }) {
  const t = (slug, n, label) => `<a class="st-tile${cur === slug ? ' on' : ''}" href="${base}${slug ? `${slug}/` : ''}"${cur === slug ? ' aria-current="page"' : ''}><b>${fmt(n)}</b><span>${label}</span></a>`;
  const tiles = [
    all && t('', all, 'All plants'),
    ...animalPages.map((x) => t(x.g.slug, x.list.length, esc(x.g.label))),
    custom.length && t('custom', custom.length, 'Custom-exempt'),
    religious.length && t('religious-exemption', religious.length, 'Religious exempt.'),
    largest.length && t('largest', largest.length, 'Largest by volume'),
  ].filter(Boolean);
  return `<nav class="st-tiles" aria-label="Lists in this state">${tiles.join('')}</nav>`;
}

// One table row. animal = group slug (work for that animal), else any animal. extra(f) = more chips.
// sizeChip: the size chip goes in the Work cell when the list is not grouped by size band (largest).
// stateCell: City · State instead of City · County (national lists, /imports/); estOf(f): the EST number(s) shown.
function rowHtml(f, i, { animal, groupLabel, allGroups, extra, sizeChip, stateCell, estOf }) {
  const sl = animal ? f.animals.slaughter.includes(animal) : f.animals.slaughter.length > 0;
  const pr = animal ? f.animals.processing.includes(animal) : f.animals.processing.length > 0;
  const phone = fmtPhone(f.phone);
  const rel = f.exemptions.religious;
  const attrs = [`data-i="${i}"`, `data-size="${f.sizeRank === 0 ? 'v' : 'o'}"`, `data-work="${[sl && 's', pr && 'p'].filter(Boolean).join('')}"`,
    f.exemptions.custom && 'data-custom="1"', (rel.includes('halal') || rel.includes('kosher')) && 'data-rel="1"',
    f.geo && `data-lat="${f.geo.lat}" data-lon="${f.geo.lon}"`, stateCell && f.state && `data-st="${esc(f.state)}"`].filter(Boolean).join(' ');
  const an = !animal && groupLabel ? allGroups(f).map(groupLabel).join(', ') : '';
  const sz = sizeChip ? (f.size ? `<span class="chip sz ${SIZE_CHIP[f.size]}">${esc(f.size)}</span>` : '<span class="chip sz">Size not listed</span>') : '';
  return `<tr ${attrs}>
<td class="c-fac"><a class="fac" href="${f.url}">${esc(f.company)}</a><span class="mono est">${esc(estOf ? estOf(f) : f.primary)}</span></td>
<td class="c-city"><span class="ci">${esc(f.city ?? '')}</span>${stateCell ? (f.stateName ? ` · <span class="stn">${esc(f.stateName)}</span>` : '') : f.county ? ` · <span class="co">${esc(f.county)}</span>` : ''}${an ? `<span class="c-an">${esc(an)}</span>` : ''}</td>
<td class="c-work">${sz}${sl ? '<span class="chip chip-slaughter">Slaughter</span>' : ''}${pr ? '<span class="chip chip-processing">Processing</span>' : ''}${f.exemptions.custom ? '<span class="chip chip-exempt">Custom-exempt</span>' : ''}${extra ? extra(f) : ''}</td>
<td class="c-phone">${phone ? `<a class="tel" href="tel:${phone.tel}">${esc(phone.display)}</a>` : '<span class="muted">No phone listed</span>'}</td>
<td class="c-save"></td>
</tr>`;
}

// Size band header row (one tbody per band). n = plants in the band; list.js keeps the count in step with filters.
const bandHead = (rank, n) => {
  const [label, note] = BANDS[rank] ?? BANDS[9];
  const cls = SIZE_CHIP[label] ?? '';
  return `<tr class="band"><th colspan="5" scope="rowgroup"><span class="chip ${cls}">${esc(label)}</span><span class="bn">${plants(n)}</span><span class="bnote">${esc(note)}</span></th></tr>`;
};

// Aside: animal painting (lists of one animal), booking notice (phones: above the list), export and print,
// optional extra groups, nearby states. nearby = { label, items: [{ name, url, n }] }.
// notice: replaces the booking notice's text (lists that are not about booking, /imports/).
function asideHtml({ nearby, extraHtml = '', art = '', notice = '' }) {
  const ns = nearby?.items ?? [];
  return `<div class="lst-aside">
${art}
<div class="notice lst-notice">${icon('info')}<p>${notice || `USDA lists who is inspected, not who has openings or what they charge. <strong>Call to check availability and prices</strong>; many small plants book months out. <a href="/help/book-a-usda-processor/">Booking checklist</a>`}</p></div>
<div class="lst-more">
<div class="group lst-acts no-print"><button type="button" class="row" id="export-csv" hidden>${icon('download')}<span class="row-main"><span class="row-title">Export this list as CSV</span></span></button><button type="button" class="row" id="print-list" hidden>${PRINT_ICO}<span class="row-main"><span class="row-title">Print-friendly list</span></span></button></div>
${extraHtml}
${ns.length ? `<h2 class="sec-h">${esc(nearby.label)}</h2>
<div class="group">${ns.map((s) => `<a class="row" href="${s.url}"><span class="row-main"><span class="row-title">${esc(s.name)}</span></span><span class="row-val">${fmt(s.n)}</span>${chev()}</a>`).join('')}</div>
<p class="group-foot">Closest by the average location of their plants.</p>` : ''}
</div>
</div>`;
}

// Filters: segmented All / Slaughter / Processing only (only when both kinds exist) and pills (each only when it
// changes the list). In the list head on the state page, in the hero card on list pages.
export function listTools(list, { animal = null, noCustomPill, noRelPill, noSizePill, noSeg } = {}) {
  const n = list.length;
  const vsmall = list.filter((f) => f.sizeRank === 0).length;
  const custom = list.filter((f) => f.exemptions.custom).length;
  const rel = list.filter((f) => f.exemptions.religious.some((k) => k === 'halal' || k === 'kosher')).length;
  const geo = list.some((f) => f.geo);
  const sCount = list.filter((f) => (animal ? f.animals.slaughter.includes(animal) : f.animals.slaughter.length)).length;
  const pill = (key, label, ic = '') => `<button type="button" class="pill" data-pill="${key}" aria-pressed="false">${ic}<span>${label}</span></button>`;
  const seg = !noSeg && sCount && sCount < n ? `<div class="seg no-print" role="group" aria-label="Work"><button type="button" data-seg="" aria-pressed="true">All</button><button type="button" data-seg="s" aria-pressed="false">Slaughter</button><button type="button" data-seg="p" aria-pressed="false">Processing only</button></div>` : '';
  const pills = [geo && pill('near', 'Use my location', icon('pin')), !noSizePill && vsmall && vsmall < n && pill('very-small', 'Very small only'),
    !noCustomPill && custom && custom < n && pill('custom', 'Custom-exempt'), !noRelPill && rel && rel < n && pill('rel', 'Halal / kosher exemption')].filter(Boolean).join('');
  return seg || pills ? `<div class="lst-filters">${seg}${pills ? `<div class="pills no-print">${pills}</div>` : ''}</div>` : '';
}

// The list block: heading, (tools), count, table, aside, notes.
// Returns the list section and the aside as siblings (both direct children of .pp-list, placed by lay-state.css).
// opt: { heading, caption, list, animal, ctx: { groupLabel, allGroups }, extra, nearby, asideExtra, art, intro, foot,
//        hideHeadOnPhones, hideHead, toolsInHero, noCustomPill, noRelPill, order,
//        groupBy(f) -> { key, label, id, noteHtml } (one tbody per run of rows with the same key, headed by label and
//        the optional noteHtml (trusted HTML, e.g. a link); replaces the
//        size bands), stateCell, estOf, sizeChip, cityHead, notice }
export function listBlock(opt) {
  const { heading, caption, list, animal = null, ctx = {}, extra, nearby, asideExtra = '', art = '', intro = '', foot = '', order = 'smallest first' } = opt;
  const n = list.length;
  // Grouped by FSIS size band when the list is in size order (every list but "largest").
  const banded = !opt.groupBy && list.every((f, i) => i === 0 || list[i - 1].sizeRank <= f.sizeRank);
  const rc = { animal, groupLabel: ctx.groupLabel, allGroups: ctx.allGroups, extra, sizeChip: opt.sizeChip ?? !banded, stateCell: opt.stateCell, estOf: opt.estOf };
  let body;
  if (opt.groupBy) {
    const groups = [];
    list.forEach((f, i) => {
      const g = opt.groupBy(f);
      if (!groups.length || groups[groups.length - 1].key !== g.key) groups.push({ ...g, rows: [] });
      groups[groups.length - 1].rows.push(rowHtml(f, i, rc));
    });
    body = groups.map((g) => `<tbody class="bd bd-grp">\n<tr class="band"><th colspan="5" scope="rowgroup"${g.id ? ` id="${esc(g.id)}"` : ''}><span class="bst">${esc(g.label)}</span><span class="bn">${plants(g.rows.length)}</span>${g.noteHtml ? `<span class="bnote">${g.noteHtml}</span>` : ''}</th></tr>\n${g.rows.join('\n')}\n</tbody>`).join('\n');
  } else if (banded) {
    const groups = [];
    list.forEach((f, i) => {
      if (!groups.length || groups[groups.length - 1].rank !== f.sizeRank) groups.push({ rank: f.sizeRank, rows: [] });
      groups[groups.length - 1].rows.push(rowHtml(f, i, rc));
    });
    body = groups.map((g) => `<tbody class="bd">\n${bandHead(g.rank, g.rows.length)}\n${g.rows.join('\n')}\n</tbody>`).join('\n');
  } else body = `<tbody>\n${list.map((f, i) => rowHtml(f, i, rc)).join('\n')}\n</tbody>`;
  const hcls = opt.hideHead ? ' sr-only' : opt.hideHeadOnPhones ? ' lst-h-dt' : '';
  return `<section class="lst${opt.toolsInHero ? ' lst-v3' : ''}" data-order="${esc(order)}" aria-labelledby="lst-h">
<div class="lst-main">
${intro}
<div class="lst-tools">
<h2 class="lst-h${hcls}" id="lst-h">${heading}</h2>
${opt.toolsInHero ? '' : listTools(list, opt)}
</div>
<div class="lst-bar"><p class="sec-h count-line" id="row-count" aria-live="polite">Showing ${fmt(n)} of ${fmt(n)} · ${esc(order)}</p><p class="lst-hint">Tap a name for the plant · phone calls from your device</p></div>
<p id="nearme-status" class="group-foot no-print" aria-live="polite"></p>
<div class="group list-wrap"><table class="plist${banded ? ' banded' : ''}">
<caption class="sr-only">${esc(caption)}</caption>
<thead><tr><th scope="col">Facility</th><th scope="col">${esc(opt.cityHead ?? 'City · County')}</th><th scope="col">Work</th><th scope="col">Phone</th><th scope="col" class="c-sv"><span class="sr-only">Save</span></th><th scope="col" class="c-dist" hidden>Distance</th></tr></thead>
${body}
</table></div>
<div class="lst-foot">${foot}</div>
</div>
</section>
${asideHtml({ nearby, extraHtml: asideExtra, art, notice: opt.notice })}`;
}

// Hero lede for a list of one animal: real counts, "the rest process only" only when true.
function animalLede(n, nS, g, name) {
  const work = nS === 0 ? 'none slaughter, all process only' : nS === n ? (n === 1 ? 'it slaughters' : 'all slaughter') : `${fmt(nS)} slaughter, the rest process only`;
  return `${fmt(n)} USDA-inspected ${n === 1 ? 'plant handles' : 'plants handle'} ${esc(g.noun)} in ${esc(name)}: ${work}. Smallest plants are listed first; they're the most likely to take animals from local farms.`;
}

// State page hero lede: real counts. Slaughter = slaughters any animal; process only = processes an animal and
// slaughters none (the Processing only filter); the rest have no animal recorded by FSIS in the past 360 days.
export function stateLede(name, n, nS, nP) {
  const rest = n - nS - nP;
  const work = [nS ? `${fmt(nS)} slaughter` : 'none slaughter', nP && `${fmt(nP)} process only`].filter(Boolean).join(', ');
  const restTxt = rest ? ` FSIS recorded no animal for ${rest === n ? 'any of them' : `the other ${fmt(rest)}`} in the past 360 days.` : '';
  return `${fmt(n)} USDA-inspected meat and poultry ${n === 1 ? 'facility' : 'facilities'} in ${esc(name)}: ${work}.${restTxt} Smallest plants are listed first. Pick an animal, then call the plant.`;
}

// State + animal list body (/state/<state>/<animal>/). tiles = tileRow(...) for this animal.
export function animalListPage({ g, name, code, sorted, nS, tiles, nearby, heroImg, crumbsHtml }) {
  const n = sorted.length;
  const vsmall = sorted.filter((f) => f.sizeRank === 0).length;
  const custom = sorted.filter((f) => f.exemptions.custom).length;
  return `${listHero({
    img: heroImg, crumbsHtml,
    chip: `${esc(name)} · ${fmt(n)} ${esc(g.label.toLowerCase())} ${n === 1 ? 'plant' : 'plants'}`,
    titleHtml: `${esc(g.label)} processors in ${esc(name)}`,
    ledeHtml: animalLede(n, nS, g, name),
    toolsHtml: listTools(sorted, { animal: g.slug }),
    cards: [[vsmall, 'very small plants'], [nS, `slaughter ${g.noun}`], [n - nS, 'process only'], [custom, 'custom-exempt']],
  })}
<div class="pp pp-list pp-sub" data-animal="${esc(g.slug)}" data-state="${esc(name)}" data-st="${esc(code)}">
${tiles}
${listBlock({
    heading: `${esc(g.label)} · ${plants(n)}`, caption: `${g.label} processors in ${name}`, list: sorted, animal: g.slug, nearby, hideHead: true, toolsInHero: true,
    art: animalArt(g.slug, true),
    foot: `<p class="group-foot">Size bands and animal lists are from the FSIS MPI directory and supplement; animals are what FSIS recorded in the past 360 days. Distance is a straight line from your location, which stays on this device. Deer and wild game are mostly state-regulated and not in this data (<a href="/help/deer-and-wild-game/">more</a>).</p>`,
  })}
</div>`;
}
