// Home v2 top (owner's "Home · wide" and "Home" mockups, design v2, 2026-12-23): the field painting full bleed with a
// white card overlapping its bottom (kicker, H1, intro, the one EST search, formats and independence lines), the wide
// "Where's the number?" strip, and the four "Start here" polaroid cards. No round seal anywhere: the mockups' stamp
// on the card and the round mark in the label drawing imitate the USDA mark of inspection, so they are left out.
// Pictures: static/img/home/ (scripts/home-images.py) and the existing field painting.
import { esc } from '../util.mjs';
import { icon, chev } from '../icons.mjs';

const FORMATS = ['EST. 1234', 'P-1234', '01632 G', 'm17798', '1234A'];

// The page's first image: eager, high priority. Full width with no sidebar, so sizes is 100vw.
function heroArt() {
  const src = (w) => `/img/hero-field-${w}.webp`;
  return `<img class="hv-img" src="${src(1200)}" srcset="${src(800)} 800w, ${src(1200)} 1200w, ${src(1600)} 1600w" sizes="100vw" width="1600" height="686" alt="Watercolor painting of a red barn and green fields with grazing cows" fetchpriority="high" decoding="async">`;
}

export function heroTop() {
  const search = `<form class="hv-search" action="/search/" method="get" role="search" data-est-search data-results="home-results">
  <label class="sr-only" for="home-q">EST number</label>
  <div class="hv-field">${icon('search')}<input id="home-q" name="q" type="search" autocomplete="off" placeholder="EST. 1234 or P-1234"></div><button class="btn hv-go" type="submit">Look up</button>
</form>`;
  return `<section id="lookup" class="hv">
<div class="hv-art">${heroArt()}</div>
<div class="home-bar"><a class="home-logo" href="/"><span class="side-logo">${icon('search')}</span>MeatLookup</a><a class="home-info" href="/about/methodology/" aria-label="About the data">${icon('info')}</a></div>
<div class="hv-card">
  <p class="hv-kicker">Establishment lookup</p>
  <h1>Who made my meat?</h1>
  <p class="hv-sub">Every USDA-inspected package carries an establishment number. Type it to see the plant, its size, what it handles, and any recalls.</p>
  ${search}
  <p class="hv-meta"><span>Works with ${FORMATS.map((f) => `<span class="mono">${esc(f)}</span>`).join(' · ')}</span><span class="hv-dot" aria-hidden="true"> · </span><span>Independent site, not affiliated with USDA or FSIS.</span></p>
  <div id="home-results" class="results" aria-live="polite"></div>
</div>
</section>`;
}

// "Where's the number?": a package corner with an EST tag (our drawing, no round mark), the text, and the letters
// help page (a pill on desktop, a row with an icon on phones).
export function whereStrip() {
  return `<section class="hw" aria-labelledby="hw-h">
  <div class="hw-main">
    <div class="hw-label" role="img" aria-label="Drawing of a package corner with a tag reading EST. 1234"><i></i><i></i><i></i><span class="mono">EST. 1234</span></div>
    <div class="hw-text"><h2 id="hw-h">Where's the number?</h2>
    <p>Inside or next to the round USDA mark, usually near the sell-by date. <b>M</b> or no letter means meat, <b>P</b> poultry, <b>G</b> egg products, <b>V</b> voluntary inspection.</p></div>
  </div>
  <a class="hw-btn" href="/help/est-prefixes/"><span class="hw-ico">${icon('letter')}</span><span class="hw-btn-t">What the letters mean</span>${chev()}</a>
</section>`;
}

// "Start here": four polaroids, each a link to the page it names.
const START = [
  { tag: 'Shoppers', title: 'Read the label', sub: 'Find the EST number and what the letters mean, in one minute.', url: '/help/find-est-number/', img: 'card-label', alt: 'Watercolor painting of a butcher counter with sausages in a glass case' },
  { tag: 'Farmers', title: 'Book a processor', sub: 'How to call a plant, what to ask, and what you get back.', url: '/help/book-a-usda-processor/', img: 'card-book', alt: 'Watercolor painting of a red barn and silo with cows grazing at sunset' },
  { tag: 'Safety', title: 'Recalls, explained', sub: 'The latest FSIS recalls and how we match them to plants.', url: '/recalls/', img: 'card-recalls', alt: 'Watercolor painting of a sunny kitchen with wrapped meat on a wooden island' },
  { tag: 'Weekly', title: 'New & closed plants', sub: 'Who got a grant of inspection, and who dropped off the list.', url: '/changes/', img: 'card-weekly', alt: 'Watercolor painting of a building wrapped in a big red ribbon and bow' },
];
export function startHere() {
  const img = (c) => `<img src="/img/home/${c.img}-320.webp" srcset="/img/home/${c.img}-320.webp 320w, /img/home/${c.img}-480.webp 480w" sizes="(min-width: 900px) 270px, 220px" width="320" height="240" alt="${esc(c.alt)}" loading="lazy" decoding="async">`;
  return `<section class="sh" id="start" aria-labelledby="sh-h"><h2 class="sec-h" id="sh-h">Start here</h2>
<ul class="sh-row">${START.map((c) => `<li><a class="sh-card" href="${c.url}"><span class="sh-tag">${esc(c.tag)}</span>${img(c)}<span class="sh-t">${esc(c.title)}</span><span class="sh-s">${esc(c.sub)}</span></a></li>`).join('')}</ul>
</section>`;
}

// Tall arched painting at the left of a column card. Decorative: the card's heading says what it is.
export function archImg(name) {
  return `<img class="hx-art" src="/img/home/arch-${name}-200.webp" srcset="/img/home/arch-${name}-200.webp 200w, /img/home/arch-${name}-300.webp 300w" sizes="120px" width="200" height="320" alt="" loading="lazy" decoding="async">`;
}
