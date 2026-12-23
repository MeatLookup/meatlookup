// /cell-cultured/ tracker, design v2 (owner mockup "Cell-cultured · wide", 2026-12-23). One call in build-site:
// cellPage({ facilities, inactive, meta }) returns { title, description, body, jsonld? }.
// Every fact below was checked on an official page on 2026-12-23 (URLs in the SOURCES lists and in CLAUDE.md,
// "Cell-cultured page"). Never add a company, state or rule here without an official source; never guess a date.
import { esc, fmtDate } from './util.mjs';
import { STATES } from './states.mjs';
import { CELL_FDA_URL } from './home/labgrown.mjs';

export const CELL_CHECKED = '2026-12-23';

// Companies with a completed FDA pre-market consultation (FDA "Human Food Made with Cultured Animal Cells
// Inventory", updated 2026-02-19) whose plant FSIS has listed. `nums` are looked up in this week's data (active
// directory, then FSIS's inactive file). `fsis` is used only when the plant is in neither file: GOOD Meat's FSIS
// establishment page (M1744+P1744, Alameda, granted Jun 21, 2023). Joinn Biologics (P47328, granted Jun 21, 2023,
// inactive Mar 19, 2024) is left out: no official page ties that plant to a cell-cultured product.
// Wildtype (salmon) is FDA-only, not an FSIS plant.
const COMPANIES = [
  { name: 'UPSIDE Foods', nums: ['M47807', 'P47807'], food: 'Cultured chicken cell material', fda: '2022-11-16' },
  { name: 'GOOD Meat', nums: ['M1744', 'P1744'], food: 'Cultured chicken cell material', fda: '2023-03-20',
    fsis: { est: 'M1744+P1744', city: 'Alameda', state: 'CA', grant: '2023-06-21' } },
  { name: 'Mission Barns', nums: ['M3498'], food: 'Cultured pork fat cells', fda: '2025-03-07' },
  { name: 'Believer Meats', nums: ['P2816'], food: 'Cultured chicken cell material', fda: '2025-07-24' },
];
const FDA_INV = 'https://www.hfpappexternal.fda.gov/scripts/fdcc/index.cfm?set=animalcellculturefoods';
const FSIS_GOOD = 'https://www.fsis.usda.gov/inspection/fsis-inspected-establishments/good-meat-inc.';
const AGREEMENT = 'https://www.fda.gov/food/human-food-made-cultured-animal-cells/formal-agreement-between-fda-and-usda-regarding-oversight-human-food-produced-using-animal-cell';
const RULE = 'https://www.reginfo.gov/public/do/eAgendaViewRule?pubId=202510&RIN=0583-AD89';
const ANPR = 'https://www.federalregister.gov/documents/2021/09/03/2021-19057/labeling-of-meat-or-poultry-products-comprised-of-or-containing-cultured-animal-cells';

