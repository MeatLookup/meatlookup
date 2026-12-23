/* PricePrint pull tab (left edge): opens on hover, tap or keyboard focus; Escape, outside tap and Close tuck it. */
(()=>{const d=document,w=d.createElement('div');w.className='ppt no-print';
w.innerHTML='<div class="ppt-panel" id="ppt-panel" role="region" aria-label="PricePrint, a sister site"><button type="button" class="ppt-x" aria-label="Close">'+
'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'+
'<p class="ppt-name"><img src="/img/priceprint-48.webp" width="32" height="32" alt="" loading="lazy" decoding="async">PricePrint</p>'+
'<p class="ppt-desc">Track what you pay for groceries, compare stores and catch fake sales. Free, no account, your data stays on your phone.</p>'+
'<a class="btn ppt-go" href="https://priceprint.artivicolab.com/?utm_source=meatlookup&amp;utm_medium=referral&amp;utm_campaign=side_tab" target="_blank" rel="noopener">Open PricePrint</a>'+
'<p class="ppt-by">From Artivico Lab</p></div>'+
'<button type="button" class="ppt-tab" aria-expanded="false" aria-controls="ppt-panel"><span>PricePrint</span></button>';
d.body.append(w);const tab=w.querySelector('.ppt-tab');let open=false,hov=false,sup=false;const back=()=>{sup=true;tab.focus({preventScroll:true});sup=false};
const set=(o,how)=>{open=o;hov=o&&how==='hover';w.classList.toggle('ppt-open',o);tab.setAttribute('aria-expanded',o)};
w.addEventListener('pointerenter',e=>{e.pointerType==='mouse'&&!open&&set(true,'hover')});
w.addEventListener('pointerleave',e=>{e.pointerType==='mouse'&&hov&&!w.contains(d.activeElement)&&set(false)});
tab.addEventListener('focus',()=>{!sup&&tab.matches(':focus-visible')&&set(true)});
tab.onclick=()=>hov?set(true):set(!open);
w.querySelector('.ppt-x').onclick=()=>{set(false);back()};
w.addEventListener('focusout',e=>{open&&!w.contains(e.relatedTarget)&&e.relatedTarget&&set(false)});
d.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){const f=w.contains(d.activeElement);set(false);f&&back()}});
d.addEventListener('pointerdown',e=>{open&&!w.contains(e.target)&&set(false)})})();
