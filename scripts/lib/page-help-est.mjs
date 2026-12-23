// /help/find-est-number/ ("Where is the EST number", design v2, owner mockup "est-number-wide", 2026-12-23).
// CSS: static/css/lay-help-est.css (body.lay-he), tap-a-number: static/js/help-est.js. Title and description stay
// in templates/help/find-est-number.html (front matter).
// No round seal anywhere: the mockup's round USDA legend and "LOOK FOR EST. OR P-" stamp imitate the USDA mark of
// inspection, so the made-up label shows a dashed rectangle marked as an example, and the stamp is a plain chip.
// Placement facts: 9 CFR 317.2(i) (meat) and 381.123 (poultry); egg products 9 CFR 590.413.
import { esc } from './util.mjs';
import { icon, chev } from './icons.mjs';
import { normalizeEst } from './est.mjs';

// Format tiles: each example is a real number; the build checks it with the same lookup the browser runs.
const FORMATS = [
  { q: 'EST. 1234', what: 'Meat, as written in the legend' },
  { q: 'P-1234', what: 'Poultry, P with a dash' },
  { q: '01105 G', what: 'Egg products: zeros in front, letter after' },
  { q: 'm20434', what: 'Lower-case m, no space' },
  { q: '1633A', what: 'Letter after the number: a separate plant from 1633' },
];

const LETTERS = [
  { k: 'EST.', name: 'Meat', d: 'Beef, pork, lamb and goat. Sometimes written with an M, or no letter at all.' },
  { k: 'P', name: 'Poultry', d: 'Chicken, turkey, duck, goose and other birds.' },
  { k: 'G', name: 'Egg products', d: 'Liquid, frozen or dried eggs.' },
  { k: 'I', name: 'Import inspection', d: 'A facility where FSIS reinspects imported products.' },
  { k: 'V', name: 'Voluntary inspection', d: 'Inspection a plant asks and pays for, for example for bison or rabbit.' },
];

const TIPS = [
  { h: 'Inside or next to the inspection legend', p: 'The most common place. The legend is the official USDA inspection mark; on meat the number usually reads <span class="mono">EST. 1234</span>, on poultry <span class="mono">P-1234</span>.' },
  { h: 'Somewhere else on the outside of the package', p: 'The number may be printed away from the legend if it is easy to see and has <span class="mono">EST</span> (meat) or <span class="mono">P</span> (poultry) in front of it. On this example it sits next to the net weight.' },
  { h: 'On the tray, a clip or the back of the label', p: 'Then the label says where to look, next to the legend, with words like "EST. No. on Pan" or "Plant No. on Package Closure".' },
];

const CFR = (sec) => `https://www.ecfr.gov/current/title-9/section-${sec}`;
const SOURCES = [
  ['312.2', 'meat inspection legend'], ['317.2', 'where the meat number goes, paragraph (i)'],
  ['381.96', 'poultry inspection legend'], ['381.123', 'where the poultry number goes, prefix P'],
  ['590.413', 'egg products, letter G'],
];

// Same rule as lookup() in static/js/search-main.js: a prefix searches that prefix, a bare number tries M, P, G, I, V.
function resolve(estIndex, q) {
  const n = normalizeEst(q);
  if (!n) return null;
  const keys = (n.prefix ? [n.prefix] : ['M', 'P', 'G', 'I', 'V']).map((x) => estIndex.n[x + n.number + n.suffix]).filter(Boolean);
  const uniq = [...new Set(keys)];
  if (uniq.length !== 1) return null;
  const [company, city, state] = String(estIndex.f[uniq[0]] ?? '').split('|');
  return { key: uniq[0], company, place: [city, state].filter(Boolean).join(', ') };
}

const mk = (n, label) => `<a class="he-mk he-mk-${n}" href="#he-tip-${n}" data-n="${n}"><span aria-hidden="true">${n}</span><span class="sr-only">Place ${n}: ${esc(label)}</span></a>`;

function labelHtml() {
  return `<div class="he-board">
<div class="he-pkg" aria-label="Made-up package label, example only" role="group">
<p class="he-pkg-brand">Example Farms</p>
<div class="he-pkg-body">
<div class="he-pkg-legend"><div class="he-leg"><span class="he-leg-k">Inspection legend area</span><span class="mono he-leg-n">P-1234</span><span class="he-leg-x">Example only, not the real mark</span></div>${mk(1, TIPS[0].h)}</div>
<div class="he-pkg-main">
<p class="he-pkg-name">Boneless skinless chicken breasts</p>
<p class="he-pkg-chip">Product of USA</p>
<p class="he-pkg-date"><span>Use or freeze by</span><b>Jan 05 2027</b></p>
<p class="he-pkg-wt">Net wt 1.52 lb · <span class="mono">P-1234</span> ${mk(2, TIPS[1].h)}</p>
</div>
</div>
<p class="he-pkg-foot">Keep refrigerated</p>
</div>
<div class="he-tray"><span>Back of tray</span><span class="mono">P-1234</span>${mk(3, TIPS[2].h)}</div>
</div>`;
}

