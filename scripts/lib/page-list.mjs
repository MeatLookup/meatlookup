// State page, state + animal lists and the special lists (custom, religious, halal, kosher, largest).
// Layout 2026-12-23 (owner mockups "State + beef list · wide", "State · Alabama", "Beef processors · Alabama"):
// painting hero with the title on it and the number cards (on the painting's right from 1200px), a row of animal
// tiles (desktop), then the list as a table (cards on phones) beside an aside: booking notice, CSV export, print,
// recent changes (state page), nearby states. Page CSS: static/css/lay-state.css (only on these pages).
// Every row stays in the HTML; static/js/list.js only hides, sorts, adds distance and exports CSV. Nothing invented.
import { esc, fmtPhone } from './util.mjs';
import { icon, chev } from './icons.mjs';
import { SIZE_CHIP } from './page-facility.mjs';
import { ANIMAL_ART, thumbImg } from './art.mjs';

const fmt = (n) => Number(n).toLocaleString('en-US');
const PRINT_ICO = '<svg class="ico" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>';
const REL = { halal: 'Halal', kosher: 'Kosher', religious: 'Religious' };

// Hero from an animal painting (state + animal pages), same box as stateHero (.ph.ph-state).
export function animalHero(slug, titleHtml, subHtml) {
  const a = ANIMAL_ART[slug];
  const text = `<h1>${titleHtml}</h1><p class="ph-sub">${subHtml}</p>`;
  if (!a) return `<div class="ph ph-state ph-plain"><div class="ph-text">${text}</div></div>`;
  const src = (w) => `/img/animals/${a.file}-${w}.webp`;
  return `<div class="ph ph-state ph-animal"><img src="${src(1344)}" srcset="${src(480)} 480w, ${src(960)} 960w, ${src(1344)} 1344w" sizes="(min-width: 900px) calc(100vw - 248px), 100vw" width="1344" height="538" alt="${esc(a.alt)}" style="object-position:${a.pos}" fetchpriority="high" decoding="async"><div class="ph-text">${text}</div></div>`;
}

// Four number cards that sit on the hero (.ph-tiles).
export const heroCards = (cards) => `<div class="tiles ph-tiles">${cards.map(([n, label]) => `<div class="tile"><b>${fmt(n)}</b><span>${esc(label)}</span></div>`).join('')}</div>`;

// Desktop row of tiles: each animal, then Custom-exempt, Religious exempt., Largest by volume. cur = current slug.
export function tileRow({ base, animalPages, custom, religious, largest, cur = '' }) {
  const t = (slug, n, label, thumb = '') => `<a class="st-tile${cur === slug ? ' on' : ''}" href="${base}${slug}/"${cur === slug ? ' aria-current="page"' : ''}><b>${fmt(n)}</b><span>${label}</span>${thumb}</a>`;
  const tiles = [
    ...animalPages.map((x) => t(x.g.slug, x.list.length, esc(x.g.label), thumbImg(x.g.slug, 'st-th') ?? '')),
    custom.length && t('custom', custom.length, 'Custom-exempt'),
    religious.length && t('religious-exemption', religious.length, 'Religious exempt.'),
    largest.length && t('largest', largest.length, 'Largest by volume'),
  ].filter(Boolean);
  return `<nav class="st-tiles" aria-label="Lists in this state">${tiles.join('')}</nav>`;
}