// State laws, each read on the legislature's (or governor's) own page. Indiana's 2025 moratorium (HEA 1425) is
// left out: iga.in.gov would not open for a check. Add it back only after reading the enrolled act there.
const LAWS = [
  { st: 'FL', kind: 'Sale banned', law: '2024 law (ch. 2024-137)', from: '2024-07-01', src: [['Fla. Stat. 500.452', 'https://www.flsenate.gov/Laws/Statutes/2025/500.452'], ['SB 1084', 'https://www.flsenate.gov/Session/Bill/2024/1084']] },
  { st: 'AL', kind: 'Sale banned', law: '2024 law (SB 23)', from: '2024-10-01', src: [['SB 23, enrolled', 'https://alaleg.gov/files/pdf/SearchableInstruments/2024RS/SB23-enr.pdf']] },
  { st: 'MS', kind: 'Sale banned', law: '2025 law (HB 1006)', from: '2025-07-01', src: [['HB 1006 history', 'https://billstatus.ls.state.ms.us/2025/pdf/history/HB/HB1006.xml']] },
  { st: 'TX', kind: 'Two-year ban', law: '2025 law (SB 261)', from: '2025-09-01', to: '2027-09-01', toWord: 'expires', src: [['SB 261', 'https://capitol.texas.gov/BillLookup/History.aspx?LegSess=89R&Bill=SB261']] },
  { st: 'NE', kind: 'Sale banned', law: '2025 law (LB 246)', from: '2025-09-03', src: [['LB 246', 'https://www.nebraskalegislature.gov/FloorDocs/109/PDF/Slip/LB246.pdf'], ['Governor', 'https://governor.nebraska.gov/gov-pillen-sen-dekay-and-nda-director-vinton-celebrate-passage-nebraska-law-addressing-fake-meat']] },
  { st: 'MT', kind: 'Sale banned', law: '2025 law (HB 401)', from: '2025-10-01', src: [['HB 401', 'https://archive.legmt.gov/content/Sessions/69th/Contractor_index/CH0276.pdf'], ['Governor', 'https://news.mt.gov/Governors-Office/Governor_Gianforte_Bans_Lab-Grown_Meat_in_Montana']] },
  { st: 'SD', kind: 'Five-year ban', law: '2026 law (SB 124)', from: '2026-07-01', to: '2031-06-30', toWord: 'ends', src: [['SB 124, session law', 'https://mylrc.sdlegislature.gov/api/Documents/SessionLaw/306332.pdf?Year=2026']] },
];

const ext = (href, text) => `<a href="${esc(href)}" rel="nofollow noopener" target="_blank">${esc(text)}</a>`;
const FLASK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 3h6M10 3v6.5L4.8 18.2A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-2.8L14 9.5V3"/><path d="M7.5 15h9"/></svg>';

const TYPE = (t) => String(t).replace(/_/g, ' ').replace(/\bcell cultured\b/i, '').replace(/\s+/g, ' ').trim();

function grantDateOf(f) {
  const d = (f.cellGrants ?? []).map((g) => g.edited).filter(Boolean).sort().pop();
  return d ? `Grant last changed ${fmtDate(d)}` : f.grantDate ? `Plant's grant date ${fmtDate(f.grantDate)}` : '';
}

function heroHtml(n, dataDate) {
  const src = (w) => `/img/sections/cell-cultured-${w}.webp`;
  return `<section class="clh" aria-labelledby="clh-h">
<div class="clh-art"><img class="clh-img" src="${src(1344)}" srcset="${src(800)} 800w, ${src(1344)} 1344w" sizes="100vw" width="1344" height="290" alt="Watercolor painting of a bright processing room with workers at steel tables" fetchpriority="high" decoding="async"></div>
<div class="clh-card">
  <p class="clh-chip"><b>${n}</b> active cell-cultured ${n === 1 ? 'grant' : 'grants'} this week</p>
  <p class="clh-kicker">Tracker</p>
  <h1 id="clh-h">Cell-cultured meat &amp; poultry</h1>
  <p class="clh-sub">Plants with a USDA grant of inspection for cell-cultured products, also called lab-grown or cultivated. We rebuild this page each time new FSIS files come in, usually once a week, and list every plant FSIS marks with one.</p>
  <p class="clh-act"><a class="btn soft" href="#regulated">How it's regulated</a></p>
  <p class="clh-meta">Last checked ${esc(dataDate)} <span aria-hidden="true">·</span> Source: USDA FSIS MPI directory <span aria-hidden="true">·</span> Independent site, not affiliated with USDA, FSIS or FDA.</p>
</div>
</section>`;
}

