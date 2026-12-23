// Visitor trail (this tab) for the back link and crumbs; static HTML untouched.
(()=>{const K='ml-trail',d=document,L=location,H=history;
const nm=()=>{if(L.pathname=='/')return'Home';const e=d.querySelector('[data-tn]'),c=d.querySelector('.crumbs [aria-current]'),h=d.querySelector('h1');return((e&&e.dataset.tn)||(c&&c.textContent)||(h&&h.textContent)||d.title.split(' | ')[0]).replace(/\s+/g,' ').trim().slice(0,80)};
const run=()=>{let t,r='';try{t=JSON.parse(sessionStorage.getItem(K))||[]}catch(e){t=[]}
try{const x=new URL(d.referrer);if(x.origin==L.origin)r=x.pathname}catch(e){}
const me={u:L.pathname,n:nm()},ty=(performance.getEntriesByType('navigation')[0]||{}).type,i=t.findIndex(e=>e.u==me.u),j=r?t.findIndex(e=>e.u==r):-1;
if(ty=='navigate'&&(!r||H.length<2))t=[me];else if(i>=0)t=t.slice(0,i),t.push(me);else t=j>=0?t.slice(0,j+1).concat(me):[me];
t=t.slice(-6);try{sessionStorage.setItem(K,JSON.stringify(t))}catch(e){}
if(t.length<2)return;const p=t[t.length-2];
d.querySelectorAll('a.pg-back').forEach(a=>{a.href=p.u;[...a.childNodes].forEach(n=>n.nodeType==3&&n.remove());a.append(p.n);
a.onclick=e=>{if(r==p.u&&H.length>1&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();H.back()}}});
const s=t.length>5?[t[0],0,...t.slice(-3)]:t;
d.querySelectorAll('nav.crumbs ol').forEach(o=>{o.parentNode.classList.add('trail');o.replaceChildren(...s.map((c,k)=>{const l=d.createElement('li'),x=d.createElement(!c?'span':k<s.length-1?'a':'span');
if(!c)x.textContent='...';else{x.textContent=c.n;if(k<s.length-1)x.href=c.u;else x.setAttribute('aria-current','page')}l.append(x);return l}))})};
run();addEventListener('pageshow',e=>e.persisted&&run())})();
