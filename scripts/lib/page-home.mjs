// Home page (/): body, desktop sidebar, JSON-LD and the home CSS links. Layout follows the owner's "MeatLookup
// Homepage Upgrade v3" plan, section 3, top to bottom. Every number and row comes from data/out; nothing is invented.
// Helpers (rowHtml, sideSec, animalIco, fmtShort) are passed in from build-site.mjs so all pages share one look.
// Sections live in scripts/lib/home/<name>.mjs, each exporting <name>Section(d) where d is the ctx passed to homePage.
import { heroImg, sceneBanner, sectionThumb } from './art.mjs';
import fs from 'node:fs';
import { esc, sha1 } from './util.mjs';
import { icon, chev } from './icons.mjs';
import { numbersSection } from './home/numbers.mjs';
import { animalsSection } from './home/animals.mjs';
import { thisweekSection } from './home/thisweek.mjs';
import { statetableSection } from './home/statetable.mjs';

// Optional section modules, built separately. A missing file leaves its slot out; a module that fails still fails
// the build. One line per slot.
const SLOT = {};
async function slot(name, fn) {
  const url = new URL(`./home/${name}.mjs`, import.meta.url);
  if (!fs.existsSync(url)) return;
  const m = await import(url.href);
  if (typeof m[fn] === 'function') SLOT[name] = m[fn];
}
await slot('meatmap', 'meatmapSection');
await slot('label', 'labelSection');
await slot('leaderboard', 'leaderboardSection');
await slot('labgrown', 'labgrownSection');
await slot('sizes', 'sizesSection');
await slot('imports', 'importsSection');

// Every static/css/home-*.css, loaded on the home page only, each with its own content stamp.
const CSS_DIR = new URL('../../static/css/', import.meta.url);
function homeCss() {
  return fs.readdirSync(CSS_DIR).filter((f) => /^home-[\w-]+\.css$/.test(f)).sort()
    .map((f) => `<link rel="stylesheet" href="/css/${f}?v=${sha1(fs.readFileSync(new URL(f, CSS_DIR), 'utf8')).slice(0, 8)}">`).join('\n');
}

// Jump links for the desktop sidebar (only sections that are on the page).
const JUMP = [
  ['numbers', 'By the numbers'], ['animals', 'Plants by animal'], ['meatmap', 'Where meat comes from'], ['label', 'Read a meat label'],
  ['leaderboard', 'Who owns the most plants'], ['labgrown', 'Lab-grown meat'], ['sizes', 'Small vs big'],
  ['imports', 'Imported meat'], ['thisweek', 'This week'], ['statetable', 'Plants by state'], ['finder', 'Find a processor'],
];

const FINDER_MAIN = ['beef', 'pork', 'lamb', 'goat', 'chicken'];
const SHORT = { lamb: 'Lamb', duck: 'Duck' };

// FAQ: answers restate the site's own help and methodology pages. Visible on the page and in FAQPage JSON-LD.
const FAQ = [
  { q: 'What does EST mean on meat?', a: 'EST is short for establishment, the plant that USDA\'s Food Safety and Inspection Service (FSIS) inspects. The number after it identifies that plant. M or no letter means meat, P poultry, G egg products, I import inspection and V voluntary inspection.', link: '/help/est-prefixes/' },
  { q: 'Where is the EST number on a package?', a: 'Usually inside or next to the inspection legend: EST. 1234 on meat, P-1234 on poultry. The rules let it appear elsewhere on the label too, often near the sell-by or packed-on date, or on the back of the package or the tray.', link: '/help/find-est-number/' },
  { q: 'Can I book a processor or see prices here?', a: 'No. USDA lists which plants are inspected, not who has openings or what they charge. Call the plant to check availability and prices, and ask whether it takes outside animals.', link: '/help/book-a-usda-processor/' },
  { q: 'Where does this data come from?', a: 'From free, public USDA FSIS data: the MPI Directory, the establishment demographic data and the FSIS recall data. The site is rebuilt from it with no manual editing of facility facts. Every page shows the date of the data it uses.', link: '/about/methodology/' },
  { q: 'Is MeatLookup part of USDA?', a: 'No. MeatLookup is an independent site, not affiliated with USDA or FSIS.', link: '/about/disclaimer/' },
];

