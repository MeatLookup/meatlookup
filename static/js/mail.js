/* Email links ([data-mail]): the address is never in the HTML. It is put together here, only on click, from reversed
   parts, then the mail app opens a new message. Without JS the link goes to /about/contact/ (or the button does nothing
   and a <noscript> line says email needs JavaScript). */
(()=>{const r=s=>s.split('').reverse().join(''),u=['bal','ocivitra'],h=['moc','.liamg'];
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-mail]');if(!a)return;e.preventDefault();
const to=r(u.join(''))+String.fromCharCode(64)+r(h.join('')),onContact=location.pathname.indexOf('/about/contact/')===0;
let q='?subject='+encodeURIComponent('MeatLookup');if(!onContact)q+='&body='+encodeURIComponent('\n\nPage: '+location.href);
location.href='mai'+'lto:'+to+q})})();
