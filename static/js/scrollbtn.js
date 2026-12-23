(()=>{const d=document,h=d.documentElement,m=matchMedia('(prefers-reduced-motion: no-preference)'),w=d.createElement('div');w.className='sbw no-print';
const mk=(l,p)=>{const b=d.createElement('button');b.type='button';b.className='sb';b.setAttribute('aria-label',l);b.title=l;b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"/></svg>';w.append(b);return b};
const t=mk('Go to top','M12 19V5M5 12l7-7 7 7'),b=mk('Go to bottom','M12 5v14M19 12l-7 7-7-7');d.body.append(w);
const go=(y,e)=>{scrollTo({top:y,behavior:m.matches?'smooth':'auto'});if(e){e.tabIndex=-1;e.focus({preventScroll:true})}};
t.onclick=()=>go(0,d.getElementById('main'));b.onclick=()=>go(h.scrollHeight,d.querySelector('.site-footer'));
let q=0;const u=()=>{q=0;const v=innerHeight,y=scrollY;t.classList.toggle('on',y>v*.9);b.classList.toggle('on',h.scrollHeight-y-v>v*.9)};
addEventListener('scroll',()=>{q||(q=requestAnimationFrame(u))},{passive:true});addEventListener('resize',u);addEventListener('load',u);u()})();
