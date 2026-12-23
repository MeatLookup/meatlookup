# MeatLookup TODO

Open work, checked against the code and live site on 2026-12-23. Each item says what was checked. Remove an item
when it is done; keep CLAUDE.md in step.

---

## Owner steps (only the owner can do these)

| Step | Status and what was checked |
|---|---|
| **Weekly downloads.** Every Tuesday, save the two FSIS CSVs (plus the inactive CSV and `recalls.json` when you can) from the FSIS directory page into `~/meatlookup/inbox/`. The watcher job does the rest. | Ongoing. Both launchd jobs are installed (`~/Library/LaunchAgents/com.meatlookup.update.plist`, `com.meatlookup.watch.plist`); last log line 2026-12-23 09:07 "Pushed". |
| **Recalls file.** Open https://www.fsis.usda.gov/fsis/api/recall/v/1 in the browser and save the page as `recalls.json` into the inbox with the CSVs. | Missing. The 2026-12-23 build had 0 recalls (`recallsStale: true` in `data/out/meta.json`, no `data/manual/recalls.json`, no `data/state/recalls.json`). The home page, `/recalls/` and every facility recall section are empty until a file arrives. |
| **INDEXNOW_KEY secret.** In your own terminal: `gh secret set INDEXNOW_KEY -R MeatLookup/meatlookup` and paste a key of 8 to 128 letters, digits or hyphens. Never paste it into a chat or commit it. | Missing: `/opt/homebrew/bin/gh secret list -R MeatLookup/meatlookup` printed nothing. Without it no key file is written and `indexnow.mjs` skips. Takes effect on the next build. |
| **Google Search Console.** Add the domain property (DNS TXT at Cloudflare is easiest), submit `https://meatlookup.com/sitemap.xml`. | Not verifiable from here. No `google-site-verification` meta tag in `templates/layout.html`, so use DNS verification (or ask for a meta tag to be added). |
| **Bing Webmaster Tools.** Import from Search Console or verify by DNS; submit the sitemap. | Not verifiable from here. |
| **GTM container setup.** In `GTM-TJJ66G25`: a Google tag for the GA4 property, a GA4 event tag for the `report_problem` event (params `est`, `reason`), and Google signals / ad personalization off in GA4. | Not verifiable from the repo. The site only pushes to `dataLayer`; whether page views and `report_problem` reach GA4 depends on the container. |
| **Email FSIS** (fsis.webmaster@usda.gov): ask whether a polite weekly automated download of the MPI Directory CSV, the Establishment Demographic CSV and the recall API is allowed, and from which addresses. | Not done as far as the repo shows. FSIS answers 403 to scripts (GitHub runners and home connection, 2026-12-23). Until they say yes, keep the browser download flow; never route around the block. |
| **Buy ProcessorFinder.com** and 301 it to the farmer pages (for example `/state/`). | Not bought as far as the repo shows; no redirect config exists. With DNS at Cloudflare, a redirect rule there is enough. |
| **Cloudflare DNS records vs README.** README says "DNS only", but `meatlookup.com` and `www` resolve to Cloudflare proxy IPs (172.67.132.57, 104.21.4.155) and responses carry `server: cloudflare`. Decide: keep the proxy (then update README) or switch both records to DNS only. | Observed with `dig` and `curl -I` on 2026-12-23. |
| **GitHub Pages "Enforce HTTPS".** | Pages API reports `https_enforced: false`. With the Cloudflare proxy, http already 301s to https; with DNS only it would not. Tick it in Settings, Pages once GitHub has a certificate. |
| **Watch the safety checks for a month** (blueprint launch item 7) and **spot-check 10 facility pages** against the official MPI search and 10 recalls by hand once recalls load (items 2 and 4). | Not recorded anywhere in the repo. |

---

## Not built yet (or built differently)

### From the Later lists (README and blueprint section 14)