// One table row. animal = group slug (work for that animal), else any animal. extra(f) = more chips.
function rowHtml(f, i, { animal, groupLabel, allGroups, extra }) {
  const sl = animal ? f.animals.slaughter.includes(animal) : f.animals.slaughter.length > 0;
  const pr = animal ? f.animals.processing.includes(animal) : f.animals.processing.length > 0;
  const phone = fmtPhone(f.phone);
  const rel = f.exemptions.religious;
  const attrs = [`data-i="${i}"`, `data-size="${f.sizeRank === 0 ? 'v' : 'o'}"`, `data-work="${[sl && 's', pr && 'p'].filter(Boolean).join('')}"`,
    f.exemptions.custom && 'data-custom="1"', (rel.includes('halal') || rel.includes('kosher')) && 'data-rel="1"',
    f.geo && `data-lat="${f.geo.lat}" data-lon="${f.geo.lon}"`].filter(Boolean).join(' ');
  const an = !animal && groupLabel ? allGroups(f).map(groupLabel).join(', ') : '';
  return `<tr ${attrs}>
<td class="c-fac"><a class="fac" href="${f.url}">${esc(f.company)}</a><span class="mono est">${esc(f.primary)}</span></td>
<td class="c-city"><span class="ci">${esc(f.city ?? '')}</span>${f.county ? ` · <span class="co">${esc(f.county)}</span>` : ''}${an ? `<span class="c-an">${esc(an)}</span>` : ''}</td>
<td class="c-tags">${f.size ? `<span class="chip ${SIZE_CHIP[f.size]}">${esc(f.size)}</span>` : '<span class="chip">Size not listed</span>'}</td>
<td class="c-work">${sl ? '<span class="chip chip-slaughter">Slaughter</span>' : ''}${pr ? '<span class="chip chip-processing">Processing</span>' : ''}${f.exemptions.custom ? '<span class="chip chip-exempt">Custom-exempt</span>' : ''}${extra ? extra(f) : ''}</td>
<td class="c-phone">${phone ? `<a href="tel:${phone.tel}">${esc(phone.display)}</a>` : '<span class="muted">Not listed</span>'}</td>
</tr>`;
}

// Aside: booking notice (phones: above the list), export and print, optional extra groups, nearby states.
function asideHtml({ nearby, extraHtml = '' }) {
  return `<div class="lst-aside">
<div class="notice lst-notice">${icon('info')}<p>USDA lists who is inspected, not who has openings or what they charge. <strong>Call ahead</strong> to check availability and prices; many small plants book months out. <a href="/help/book-a-usda-processor/">Booking checklist</a></p></div>
<div class="lst-more">
<div class="group lst-acts no-print"><button type="button" class="row" id="export-csv" hidden>${icon('download')}<span class="row-main"><span class="row-title">Export this list as CSV</span></span></button><button type="button" class="row" id="print-list" hidden>${PRINT_ICO}<span class="row-main"><span class="row-title">Print-friendly list</span></span></button></div>
${extraHtml}
${nearby.length ? `<h2 class="sec-h">Nearby states</h2>
<div class="group">${nearby.map((s) => `<a class="row" href="/state/${s.slug}/"><span class="row-main"><span class="row-title">${esc(s.name)}</span></span><span class="row-val">${fmt(s.n)}</span>${chev()}</a>`).join('')}</div>
<p class="group-foot">Closest by the average location of their plants.</p>` : ''}
</div>
</div>`;
}