function weekHtml(cell) {
  if (!cell.length) {
    return `<section class="clw" aria-labelledby="clw-h">
<h2 class="sec-h" id="clw-h">This week in the FSIS directory</h2>
<div class="cl-empty"><span class="cl-empty-ico">${FLASK}</span><div>
<p class="cl-empty-t">No plants hold a cell-cultured grant right now</p>
<p>FSIS's establishment data has four columns for these grants (meat or poultry, harvest or further processing), and every one is blank this week. When FSIS lists one, it shows here with its EST number, city, what the grant covers and the date, and it joins the Processors by state pages.</p>
</div></div>
</section>`;
  }
  const rows = cell.map((f) => `<li class="cl-row"><a href="${f.url}"><span class="cl-main"><span class="cl-name">${esc(f.company)}</span><span class="cl-sub">EST. ${esc(f.primary)} <span aria-hidden="true">·</span> ${esc([f.city, f.state].filter(Boolean).join(', '))} <span aria-hidden="true">·</span> ${esc((f.cellGrants ?? []).map((g) => TYPE(g.type)).join(', '))}</span></span><span class="cl-side">${esc(grantDateOf(f))}</span></a></li>`).join('');
  return `<section class="clw" aria-labelledby="clw-h">
<h2 class="sec-h" id="clw-h">This week in the FSIS directory</h2>
<ul class="group cl-list">${rows}</ul>
</section>`;
}

function recordHtml({ facilities, inactive }) {
  const find = (list, nums) => list.find((f) => f.numbers.some((x) => nums.includes(x)));
  const rows = COMPANIES.map((c) => {
    const act = find(facilities, c.nums);
    const gone = act ? null : find(inactive, c.nums);
    const f = act ?? gone;
    const est = f ? f.numbers.join('+') : c.fsis?.est;
    const city = f ? [f.city, f.state].filter(Boolean).join(', ') : `${c.fsis.city}, ${c.fsis.state}`;
    const grant = f?.grantDate ?? c.fsis?.grant;
    const status = act ? ['on', 'In this week\'s directory']
      : gone ? ['off', `No longer listed${gone.inactiveDate ? `, inactive since ${fmtDate(gone.inactiveDate)}` : ''}`]
      : ['off', 'Not in this week\'s directory'];
    const name = f ? `<a href="${f.url}">${esc(c.name)}</a>` : esc(c.name);
    const listed = f && f.company !== c.name ? ` <span class="cl-dir">(listed as ${esc(f.company)})</span>` : '';
    return `<li class="cl-rec"><span class="cl-dot cl-dot-${status[0]}" aria-hidden="true"></span><div class="cl-main">
<p class="cl-name">${name}${listed}</p>
<p class="cl-sub">${esc(city)} <span aria-hidden="true">·</span> FDA: ${esc(c.food.toLowerCase())}, ${fmtDate(c.fda)}</p>
<p class="cl-sub">EST. ${esc(est)} <span aria-hidden="true">·</span> FSIS grant date ${fmtDate(grant)}</p>
</div><p class="cl-status cl-status-${status[0]}">${esc(status[1])}</p></li>`;
  }).join('');
  return `<section class="clr" aria-labelledby="clr-h">
<h2 class="sec-h" id="clr-h">Grants on record</h2>
<ul class="group cl-recs">${rows}</ul>
<p class="cl-note">Companies with a completed FDA pre-market consultation (FDA says this is not an approval) whose plant FSIS has listed. The grant date is the plant's most recent USDA grant of inspection; FSIS's directory does not say which of these grants covered cell-cultured products. Status is from this week's FSIS directory and FSIS's list of plants gone inactive since Dec 21, 2023. Sources: ${ext(FDA_INV, 'FDA inventory of completed consultations')}, ${ext(FSIS_GOOD, 'FSIS establishment page for GOOD Meat')}, FSIS MPI directory and inactive list.</p>
</section>`;
}

function statesHtml() {
  const rows = LAWS.map((l) => `<li class="cl-st"><span class="cl-code" aria-hidden="true">${l.st}</span><div class="cl-main">
<p class="cl-name">${esc(STATES[l.st])}</p>
<p class="cl-sub">${esc(l.kind)}, ${esc(l.law)}. In effect ${fmtDate(l.from)}${l.to ? `; ${l.toWord} ${fmtDate(l.to)}` : ''}.</p>
<p class="cl-src">${l.src.map(([t, u]) => ext(u, t)).join(' <span aria-hidden="true">·</span> ')}</p>
</div></li>`).join('');
  return `<section class="cls" aria-labelledby="cls-h">
<h2 class="sec-h" id="cls-h">States that restrict sale</h2>
<ul class="group cl-states">${rows}</ul>
<p class="cl-note">Laws change; check your state before buying or selling. Checked ${fmtDate(CELL_CHECKED)} on each state legislature's own pages (linked above). States are listed only when we could read the law there.</p>
</section>`;
}

