// Help page /help/book-a-usda-processor/ (design v2 2026-12-23, owner mockup "Book a processor · wide").
// CSS: static/css/lay-book.css (prefix bk-), linked only on this page, plus the home state picker (statepick.js and
// home-statepick.css). JS: static/js/book.js (finder button, checklist ticks, print the call sheet).
// Title and description stay in templates/help/book-a-usda-processor.html (front matter). Facts checked against
// 9 CFR 303.1, 317.2, 321.3, 412.1 and 412.2 on ecfr.gov (2026-12-23) and against how the list pages sort and label.
import fs from 'node:fs';
import { esc, sha1 } from './util.mjs';
import { icon } from './icons.mjs';

// The picker's animals: the site's real groups (data/aliases.json); "Poultry" in the mockup is the Chicken list.
const PICK = ['beef', 'pork', 'lamb', 'goat', 'chicken'];
const SHORT = { lamb: 'Lamb' };
const ext = ' rel="noopener" target="_blank"';
const svg = (d) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const TRUCK = svg('<path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z"/><circle cx="6" cy="17.5" r="2" fill="var(--card)"/><circle cx="17" cy="17.5" r="2" fill="var(--card)"/>');
const PRINTER = svg('<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/>');

const stamp = (rel) => sha1(fs.readFileSync(new URL(`../../static/${rel}`, import.meta.url), 'utf8')).slice(0, 8);
export const BOOK_HEAD = () => `
<link rel="stylesheet" href="/css/home-statepick.css?v=${stamp('css/home-statepick.css')}">
<link rel="stylesheet" href="/css/lay-book.css?v=${stamp('css/lay-book.css')}">
<script src="/js/statepick.js?v=${stamp('js/statepick.js')}" defer></script>`;

