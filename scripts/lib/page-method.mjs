// Methodology page body (/about/methodology/, design v2 2026-12-23, owner mockup "Methodology · wide").
// CSS: static/css/lay-method.css (prefix mt-), linked only on this page. Every sentence here was checked against
// build-data.mjs, build-site.mjs, page-facility.mjs, local-update.sh and build.yml: change the code, change this text.
import { esc, fmtDate } from './util.mjs';
import { icon } from './icons.mjs';

const fmt = (n) => Number(n).toLocaleString('en-US');
const tags = (list) => `<ul class="mt-tags">${list.map((t) => `<li>${t}</li>`).join('')}</ul>`;
const ext = ' rel="noopener" target="_blank"';

export function methodologyBody({ meta, cfg }) {
  const c = meta.counts ?? {};
  const date = fmtDate(meta.dataDate);
  const src = (w) => `/img/sections/methodology-${w}.webp`;
  const hero = `<div class="mt-hero">
<div class="mt-pic"><img src="${src(1344)}" srcset="${src(800)} 800w, ${src(1344)} 1344w" sizes="100vw" width="1344" height="538" alt="Watercolor painting of an open book, a magnifying glass and daisies on a desk by a window" fetchpriority="high" decoding="async"></div>
<div class="mt-card">
<p class="mt-kick">How this site works</p>
<p class="mt-chip">Checked for new FSIS files every Tuesday</p>
<h1>Methodology &amp; data sources</h1>
<p class="mt-lede">MeatLookup is built from free, public USDA Food Safety and Inspection Service (FSIS) data. The pages are plain files with no database behind them, and facility facts are never edited by hand. Every page footer shows the date of the FSIS files it uses.</p>
<nav class="mt-jump" aria-label="On this page"><a href="#sources">Sources</a><a href="#update">How an update works</a><a href="#matching">Matching recalls</a><a href="#privacy">Privacy for small farms</a><a href="#limits">Limits</a></nav>
<p class="mt-meta">Data as of ${esc(date)} · Independent site, not affiliated with USDA or FSIS · Questions: <a href="/about/contact/">contact page</a>.</p>
</div>
</div>`;

  const card = (cls, label, kind, title, text, list, links) => `<li class="mt-src">
<p class="mt-src-top"><span class="chip ${cls}">${label}</span><span class="mt-kind">${kind}</span></p>
<h3>${title}</h3>
<p>${text}</p>
${tags(list)}
<p class="mt-src-link">${links}</p>
</li>`;
  const sources = `<section class="mt-sec" id="sources" aria-labelledby="sources-h">
<div class="mt-h"><h2 class="sec-h" id="sources-h">Sources · three public FSIS datasets</h2><p class="mt-h-note">All free and public, from fsis.usda.gov</p></div>
<ul class="mt-srcs">
${card('chip-slaughter', 'Directory', 'CSV', 'MPI Directory', 'One row per active establishment: numbers, company, address, phone, grant date, approved activities, size, county and map coordinates.',
    ['EST numbers', 'Company &amp; DBA', 'Address · phone', 'Grant date', 'Activities', 'Size', 'County · lat/long', 'FSIS district · circuit'],
    `<a href="${esc(cfg.fsis.directoryPage)}"${ext}>FSIS inspection directory page</a>`)}
${card('chip-small', 'Supplement', 'CSV', 'MPI Supplement · Establishment Demographic Data', 'What each plant slaughtered and processed in the past 360 days, volume bands, exemptions and cell-cultured grants. Joined to the directory by FSIS establishment ID, then by number.',
    ['Species · 360 days', 'Volume band 1 to 5', 'Custom exemptions', 'Religious exemptions', 'Cell-cultured grants', 'Product types'],
    `<a href="${esc(cfg.fsis.directoryPage)}"${ext}>Same FSIS directory page</a>`)}
${card('chip-vsmall', 'Recalls', 'JSON', 'FSIS Recall API', 'Recalls and public health alerts: number, date, class, reason, states and the notice text (title, summary, product list) we scan for EST numbers.',
    ['Recall number', 'Class', 'Reason', 'States', 'Public health alerts', 'Notice text'],
    `<a href="${esc(cfg.fsis.recallApi)}"${ext}>Recall API</a> · <a href="${esc(cfg.fsis.recallsPage)}"${ext}>FSIS recalls page</a>`)}
</ul>
<p class="mt-foot">Also used: FSIS's list of plants that went inactive in the past 3 years (${fmt(c.inactive ?? 0)} plants in this build), for "No longer active" pages. The latest build holds ${fmt(c.facilities ?? 0)} active facilities and ${fmt(c.recalls ?? 0)} recall notices.</p>
</section>`;

  const step = (n, title, text) => `<li class="mt-step"><span class="mt-num" aria-hidden="true">${n}</span><h3>${title}</h3><p>${text}</p></li>`;
  const update = `<section class="mt-sec" id="update" aria-labelledby="update-h">
<div class="mt-h"><h2 class="sec-h" id="update-h">How an update works · checked every Tuesday</h2></div>
<ol class="mt-steps">
${step(1, 'Download', 'FSIS blocks automated downloads, so the files are downloaded by hand in a web browser. A reminder runs every Tuesday morning; the site updates when new files are saved.')}
${step(2, 'Normalize', 'EST numbers are cleaned (M, P, G, I, V prefixes, suffix letters, spaces, leading zeros) so every format on a package finds the same plant.')}
${step(3, 'Join', 'Species, volume bands and exemptions from the supplement are attached to each plant, by FSIS establishment ID first, then by number.')}
${step(4, 'Diff', 'The build is compared with the last one to list plants added or dropped. "New" uses FSIS\'s grant date and "No longer active" its inactive date, both within 90 days.')}
${step(5, 'Publish', 'Safety checks run first: if counts jump, the join fails or test data shows up, nothing is published and the last site stays up. Then the static pages go live with the data date in every footer.')}
</ol>
</section>`;

  const match = (n, title, text, shows, cls) => `<li class="mt-match"><span class="mt-num" aria-hidden="true">${n}</span><h3>${title}</h3><p>${text}</p><p class="mt-shows">Shows as</p><p><span class="chip ${cls}">${shows}</span></p></li>`;
  const matching = `<section class="mt-sec" id="matching" aria-labelledby="matching-h">
<h2 class="sec-h" id="matching-h">Matching recalls to facilities</h2>
<ol class="mt-matches">
${match(1, 'Number in the notice', 'We read the recall title, summary and product list for establishment numbers written after "EST." or "establishment number", or as "P-1234", and keep only numbers that exist in the directory (active or inactive).', 'Recall notice lists this EST number', 'chip-slaughter')}
${match(2, 'Unknown number · name match', 'If a notice prints an EST number we can\'t find in the directory, we compare the recalling company\'s name to company and DBA names. These matches can be wrong.', 'Possibly related (company name match)', 'chip-vsmall')}
</ol>
<p class="mt-foot">A recall listing a number doesn't always mean that facility was at fault. A company name shared by more than three plants is never matched by name. A notice that prints no EST number is linked to no plant. In this build: ${fmt(c.recallsWithNumberMatch ?? 0)} notices matched by number, ${fmt(c.recallsWithNameMatchOnly ?? 0)} by name only.</p>
</section>`;

  const privacy = `<section class="mt-sec" id="privacy" aria-labelledby="privacy-h">
<h2 class="sec-h" id="privacy-h">Privacy for small farms</h2>
<div class="mt-box">
<div class="mt-priv"><span class="mt-ico">${icon('pin')}</span><p>Very small plants are sometimes on family farms. When a very small plant's name has no business words (like Inc, Meats or Processing) and its street is not a PO box, suite or industrial address, we show <strong>only the city and county</strong>, and round its map coordinates to <strong>about 1 km</strong>. ${fmt(c.addressesHidden ?? 0)} addresses are hidden in this build.</p></div>
<p class="mt-note">On a facility page the address reads "Not shown", with the note "Street address withheld: it may be a home or farm. Call before you drive out." Directions then searches a map for the company and town, not the street.</p>
<p><a class="mt-ask" href="/about/contact/">Owners: ask to hide an address or remove a listing</a></p>
</div>
</section>`;

  const lim = (title, text) => `<li>${icon('info')}<div><h3>${title}</h3><p>${text}</p></div></li>`;
  const limits = `<section class="mt-sec" id="limits" aria-labelledby="limits-h">
<h2 class="sec-h" id="limits-h">Limits · read before you rely on a number</h2>
<ul class="mt-limits mt-box">
${lim('Volume is a band, not an amount', 'Bands run 1 (smallest) to 5 (largest). Slaughter bands are head counts over 360 days, from fewer than 1,000 to 10 million or more; processing shows the band number only.')}
${lim('Religious slaughter = exemption on file', 'Not a halal or kosher certification. Ask the plant about certification.')}
${lim('Data lags reality', 'A plant can close, change hands or stop taking outside animals before FSIS updates its files. Species lists cover the past 360 days. Call before you drive.')}
${lim('Recall links are text matches', 'A number in a notice is not a finding of fault. Read the official notice.')}
${lim('Not in this data', 'Deer and wild game (mostly state-regulated), prices and booking. Call to check availability and prices.')}
</ul>
</section>`;

  const word = (term, def) => `<div><dt>${term}</dt><dd>${def}</dd></div>`;
  const words = `<section class="mt-sec" id="words" aria-labelledby="words-h">
<h2 class="sec-h" id="words-h">Words we use</h2>
<dl class="mt-words mt-box">
${word('EST number', 'The establishment number printed on the package, with an M, P, G, I or V prefix')}
${word('Very small', 'FSIS size category: fewer than 10 employees or under $2.5 million in yearly sales')}
${word('Volume band', '1 = smallest, 5 = largest, from the MPI supplement')}
${word('Process only', 'Processes these animals but slaughters none of them')}
${word('Custom-exempt', 'May also process an animal for its owner\'s own household use; that meat can\'t be sold')}
${word('New', 'Granted inspection in the past 90 days')}
${word('No longer active', 'On FSIS\'s inactive list; "New &amp; closed" shows those inactive in the past 90 days')}
</dl>
</section>`;

  return `<div class="mt">${hero}${sources}${update}<div class="mt-two">${matching}${privacy}</div><div class="mt-two mt-two-b">${limits}${words}</div></div>`;
}
