// About pages (disclaimer, privacy, contact), /saved/, /search/ and /404.html in the v2/v3 look (2026-12-23, branch
// aboutv3). The about pages share the methodology hero (lay-method.css: painting, white card) with a crumb trail; their
// body cards are the templates in templates/about/*.html (front matter: title, description, art, chip, lede), where
// <!--ico:name--> becomes an icon. /saved/ and /search/ use the list pages v3 hero (.lh in lay-state.css) and the v3
// table look (table.plist); static/js/saved.js and the search code draw the rows. Extra CSS: static/css/lay-about.css.
import { esc } from './util.mjs';
import { icon, chev } from './icons.mjs';
import fs from 'node:fs';
import { paintingImg } from './art.mjs';

// saved.js runs inline right after its markup, so the rows (or the empty card) are in the first paint (no shift).
const SAVED_JS = fs.readFileSync(new URL('../../static/js/saved.js', import.meta.url), 'utf8');

const crumbs = (name) => `<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Look up</a></li><li><span aria-current="page">${esc(name)}</span></li></ol></nav>`;
const pic = (art) => { const [kind, name] = String(art || 'field:').split(':'); return paintingImg(kind, name); };

// Disclaimer, privacy, contact: hero card + template cards.
export function aboutBody(a) {
  const body = a.html.replace(/<!--ico:(\w+)-->/g, (_, n) => icon(n));
  return `<div class="mt ab">
<div class="mt-hero ab-hero">
<div class="mt-pic">${pic(a.art)}</div>
<div class="mt-card">
${crumbs(a.title)}
${a.chip ? `<p class="mt-chip">${esc(a.chip)}</p>` : ''}
<h1>${esc(a.title)}</h1>
<p class="mt-lede">${esc(a.lede ?? a.description)}</p>
</div>
</div>
${body}
</div>`;
}

// List pages v3 hero, without number cards or filters.
const hero = ({ art, chip, name, title, lede, extra = '' }) => `<section class="lh ab-lh">
${paintingImg(...art, 'lh-img')}
<div class="lh-in">
<div class="lh-card">
<p class="lh-chip">${chip}</p>
${crumbs(name)}
<h1>${title}</h1>
<p class="lh-lede">${lede}</p>
${extra}
</div>
</div>
</section>`;

const nextLinks = (title) => `<section class="ab-next" aria-labelledby="ab-next-h">
<h2 class="sec-h" id="ab-next-h">${title}</h2>
<div class="group">
<a class="row" href="/"><span class="row-ico ab-ri">${icon('search')}</span><span class="row-main"><span class="row-title">Look up an EST number</span><span class="row-sub">Type the number printed near "EST." on the package</span></span>${chev()}</a>
<a class="row" href="/state/"><span class="row-ico ab-ri">${icon('map')}</span><span class="row-main"><span class="row-title">Processors by state</span><span class="row-sub">Every USDA-inspected plant, smallest first</span></span>${chev()}</a>
<a class="row" href="/help/find-est-number/"><span class="row-ico ab-ri">${icon('help')}</span><span class="row-main"><span class="row-title">Where is the EST number?</span><span class="row-sub">Where to find it on a package, and what the letters mean</span></span>${chev()}</a>
<a class="row" href="/help/"><span class="row-ico ab-ri">${icon('book')}</span><span class="row-main"><span class="row-title">Help</span><span class="row-sub">Labels, prefixes, booking a processor</span></span>${chev()}</a>
</div>
</section>`;

// /saved/: rows drawn by static/js/saved.js into #saved-list (a v3 table), empty state when none.
export function savedBody() {
  return `${hero({ art: ['field', ''], chip: 'Saved on this device only', name: 'Saved', title: 'Saved plants', lede: 'Plants you save stay in this browser on this device. Nothing is sent anywhere, and there is no account.' })}
<div class="ab-page">
<p class="ab-count" id="saved-count" hidden></p>
<div class="group list-wrap" id="saved-list" hidden><table class="plist ab-plist"><caption class="sr-only">Saved plants</caption><thead><tr><th scope="col">Facility</th><th scope="col">City</th><th scope="col">Phone</th><th scope="col" class="c-sv"><span class="sr-only">Save</span></th></tr></thead><tbody></tbody></table></div>
<div id="saved-empty" class="mt-box ab-empty" hidden><span class="ab-ico">${icon('bookmark')}</span><div><h2>No saved plants yet</h2><p>Tap the bookmark on a facility page, or Save on any processor list, to keep a plant here. Then you can call it in one tap.</p><p class="ab-acts"><a class="btn" href="/state/">Processors by state</a><a class="btn soft" href="/">Look up a number</a></p></div></div>
<noscript><p class="group-foot">Saving needs JavaScript.</p></noscript>
<script>${SAVED_JS}</script>
</div>`;
}

// /search/: same form and data-est-search as before (search.js); data-rows asks for v3 rows.
export function searchBody() {
  const form = `<form id="search-page" class="big-search ab-search" action="/search/" method="get" data-est-search data-results="search-results"><label class="sr-only" for="q">EST number</label><input id="q" name="q" placeholder="EST. 1234, P-1234, G1632" autofocus><button>Look up</button></form>`;
  return `${hero({ art: ['section', 'methodology'], chip: 'Runs on your device', name: 'Search', title: 'EST number lookup', lede: 'Type the EST number from a meat, poultry or egg package, or part of a company name. What you type is not sent anywhere.', extra: form })}
<div class="ab-page">
<div id="search-results" class="results ab-results" data-rows aria-live="polite"></div>
<script>if (/[?&]q=./.test(location.search)) document.getElementById('search-results').classList.add('ab-busy');</script>
<noscript><p>Search needs JavaScript. You can browse <a href="/state/">facilities by state</a> instead.</p></noscript>
${nextLinks('Not finding it? Try these')}
</div>`;
}

// /404.html: small hero card (no painting), the search box, next links.
export function notFoundBody() {
  return `<div class="ab-page ab-404">
<div class="lh-card ab-nf">
<p class="lh-chip">Page not found</p>
<h1>We couldn't find that page</h1>
<p class="lh-lede">The facility may no longer be in FSIS's directory, or the number may have changed. Try the lookup:</p>
<form class="big-search ab-search" action="/search/" method="get" data-est-search data-results="nf-results"><input name="q" placeholder="EST. 1234" aria-label="EST number"><button>Look up</button></form>
</div>
<div id="nf-results" class="results ab-results" data-rows aria-live="polite"></div>
${nextLinks('Where to go next')}
</div>`;
}