export function bookBody({ stateIndexItems, facilities, allGroups, groupBySlug }) {
  // Per state: which of the picker's animals have a list page, and whether a custom-exempt list exists.
  // Same rules as the state loop in build-site.mjs (a page exists when at least one plant is on it).
  const opts = stateIndexItems.map((s, i) => {
    const list = facilities.filter((f) => f.state === s.st);
    const has = PICK.filter((g) => list.some((f) => allGroups(f).includes(g)));
    const custom = list.some((f) => f.exemptions.custom);
    return `<option value="${s.slug}" data-st="${esc(s.st)}" data-n="${s.n}" data-a="${has.join(' ')}"${custom ? ' data-c="1"' : ''}${i === 0 ? ' selected' : ''}>${esc(s.name)}</option>`;
  }).join('');
  const label = (g) => SHORT[g] ?? groupBySlug[g]?.label ?? g;

  const src = (w) => `/img/scenes/farm-${w}.webp`;
  const hero = `<div class="bk-hero">
<div class="bk-pic"><img src="${src(1344)}" srcset="${src(480)} 480w, ${src(960)} 960w, ${src(1344)} 1344w" sizes="100vw" width="1344" height="538" alt="Watercolor painting of a red barn and silo with cows grazing at sunset" fetchpriority="high" decoding="async"></div>
<div class="bk-card">
<nav class="crumbs bk-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/help/">Help</a></li><li><span aria-current="page">Book a processor</span></li></ol></nav>
<p class="bk-chip">For farmers and ranchers</p>
<h1>How farmers book a USDA-inspected processor</h1>
<p class="bk-lede">If you plan to sell meat by the cut, at a farmers market, to a store or a restaurant, the animal must be slaughtered and processed under USDA inspection, or under state inspection where your state runs its own program (state-inspected meat can be sold only inside that state). Here's how to find a plant and what to ask when you call.</p>
<form class="bk-find" id="bk-find" action="/state/" method="get" data-statepick>
<fieldset class="seg bk-seg"><legend class="sr-only">Animal</legend>${PICK.map((g) => `<label><input type="radio" name="animal" value="${g}"${g === 'beef' ? ' checked' : ''}><span>${esc(label(g))}</span></label>`).join('')}</fieldset>
<div class="finder-desk bk-row"><label class="sr-only" for="bk-state">State</label><select id="bk-state" name="state" data-finder-state>${opts}</select><button class="btn bk-go" type="submit" data-bk-go>Find beef plants</button></div>
<p class="bk-miss" data-bk-miss aria-live="polite"></p>
</form>
<p class="bk-note">MeatLookup has no booking slots or prices. <strong>Call to check availability and prices.</strong> Independent site, not affiliated with USDA or FSIS.</p>
</div>
</div>`;

  const items = [
    ['species', 'Find plants that handle your species', 'Use <a href="/state/">processors by state</a>, then pick your animal. Very small plants come first on every state and animal list: they are the most likely to take outside animals.'],
    ['kill', 'Check slaughter versus processing', 'Some plants only process (cut, grind, cure) meat that was slaughtered elsewhere. You may need two plants, or one that does both.'],
    ['call', 'Call early', 'Many small plants book months ahead, especially in the fall. Use the <a href="#call-sheet">call sheet</a>.'],
    ['transport', 'Plan transport', 'Agree on delivery and pick-up times. Ask what paperwork and identification they need.'],
    ['labels', 'Sort out labels', 'Meat you sell needs approved labels showing the plant\'s EST number. Ask about your own farm name on their label.'],
  ];
  const checklist = `<section class="bk-sec bk-check" aria-labelledby="bk-check-h">
<div class="bk-h"><h2 class="sec-h" id="bk-check-h">Checklist<span class="bk-js"> · tap to tick off</span></h2><p class="bk-count bk-js" aria-live="polite"><span data-bk-n>0</span> of ${items.length} done</p></div>
<ol class="bk-list">${items.map(([id, t, d]) => `<li><input type="checkbox" class="bk-cb" id="bk-${id}" data-bk-id="${id}" aria-describedby="bk-${id}-d"><label for="bk-${id}">${t}</label><p id="bk-${id}-d">${d}</p></li>`).join('')}</ol>
<p class="bk-foot">Ticks are saved on this device only.</p>
</section>`;

  const qs = [
    'Do you take <strong>outside customers</strong>, and my species?',
    '<strong>Kill dates</strong>, and how far out you\'re booked.',
    '<strong>Per-head and per-pound</strong> prices, and minimum numbers.',
    '<strong>Cut sheets</strong>, labeling, vacuum packing, smoking and curing.',
    'Can you make products with <strong>my own approved labels</strong>?',
    'What <strong>paperwork and ID</strong> do you need at drop-off?',
  ];
  const callSheet = `<section class="bk-sec bk-call" id="call-sheet" aria-labelledby="bk-call-h">
<h2 class="sec-h" id="bk-call-h">Call sheet · ask about</h2>
<div class="bk-sheet">
<p class="bk-sheet-lead">Many small plants book months ahead, especially in the fall. Have these ready when you call.</p>
<ol class="bk-qs">${qs.map((q, i) => `<li><span class="bk-n" aria-hidden="true">${i + 1}</span><span>${q}</span></li>`).join('')}</ol>
<p class="bk-print-p"><button type="button" class="bk-print" data-bk-print hidden>${PRINTER}Print the call sheet</button></p>
</div>
</section>`;

  const freezer = `<div class="bk-freezer">
<h2>Only for your own freezer?</h2>
<p>A <strong>custom-exempt</strong> plant may be enough. That meat is marked "Not for Sale" and is only for your household, your nonpaying guests and your employees, never a market. <a href="/state/" data-bk-custom>Custom-exempt plants by state</a></p>
<p class="bk-freezer-sm">The custom-exempt lists show USDA-inspected plants that also hold a custom exemption. Custom-only plants aren't in USDA's directory. <a href="/help/inspected-vs-custom-exempt/">Inspected vs custom-exempt</a></p>
</div>`;

  const kind = (chip, cls, t, d) => `<li class="bk-kind"><p><span class="chip ${cls}">${chip}</span></p><h3>${t}</h3><p>${d}</p></li>`;
  const kinds = `<section class="bk-sec" aria-labelledby="bk-kinds-h">
<h2 class="sec-h" id="bk-kinds-h">Slaughter vs. processing · why the lists say both</h2>
<ul class="bk-kinds">
${kind('Slaughter', 'chip-slaughter', 'Takes the live animal', 'Kill floor under inspection. Fewer plants do this than process. Look for the Slaughter tag on each list row.')}
${kind('Processing', 'chip-processing', 'Cuts, grinds, cures, packs', 'Some plants only process meat that was slaughtered elsewhere. Useful for sausage, smoking or retail packs.')}
${kind('Both', 'chip-exempt', 'One stop', 'Drop off the animal, pick up inspected, labeled cuts with the plant\'s EST number on each package.')}
</ul>
</section>`;

  const extra = `<ul class="bk-extra">
<li class="bk-tile"><span class="bk-est" aria-hidden="true">EST. 1234</span><div><h3>Labels</h3><p>Meat you sell needs labels showing the <strong>plant's</strong> EST number, not yours. Plain labels with only the required features are approved generically; labels with special claims (like "natural" or "no antibiotics administered") go to FSIS for approval first. Ask whether the plant can put your farm name on its label.</p></div></li>
<li class="bk-tile"><span class="bk-ico" aria-hidden="true">${TRUCK}</span><div><h3>Transport</h3><p>Plan delivery times and pick-up. Ask what paperwork and animal identification the plant needs, and whether they weigh on arrival.</p></div></li>
</ul>
<p class="bk-src">Selling rules: 9 CFR <a href="https://www.ecfr.gov/current/title-9/section-303.1"${ext}>303.1</a> (custom exemption, "Not for Sale"), <a href="https://www.ecfr.gov/current/title-9/section-317.2"${ext}>317.2</a> (labels and EST number), <a href="https://www.ecfr.gov/current/title-9/part-412"${ext}>Part 412</a> (label approval). Some state-inspected plants in FSIS's Cooperative Interstate Shipment program may ship across state lines (<a href="https://www.ecfr.gov/current/title-9/section-321.3"${ext}>321.3</a>).</p>`;

  return `<div class="bk">${hero}
<div class="bk-grid">
${checklist}
<div class="bk-side">${callSheet}${freezer}</div>
</div>
${kinds}
${extra}
</div>`;
}
