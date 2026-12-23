// State + animal processor list (/state/<state>/<animal>/), redesign 2026-12-23
// (owner mockups "Beef processors · Alabama", phone and desktop).
// One <table>: a table from 900px, card rows on phones (static/css/pages.css). Every row stays in the HTML;
// static/js/list.js only hides, sorts, adds distance and exports CSV. Nothing here is invented.
// The page header (crumbs on desktop, back link on phones) is drawn by the layout from page({ crumbs }).
import { esc, fmtPhone } from './util.mjs';
import { icon, chev } from './icons.mjs';
import { SIZE_CHIP } from './page-facility.mjs';
import { animalBanner } from './art.mjs';

export function animalListPage({ g, name, sorted, nS }) {
  const n = sorted.length;
  const vsmall = sorted.filter((f) => f.sizeRank === 0).length;
  const custom = sorted.filter((f) => f.exemptions.custom).length;
  const relig = sorted.filter((f) => f.exemptions.religious.length).length;
  const geo = sorted.some((f) => f.geo);

  const rows = sorted.map((f, i) => {
    const sl = f.animals.slaughter.includes(g.slug);
    const pr = f.animals.processing.includes(g.slug);
    const phone = fmtPhone(f.phone);
    const work = [sl && 'slaughter', pr && 'processing'].filter(Boolean).join(' ');
    const geoAttr = f.geo ? ` data-lat="${f.geo.lat}" data-lon="${f.geo.lon}"` : '';
    return `<tr data-i="${i}" data-size="${f.sizeRank === 0 ? 'very-small' : 'other'}" data-work="${work}"${f.exemptions.custom ? ' data-custom="1"' : ''}${f.exemptions.religious.length ? ' data-rel="1"' : ''}${geoAttr} data-est="${esc(f.primary)}" data-city="${esc(f.city ?? '')}" data-county="${esc(f.county ?? '')}" data-sizelabel="${esc(f.size ?? '')}" data-phone="${esc(phone?.display ?? '')}">
<td class="c-fac"><a class="fac" href="${f.url}">${esc(f.company)}</a><span class="mono est">${esc(f.primary)}</span></td>
<td class="c-city">${esc(f.city)}${f.county ? ` · ${esc(f.county)}<span class="ph-only"> County</span>` : ''}</td>
<td class="c-tags">${f.size ? `<span class="chip ${SIZE_CHIP[f.size]}">${esc(f.size)}</span>` : '<span class="chip">Size not listed</span>'}</td>
<td class="c-work">${sl ? '<span class="chip chip-slaughter">Slaughter</span>' : ''}${pr ? '<span class="chip chip-processing">Processing</span>' : ''}${f.exemptions.custom ? '<span class="chip chip-exempt">Custom-exempt</span>' : ''}</td>
<td class="c-phone">${phone ? `<a href="tel:${phone.tel}">${esc(phone.display)}</a>` : '<span class="muted">Not listed</span>'}</td>
<td class="c-dist" hidden></td>
<td class="c-chev" aria-hidden="true">${chev()}</td>
</tr>`;
  }).join('\n');

  const pill = (key, label, ic = '') => `<button type="button" class="pill" data-pill="${key}" aria-pressed="false">${ic}${label}</button>`;
  return `<div class="pp pp-list" data-animal="${esc(g.slug)}" data-state="${esc(name)}">
${animalBanner(g.slug)}
<div class="list-head pg-head">
  <div>
    <h1>${esc(g.label)} processors in ${esc(name)}</h1>
    <p class="pg-sub">${n} inspected ${n === 1 ? 'plant' : 'plants'} · ${nS} slaughter ${esc(g.noun)}</p>
  </div>
  <div class="head-btns no-print"><button type="button" class="hbtn" id="export-csv" hidden>${icon('download')}<span>Export CSV</span></button></div>
</div>
<div class="tiles tiles-5 dt-only">
  <div class="tile"><b>${n}</b><span>inspected plants</span></div>
  <div class="tile"><b>${vsmall}</b><span>very small plants</span></div>
  <div class="tile"><b>${nS}</b><span>slaughter ${esc(g.noun)}</span></div>
  <div class="tile"><b>${n - nS}</b><span>process only</span></div>
  <div class="tile"><b>${custom}</b><span>custom-exempt</span></div>
</div>
<div class="list-tools no-print">
  <div class="seg" role="group" aria-label="Work">
    <button type="button" data-seg="" aria-pressed="true">All</button><button type="button" data-seg="slaughter" aria-pressed="false">Slaughter</button><button type="button" data-seg="processing" aria-pressed="false">Processing only</button>
  </div>
  <div class="pills">
    ${geo ? pill('near', 'Nearest first', icon('pin')) : ''}
    ${vsmall && vsmall < n ? pill('very-small', 'Very small only') : ''}
    ${custom && custom < n ? pill('custom', 'Custom-exempt') : ''}
    ${relig && relig < n ? pill('rel', 'Religious exemption') : ''}
  </div>
  <p class="count-line dt-only" aria-hidden="true"></p>
</div>
<div class="notice">${icon('info')}<p>USDA lists who is inspected, not who has openings or what they charge. <strong>Call to check availability and prices</strong>; many small plants book months out. <a href="/help/book-a-usda-processor/">Booking checklist</a></p></div>
<p class="sec-h count-line" id="row-count" aria-live="polite">Showing ${n} of ${n} · smallest first</p>
<p id="nearme-status" class="group-foot no-print" aria-live="polite"></p>
<div class="group list-wrap"><table class="plist">
<caption class="sr-only">${esc(g.label)} processors in ${esc(name)}</caption>
<thead><tr><th scope="col">Facility</th><th scope="col">City · County</th><th scope="col">Size</th><th scope="col">Work</th><th scope="col">Phone</th><th scope="col" class="c-dist" hidden>Distance</th><th class="c-chev"><span class="sr-only">Open</span></th></tr></thead>
<tbody>
${rows}
</tbody></table></div>
<p class="group-foot">${n} USDA-inspected ${n === 1 ? 'facility handles' : 'facilities handle'} ${esc(g.noun)} in ${esc(name)}: ${nS} slaughter, the rest process only. Smallest plants are listed first; they're the most likely to take animals from local farms.</p>
<p class="group-foot">Size bands and animal lists are from the FSIS MPI directory and supplement; animals are what FSIS recorded in the past 360 days. <span class="ph-only">Phone numbers are on each facility. </span>Distance is a straight line from your location, which stays on this device. Deer and wild game are mostly state-regulated and not in this data (<a href="/help/deer-and-wild-game/">more</a>).</p>
</div>`;
}
