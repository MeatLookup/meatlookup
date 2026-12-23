// Home page (/): body, desktop sidebar and JSON-LD. Redesign 2026-12-23 (owner mockups "Home", phone and desktop,
// then "our home page should be filled with stuff"). Every number and row comes from data/out; nothing is invented.
// Helpers (rowHtml, sideSec, animalIco, fmtShort) are passed in from build-site.mjs so all pages share one look.
import { esc } from './util.mjs';
import { icon, chev } from './icons.mjs';

const FINDER_MAIN = ['beef', 'pork', 'lamb', 'goat', 'chicken'];
const SHORT = { lamb: 'Lamb', duck: 'Duck' };
const POULTRY = ['chicken', 'turkey', 'duck'];

// FAQ: answers restate the site's own help and methodology pages. Visible on the page and in FAQPage JSON-LD.
const FAQ = [
  { q: 'What does EST mean on meat?', a: 'EST is short for establishment, the plant that USDA\'s Food Safety and Inspection Service (FSIS) inspects. The number after it identifies that plant. M or no letter means meat, P poultry, G egg products, I import inspection and V voluntary inspection.', link: '/help/est-prefixes/' },
  { q: 'Where is the EST number on a package?', a: 'Usually inside or next to the inspection legend: EST. 1234 on meat, P-1234 on poultry. The rules let it appear elsewhere on the label too, often near the sell-by or packed-on date, or on the back of the package or the tray.', link: '/help/find-est-number/' },
  { q: 'Can I book a processor or see prices here?', a: 'No. USDA lists which plants are inspected, not who has openings or what they charge. Call the plant to check availability and prices, and ask whether it takes outside animals.', link: '/help/book-a-usda-processor/' },
  { q: 'Where does this data come from?', a: 'From free, public USDA FSIS data: the MPI Directory, the establishment demographic data and the FSIS recall data. The site is rebuilt from it with no manual editing of facility facts. Every page shows the date of the data it uses.', link: '/about/methodology/' },
  { q: 'Is MeatLookup part of USDA?', a: 'No. MeatLookup is an independent site, not affiliated with USDA or FSIS.', link: '/about/disclaimer/' },
];

