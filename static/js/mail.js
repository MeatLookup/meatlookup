/* Email links ([data-mail]): real mailto: links to hello@meatlookup.com that work without JS. Off the contact page
   this adds the page address to the message body, so we know which page the visitor wrote from. */
(()=>{document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-mail]');if(!a)return;
if(location.pathname.indexOf('/about/contact/')===0)return;e.preventDefault();
location.href='mailto:hello@meatlookup.com?subject='+encodeURIComponent('MeatLookup')+'&body='+encodeURIComponent('\n\nPage: '+location.href)})})();
