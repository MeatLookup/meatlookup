// Home section "How to read a meat label" (owner plan "MeatLookup Homepage Upgrade v3", section 3/5).
// Static: no data needed (the d argument is ignored). Inlines static/img/meat-label-example.svg (a made-up
// package, invented brand and number P-1234, never a logo) with six numbered markers. Each marker is a link
// to its explanation (works with no JS); static/js/label.js turns markers and list titles into toggles.
// Facts checked 2026-12-23 against the eCFR (title 9, as of 2026-12-21) and the Federal Register; see CLAUDE.md.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { p } from '../util.mjs';
import { sceneBanner } from '../art.mjs';

const ECFR = (s) => `https://www.ecfr.gov/current/title-9/section-${s}`;
const FR_USA = 'https://www.federalregister.gov/documents/2024/03/18/2024-05479/voluntary-labeling-of-fsis-regulated-products-with-us-origin-claims';
const FR_NATURAL = 'https://www.federalregister.gov/documents/2009/09/14/E9-22036/product-labeling-use-of-the-voluntary-claim-natural-in-the-labeling-of-meat-and-poultry-products';
const FR_DATING = 'https://www.federalregister.gov/documents/2019/04/09/2019-06988/availability-of-fsis-food-product-dating-fact-sheet';

// x, y: marker centre in the SVG viewBox (600 x 460).
export const LABEL_PARTS = [
  {
    x: 566, y: 86, title: 'EST number', short: 'the plant that made it',
    text: 'The USDA number of the plant that produced the product under inspection. Meat usually shows "EST." and a number, poultry "P" and a number (P-1234 here), egg products a number with "G". It is often inside the round inspection legend, but the rules let it sit elsewhere on the package. Type it into MeatLookup to see the plant.',
    src: [['9 CFR 312.2 (meat legend)', ECFR('312.2')], ['9 CFR 381.123 (poultry, prefix P)', ECFR('381.123')], ['9 CFR 590.413 (egg products, letter G)', ECFR('590.413')]],
    more: ['Where to find the number', '/help/find-est-number/'],
  },
  {
    x: 300, y: 112, title: 'Product name', short: 'what is inside',
    text: 'The label must name the product. When USDA has a standard for that food, the name must follow it; otherwise it is the common name or a truthful description.',
    src: [['9 CFR 317.2(c)(1) (meat)', ECFR('317.2')], ['9 CFR 381.117 (poultry)', ECFR('381.117')]],
  },
  {
    x: 190, y: 193, title: '"Natural"', short: 'no artificial ingredients',
    text: 'FSIS allows "natural" on a product with no artificial ingredients that is only minimally processed, and the label must say what it means (the "*Minimally processed" line here). It describes the finished product, not how the animal was raised.',
    src: [['FSIS notice on "natural", Federal Register, 2009', FR_NATURAL]],
  },
  {
    x: 268, y: 243, title: '"Product of USA"', short: 'born, raised, slaughtered and processed in the U.S.',
    text: 'The claim is voluntary. Since January 1, 2026, a single-ingredient product like this one may use it only if it comes from animals born, raised, slaughtered and processed in the United States. The EST number alone does not tell you where the animal was raised.',
    src: [['9 CFR 412.3', ECFR('412.3')], ['Final rule, 89 FR 19470 (compliance date January 1, 2026)', FR_USA]],
    more: ['More on "Product of USA"', '/help/product-of-usa/'],
  },
  {
    x: 262, y: 337, title: 'Use-by and sell-by dates', short: 'about quality, not safety',
    text: 'Except for infant formula, federal rules do not require a use-by or sell-by date (FSIS does require a packing date on poultry). FSIS says phrases like "Sell By" and "Use By" describe quality. When a date is shown, a phrase next to it must say what it means. "Use or freeze by" means cook it or freeze it by that day.',
    src: [['FSIS food product dating notice, Federal Register, 2019', FR_DATING], ['9 CFR 317.8(b)(32)', ECFR('317.8')], ['9 CFR 381.129', ECFR('381.129')]],
  },
  {
    x: 562, y: 300, title: 'Safe handling instructions', short: 'how to store and cook it',
    text: 'Required in a bordered box on raw meat and poultry that is not ready to eat: keep refrigerated or frozen, keep raw meat and poultry separate from other foods and wash surfaces and hands, cook thoroughly, keep hot foods hot and refrigerate leftovers right away.',
    src: [['9 CFR 317.2(l) (meat)', ECFR('317.2')], ['9 CFR 381.125(b) (poultry)', ECFR('381.125')]],
  },
];

const pct = (v, of) => `${Math.round((v / of) * 10000) / 100}%`;
const ver = (file) => crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 8);

export function labelSection() {
  const svg = fs.readFileSync(p('static', 'img', 'meat-label-example.svg'), 'utf8').trim();
  const pins = LABEL_PARTS.map((x, i) => `<a class="lbl-pin" href="#lbl-${i + 1}" aria-controls="lbl-${i + 1}-a" style="left:${pct(x.x, 600)};top:${pct(x.y, 460)}"><span aria-hidden="true">${i + 1}</span><span class="sr-only">${x.title}</span></a>`).join('');
  const items = LABEL_PARTS.map((x, i) => `<li id="lbl-${i + 1}" class="lbl-item">
<h3 class="lbl-t"><span class="lbl-n" aria-hidden="true">${i + 1}</span><span class="lbl-tt"><strong>${x.title}:</strong> ${x.short}</span></h3>
<div class="lbl-a" id="lbl-${i + 1}-a"><p>${x.text}</p><p class="lbl-src">Source: ${x.src.map(([n, u]) => `<a href="${u}" rel="noopener">${n}</a>`).join(', ')}${x.more ? `. <a href="${x.more[1]}">${x.more[0]}</a>` : ''}</p></div>
</li>`).join('\n');
  return `<section class="hs hs-label" id="label">
<h2 class="sec-h">How to read a meat label</h2>
${sceneBanner('butcher')}
<div class="group lbl-card">
<p class="lbl-intro">Tap a number on this package to see what that part means.</p>
<figure class="lbl-fig">
<div class="lbl-draw">${svg}${pins}</div>
<figcaption>A made-up example label. Sunny Acres Farm and the number P-1234 are invented; the round legend is drawn only to show where the number appears.</figcaption>
</figure>
<ol class="lbl-list">
${items}
</ol>
<p class="lbl-go"><a href="#lookup" data-est-focus>Got a package? Type your EST number.</a></p>
</div>
<p class="group-foot">Short summaries of federal rules, checked December 2026 against the eCFR and the Federal Register. Not legal advice.</p>
<script src="/js/label.js?v=${ver(p('static', 'js', 'label.js'))}" defer></script>
</section>`;
}