| Item | Status and what was checked |
|---|---|
| Ingredient pages ("What's in my meat?") from FSIS Directive 7120.1 Table 2 API | Not built: no code reads that API; only `fsis-access-test.yml` probes its URL. Planned month two. Likely blocked for scripts like the rest of FSIS: test first. |
| ProcessorFinder.com redirect | Not built (owner step above). |
| Spanish help pages | Not built: `templates/help/` has 6 English pages, no language handling. |
| "My facilities" saved on the phone | Not built: no `localStorage` use in `static/js/`. |
| RSS for new recalls | Not built: `build-site.mjs` writes no feed. |
| Links from EBTNearby help pages and QuizBuffet food-safety tests | Not built in those repos as far as this repo shows (cross-site work). |

### Blueprint items checked in the code

| Blueprint item | Status |
|---|---|
| "Report a problem" GA4 event | Built: `static/js/report.js`, event `report_problem` with `est` and `reason`. Delivery to GA4 depends on the GTM container (owner step). |
| Print CSS for state and animal lists | Built: `@media print` in `static/css/site.css` hides header search, toolbars, report box, footer nav, home doors. |
| Near-me sort | Built: `static/js/nearme.js` on state, animal, custom and religious lists. |
| Animal and size filter chips | Built: `static/js/filters.js` + toolbar in `facilityTable` (animal chips on state lists, slaughter/processing chips on animal lists, size chips). |
| `/recalls/2026/` | Code builds `/recalls/<year>/` for each year in the recall data, but the live site has none because 0 recalls loaded (owner step: recalls file). |
| `/changes/` | Built. Weekly diff history is empty so far (`data/state/history.json` is `[]`); the inactive list (90 days) fills it now. |
| Help topics (6) | All built: find-est-number, est-prefixes, product-of-usa, book-a-usda-processor, inspected-vs-custom-exempt, deer-and-wild-game. |
| Dataset structured data on methodology | Built: `"dataset": true` front matter in `templates/about/methodology.html`, rendered in `build-site.mjs`. |
| BreadcrumbList everywhere, ItemList on lists | Built (alias redirect pages excepted). |
| Honest sitemap lastmod, IndexNow weekly | Built; IndexNow inactive until the secret exists. |
| Weekly cron | Not built on purpose: FSIS blocks runners; the Mac updater pushes the data instead. |

### Fixes found while writing the guide

| Fix | Where |
|---|---|
| **Broken link on `/recalls/` when recalls are stale**: the callout's href is the literal text `${cfg.fsis.recallsPage}` (a template literal inside a single-quoted string). Live today, since recalls are stale. | `scripts/build-site.mjs`, the `meta.recallsStale` line in the `/recalls/` page body. |
| **Emoji on ~600 pages**: near-me button "Sort by distance from me" starts with a pushpin emoji (U+1F4CD). Remove the emoji (plain text, or an inline SVG if an icon is wanted). | `facilityTable` in `scripts/build-site.mjs`. |
| **En dashes in visitor copy** (dash grep fails on 290 files): an en dash (U+2013) as the empty-cell placeholder, "bands 1 (en dash) 5". Use a plain hyphen or words ("not listed"). Decide whether to normalize dashes in FSIS data (for example "Kailua (en dash) Kona" in a Hawaii address). | `scripts/build-site.mjs` (size, phone and animals cells), `static/js/nearme.js` line 31, `templates/about/methodology.html`. |
| **Contact email shown as visible text** on `/about/contact/`. Make it a `mailto:` link labeled "Contact us". | `templates/about/contact.html`. |
| **Add the dash and test-data greps to the build** (fail on U+2014 and U+2013 in our own templates and strings), so they are not manual checks. | `build.yml` or a new `scripts/check-dist.mjs`. |
| **README out of date**: says DNS records are "DNS only" (they are proxied today); README does not mention the inactive CSV or that `build:local` rewrites tracked `data/state/` files. | `README.md`. |
| Split the two big build scripts into smaller files (owner's short-file rule). | `scripts/build-data.mjs` (516 lines), `scripts/build-site.mjs` (600 lines). |
