// Help index /help/ and four help articles (est-prefixes, product-of-usa, inspected-vs-custom-exempt,
// deer-and-wild-game), design v3 2026-12-23, matching /help/find-est-number/ and /help/book-a-usda-processor/.
// CSS: static/css/lay-help.css (body.lay-hp, prefix hp-), linked only on these pages. Titles, descriptions and the
// "scene" key stay in templates/help/<slug>.html front matter; the template bodies are no longer read.
// Facts: keep every sentence as accurate as the old template text; sources are linked at the foot of each article.
import { esc } from './util.mjs';
import { chev } from './icons.mjs';

// Painting per help page (the owner's watercolours, never retouched). est-prefixes and deer-and-wild-game had no
// scene: they use the methodology desk painting and the farmland road painting from the home "thanks" card.
const ART = {
  'find-est-number': { dir: 'scenes', f: 'butcher', ws: [480, 960, 1344], w: 1344, h: 538, pos: '50% 70%', alt: 'Watercolor painting of a butcher counter with sausages in a glass case' },
  'est-prefixes': { dir: 'sections', f: 'methodology', ws: [800, 1344], w: 1344, h: 538, pos: '50% 45%', alt: 'Watercolor painting of an open book, a magnifying glass and daisies on a desk by a window' },
  'product-of-usa': { dir: 'scenes', f: 'family', ws: [480, 960, 1344], w: 1344, h: 538, pos: '50% 40%', alt: 'Watercolor painting of a family sharing a meal at an outdoor table' },
  'book-a-usda-processor': { dir: 'scenes', f: 'farm', ws: [480, 960, 1344], w: 1344, h: 538, pos: '50% 55%', alt: 'Watercolor painting of a red barn and silo with cows grazing at sunset' },
  'inspected-vs-custom-exempt': { dir: 'scenes', f: 'processing', ws: [480, 960, 1344], w: 1344, h: 538, pos: '50% 60%', alt: 'Watercolor painting of a bright processing room with workers in hairnets at steel tables' },
  'deer-and-wild-game': { dir: 'home', f: 'thanks-farm', ws: [480, 800, 1280], w: 1280, h: 640, pos: '50% 45%', alt: 'Watercolor painting of a country road through farmland, with grazing cattle, a farmhouse and red barns' },
};
const HELP_ART = { w: 1344, h: 538, alt: 'Watercolor painting of two rocking chairs, a lantern and a book on a sunny porch' };

// Short names: breadcrumb last step (and its BreadcrumbList JSON-LD) and the related-help side column.
export const HELP_SHORT = {
  'find-est-number': 'Where is the EST number', 'est-prefixes': 'EST prefixes', 'product-of-usa': 'Product of USA',
  'book-a-usda-processor': 'Book a processor', 'inspected-vs-custom-exempt': 'Inspected vs custom-exempt', 'deer-and-wild-game': 'Deer and wild game',
};

const srcset = (a) => a.ws.map((w) => `/img/${a.dir}/${a.f}-${w}.webp ${w}w`).join(', ');
const mid = (a) => `/img/${a.dir}/${a.f}-${a.ws[1]}.webp`;
const ext = ' rel="nofollow noopener" target="_blank"';
const CFR = (s) => `https://www.ecfr.gov/current/title-9/${s.includes('.') ? 'section' : 'part'}-${s}`;
const mono = (s) => `<span class="mono">${s}</span>`;

function heroImg(a, cls = 'hp-hero-img') {
  return `<img class="${cls}" src="${mid(a)}" srcset="${srcset(a)}" sizes="100vw" width="${a.w}" height="${a.h}" alt="${esc(a.alt)}" style="object-position:${a.pos}" fetchpriority="high" decoding="async">`;
}
const crumbs = (last) => `<nav class="crumbs hp-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li>${last ? `<li><a href="/help/">Help</a></li><li><span aria-current="page">${esc(last)}</span></li>` : '<li><span aria-current="page">Help</span></li>'}</ol></nav>`;