export function helpEstPage({ estIndex }) {
  const real = FORMATS.map((f) => ({ ...f, hit: resolve(estIndex, f.q) }));
  for (const f of real) if (!f.hit) console.warn(`help/find-est-number: example "${f.q}" no longer finds one plant; tile shown without a link`);
  const search = `<form class="he-search" action="/search/" method="get" role="search" data-est-search data-results="he-results">
<label class="sr-only" for="he-q">EST number</label>
<div class="he-field">${icon('search')}<input id="he-q" name="q" type="search" autocomplete="off" placeholder="EST. 1234, P-1234, G1632"></div><button class="btn he-go" type="submit">Look up</button>
</form>`;
  const hero = `<section class="he-hero">
<img class="he-hero-img" src="/img/scenes/butcher-960.webp" srcset="/img/scenes/butcher-480.webp 480w, /img/scenes/butcher-960.webp 960w, /img/scenes/butcher-1344.webp 1344w" sizes="100vw" width="1344" height="538" alt="Watercolor painting of a butcher counter with sausages in a glass case" fetchpriority="high" decoding="async">
<div class="he-card">
<p class="he-stamp">Look for <span class="mono">EST.</span> or <span class="mono">P-</span></p>
<nav class="crumbs he-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/help/">Help</a></li><li><span aria-current="page">Where is the EST number</span></li></ol></nav>
<h1>How to find where your meat was processed</h1>
<p class="he-lede">Every package of USDA-inspected meat, poultry or egg products carries an establishment number. It identifies the plant where the product was made or last processed. Find it and type it here to see the plant.</p>
${search}
<div id="he-results" class="results" aria-live="polite"></div>
<p class="he-meta"><span>Any format works: ${FORMATS.map((f) => `<span class="mono">${esc(f.q)}</span>`).join(' · ')}</span><span class="he-dot" aria-hidden="true"> · </span><span>Independent site, not affiliated with USDA or FSIS.</span></p>
</div>
</section>`;
  const where = `<section class="he-where" aria-labelledby="he-where-h">
<div class="he-shrow"><h2 id="he-where-h" class="he-sh">Where to look, tap a number</h2><p class="he-ex">Made-up label, example only</p></div>
<div class="he-panel">
${labelHtml()}
<ol class="he-tips" id="he-tips">${TIPS.map((t, i) => `<li id="he-tip-${i + 1}" class="he-tip"><span class="he-tn" aria-hidden="true">${i + 1}</span><div><h3>${esc(t.h)}</h3><p>${t.p}</p></div></li>`).join('')}</ol>
<script>document.getElementById('he-tips').className+=' he-js'</script>
<p class="he-one">A real package needs the number in only one of these places.</p>
</div>
</section>`;
  const side = `<div class="he-side">
<section aria-labelledby="he-let-h"><h2 id="he-let-h" class="he-sh">What the letters mean</h2>
<ul class="he-letters">${LETTERS.map((l) => `<li><span class="mono he-lk">${esc(l.k)}</span><b>${esc(l.name)}</b><p>${esc(l.d)}</p></li>`).join('')}</ul>
<a class="he-more" href="/help/est-prefixes/"><span>All letters, suffixes and leading zeros</span>${chev()}</a></section>
<section class="he-box" aria-labelledby="he-tell-h"><h2 id="he-tell-h">What the number tells you</h2>
<p>Which <em>facility</em> produced or last processed the package. It doesn't always say where the animal was raised or slaughtered: one plant can slaughter, and another can cut, grind or package.</p></section>
<section class="he-box he-nomatch" aria-labelledby="he-no-h"><h2 id="he-no-h">No match?</h2>
<p>Some products are made under <b>state</b> inspection and carry a state number, which isn't in this USDA list. Plants also close or change numbers.</p>
<ul><li>Type the letter too: <span class="mono">P-1234</span> and <span class="mono">1234A</span> can be other plants than <span class="mono">1234</span>.</li><li>Zeros in front don't matter: <span class="mono">01105</span> is <span class="mono">1105</span>.</li></ul>
<a class="he-nolink" href="/state/"><span>Browse processors by state</span>${chev()}</a></section>
</div>`;
  const tile = (f) => {
    const inner = `<span class="mono he-fq">${esc(f.q)}</span><span class="he-fw">${esc(f.what)}</span>${f.hit ? `<span class="he-fh">Finds ${esc(f.hit.company)}, ${esc(f.hit.place)}</span>` : ''}`;
    return f.hit ? `<li><a class="he-fmt" href="/search/?q=${encodeURIComponent(f.q)}">${inner}</a></li>` : `<li><div class="he-fmt">${inner}</div></li>`;
  };
  const formats = `<section class="he-formats" aria-labelledby="he-fmt-h">
<h2 id="he-fmt-h" class="he-sh">Real formats you'll see, all of these work in the search</h2>
<ul class="he-ftiles">${real.map(tile).join('')}</ul>
</section>`;
  const sources = `<p class="he-src">Sources: ${SOURCES.map(([s, w]) => `<a href="${CFR(s)}" rel="nofollow noopener" target="_blank">9 CFR ${s}</a> (${w})`).join(', ')}. Example plants are from this week's FSIS directory.</p>`;
  return `${hero}<div class="he-grid">${where}${side}</div>${formats}${sources}`;
}
