// Tell IndexNow (Bing, Yandex, …) which URLs changed this week. Runs after deploy.
// Needs INDEXNOW_KEY (GitHub secret). build-site writes dist/<key>.txt so engines can verify it.
import { p, readJSON, loadConfig } from './lib/util.mjs';

const key = process.env.INDEXNOW_KEY;
if (!key) { console.log('IndexNow: no INDEXNOW_KEY set, skipping.'); process.exit(0); }
const meta = readJSON(p('data', 'out', 'meta.json'));
if (meta.fixture || meta.trialState) { console.log('IndexNow: fixture/trial build, skipping.'); process.exit(0); }
const urls = readJSON(p('data', 'out', 'changed-urls.json'), []);
if (!urls.length) { console.log('IndexNow: nothing changed.'); process.exit(0); }
const site = new URL(loadConfig().siteUrl);
for (let i = 0; i < urls.length; i += 10000) {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: site.host, key, keyLocation: `${site.origin}/${key}.txt`, urlList: urls.slice(i, i + 10000) }),
  });
  console.log(`IndexNow: submitted ${Math.min(10000, urls.length - i)} URLs → HTTP ${res.status}`);
}
// A failed ping never fails the build: the site is already deployed.
