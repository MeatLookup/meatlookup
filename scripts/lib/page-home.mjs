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
  ['finder', 'Find a processor'], ['recent-recalls', 'Recent recalls'], ['states', 'Browse by state'], ['numbers', 'By the numbers'], ['animals', 'Plants by animal'], ['meatmap', 'Where meat comes from'], ['label', 'Read a meat label'],
  ['leaderboard', 'Who owns the most plants'], ['labgrown', 'Lab-grown meat'], ['sizes', 'Small vs big'],
  ['imports', 'Imported meat'], ['thisweek', 'Recalls and plant changes'], ['statetable', 'Plants by state'],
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
  const { SITE, stateIndexItems, GROUPS, STATES, rowHtml, sideSec } = ctx;

  const sortedStates = [...stateIndexItems].sort((a, b) => b.n - a.n);

  // The one EST search, in the hero: white field with the Look up button inside it.
  const homeSearch = `<form class="hero-search" action="/search/" method="get" role="search" data-est-search data-results="home-results">
  <label class="sr-only" for="home-q">EST number</label>
  <div class="sfield">${icon('search')}<input id="home-q" name="q" type="search" autocomplete="off" placeholder="EST. 1234 or P-1234"><button type="submit">Look up</button></div>
</form>`;

  const sec = (title, inner, foot = '', cls = '', id = '') => `<section class="home-sec${cls ? ` ${cls}` : ''}"${id ? ` id="${id}"` : ''}><h2 class="sec-h">${title}</h2>${inner}${foot ? `<p class="group-foot">${foot}</p>` : ''}</section>`;

  // Top of the page (owner's layout "Home · wide" and "Home", 2026-12-23): hero row (headline, search, formats line,
  // "Where's the number?" card), then three columns (finder, recent recalls, this week in the directory), then
  // Browse by state. Every count and row below is computed from data/out.
  const { facilities, inactive, recalls, cfg, fmtShort, RECENT_SINCE } = ctx;
  const num = (n) => n.toLocaleString('en-US');

  const whereCard = `<aside class="ht-card" aria-labelledby="ht-where">
    <div class="mini-label ht-label" role="img" aria-label="Drawing of a package corner with a tag reading EST. 1234"><span>EST. 1234</span></div>
    <div class="ht-card-text"><h2 id="ht-where">Where's the number?</h2>
    <p>Inside or next to the round USDA mark, usually near the sell-by date. <strong>M</strong> or no letter means meat, <strong>P</strong> poultry, <strong>G</strong> egg products.</p>
    <a class="ht-link" href="/help/est-prefixes/">What the letters mean${chev()}</a></div>
  </aside>`;

  // Finder: animal segments, state, Find button (search-main.js routes to /state/<slug>/<animal>/).
  // The state starts on the first state in the list, as in the owner's layout.
  const firstState = stateIndexItems[0];
  const stateOpts = stateIndexItems.map((s) => `<option value="${s.slug}"${s === firstState ? ' selected' : ''}>${esc(s.name)}</option>`).join('');
  const seg = GROUPS.map((g) => ({ slug: g.slug, label: SHORT[g.slug] ?? g.label, main: FINDER_MAIN.includes(g.slug) }));
  const tips = [
    ['Call early.', 'Small plants often book 3 to 6 months out.'],
    ['Ask what they return.', 'Cuts, hanging weight, packaging, and whether they age beef.'],
    ['Custom-exempt?', 'Fine for your own freezer; not for selling by the cut.'],
  ];
  const finderCol = `<div class="hc-col" id="finder"><h2 class="sec-h">Find a USDA processor</h2><form id="processor-finder" action="/state/" method="get">
  <div class="group">
    <div class="group-pad">
      <p class="finder-text">For farmers and ranchers: inspected plants that handle your animal, smallest first.</p>
      <fieldset class="seg"><legend class="sr-only">Animal</legend>${seg.map((a) => `<label${a.main ? '' : ' class="seg-extra"'}><input type="radio" name="animal" value="${a.slug}"${a.slug === 'beef' ? ' checked' : ''}><span>${esc(a.label)}</span></label>`).join('')}</fieldset>
      <div class="finder-desk"><label class="sr-only" for="pf-state-d">State</label><select id="pf-state-d" data-finder-state>${stateOpts}</select><button class="btn" type="submit" data-finder-short>Find beef</button></div>
      <ol class="hc-tips desk-only">${tips.map(([b, t], i) => `<li><span class="hc-n" aria-hidden="true">${i + 1}</span><span><strong>${b}</strong> ${t}</span></li>`).join('')}</ol>
    </div>
    <div class="finder-mobile">
      <div class="row row-sep finder-state"><span class="row-main"><span class="row-title">State</span></span><span class="row-val" data-finder-label>${esc(firstState?.name ?? 'Choose')}</span>${chev()}<label class="sr-only" for="pf-state">State</label><select id="pf-state" name="state" data-finder-state>${stateOpts}</select></div>
      <button class="row row-sep row-btn finder-go" type="submit" data-finder-long>Find beef processors in ${esc(firstState?.name ?? '')}</button>
    </div>
  </div>
  </form><p class="group-foot">USDA doesn't publish openings or prices. <a href="/help/book-a-usda-processor/">Full booking checklist</a></p></div>`;

  // Recent recalls: the 3 newest in FSIS's recall data, dot by class (I red, II orange, else grey).
  const dotOf = (r) => /class i\b(?!i)/i.test(r.classification ?? '') ? 'red' : /class ii\b(?!i)/i.test(r.classification ?? '') ? 'orange' : 'grey';
  const recallSub = (r) => [r.classification || r.type, r.reason && r.reason.replace(/\s*,\s*/g, ', '), r.estNumbersInText?.[0] && `EST. ${r.estNumbersInText[0]}`, r.date && fmtShort(r.date)].filter(Boolean).join(' · ');
  // "FSIS Issues Public Health Alert for X" reads as "X" here: the class line under it already says Public Health Alert.
  const shortTitle = (t) => { const m = String(t ?? '').match(/^FSIS Issues Public Health Alert for\s+(.+)$/i); return m ? m[1][0].toUpperCase() + m[1].slice(1) : t; };
  const recallCol = `<div class="hc-col" id="recent-recalls"><h2 class="sec-h">Recent recalls</h2><ul class="group hc-recalls">${recalls.slice(0, 3).map((r) => `<li>${rowHtml({ url: r.url || cfg.fsis.recallsPage, title: shortTitle(r.title), sub: recallSub(r), dot: dotOf(r), external: true })}</li>`).join('')}<li>${rowHtml({ url: '/recalls/', title: 'All recalls and alerts' })}</li></ul>
  <p class="group-foot">From FSIS recall data; each opens the official notice.${ctx.meta.recallsStale ? ' Recalls were not refreshed at the last update.' : ''}</p></div>`;

  // This week in the directory: new grants and plants no longer listed in the 90 days before the data date, and
  // active cell-cultured grants. Same definitions as /changes/ and /cell-cultured/.
  const grants = facilities.filter((f) => f.grantDate && f.grantDate >= RECENT_SINCE);
  const gone = inactive.filter((f) => f.inactiveDate && f.inactiveDate >= RECENT_SINCE);
  const cellN = facilities.filter((f) => f.cellCultured).length;
  const byState = {};
  for (const f of grants) byState[f.state] = (byState[f.state] ?? 0) + 1;
  const topStates = Object.entries(byState).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).filter(([, n]) => n > 1).slice(0, 3).map(([st]) => STATES[st] ?? st);
  const pl = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;
  const dirCol = `<div class="hc-col desk-only" id="directory"><h2 class="sec-h">This week in the directory</h2><div class="group">
    ${rowHtml({ url: '/changes/#new-grants', title: pl(grants.length, 'new grant of inspection', 'new grants of inspection'), sub: `Past 90 days${topStates.length ? ` · most in ${topStates.join(', ')}` : ''}`, dot: 'green' })}
    ${rowHtml({ url: '/changes/#inactive', title: `${num(gone.length)} no longer listed`, sub: 'Past 90 days', dot: 'grey' })}
    ${rowHtml({ url: '/cell-cultured/', title: cellN ? pl(cellN, 'cell-cultured facility', 'cell-cultured facilities') : 'Cell-cultured facilities', sub: cellN ? 'Active grants of inspection' : 'None with an active grant in this data', dot: 'purple' })}
    ${rowHtml({ url: '/changes/', title: 'New & closed, all states' })}
  </div><p class="group-foot">The directory is checked weekly against FSIS's MPI list. Past 90 days means since ${fmtShort(RECENT_SINCE)}.</p></div>`;

  // Phones: the Browse rows sit right after the recalls (owner's phone layout), with the owner's 48px thumbnails.
  const browseSec = `<section class="home-sec mob-only" id="browse"><h2 class="sec-h">Browse</h2><div class="group">
    ${rowHtml({ url: '/state/', title: 'Processors by state', val: stateIndexItems.length, ico: sectionThumb('states') })}
    ${rowHtml({ url: '/changes/', title: 'New & no longer listed', val: grants.length + gone.length, ico: sectionThumb('changes') })}
    ${rowHtml({ url: '/recalls/', title: 'Recalls and alerts', ico: sectionThumb('recalls') })}
    ${rowHtml({ url: '/cell-cultured/', title: 'Cell-cultured facilities', ico: sectionThumb('cell-cultured') })}
    ${rowHtml({ url: '/help/', title: 'Help', ico: sectionThumb('help') })}
    ${rowHtml({ url: '/about/methodology/', title: 'Methodology & data sources', ico: sectionThumb('methodology') })}
  </div></section>`;

  const colsSec = `<section class="hc3" aria-label="Find a processor, recent recalls and directory changes">${finderCol}${recallCol}${browseSec}${dirCol}</section>`;

  // Desktop: every state and territory with its active plant count, 6 across.
  const statesSec = `<section class="hs hs-states desk-only" id="states"><div class="hb-head"><h2 class="sec-h">Browse by state · ${stateIndexItems.length} states &amp; territories</h2><p class="hb-note">Facilities with an active grant of inspection</p></div>
  <ul class="hb-grid">${stateIndexItems.map((s) => `<li><a href="/state/${s.slug}/"><span>${esc(s.name)}</span><b>${num(s.n)}</b></a></li>`).join('')}</ul></section>`;

  const faqSec = sec('Questions', `${sceneBanner('family')}<div class="group faq">${FAQ.map((x) => `<div class="faq-item"><h3>${esc(x.q)}</h3><p>${esc(x.a)} <a href="${x.link}">Read more</a></p></div>`).join('')}</div>`, '', 'home-faq', 'faq');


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
  };

  // Phones: slim bar (small logo, info icon); desktop: the sidebar carries the logo. Then the hero row on the
  // owner's field watercolour (soft white glow behind the text), the three columns, Browse by state, the farm
  // painting as a divider, and the owner's sections (numbers, animals, maps, label, ...), FAQ last.
  const body = `<div class="home-bar"><a class="home-logo" href="/"><span class="side-logo">${icon('search')}</span>MeatLookup</a><a class="home-info" href="/about/methodology/" aria-label="About the data">${icon('info')}</a></div>
<section id="lookup" class="hero">
${heroImg()}
<div class="ht-row">
<div class="hero-in">
  <h1>Who made my meat?</h1>
  <p class="hero-sub">Every USDA-inspected package carries an establishment number. Type it to see the plant, its size, what it handles, and any recalls.</p>
  ${homeSearch}
  <div class="ht-meta"><p class="ht-formats">Works with any format: <span class="mono">EST. 1234</span> · <span class="mono">P-1234</span> · <span class="mono">01632 G</span> · <span class="mono">m17798</span> · <span class="mono">1234A</span></p>
  <p class="hero-note">Independent site. Not affiliated with USDA or FSIS.</p></div>
  <div id="home-results" class="results" aria-live="polite"></div>
</div>
${whereCard}
</div>
</section>
${colsSec}
${statesSec}
<div class="hs-art">${sceneBanner('farm')}</div>
${Object.values(parts).filter(Boolean).join('\n')}
${faqSec}`;

  const side = sideSec('On this page', JUMP.filter(([id]) => parts[id] || ['finder', 'recent-recalls', 'states'].includes(id)).map(([id, name]) => ({ name, url: `#${id}` })))
    + sideSec('Top states', sortedStates.slice(0, 6).map((s) => ({ name: s.name, url: `/state/${s.slug}/`, n: s.n })))
    + `<a class="side-row" href="/state/"><span>All ${stateIndexItems.length} states &amp; territories</span></a>`
    + sideSec('About', [{ name: 'Methodology', url: '/about/methodology/' }, { name: 'Help', url: '/help/' }, { name: 'Contact us', url: '/about/contact/' }]);

  const jsonld = [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'MeatLookup', url: SITE + '/', potentialAction: { '@type': 'SearchAction', target: `${SITE}/search/?q={est}`, 'query-input': 'required name=est' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ];
  return { body, side, jsonld, head: homeCss() };
}
