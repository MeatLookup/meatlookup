// Home "Thank you, farmers" card (owner request 2026-12-23): the owner's country-road farm painting and a short thank-you,
// with one real number counted here: active very small plants (FSIS size field) that slaughter at least one species.
const num = (n) => n.toLocaleString('en-US');

export function thanksSection(d) {
  const small = d.facilities.filter((f) => f.size === 'Very small' && f.animals.slaughter.length > 0).length;
  const src = (w) => `/img/home/thanks-farm-${w}.webp`;
  return `<section class="hs hs-thanks" id="thanks" aria-labelledby="thanks-h">
<div class="group ht">
<img class="ht-img" src="${src(800)}" srcset="${src(480)} 480w, ${src(800)} 800w, ${src(1280)} 1280w" sizes="(min-width: 900px) 560px, 100vw" width="1280" height="640" alt="Watercolor painting of a country road through farmland, with grazing cattle, a farmhouse and red barns" loading="lazy" decoding="async">
<div class="ht-body">
<h2 id="thanks-h">Thank you, farmers and ranchers</h2>
<p>Every package that ends up in a kitchen started with someone up before dawn feeding animals, fixing fence and hauling to a processor. MeatLookup exists to make that last step, finding an inspected plant, a little easier.</p>
<p class="ht-fact"><b>${num(small)}</b> very small plants in the latest FSIS directory (fewer than 10 employees or under $2.5 million in yearly sales) are listed as slaughtering at least one species.</p>
<a class="ht-link" href="/state/">Find a processor near you</a>
</div>
</div>
</section>`;
}