function regulatedHtml() {
  const card = (n, tag, tagCls, title, text) => `<li class="cl-step"><p class="cl-step-top"><span class="cl-num" aria-hidden="true">${n}</span><span class="cl-tag cl-tag-${tagCls}">${tag}</span></p><h3>${title}</h3><p>${text}</p></li>`;
  return `<section class="clg" id="regulated" aria-labelledby="clg-h">
<div class="cl-head"><h2 class="sec-h" id="clg-h">How it's regulated <span aria-hidden="true">·</span> two agencies, one product</h2>${ext(CELL_FDA_URL, 'How FDA explains it')}</div>
<ol class="cl-steps">
${card(1, 'FDA', 'fda', 'Cells are collected and grown', 'FDA oversees cell collection, the cell banks, and cell growth and differentiation, and reviews each product in a pre-market consultation.')}
${card(2, 'Hand-off', 'hand', 'Harvest', 'At harvest, oversight moves from FDA to USDA-FSIS. The 2019 FDA and USDA agreement covers cells from livestock and poultry.')}
${card(3, 'USDA · FSIS', 'usda', 'Processing under a grant of inspection', 'The plant needs a USDA grant of inspection like any other meat or poultry plant, and gets an EST number. FSIS oversees harvest, processing and packaging, with sanitation, HACCP, testing and records checks.')}
${card(4, 'USDA · FSIS', 'usda', 'Labeling', 'FSIS must approve each label before it is used, then checks it through inspection. A federal rule on how these products must be named is not written yet: FSIS asked for comments in 2021 and has not proposed one.')}
</ol>
<p class="cl-note">Sources: ${ext(AGREEMENT, 'FDA and USDA formal agreement (March 7, 2019)')}, ${ext(CELL_FDA_URL, 'FDA, Human Food Made with Cultured Animal Cells')}, ${ext(ANPR, 'FSIS advance notice (Sept. 3, 2021)')}, ${ext(RULE, 'FSIS rule status, RIN 0583-AD89')}.</p>
</section>`;
}

function faqHtml(n) {
  const q = (h, a) => `<div class="cl-faq"><h3>${h}</h3><p>${a}</p></div>`;
  return `<section class="clq" aria-label="Questions">
${q('Is it on shelves?', `${n ? 'Only from the plants listed above.' : 'Not that FSIS data shows: no plant in this week\'s directory has a cell-cultured grant listed.'} A product needs FDA's consultation and a plant with a USDA grant before it can be sold, and the states above ban the sale.`)}
${q('How would I know on a label?', 'FSIS approves every label before use, but no federal rule fixes the name yet, so read the product name. The EST number on the package works like any other plant\'s: look it up here.')}
${q('Why is this page separate?', 'The plants are few and the rules are new. Keeping them in one place makes it easy to see what changed and when.')}
</section>`;
}

export function cellPage({ facilities, inactive = [], meta }) {
  const cell = facilities.filter((f) => f.cellCultured).sort((a, b) => a.company.localeCompare(b.company));
  const dataDate = fmtDate(meta.dataDate);
  return {
    cell,
    title: `Cell-Cultured (Lab-Grown) Meat & Poultry Tracker (${cell.length} plants)`,
    description: 'Which USDA-inspected plants hold a grant of inspection for cell-cultured (lab-grown, cultivated) meat or poultry, past grants, states that ban the sale, and how FDA and USDA share oversight.',
    body: `${heroHtml(cell.length, dataDate)}
<div class="cl-grid">
<div class="cl-col">${weekHtml(cell)}
${recordHtml({ facilities, inactive })}</div>
<div class="cl-col">${statesHtml()}</div>
</div>
${regulatedHtml()}
${faqHtml(cell.length)}`,
  };
}