const sec = (id, head, inner, cls = '') => `<section class="hp-sec${cls ? ` ${cls}` : ''}" aria-labelledby="${id}"><h2 class="hp-sh" id="${id}">${head}</h2>${inner}</section>`;
const tiles = (list, cls = '') => `<ul class="hp-tiles${cls ? ` ${cls}` : ''}">${list.map((t) => `<li class="hp-tile">${t.k ? `<span class="hp-tk">${t.k}</span>` : ''}<h3>${t.h}</h3><p>${t.p}</p>${t.a ?? ''}</li>`).join('')}</ul>`;
const box = (h, p, extra = '', cls = '') => `<div class="hp-box${cls ? ` ${cls}` : ''}">${h ? `<h3>${h}</h3>` : ''}${p}${extra}</div>`;
const go = (href, text) => `<a class="hp-go" href="${href}"><span>${text}</span>${chev()}</a>`;
function table(head, rows) {
  return `<div class="hp-tablebox"><table class="hp-table"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => i === 0 ? `<th scope="row">${c}</th>` : `<td data-l="${esc(head[i].replace(/<[^>]+>/g, ''))}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// ----- article bodies -----
const BODIES = {
  'est-prefixes': {
    chip: 'EST means establishment',
    lede: `<strong>EST</strong> is short for <em>establishment</em>, the plant that USDA's Food Safety and Inspection Service (FSIS) inspects. The number after it identifies that plant.`,
    main: () => sec('hp-pre-h', 'Prefix letters', table(['Prefix', 'Meaning', 'Example on a package'], [
      [`${mono('M')} or none`, 'Meat (beef, pork, lamb, goat…)', mono('EST. 1234')],
      [mono('P'), 'Poultry (chicken, turkey, duck…)', mono('P-1234')],
      [mono('G'), 'Egg products (liquid, frozen, dried)', `${mono('G1632')} or ${mono('01632 G')}`],
      [mono('I'), 'Import inspection facilities', mono('I-1234')],
      [mono('V'), 'Voluntary inspection (species FSIS inspects for a fee, such as bison or rabbit)', mono('V-1234')],
    ]))
      + sec('hp-more-h', 'Letters after, several numbers, zeros', tiles([
        { k: mono('1234A'), h: 'Suffix letters', p: `A letter after the number means a <strong>different establishment</strong> from ${mono('1234')}. They're often related plants of the same company, but they're separate facilities with separate pages here.` },
        { k: `${mono('M1234')} ${mono('P1234')}`, h: 'One plant, several numbers', p: 'A plant that handles both meat and poultry can hold both numbers. MeatLookup shows all of a plant\'s numbers on one page.' },
        { k: mono('01632'), h: 'Leading zeros', p: 'Some labels pad numbers with zeros. They don\'t change the number; our search ignores them.' },
      ]))
      + box('Have a number from a package?', '<p>See where it is printed on the label and look it up to find the plant.</p>', go('/help/find-est-number/', 'Where is the EST number'), 'hp-cta'),
    lists: [['/help/find-est-number/', 'Look up an EST number'], ['/animal/bison/', 'Bison plants (often voluntary inspection)'], ['/state/', 'Processors by state']],
    sources: [['317.2', 'meat labels, where the number goes'], ['381.123', 'poultry, prefix P'], ['590.413', 'egg products, letter G'], ['352', 'voluntary inspection of exotic animals such as bison'], ['354', 'voluntary inspection of rabbits']],
  },
  'product-of-usa': {
    chip: 'Rule in effect since January 1, 2026',
    lede: 'The voluntary claims "Product of USA" and "Made in the USA" have stricter rules since <strong>January 1, 2026</strong>.',
    main: () => sec('hp-four-h', 'To carry the claim, the animal must be', `<ol class="hp-steps">${['Born', 'Raised', 'Slaughtered', 'Processed'].map((s, i) => `<li><span class="hp-num" aria-hidden="true">${i + 1}</span><b>${s}</b><span>in the United States</span></li>`).join('')}</ol>
<p class="hp-under">That applies to meat, poultry and egg products carrying "Product of USA" or "Made in the USA".</p>`)
      + sec('hp-rules-h', 'Other products and other claims', `<div class="hp-two">${box('Multi-ingredient products', '<p>All FSIS-regulated ingredients must meet that standard, and other ingredients (except spices and flavorings) must be of domestic origin.</p>')}${box('Qualified claims', '<p>Other claims, like "Sliced and packaged in the USA", must describe the steps done in the U.S.</p>')}</div>`)
      + box('The EST number is not an origin claim', '<p>The EST number tells you which plant processed the product, not where the animal was born or raised. A U.S. EST number alone doesn\'t mean "Product of USA".</p>', go('/help/find-est-number/', 'Find the plant behind an EST number'), 'hp-cta')
      + '<p class="hp-fine">Summary for general information. See FSIS\'s labeling guidance for the official rule.</p>',
    lists: [['/help/find-est-number/', 'Look up an EST number'], ['/imports/', 'Imported meat and import inspection'], ['/recalls/', 'Recent recalls']],
    sources: [['412.3', 'U.S.-origin claims'], ['fr', 'Federal Register final rule, March 18, 2024']],
  },
  'inspected-vs-custom-exempt': {
    chip: 'Who can eat it, and can it be sold',
    lede: 'Both kinds of plants slaughter and cut meat. The difference is who can eat it and whether it can be sold.',
    main: () => sec('hp-cmp-h', 'Side by side', table(['', 'USDA-inspected', 'Custom-exempt'], [
      ['Inspector present', 'Yes, FSIS inspection of every animal at slaughter and daily during processing', 'No continuous inspection; plants are reviewed periodically'],
      ['Who can eat it', 'Anyone', 'Only the animal\'s owner, their household, non-paying guests and employees'],
      ['Can it be sold by the cut?', 'Yes', 'No. Packages are marked "Not for Sale"'],
      ['Typical use', 'Farmers selling meat; stores; restaurants', 'Someone who raised or bought a live animal (or a share of one) for their own freezer'],
    ]), 'hp-cmp')
      + sec('hp-both-h', 'Plants that do both', `<div class="hp-two">${box('Inspected and custom under one roof', '<p>Some USDA-inspected plants also hold a custom exemption and do both kinds of work. On MeatLookup they\'re on each state\'s <em>custom</em> page.</p>', go('/state/', 'Pick a state, then open Custom exempt'))}${box('State rules', '<p>Some states run their own inspection programs, and state rules on animal shares vary. Check with your state\'s agriculture department.</p>', '', 'hp-note')}</div>`),
    lists: [['/help/book-a-usda-processor/', 'How farmers book a processor'], ['/state/', 'Processors by state'], ['/animal/', 'Plants by animal']],
    sources: [['303.1', 'custom exemption, paragraph (a)(2)']],
  },
  'deer-and-wild-game': {
    chip: 'Mostly state-regulated',
    lede: 'Processing of hunter-harvested deer, elk and other wild game is mostly regulated by <strong>states</strong>, not by USDA\'s FSIS. Those processors usually aren\'t in the USDA directory, so they aren\'t on MeatLookup.',
    main: () => sec('hp-deer-h', 'Where to look instead', tiles([
      { k: '1', h: 'Your state\'s lists', p: 'To find a deer processor, check your state\'s wildlife agency or department of agriculture. Many publish lists.' },
      { k: '2', h: 'Ask a USDA plant', p: 'Some USDA plants also handle game. They can only tell you that by phone.', a: go('/state/', 'Processors by state') },
      { k: '3', h: 'Farm-raised species', p: 'FSIS offers <em>voluntary</em> inspection for some farm-raised species (such as farmed deer, elk or bison). Plants with that inspection show it on their pages.', a: go('/help/est-prefixes/', 'V numbers: voluntary inspection') },
    ], 'hp-tiles-n')),
    lists: [['/animal/bison/', 'Bison plants'], ['/state/', 'Processors by state'], ['/animal/', 'Plants by animal']],
    sources: [['352', 'voluntary inspection of exotic animals such as deer, elk and bison']],
  },
};
export const HELP_V3 = Object.keys(BODIES);

function side(slug, helpPages, lists) {
  const others = helpPages.filter((h) => h.slug !== slug && ART[h.slug]);
  return `<aside class="hp-side" aria-label="Related help">
<section class="hp-rel" aria-labelledby="hp-rel-h"><h2 class="hp-sh" id="hp-rel-h">Related help</h2>
<ul class="hp-rel-list">${others.map((h) => { const a = ART[h.slug]; return `<li><a href="/help/${h.slug}/"><img src="/img/${a.dir}/${a.f}-${a.ws[0]}.webp" width="96" height="64" alt="" loading="lazy" decoding="async" style="object-position:${a.pos}"><span>${esc(HELP_SHORT[h.slug] ?? h.title)}</span>${chev()}</a></li>`; }).join('')}</ul></section>
<section class="hp-rel" aria-labelledby="hp-lists-h"><h2 class="hp-sh" id="hp-lists-h">Lists</h2>
<ul class="hp-links">${lists.map(([u, t]) => `<li>${go(u, esc(t))}</li>`).join('')}</ul></section>
</aside>`;
}

const FR = 'https://www.federalregister.gov/documents/2024/03/18/2024-05479/voluntary-labeling-of-fsis-regulated-products-with-us-origin-claims';
export function helpArticle(slug, h, helpPages) {
  const b = BODIES[slug];
  const a = ART[slug];
  const hero = `<section class="hp-hero">${heroImg(a)}
<div class="hp-card">
<p class="hp-chip">${esc(b.chip)}</p>
${crumbs(HELP_SHORT[slug])}
<h1>${esc(h.title)}</h1>
<p class="hp-lede">${b.lede}</p>
<p class="hp-meta">Independent site, not affiliated with USDA or FSIS.</p>
</div>
</section>`;
  const src = `<p class="hp-src">Sources: ${b.sources.map(([s, w]) => s === 'fr' ? `<a href="${FR}"${ext}>${w}</a>` : `<a href="${CFR(s)}"${ext}>9 CFR ${s.includes('.') ? s : `Part ${s}`}</a> (${w})`).join(', ')}.</p>`;
  return `${hero}<div class="hp-grid"><div class="hp-main">${b.main()}${src}</div>${side(slug, helpPages, b.lists)}</div>`;
}

export function helpIndex(helpPages) {
  const s = (w) => `/img/sections/help-${w}.webp`;
  const hero = `<section class="hp-hero">
<img class="hp-hero-img" src="${s(1344)}" srcset="${s(800)} 800w, ${s(1344)} 1344w" sizes="100vw" width="${HELP_ART.w}" height="${HELP_ART.h}" alt="${esc(HELP_ART.alt)}" style="object-position:50% 50%" fetchpriority="high" decoding="async">
<div class="hp-card">
<p class="hp-chip">${helpPages.length} short guides</p>
${crumbs('')}
<h1>Help</h1>
<p class="hp-lede">How to read the EST number on meat, what the prefixes mean, "Product of USA" labels, and how farmers book a USDA processor.</p>
<p class="hp-meta">Independent site, not affiliated with USDA or FSIS.</p>
</div>
</section>`;
  const cards = helpPages.map((h) => {
    const a = ART[h.slug];
    const img = a ? `<img src="/img/${a.dir}/${a.f}-${a.ws[0]}.webp" srcset="/img/${a.dir}/${a.f}-${a.ws[0]}.webp ${a.ws[0]}w, ${mid(a)} ${a.ws[1]}w" sizes="(min-width: 900px) 380px, (min-width: 600px) 50vw, 100vw" width="${a.ws[0]}" height="192" alt="${esc(a.alt)}" style="object-position:${a.pos}" loading="lazy" decoding="async">` : '<span class="hp-blank" aria-hidden="true"></span>';
    return `<li><a class="hp-ix" href="/help/${h.slug}/">${img}<span class="hp-ix-t"><span class="hp-ix-h">${esc(h.title)}</span><span class="hp-ix-d">${esc(h.description)}</span><span class="hp-ix-go">Read ${chev()}</span></span></a></li>`;
  }).join('');
  return `${hero}<h2 class="hp-sh hp-ix-sh">All help pages</h2><ul class="hp-ixs">${cards}</ul>`;
}