export function homePage(ctx) {
  const { meta, cfg, SITE, facilities, inactive, recalls, stateIndexItems, GROUPS, groupLabel, allGroups, STATES, rowHtml, animalIco, fmtShort, sideSec, RECENT_SINCE } = ctx;
  const num = (n) => n.toLocaleString('en-US');
  const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

  // National counts, same definitions as the state pages.
  const stats = {
    all: facilities.length,
    verySmall: facilities.filter((f) => f.sizeRank === 0).length,
    meatSlaughter: facilities.filter((f) => f.slaughter.some((s) => s.group && !POULTRY.includes(s.group))).length,
    poultrySlaughter: facilities.filter((f) => f.animals.slaughter.some((g) => POULTRY.includes(g))).length,
    states: stateIndexItems.length,
  };
  const animals = GROUPS.map((g) => ({ g, n: facilities.filter((f) => allGroups(f).includes(g.slug)).length, nS: facilities.filter((f) => f.animals.slaughter.includes(g.slug)).length })).filter((x) => x.n);
  const custom = facilities.filter((f) => f.exemptions.custom).length;
  const religious = facilities.filter((f) => f.exemptions.religious.length).length;
  const cell = facilities.filter((f) => f.cellCultured).length;

  // Recalls
  const recallDot = (r) => /class i\b(?!i)/i.test(r.classification ?? '') ? 'red' : /class ii\b(?!i)/i.test(r.classification ?? '') ? 'orange' : 'grey';
  const recallSub = (r) => [r.classification || r.type, r.reason && r.reason.replace(/\s*,\s*/g, ', '), r.estNumbersInText?.[0] && `EST. ${r.estNumbersInText[0]}`, !r.numberMatches?.length && r.nameMatches?.length && 'Possibly related (company name match)', r.date && fmtShort(r.date)].filter(Boolean).join(' · ');
  const recallRows = (list) => list.map((r) => rowHtml({ url: r.url || cfg.fsis.recallsPage, title: r.title, sub: recallSub(r), dot: recallDot(r), external: true, cls: 'row-recall' })).join('');
  const homeRecalls = recalls.slice(0, 6);
  const year = Number(meta.dataDate.slice(0, 4));
  const thisYear = recalls.filter((r) => r.year === year);
  const byClass = (re) => thisYear.filter((r) => re.test(r.classification ?? '')).length;
  const yearParts = [
    [byClass(/^class i$/i), 'Class I recall'], [byClass(/^class ii$/i), 'Class II recall'], [byClass(/^class iii$/i), 'Class III recall'],
    [byClass(/public health alert/i), 'public health alert'],
  ].filter(([n]) => n).map(([n, w]) => plural(n, w));
  const activeRecalls = recalls.filter((r) => r.active).length;

  // Directory changes (90 days before the data date)
  const grants = facilities.filter((f) => f.grantDate && f.grantDate >= RECENT_SINCE).sort((a, b) => b.grantDate.localeCompare(a.grantDate) || a.company.localeCompare(b.company));
  const closed = inactive.filter((f) => f.inactiveDate && f.inactiveDate >= RECENT_SINCE).sort((a, b) => b.inactiveDate.localeCompare(a.inactiveDate) || a.company.localeCompare(b.company));
  const placeOf = (f) => [f.city, f.state].filter(Boolean).join(', ');

  const sortedStates = [...stateIndexItems].sort((a, b) => b.n - a.n);
  const stateOptions = stateIndexItems.map((s) => `<option value="${s.slug}">${esc(s.name)}</option>`).join('');

  const homeSearch = (id, results, desk) => `<form class="${desk ? 'home-search' : 'home-mobile-search'}" action="/search/" method="get" role="search" data-est-search data-results="${results}">
  <label class="sr-only" for="${id}">EST number</label>
  <div class="sfield">${icon('search')}<input id="${id}" name="q" type="search" autocomplete="off" placeholder="${desk ? 'EST. 1234, P-1234, 01632 G, m17798' : 'EST number, e.g. P-1234'}">${desk ? '' : '<button type="submit">Look up</button>'}</div>
  ${desk ? '<button class="btn" type="submit">Look up</button>' : ''}
</form>`;

  const sec = (title, inner, foot = '', cls = '', id = '') => `<section class="home-sec${cls ? ` ${cls}` : ''}"${id ? ` id="${id}"` : ''}><h2 class="sec-h">${title}</h2>${inner}${foot ? `<p class="group-foot">${foot}</p>` : ''}</section>`;

  const tiles = `<div class="home-tiles" role="list">${[
    [stats.all, 'inspected facilities'], [stats.verySmall, 'very small plants'], [stats.meatSlaughter, 'slaughter livestock'],
    [stats.poultrySlaughter, 'slaughter poultry'], [stats.states, 'states and territories'],
  ].map(([n, l]) => `<div class="tile" role="listitem"><b>${num(n)}</b><span>${l}</span></div>`).join('')}</div>`;

  const lookupCard = sec('<span class="desk-only">Where\'s the number?</span><span class="mob-only">Who made my meat?</span>', `<div class="group">
    <div class="group-pad door-card">
      <div class="mini-label" role="img" aria-label="Drawing of a package label showing EST. 1234"><span>EST. 1234</span></div>
      <div>
        <p class="mob-only">Type the number printed next to "EST." or "P-" on the package.</p>
        <p class="desk-only">Look for <strong>EST.</strong> and a number, often near the inspection legend or the sell-by date. <a href="/help/find-est-number/">More on finding it</a></p>
      </div>
    </div>
    <div class="door-rows">
      ${rowHtml({ url: '/help/find-est-number/', title: "Where's the EST number?", ico: `<span class="row-ico" style="background:#a63d26" aria-hidden="true">${icon('tag')}</span>`, cls: 'row-sep' })}
      ${rowHtml({ url: '/help/est-prefixes/', title: 'What the letters mean', ico: `<span class="row-ico" style="background:#8a6200" aria-hidden="true">${icon('letter')}</span>`, cls: 'row-sep' })}
    </div>
  </div>`, '<span class="mob-only">Works with EST. 1234, P-1234, 01632 G, m17798, 1234A.</span>');

  const seg = GROUPS.map((g) => ({ slug: g.slug, label: SHORT[g.slug] ?? g.label, main: FINDER_MAIN.includes(g.slug) }));
  const finder = sec('Find a USDA processor', `<form id="processor-finder" action="/state/" method="get">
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
  </form>`, 'Call to confirm openings and prices; USDA doesn\'t publish them. <a href="/help/book-a-usda-processor/">How to book a processor</a>.', 'home-finder', 'finder');

  const recallsSec = sec('Recent recalls', `<div class="group">${recallRows(homeRecalls)}${rowHtml({ url: '/recalls/', title: 'All recalls and alerts' })}</div>`,
    `${yearParts.length ? `In ${year} so far: ${yearParts.join(', ')}. ` : ''}${activeRecalls ? `${plural(activeRecalls, 'recall or alert', 'recalls and alerts')} still open. ` : ''}Each opens the official FSIS notice.${meta.recallsStale ? ' Recalls were not refreshed at the last update, so recent ones may be missing.' : ''}`);

  const changesSec = sec('New and closed plants', `<div class="group">
    ${grants.slice(0, 5).map((f) => rowHtml({ url: f.url, title: f.company, sub: `New grant of inspection · ${placeOf(f)} · ${fmtShort(f.grantDate)}`, dot: 'green' })).join('')}
    ${closed.slice(0, 3).map((f) => rowHtml({ url: f.url, title: f.company, sub: `No longer active · ${placeOf(f)} · ${fmtShort(f.inactiveDate)}`, dot: 'grey' })).join('')}
    ${rowHtml({ url: '/changes/', title: 'All new & closed', val: grants.length + closed.length || null })}
  </div>`, `Past 90 days: ${plural(grants.length, 'new grant')} of inspection and ${plural(closed.length, 'plant')} gone inactive, from FSIS grant dates and FSIS's inactive establishment list.`);

  const animalSec = sec('Find a processor by animal', `<div class="group">${animals.map((x) => rowHtml({ url: `/?animal=${x.g.slug}#finder`, title: x.g.label, sub: `${num(x.nS)} slaughter, ${num(x.n - x.nS)} process only`, val: x.n, ico: animalIco(x.g.slug) })).join('')}</div>`,
    'Inspected plants nationwide that slaughtered or processed each animal in the past 360 days. Pick one, then your state. Deer and wild game are mostly state-regulated and not in this data. <a href="/help/deer-and-wild-game/">Why</a>.');

  const specialSec = sec('Special cases', `<div class="group">
    ${rowHtml({ url: '/help/inspected-vs-custom-exempt/', title: 'Custom-exempt processing', sub: 'Your own animal, for your own household; not for sale', val: custom })}
    ${rowHtml({ url: '/state/', title: 'Religious slaughter exemptions', sub: 'Halal or kosher exemption on file, by state', val: religious })}
    ${rowHtml({ url: '/cell-cultured/', title: 'Cell-cultured facilities', val: cell || 'None this week' })}
  </div>`, 'A religious slaughter exemption is an exemption, not a halal or kosher certification. State pages list each case.');

  const labelSec = sec('How to read the label', `<div class="group">${[
    ['M or none', 'EST. 1234', 'Meat: beef, pork, lamb, goat'],
    ['P', 'P-1234', 'Poultry: chicken, turkey, duck'],
    ['G', 'G1632 or 01632 G', 'Egg products: liquid, frozen, dried'],
    ['I', 'I-1234', 'Import inspection facilities'],
    ['V', 'V-1234', 'Voluntary inspection, such as bison or rabbit'],
  ].map(([k, ex, d]) => `<div class="row label-row"><span class="label-key mono">${k}</span><span class="row-main"><span class="row-title">${d}</span><span class="row-sub mono">${ex}</span></span></div>`).join('')}
  ${rowHtml({ url: '/help/est-prefixes/', title: 'More on EST numbers', cls: 'row-sep' })}</div>`,
    'A letter after the number (1234A) is a different establishment from 1234.');

  const statesSec = sec('Browse by state', `<div class="group mob-only">${sortedStates.slice(0, 6).map((s) => rowHtml({ url: `/state/${s.slug}/`, title: s.name, val: s.n })).join('')}${rowHtml({ url: '/state/', title: `All ${stats.states} states & territories` })}</div>
  <ul class="state-grid-all desk-only">${stateIndexItems.map((s) => `<li><a href="/state/${s.slug}/"><span>${esc(s.name)}</span><span class="side-n">${num(s.n)}</span></a></li>`).join('')}</ul>`, '', 'home-states');

  const faqSec = sec('Questions', `<div class="group faq">${FAQ.map((x) => `<div class="faq-item"><h3>${esc(x.q)}</h3><p>${esc(x.a)} <a href="${x.link}">Read more</a></p></div>`).join('')}</div>`, '', 'home-faq');

  const browseSec = sec('Browse', `<div class="group">
    ${rowHtml({ url: '/state/', title: 'Processors by state', val: stats.states })}
    ${rowHtml({ url: '/changes/', title: 'New & no-longer-listed', val: grants.length + closed.length || null })}
    ${rowHtml({ url: '/cell-cultured/', title: 'Cell-cultured facilities', val: cell || null })}
    ${rowHtml({ url: '/help/', title: 'Help' })}
    ${rowHtml({ url: '/about/methodology/', title: 'Methodology & data sources' })}
  </div>`, '', 'mob-only');

  const body = `<div class="home-head"><p class="brand-title" aria-hidden="true">MeatLookup</p><a class="home-info" href="/about/methodology/" aria-label="About the data">${icon('info')}</a></div>
${homeSearch('home-q', 'home-results', false)}
<p class="home-disclaimer">Independent site. Not affiliated with USDA or FSIS.</p>
<div id="home-results" class="results" aria-live="polite"></div>
<div class="home-desk">
  <h1>Who made my meat?</h1>
  <p class="lede">Every USDA-inspected package carries an establishment number. Type it to see the plant, its size, what it handles, and any recalls.</p>
  ${homeSearch('home-qd', 'home-results-d', true)}
  <div id="home-results-d" class="results" aria-live="polite"></div>
</div>
<div class="home-grid">
${lookupCard}
${finder}
${sec('USDA-inspected plants in the latest FSIS data', tiles, '', 'home-stats')}
${recallsSec}
${changesSec}
${animalSec}
<div class="home-stack">${specialSec}${labelSec}</div>
</div>
${statesSec}
${faqSec}
${browseSec}`;

  const side = sideSec('Top states', sortedStates.slice(0, 6).map((s) => ({ name: s.name, url: `/state/${s.slug}/`, n: s.n })))
    + `<a class="side-row" href="/state/"><span>All ${stats.states} states &amp; territories</span></a>`
    + sideSec('About', [{ name: 'Methodology', url: '/about/methodology/' }, { name: 'Help', url: '/help/' }, { name: 'Contact us', url: '/about/contact/' }]);

  const jsonld = [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'MeatLookup', url: SITE + '/', potentialAction: { '@type': 'SearchAction', target: `${SITE}/search/?q={est}`, 'query-input': 'required name=est' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ];
  return { body, side, jsonld };
}