// The list block: heading, segmented control, pills, count, table, aside, notes.
// opt: { heading, caption, list, animal, ctx: { groupLabel, allGroups }, extra, nearby, asideExtra, foot, hideHeadOnPhones, noCustomPill, noRelPill, order }
export function listBlock(opt) {
  const { heading, caption, list, animal = null, ctx = {}, extra, nearby = [], asideExtra = '', foot = '', order = 'smallest first' } = opt;
  const n = list.length;
  const vsmall = list.filter((f) => f.sizeRank === 0).length;
  const custom = list.filter((f) => f.exemptions.custom).length;
  const rel = list.filter((f) => f.exemptions.religious.some((k) => k === 'halal' || k === 'kosher')).length;
  const geo = list.some((f) => f.geo);
  const sCount = list.filter((f) => (animal ? f.animals.slaughter.includes(animal) : f.animals.slaughter.length)).length;
  const pill = (key, label, ic = '') => `<button type="button" class="pill" data-pill="${key}" aria-pressed="false">${ic}<span>${label}</span></button>`;
  const rows = list.map((f, i) => rowHtml(f, i, { animal, groupLabel: ctx.groupLabel, allGroups: ctx.allGroups, extra })).join('\n');
  return `<section class="lst" data-order="${esc(order)}" aria-labelledby="lst-h">
<div class="lst-main">
<div class="lst-tools">
<h2 class="lst-h${opt.hideHeadOnPhones ? ' lst-h-dt' : ''}" id="lst-h">${heading}</h2>
${sCount && sCount < n ? `<div class="seg no-print" role="group" aria-label="Work"><button type="button" data-seg="" aria-pressed="true">All</button><button type="button" data-seg="s" aria-pressed="false">Slaughter</button><button type="button" data-seg="p" aria-pressed="false">Processing only</button></div>` : ''}
<div class="pills no-print">${geo ? pill('near', 'Use my location', icon('pin')) : ''}${vsmall && vsmall < n ? pill('very-small', 'Very small only') : ''}${!opt.noCustomPill && custom && custom < n ? pill('custom', 'Custom-exempt') : ''}${!opt.noRelPill && rel && rel < n ? pill('rel', 'Halal / kosher exemption') : ''}</div>
</div>
${asideHtml({ nearby, extraHtml: asideExtra })}
<p class="sec-h count-line" id="row-count" aria-live="polite">Showing ${fmt(n)} of ${fmt(n)} · ${esc(order)}</p>
<p id="nearme-status" class="group-foot no-print" aria-live="polite"></p>
<div class="group list-wrap"><table class="plist">
<caption class="sr-only">${esc(caption)}</caption>
<thead><tr><th scope="col">Facility</th><th scope="col">City · County</th><th scope="col">Size</th><th scope="col">Work</th><th scope="col">Phone</th><th scope="col" class="c-dist" hidden>Distance</th></tr></thead>
<tbody>
${rows}
</tbody></table></div>
<div class="lst-foot">${foot}</div>
</div>
</section>`;
}

// State + animal list body (/state/<state>/<animal>/).
export function animalListPage({ g, name, sorted, nS, tiles, nearby }) {
  const n = sorted.length;
  const vsmall = sorted.filter((f) => f.sizeRank === 0).length;
  const custom = sorted.filter((f) => f.exemptions.custom).length;
  return `<div class="pp pp-list" data-animal="${esc(g.slug)}" data-state="${esc(name)}">
${animalHero(g.slug, `${esc(g.label)}<span class="h1-tail"> processors in ${esc(name)}</span>`, `${fmt(n)} inspected ${n === 1 ? 'plant' : 'plants'} in ${esc(name)} · ${fmt(nS)} slaughter`)}
${heroCards([[vsmall, 'very small plants'], [nS, `slaughter ${g.noun}`], [n - nS, 'process only'], [custom, 'custom-exempt']])}
${tiles}
${listBlock({
    heading: `${esc(g.label)} · ${fmt(n)} ${n === 1 ? 'plant' : 'plants'}`, caption: `${g.label} processors in ${name}`, list: sorted, animal: g.slug, nearby, hideHeadOnPhones: true,
    foot: `<p class="group-foot">${fmt(n)} USDA-inspected ${n === 1 ? 'facility handles' : 'facilities handle'} ${esc(g.noun)} in ${esc(name)}: ${fmt(nS)} slaughter, the rest process only. Smallest plants are listed first; they're the most likely to take animals from local farms.</p>
<p class="group-foot">Size bands and animal lists are from the FSIS MPI directory and supplement; animals are what FSIS recorded in the past 360 days. <span class="ph-only">Phone numbers are on each facility. </span>Distance is a straight line from your location, which stays on this device. Deer and wild game are mostly state-regulated and not in this data (<a href="/help/deer-and-wild-game/">more</a>).</p>`,
  })}
</div>`;
}