export function homePage(ctx) {
  const { SITE, stateIndexItems, GROUPS, rowHtml, sideSec } = ctx;

  const sortedStates = [...stateIndexItems].sort((a, b) => b.n - a.n);
  const stateOptions = stateIndexItems.map((s) => `<option value="${s.slug}">${esc(s.name)}</option>`).join('');

  // The one EST search, in the hero: white field with the Look up button inside it.
  const homeSearch = `<form class="hero-search" action="/search/" method="get" role="search" data-est-search data-results="home-results">
  <label class="sr-only" for="home-q">EST number</label>
  <div class="sfield">${icon('search')}<input id="home-q" name="q" type="search" autocomplete="off" placeholder="EST number, e.g. P-1234"><button type="submit">Look up</button></div>
</form>`;

  const sec = (title, inner, foot = '', cls = '', id = '') => `<section class="home-sec${cls ? ` ${cls}` : ''}"${id ? ` id="${id}"` : ''}><h2 class="sec-h">${title}</h2>${inner}${foot ? `<p class="group-foot">${foot}</p>` : ''}</section>`;

  // 7. Smaller EST help card and the farmer finder (the EST search itself stays at the top of the page).
  const lookupCard = `<div class="hf-col"><h3 class="hf-h">Where's the number?</h3><div class="group">
    <div class="group-pad door-card">
      <div class="mini-label" role="img" aria-label="Drawing of a package label showing EST. 1234"><span>EST. 1234</span></div>
      <p>Look for <strong>EST.</strong> and a number, often near the inspection legend or the sell-by date. Type it in the search at the <a href="#lookup">top of the page</a>.</p>
    </div>
    ${rowHtml({ url: '/help/find-est-number/', title: "Where's the EST number?", ico: `<span class="row-ico" style="background:#a63d26" aria-hidden="true">${icon('tag')}</span>`, cls: 'row-sep' })}
    ${rowHtml({ url: '/help/est-prefixes/', title: 'What the letters mean', ico: `<span class="row-ico" style="background:#8a6200" aria-hidden="true">${icon('letter')}</span>`, cls: 'row-sep' })}
  </div></div>`;

  const seg = GROUPS.map((g) => ({ slug: g.slug, label: SHORT[g.slug] ?? g.label, main: FINDER_MAIN.includes(g.slug) }));
  const finderCol = `<div class="hf-col"><h3 class="hf-h">Find a USDA processor</h3><form id="processor-finder" action="/state/" method="get">
  <div class="group">
    <div class="group-pad">
      <p class="finder-text">For farmers and ranchers: inspected plants that handle your animal, smallest first.</p>
      <fieldset class="seg"><legend class="sr-only">Animal</legend>${seg.map((a) => `<label${a.main ? '' : ' class="seg-extra"'}><input type="radio" name="animal" value="${a.slug}"${a.slug === 'beef' ? ' checked' : ''}><span>${esc(a.label)}</span></label>`).join('')}</fieldset>
      <div class="finder-desk"><label class="sr-only" for="pf-state-d">State</label><select id="pf-state-d" data-finder-state><option value="">Choose a state</option>${stateOptions}</select><button class="btn soft" type="submit" data-finder-short>Find</button></div>
    </div>
    <div class="finder-mobile">
      <div class="row row-sep finder-state"><span class="row-main"><span class="row-title">State</span></span><span class="row-val" data-finder-label>Choose</span>${chev()}<label class="sr-only" for="pf-state">State</label><select id="pf-state" name="state" data-finder-state><option value="">Choose a state</option>${stateOptions}</select></div>
      <button class="row row-sep row-btn finder-go" type="submit" data-finder-long>Find processors</button>
    </div>
  </div>
  </form><p class="group-foot">Call to confirm openings and prices; USDA doesn't publish them. <a href="/help/book-a-usda-processor/">How to book a processor</a>. Deer and wild game are mostly state-regulated and not in this data (<a href="/help/deer-and-wild-game/">why</a>).</p></div>`;
  const finderSec = `<section class="hs hs-finder home-finder" id="finder"><h2 class="sec-h">Look up a plant or find a processor</h2>${sceneBanner('farm')}<div class="hf-grid">${finderCol}${lookupCard}</div></section>`;

  const faqSec = sec('Questions', `${sceneBanner('family')}<div class="group faq">${FAQ.map((x) => `<div class="faq-item"><h3>${esc(x.q)}</h3><p>${esc(x.a)} <a href="${x.link}">Read more</a></p></div>`).join('')}</div>`, '', 'home-faq', 'faq');

  const browseSec = sec('Browse', `<div class="group">
    ${rowHtml({ url: '/state/', title: 'Processors by state', val: stateIndexItems.length, ico: sectionThumb('states') })}
    ${rowHtml({ url: '/recalls/', title: 'Recalls and alerts', ico: sectionThumb('recalls') })}
    ${rowHtml({ url: '/changes/', title: 'New & closed plants', ico: sectionThumb('changes') })}
    ${rowHtml({ url: '/cell-cultured/', title: 'Cell-cultured facilities', ico: sectionThumb('cell-cultured') })}
    ${rowHtml({ url: '/help/', title: 'Help', ico: sectionThumb('help') })}
    ${rowHtml({ url: '/about/methodology/', title: 'Methodology & data sources', ico: sectionThumb('methodology') })}
  </div>`, '', 'mob-only');

  // Plan section 3 order. Optional slots (SLOT[...]) drop out when their module is not there.
  const parts = {
    numbers: numbersSection(ctx),
    animals: animalsSection(ctx),
    meatmap: SLOT.meatmap?.(ctx),
    label: SLOT.label?.(ctx),
    leaderboard: SLOT.leaderboard?.(ctx),
    labgrown: SLOT.labgrown?.(ctx),
    sizes: SLOT.sizes?.(ctx),
    imports: SLOT.imports?.(ctx),
    thisweek: thisweekSection(ctx),
    statetable: statetableSection(ctx),
    finder: finderSec,
  };

  // Phones: slim bar (small logo, info icon); desktop: the sidebar carries the logo. Then the hero (owner's
  // redesign 2026-12-23): field watercolour, a soft white glow behind the text, H1, subline, search, independence line.
  const body = `<div class="home-bar"><a class="home-logo" href="/"><span class="side-logo">${icon('search')}</span>MeatLookup</a><a class="home-info" href="/about/methodology/" aria-label="About the data">${icon('info')}</a></div>
<section id="lookup" class="hero">
${heroImg()}
<div class="hero-in">
  <h1>Who made your meat?</h1>
  <p class="hero-sub">Look up any USDA-inspected plant by the EST number on the package.</p>
  ${homeSearch}
  <p class="hero-note">Independent site. Not affiliated with USDA or FSIS.</p>
  <div id="home-results" class="results" aria-live="polite"></div>
</div>
</section>
${Object.values(parts).filter(Boolean).join('\n')}
${faqSec}
${browseSec}`;

  const side = sideSec('On this page', JUMP.filter(([id]) => parts[id]).map(([id, name]) => ({ name, url: `#${id}` })))
    + sideSec('Top states', sortedStates.slice(0, 6).map((s) => ({ name: s.name, url: `/state/${s.slug}/`, n: s.n })))
    + `<a class="side-row" href="/state/"><span>All ${stateIndexItems.length} states &amp; territories</span></a>`
    + sideSec('About', [{ name: 'Methodology', url: '/about/methodology/' }, { name: 'Help', url: '/help/' }, { name: 'Contact us', url: '/about/contact/' }]);

  const jsonld = [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'MeatLookup', url: SITE + '/', potentialAction: { '@type': 'SearchAction', target: `${SITE}/search/?q={est}`, 'query-input': 'required name=est' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ];
  return { body, side, jsonld, head: homeCss() };
}
