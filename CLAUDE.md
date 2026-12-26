# MeatLookup: guide for AI sessions

Read this before changing anything. Every statement here was checked against the code on 2026-12-23. Where the
owner's blueprint (`~/Downloads/MeatLookup Blueprint.pdf`) or `README.md` says something different, this file
describes the code and says so. When you find a better way or a statement that is no longer true, fix this file in
the same commit. Open work lives in `TODO.md`.

**Analytics rule:** before touching the Google tag, a template head or anything analytics, read "Owner switch (GA4)"
under "Analytics". Every page must keep its inline owner check before the tag loads.

---

## What the site is

MeatLookup.com is a static site (HTML, CSS, vanilla JS, JSON; no server, no database, no framework, no runtime
dependencies, no AI) built from free public USDA FSIS data. Live at https://meatlookup.com, repo
`MeatLookup/meatlookup`, branch `main`.

Two audiences, two doors on the home page:

| Door | Who | What they do |
|---|---|---|
| "Who made my meat?" | Shoppers | Type the EST number from a package (`EST. 1234`, `P-1234`, `01632 G`) and land on that facility's page: company, town, what it slaughters and processes, size, linked recalls. |
| "Find a USDA processor" | Farmers and ranchers | Pick state and animal, get inspected plants that handle it, smallest first, with a phone number to call. |

---

## Hard rules (from the blueprint, enforced in copy and code)

Break none of these. They protect visitors, small farms and the owner.

- **Not affiliated with USDA or FSIS.** The header notice and the footer fine print say so on every page
  (`templates/layout.html`: the `.disclaimer` line at the top of `main` and the footer fine print; on the home page
  that `.disclaimer` is hidden and the hero shows the same line under the search). Never use the USDA mark of inspection, seals or logos. The label drawing
  (`static/img/est-label.svg`) is our own drawing of a package, not the mark.
- **Religious fields are exemptions, not certifications.** Write "halal (religious) slaughter exemption on file",
  never "certified halal" or "certified kosher". Every religious list page carries the "Exemption, not
  certification" callout; the facility page says "This is an exemption, not a certification."
- **Recall wording.** A number match reads "Recall notice lists this EST number". A company name match reads
  "Possibly related (company name match)" and is never shown as certain; a notice with no EST number links to no plant (see "New plants, recall links, ZIP fix"). `RECALL_NOTE` in
  `build-site.mjs` adds that a listed number does not always mean that facility was at fault. Name matches are
  skipped when a company name is shared by more than 3 plants. Recall entries stay short (title, date, class,
  reason, states, FSIS number, link to the official notice); never copy the press release.
- **Never call a facility unsafe**, in any page, title, description or structured data.
- **Volume is a band, not an amount.** FSIS bands 1 to 5. Slaughter bands show the head ranges from FSIS's
  documentation (`SLAUGHTER_BANDS` in `build-site.mjs`); processing shows the band number only, because this
  week's data has too many plants in the top band for FSIS's pound ranges to hold (comment in the code).
- **No booking or price data.** Use "Call to check availability and prices." (facility contact card, animal list
  callout, booking help page, footer).
- **Deer and wild game are not in this data** (mostly state-regulated). Said on every state page and every
  state + animal page, with a link to `/help/deer-and-wild-game/`.
- **Hide home-like addresses; honor `data/suppress.json`.** `looksLikeHome()` in `build-data.mjs`: a very small
  plant whose company and DBA names have no business words (`BUSINESS_RE`) and whose street has no PO box, suite,
  unit or industrial words shows city and county only, and its coordinates are rounded to 2 decimals (about 1 km).
  `suppress.json` `hideAddress` forces that; `remove` drops the facility (active and inactive) entirely. Add a
  dated entry in `notes` for each request. 282 addresses were hidden in the 2026-12-23 build.
- **No personal info in analytics.** The Google tag never loads on `/search/` (its URL holds what people typed).
  Search runs in the browser and sends nothing. "Near me" location never leaves the phone. The only custom event
  carries an EST number and a fixed reason code (see "Analytics").
- **"USDA data updated [date]" on every page.** It is in the layout footer, wrapped in `<!--stamp-->` comments so
  the sitemap hash ignores it. Exception: the tiny alias-number redirect pages (`/est/<alias>/`, noindex, meta
  refresh) are written without the layout and do not carry it.
- **Credit line "Created and managed by Artivico Lab" (owner 2026-12-23).** Its own last line of the footer
  (`p.ft-credit` in `templates/layout.html`, 14px semibold `--text` above a `--sep` rule, full width on desktop),
  "Artivico Lab" linking to `https://artivicolab.com/?utm_source=meatlookup&utm_medium=referral&utm_campaign=footer`
  (`rel="noopener"`, 44px target). Measured 2026-12-23 at 320, 390, 1440, light and dark: text 17.0:1 / 13.5:1,
  link 6.05:1 / 7.09:1 on the solid footer card; above the phone tab bar when scrolled to the end. Also in the
  disclaimer's first item, and as `publisher` (Organization, name only) in the methodology Dataset JSON-LD.
- **Contact address: `hello@meatlookup.com`** (owner 2026-12-25; it replaced the old ArtivicoLab Gmail address and
  the 2026-12-23 "never show the address" rule). Always a plain `mailto:` link that works without JS: the footer has
  "Contact us" (`data-mail`) and the address itself as a link (`translate="no"`); the contact page has the
  "Email us" button (`a.btn[data-mail]`) and "Our address: hello@meatlookup.com"; the privacy page ends with it.
  `static/js/mail.js` only adds the page URL to the body off the contact page. The FSIS `userAgent` in
  `site.config.json` uses it too. `build-data.mjs` strips emails FSIS types into the street field (M2539B).
  Check: `grep -rE "artivicolab[@]gmail" dist/ static/ scripts/ templates/` prints nothing. Cloudflare may rewrite live
  mailto links to `/cdn-cgi/l/email-protection#...`: check the built files, not the live HTML.
- **Test fixtures can never deploy.** See "Test data" below. Never add more fake facilities.
- **FSIS blocks scripts; never route around it.** See next section.

---

## Where the data comes from (FSIS answers 403 to scripts)

FSIS returns 403 Access Denied to automated downloads, from GitHub Actions and from a home connection, even with an
honest User-Agent (tested 2026-12-23). Browsers work. **Never route around the block**: no proxies, rented IPs,
fake browser User-Agents, headless browsers or scraping services. The approved path is the owner downloading the
files in his own browser. `fsis-access-test.yml` (manual run) re-tests access from a runner; ask FSIS
(fsis.webmaster@usda.gov) about allowed automated downloads before changing this.

### The weekly flow, exactly

1. **Tuesday 9:00 AM**, launchd job `com.meatlookup.update` runs `scripts/local-update.sh --schedule`.
   It first tries `node scripts/fetch.mjs` (normal polite download). Today that gets 403, so it looks for browser
   files in `~/meatlookup/inbox/`, then `~/Downloads`. With none, it shows a macOS notification and opens the FSIS
   directory page and the inbox folder, then exits 0.
2. **The owner downloads in his browser** and saves into `~/meatlookup/inbox/` (macOS keeps background jobs out
   of `~/Downloads`, so the inbox is the reliable place):
   - `MPI_Directory_by_Establishment_Number.csv` (or `_by_Establishment_Name.csv`, same rows)
   - `Dataset_Establishment_Demographic_Data.csv`
   - optional `MPI_Inactive_Directory_by_Establishment_Number.csv` (plants inactive in the past 3 years)
   - optional `recalls.json` (open https://www.fsis.usda.gov/fsis/api/recall/v/1 in the browser, save the page)
3. **launchd job `com.meatlookup.watch`** (WatchPaths on `inbox/`, 15 s throttle) runs
   `local-update.sh --watch` as soon as both main CSVs are there. It does `git pull --ff-only`, copies the files
   to `data/manual/*.new`, runs `build-data.mjs --raw <tmp copy>` and `check.mjs` on a scratch copy, and only if
   both pass replaces `data/manual/mpi.csv`, `supplement.csv`, `inactive.csv` (kept until a newer one comes) and
   `recalls.json` (removed when no new recall file came, so the build reuses its saved copy and labels it out of
   date). It commits `data/manual` as "FSIS data YYYY-MM-DD (browser files)", pushes, clears the inbox and
   notifies. Identical files: nothing is committed. Failed checks: nothing is pushed.
4. **The push starts `.github/workflows/build.yml`** (trigger: push to `main` touching `data/manual/**`, or manual
   `workflow_dispatch`; there is no cron). Steps: `npm ci`, `npm test`, `DATA_DATE` = git commit date of
   `data/manual` (warns when over 14 days old), `build-data.mjs --raw data/manual`, `check.mjs`, `build-site.mjs`
   (with `INDEXNOW_KEY`), `check-links.mjs` (a link that leads nowhere stops the deploy), a grep that refuses to deploy if `dist/` contains `(TEST)` or `TEST DATA`, GitHub Pages
   deploy, then **after a successful deploy** the bot commits `data/state` as "build state YYYY-MM-DD" and pushes,
   then `indexnow.mjs` pings the changed URLs.
5. The state commit touches only `data/state/`, so it does not retrigger the build.

Log: `~/Library/Logs/meatlookup-update.log`. Manual runs: `bash scripts/local-update.sh` (Terminal can also read
`~/Downloads`); `DRY_RUN=1 bash scripts/local-update.sh` does everything but commit and push. Install or remove
the jobs with `bash scripts/launchd/install.sh [--remove]` (both are installed on the owner's Mac as of
2026-12-23).

"USDA data updated" shows the commit date of `data/manual`, that is the day the owner's files were committed, not
a date FSIS publishes.

---

## Repo layout

```
.github/workflows/build.yml          build + deploy on push to data/manual/** (or by hand)
.github/workflows/fsis-access-test.yml  manual: prints FSIS HTTP status codes from a runner
scripts/
  fetch.mjs        download FSIS files into data/raw/ (blocked today, kept for when FSIS allows it)
  build-data.mjs   parse, join, group EST numbers, match recalls -> data/out/
  check.mjs        safety checks, exit 1 = stop
  build-site.mjs   render dist/, sitemap, robots, _headers; save data/state/ on real full builds
  check-links.mjs  every link in dist/ leads somewhere, exit 1 = stop (allowlist: check-links-allow.json)
  indexnow.mjs     ping IndexNow with changed URLs
  make-fixtures.mjs  write the 12 fake "(TEST)" facilities into data/fixtures/
  test-est.mjs     EST rule tests (npm test)
  serve.mjs        local preview of dist/
  local-update.sh  the weekly Mac updater
  launchd/         install.sh + two plist templates (update, watch)
  lib/est.mjs      EST rules, shared with the browser
  lib/csv.mjs      RFC 4180 CSV reader, header normalizer, UTF-8 / Windows-1252 reading
  lib/states.mjs   state and territory codes, names, slugs
  lib/util.mjs     paths, JSON, escaping, dates, phone format, slugify, truthy, file count
  lib/icons.mjs    inline SVG icons for templates
templates/
  layout.html      the one page shell (head, header notice, footer stamp, scripts)
  help/*.html      help page bodies, JSON front matter in a leading <!--{...}--> comment
  about/*.html     about page bodies, same format ({{key}} filled from site.config.json)
static/            copied to dist/ as is: css/ds.css (design system), css/site.css, img/, js/filters.js, nearme.js, report.js, saved.js
                   (static/js/search-main.js is NOT copied; it becomes dist/js/search.js)
data/              see "Data files"
docs/              FSIS documentation PDFs (3) + README
inbox/             gitignored drop folder for the browser downloads
dist/              gitignored build output
```

Page bodies (home, facility, state, animal, lists, recalls, changes, search, 404) are template literals inside
`scripts/build-site.mjs`, not separate template files (the blueprint planned one template per page type).

---

## Pipeline scripts and flags

| Script | What it does | Flags and env |
|---|---|---|
| `fetch.mjs` | Reads the FSIS directory page, picks the two CSV links by their label text (`pickCsvLinks`), not by file name. Directory CSV falls back to the MPI API (`mpiApi`, converted to CSV). Exit 1 if the directory or supplement is missing or not a CSV. Recall failure is not fatal. One request at a time, 1.5 s apart, retries with backoff, no retry on 403/404. Saves `data/raw/manifest.json` and, on success, `data/state/sources.json`. | `--local <dir>` copy hand-downloaded `mpi.csv`, `supplement.csv`, `recalls.json`; `--docs` also save the documentation PDFs into `docs/`; env `MPI_CSV_URL`, `SUPPLEMENT_CSV_URL` override links |
| `build-data.mjs` | Finds input files (by name `mpi.csv`/`supplement.csv`/`inactive.csv`, else any CSV sorted out by its header row, newest wins). Detects columns by name patterns (`FIELDS`). Groups EST numbers into facilities by establishment ID then by number. Joins the supplement by ID, then by number. Classifies supplement columns into species, custom, religious, cell-cultured, product types. Hides home-like addresses, applies `suppress.json`. Adds inactive establishments (numbers an active plant holds stay with the active plant). Matches recalls. Writes `data/out/*`. | `--state GA` trial for one state (state not saved); `--raw <dir>` input folder (default `data/raw`; the Action uses `data/manual`, fixtures use `data/fixtures`); env `DATA_DATE` |
| `check.mjs` | Fails on: test data (unless `--allow-test`), missing required directory columns (est, company, city, state), no species columns, 0 facilities, under 1,000 facilities on a full build, facility count more than 5% or supplement rows more than 10% from last week, under 50% supplement join, a facility without a known state, duplicate URLs or numbers (active and inactive), a facility with no company, projected files over `maxFiles`. Warns on join under 85%, stale or empty recalls. | `--allow-test` (only `npm run fixtures` uses it) |
| `build-site.mjs` | Deletes and renders `dist/`, builds `dist/js/search.js` and `dist/data/est-index.json`, writes `sitemap.xml` (honest lastmod), `robots.txt`, `_headers`, the IndexNow key file when `INDEXNOW_KEY` is set, `data/out/changed-urls.json`. Fails if `dist/` has more files than `maxFiles`. On a real full build (not fixture, not trial) saves `data/state/`. | env `INDEXNOW_KEY` |
| `indexnow.mjs` | POSTs `data/out/changed-urls.json` to api.indexnow.org in chunks of 10,000. Skips without a key, on fixture or trial builds, or with no changes. Never fails the build. | env `INDEXNOW_KEY` |
| `make-fixtures.mjs` | Writes the 12 fake facilities, 5 fake recalls and the `FIXTURE` marker into `data/fixtures/`. | none |
| `test-est.mjs` | 16 `normalizeEst` cases, list parsing, recall text extraction. | none |
| `serve.mjs` | Static preview of `dist/` like GitHub Pages (folder `index.html`, root `404.html`, `Cache-Control: no-store`). | optional port argument, default 8788 |

npm scripts (`package.json`): `test`, `serve`, `fixtures`, `build:local` (build-data, check, build-site on
`data/raw/`), `trial:local` (Georgia only, build-data + check), `build` and `trial:ga` (both start with
`fetch.mjs`, so they fail today on the 403), `fetch`, `build:data`, `check`, `build:site`.

---

## EST number rules

All in `scripts/lib/est.mjs`. Everything between `// BROWSER-START` and `// BROWSER-END` (`normalizeEst`,
`estKey`, `EST_PREFIX_ORDER`) is copied by `build-site.mjs` into the top of `dist/js/search.js`, so the build and
the browser search always agree. Keep that part dependency-free and old-browser friendly (`var`, no arrow
functions), and run `npm test` after any change.

- Prefixes: M meat, P poultry, G egg products, I import, V voluntary. Order `M, P, G, I, V`.
- `normalizeEst` uppercases, strips `ESTABLISHMENT`, `EST.`, `NUMBER`, `NO.`, `#`, spaces, dots, hyphens,
  underscores, colons and en/em dashes; moves a trailing prefix to the front (`01632 G` becomes `G1632`); strips
  leading zeros; keeps up to two suffix letters (`1234A` is a different plant). Returns
  `{prefix, number, suffix}` or `null`. `M1234-P1234` is `null` on purpose (a list, not one number).
- `parseEstList` splits directory values on `+ , ; / & |`, double spaces and "and"; a bare directory number
  becomes M.
- Keys are prefix + number + suffix (`M1234`, `P1234A`); URLs are lowercase `/est/m1234/`.
- Search (`static/js/search-main.js`): a prefixed input looks up that prefix only; a bare number tries M, P, G, I,
  V; one facility jumps straight to its page, several give a "Check the letter on your package" list, no exact
  match gives a "Did you mean" list of the same number with other letters or suffixes (up to 12). Input that is
  not a number searches company, city and state text (3+ letters, up to 25 hits). Inactive plants are in the index
  and marked "no longer active".
- Recall text extraction (`extractEstsFromText`) only counts numbers right after "EST.", "EST. No.",
  "establishment number(s)", or prefixed hyphen forms like `P-1234`; build-data keeps only numbers that exist in
  the directory. This is a different regex from the blueprint's `EST_RE`, with the same intent.

---

## Pages and URLs (as built)

| Page | URL | Notes |
|---|---|---|
| Home | `/` | Lookup, label card, processor finder, 3 recent recalls, browse rows (desktop: top states sidebar, past-90-days card). WebSite + SearchAction JSON-LD. See "Design system". |
| Facility | `/est/<primary>/` | Primary = first number by M, P, G, I, V order. LocalBusiness JSON-LD (no street when hidden). Report a problem box. |
| Alias number | `/est/<alias>/` | Tiny page: canonical to the primary, `noindex, follow`, meta refresh. Not in the sitemap. |
| Inactive facility | `/est/<number>/` | Plants inactive in the past 3 years, "No longer active" callout, warning that numbers can be reused. |
| States index | `/state/` | |
| State | `/state/<state-slug>/` | v3 hero, counts, tiles, full filterable list (see "List pages v3", state page item), ItemList. |
| State + animal | `/state/<state>/<animal>/` | Animals from `aliases.json` groups: beef, pork, lamb, goat, bison, chicken, turkey, duck, rabbit. Smallest first. |
| Custom exempt | `/state/<state>/custom/` | |
| Religious exemptions | `/state/<state>/religious-exemption/`, `halal-exemption/`, `kosher-exemption/` | Each only when that state has some. The blueprint had only halal/kosher pages. |
| Largest | `/state/<state>/largest/` | Top 100 by volume band. |
| Plants by animal | `/animal/`, `/animal/<animal>/` | Hub plus one national page per home animal (beef, pork, chicken, turkey, lamb, goat, duck, bison). See "Plants by animal pages". |
| Cell-cultured | `/cell-cultured/` | |
| Recalls | `/recalls/`, `/recalls/<year>/` | Year pages exist only for years present in the recall data (2026-12-23 build: 1,250 notices, 2014 to 2026). v2 look: see "Recalls page v2". |
| New and closed | `/changes/` | Inactive in the past 90 days, plus weekly directory diffs from the past 35 days. |
| Help | `/help/`, `/help/<slug>/` | find-est-number, est-prefixes, product-of-usa, book-a-usda-processor, inspected-vs-custom-exempt, deer-and-wild-game. Order in `helpOrder`. |
| About | `/about/contact/`, `disclaimer/`, `methodology/`, `privacy/` | Methodology carries the Dataset JSON-LD (`"dataset": true` front matter). |
| Search | `/search/?q=` | noindex, no Google tag. |
| Saved | `/saved/` | noindex, not in the sitemap. Lists facilities saved on this device (`localStorage.ml_saved`, `static/js/saved.js`, inlined). See "About, saved, search and 404 pages". |
| 404 | `/404.html` | noindex. |

State slugs come from `lib/states.mjs` (50 states, DC, PR, GU, VI, AS, MP). Every page whose trail has two or
more steps gets BreadcrumbList JSON-LD matching the visible trail (no "Home" step, see Components). Titles end in " | MeatLookup". A fixture build makes every page noindex and `robots.txt` disallows all.

---

## Facility and state + animal pages (redesign 2026-12-23)

Owner mockups: "Facility · Barry's Barbeque" and "Beef processors · Alabama" (phone), plus their desktop versions.
Built on the shared design system (`static/css/ds.css`, layout slots `{{{side}}}`, `.pg-nav`, `.group`, `.row`,
`.chip-*`, `.seg`, `.pill`, `.notice`, `.tiles`). Page-only CSS is `static/css/pages.css` (loaded on every page after
`site.css`; every rule is scoped to `.pp-list`, `.pp-fac`, `table.plist` or the sidebar pieces it names).

| File | Job |
|---|---|
| `scripts/lib/page-facility.mjs` | Facility body + sidebar (`facilityPage(f, ctx)` returns `{ body, side }`); exports `SIZE_CHIP`, `estSeal()` |
| `scripts/lib/page-list.mjs` | State page list, state + animal list and special list blocks (see "State and list page layout") |
| `scripts/lib/nearby.mjs` | Nearest 3 active plants by FSIS coordinates (build time, 1-degree grid, within 150 mi), for the facility sidebar |
| `static/js/facility.js` | Share (share sheet, else copy link) and Save (`localStorage.ml_saved` = `[{k, n, c, u}]`, newest first, read by `/saved/`) |
| `static/js/list.js` | All / Slaughter / Processing only, pills (Use my location then Nearest first, Very small only, Custom-exempt, Halal / kosher exemption), "Showing N of M", distance column, Export CSV of the rows shown (made on the device), Print |
| `scripts/lib/page-facility.mjs` | Facility body + sidebar (`facilityPage(f, ctx)` returns `{ body, side }`) and the inactive page body (`inactiveFacilityPage`); exports `SIZE_CHIP` |
| `static/css/lay-facility.css` | Facility page CSS (prefix `fx-`), linked only on `/est/` pages through `page({ head })` (`facHead` in `build-site.mjs`) |
| `scripts/lib/page-list.mjs` | State + animal list body (`animalListPage`) |
| `scripts/lib/nearby.mjs` | `nearbyByGroup`: nearest 4 active plants that handle the facility's main animal (any plant when it has none), by FSIS coordinates (build time, 1-degree grid, within 150 mi), for the facility page "Other <animal> plants near <city>" cards. `nearbyMap` (any animal) is kept but unused |
| `static/js/facility.js` | Share (share sheet, else copy link) and Save (`localStorage.ml_saved` = `[{k, n, c, u}]`, newest first, read by `/saved/`; a `[data-save-label]` inside a save button reads Save / Saved). Loaded on active and inactive facility pages |
| `static/js/list.js` | All / Slaughter / Processing only, pills (Nearest first, Very small only, Custom-exempt, Religious exemption), "Showing N of M", distance column, Export CSV of the rows shown (made on the device) |

- **List page** (`/state/<state>/<animal>/`): one `<table class="plist">`, a real table from 900px and card rows on
  phones (the name link's `::after` covers the row). Rows stay in the HTML; filters only hide. "Processing only" means
  processes this animal and does not slaughter it. Pills appear only when they would change the list. Distance shows
  only after "Use my location" and a location; the location never leaves the device. Desktop sidebar: "<State> · by
  animal" (counts, current one `.on`) and "Special cases". The four number cards are this animal's numbers, not the state's.
  The notice keeps the hard-rule sentence "Call to check availability and prices". No Map button: the site has no map.
- **Facility page** (`/est/<primary>/`, v2 look 2026-12-23, owner mockups "Facility · wide-2" and "Facility · Barry's
  Barbeque-2"): the header badge is always a plain rounded-square tile with "EST." and the primary number (dark
  outline, no painting: the painting has its own card). **Never draw a round seal, "U.S. INSPECTED", "USDA" or any
  department wording there**: that imitates the USDA mark of inspection (hard rule); the owner's mockup showed one and
  it was left out on purpose. Painting card (`picCard`, `.fx-pic`, first image: eager, `fetchpriority="high"`, 480/960/
  1344 srcset, 2:1 on phones, 3:2 on desktop, `object-fit: cover`): the owner's painting of the plant's main animal
  (`mainGroup` in `build-site.mjs`: first slaughtered group, else first processed); no animal: the `port` scene for an
  import (I) primary, else `processing` (inactive pages too). It sits at the top of the left desktop column and right
  under the header on phones (`order`). Cards in `.fx` get a hairline `--sep` border and a light shadow (v2). Animal
  rows use a coloured dot per animal (`DOT` in `page-facility.mjs`, decorative) instead of painting thumbnails, as in
  the v2 mockup; "Slaughter · Processing" stays on one line. Nearby cards are 4 across from 900px. Then the name (h1), "City,
  State · County County" (desktop adds "Meat <mono>M1234</mono> · Poultry ..."), chips (size, Active, New, and on
  desktop the recall status and Custom-exempt). Desktop buttons: Call (accent filled, the phone number), Directions
  (Google Maps search of company + street, or company + city when the street is hidden), Save (labelled), Share.
  Phones: back link (crumb parent), share and save icons, number cards, tiles Call / Directions / Recalls / Report.
  Body: three column wrappers (`.fx-col`: Contact + Approved activities | Inspection details + Recalls | Animals +
  Help us keep it right) laid out as a 3-column grid from 900px (designed for the full-width top-nav layout up to
  about 1180px; buttons move to the right of the title when `.fx` is 1000px or wider); below that the wrappers are `display: contents` and the sections follow the phone mockup order with `order`. Then
  "Other <animal> plants near <city>" cards (`nearbyByGroup`, real straight-line miles, size, primary EST) and the
  "More <State> processors" links. Trail: States > State > <Animal> > company (animal step only with a main group;
  the BreadcrumbList follows). "FSIS district" and "FSIS circuit" show the directory's codes (`district`, `circuit`
  from build-data; FSIS publishes no names in these files, so the mockup's "Jackson, MS" / "Huntsville" are not
  shown). "Since <year>" is the earliest recall date in the loaded recall data. Help box: Report closed or not
  answering, Wrong number or details (`report_problem` reasons), I own this facility (link to `/about/contact/`, no
  event). Inactive pages (`inactiveFacilityPage`) use the same look: EST tile, "No longer active" chip, the callout,
  Inspection details (size, first inspected, inactive since, city, county), activities when it closed, recalls,
  Save and Share. The old `.pp-fac` / `.fac-*` / `.num-card` / `.acts` rules in `pages.css` are no longer used by any
  page (left for the frame/list helpers' merge; delete them afterwards). Measured 2026-12-23 on the real pixels (text
  transparent, 10th percentile under each text box, fixed bars hidden) on M669, M20434, M2793, M952, M45860 at 320,
  390, 1440: light 4.86 or better (the shared `.pg-back`), dark 5.90 or better; CLS 0; no overflow; phone targets 44px.
  v2 remeasured the same way (M2793, M669, M20434, inactive M48298 at 320, 390, 1440): light 4.89 or better, dark 6.14
  or better, CLS 0, no overflow.
- Header chips: "Recall notice lists this number" (number match), "Possibly related recall" (name match only), or
  "No recalls matched". Never a stronger word.

---

## State and list page layout (v2 2026-12-23, branch v2-state)

Owner mockups "State + beef list · wide" (desktop), "State · Alabama" and "Beef processors · Alabama-2" (phones).
Applies to the state page (`/state/<slug>/`), every state + animal list and the special lists (custom,
religious-exemption, halal-exemption, kosher-exemption, largest). Code: the state loop in `scripts/build-site.mjs`,
`scripts/lib/page-list.mjs` (`stHead`, `tileRow`, `listBlock`, `animalListPage`), `stateArt` / `animalArt` in
`scripts/lib/art.mjs`, `static/js/list.js`, and `static/css/lay-state.css`, linked only on these pages
(`page({ head: LAY_HEAD })`, its own `?v=` hash; `body.lay-st`). Designed for full width up to 1180px with no
sidebar: these pages pass no `side` (the tile row and the phone rows replace the old sidebar sections).

- **Structure:** `.pp-list` children are `.st-head`, `figure.st-art`, `nav.st-tiles`, `.state-grid.mob-only` (state
  page), `section.lst` and `.lst-aside` (`listBlock` returns the section and the aside as siblings). Below 1100px
  `.pp-list` is a flex column and `.lst`, `.lst-main`, `.lst-aside` are `display: contents`, so every piece is placed
  with `order`. From 1100px it is a grid: head and tiles across, the list left, the painting card (row 3) and the
  aside (row 4) in a 280px right column.
- **Title block** (`stHead`): no full-bleed hero any more. h1 and the summary left ("100 USDA-inspected meat and
  poultry facilities", plus ". Pick an animal, then call the plant." from 900px), four number cards right (from
  1100px; under the title below that). State page cards are the state's; list cards are that list's own (very small,
  slaughter, process only, custom-exempt) and are hidden on phones (`phoneCards: false`, the phone mockup shows the
  summary line only). Animal lists: h1 "Beef<span class=h1-tail> processors in Alabama</span>", the tail visually
  hidden on phones (the h1 still says the whole thing).
- **Painting card** (`.st-art`, rounded 14px, eager, high priority, width/height + `aspect-ratio`): the state
  painting on the state page and special lists (field painting where the state has none), the animal painting on
  animal lists. Phones 16:9 (state page: after the cards; lists: after the notice), 900 to 1099px a
  4:1 strip, 1100px+ 4:3 at the top of the right column. No "Open full map" link: the site has no map.
- **Tile row** (`nav.st-tiles`, 900px+): count and label per animal, then Custom-exempt, Religious exempt., Largest
  by volume; `auto-fit` so the row fills the width; the current list filled `--accent` / `--on-accent`. The 26px
  painting thumbnails were dropped from the tiles (the mockup's tiles are text only and they looked busy).
- **Phone state page rows** (`.state-grid`): animal rows keep the 48px painting thumbnails (12px radius), counts
  note, Special cases, "Recent changes in <State>" only when the state has real changes in the past 90 days (the
  whole section, desktop aside included, is left out otherwise), "All new & closed" inside it.
- **List block** (`listBlock`; the table and list-page head were redone by "List pages v3" below): optional `intro` (special lists), then heading "Beef · 28 plants" (hidden on phones
  for lists), segmented All / Slaughter / Processing only (only when both kinds exist), pills "Use my location"
  (becomes "Nearest first"), "Very small only", "Custom-exempt", "Halal / kosher exemption" (each only when it
  changes the list; 38px on desktop, 44px on phones). Table columns: Facility + EST (mono), City · County (plus the
  animals on lists that are not one animal's), Size chip, Work chips, Phone (`tel:`), and a Distance cell list.js
  adds only after a location. Phones: cards (name, EST right, City · County County, chips, distance under the EST
  after a location, CSS chevron). Rows carry `data-i`, `data-size`, `data-work`, `data-custom`, `data-rel`,
  `data-lat/lon`; the CSV is read from the cells.
- **Aside:** the yellow notice (keeps "Call to check availability and prices"; phones: above the list), "Export this
  list as CSV", "Print-friendly list" (print CSS prints only the rows shown, no tools, tiles, painting or aside),
  recent changes (state page, desktop, only real rows), "Nearby states" (4 closest within 600 mi, real counts).
- **Textures dropped:** the per-animal page textures (`body.tex-<slug>`) are no longer put on these pages: on the
  clean v2 background they read as noise behind the table. The `body.tex*` rules in pages.css and `ANIMAL_TEX` in
  art.mjs are now unused (left for the owner of those files to delete).
- **Left out:** the map, the mockup's example rows, phone numbers, "Distance from Fort Payne", "Twin Oaks" /
  "Piedmont" changes and its notes (placeholders).
- **Measured 2026-12-23** (headless Chrome, text made transparent, 10th percentile of the pixels under each text
  box, Alabama and Alabama beef, 390 and 1440, light and dark): light 4.86 or better (the shared back link), dark
  4.93 or better (the notice link on its fixed yellow). CLS 0 at 320, 390, 1000, 1440 (Alabama, Alabama beef, Texas,
  North Dakota custom); no horizontal overflow. Sizes raw / gzip: Alabama beef 37,796 / 6,981 -> 35,898 / 6,701;
  Alabama 97,214 / 14,136 -> 95,344 / 14,023; Texas 327,343 / 39,956 -> 324,852 / 38,526; lay-state.css 6,292 ->
  8,407 bytes (2,478 gzip).

## List pages v3 (2026-12-23, branch listv3, owner mockup "Beef processors · Alabama · wide")

Every state + animal list, the special lists (custom, religious-exemption, halal-exemption, kosher-exemption,
largest) and, since branch statev3, the state page itself (see "State page v3" at the end of this section). Code: `listHero`, `listTools`, `listBlock`, `animalListPage` in `scripts/lib/page-list.mjs`, `stateHero` and
`animalArt(slug, lazy)` in `scripts/lib/art.mjs`, `subPage` / `nearbyStates` in `build-site.mjs`, `static/js/list.js`,
`static/css/lay-state.css` (sections "v3 hero", "Size band rows", "Phone pill and Save button").
- **Hero (`section.lh`, before `.pp-list`):** the state painting full width (on state + animal lists the plant painting since 2026-12-23, see "Plant paintings") (`img.lh-img`, eager, high priority,
  width/height; the home field painting where the state has none, North Dakota and territories), a white card over
  its lower edge: a plain chip ("Alabama · 28 beef plants"; the mockup's round stamp is not drawn), the crumb trail
  (the body carries `class="crumbs"`, so `page()` writes no `.pg-nav`; the BreadcrumbList JSON-LD is unchanged),
  h1 "Beef processors in Alabama", the lede with real counts ("N USDA-inspected plants handle <noun> in <State>: X
  slaughter, the rest process only", reworded when none or all slaughter; process only = handles that animal
  without slaughtering it, as the Processing only filter), then the filters. Four number cards beside the card from
  1100px (2 x 2), 4 across at 900 to 1099px, hidden on phones. Special lists put their explanation in the lede
  (custom, largest); the religious pages keep the "Exemption, not certification" callout above the list.
- **Table:** one `tbody.bd` per FSIS size band when the list is in size order (every list but largest), headed by a
  `tr.band` row: size chip, "N plants" (list.js keeps it in step with the filters and hides an empty band; bands are
  hidden while sorted nearest first) and the FSIS definition as the site states it ("Fewer than 10 employees or
  under $2.5 million in yearly sales", "10 to 499 employees", "500 or more employees", "FSIS lists no size for these
  plants"). The mockup's "Most likely to take outside animals" band note was not used. Columns: Facility + EST,
  City · County, Work (size chip here on the largest list), Phone (`a.tel` pill, `tel:` link), Save. The Size column
  is gone (the band says it). Phones: stacked cards, the name link covers the card, the phone pill and Save (44px)
  sit above it on the last line.
- **Save:** list.js adds a `button.sv` per row (so no JS, no button; the empty cell keeps its size, no shift) that
  writes the same `localStorage.ml_saved` entries as the facility page (`{k, n, c: "City, ST", u}`; `data-st` on
  `.pp-list`), read by `/saved/`. Icons are CSS masks (`--ico-tel`, `--ico-bm`), so rows carry no SVG.
- **Aside:** the animal painting (lazy, 1100px+ only; none for rabbit and the special lists), the yellow notice
  (keeps "Call to check availability and prices"), Export this list as CSV (made on the device from the rows shown,
  size from the band), Print-friendly list (prints title, lede, count and the rows shown), "Nearby states · <list>"
  (the 5 closest states within 600 mi by the average location of their plants that have that list, with their own
  count and a link to their same list; largest links the state pages with all plants).
- **Left out:** "Open the map of these N plants" (the site has no map of a state's plants), the mockup's example
  rows, numbers and footer version (the footer stamp comes from the build).
- **Measured 2026-12-23** (headless Chrome): no overflow, no console errors or broken images, CLS 0 to 0.002 at
  320, 390, 1440, light and dark (Alabama beef, custom, religious, largest, Texas beef, Rhode Island goat, North
  Dakota bison, Alabama); text on real pixels 4.93:1 or better (the notice link on its yellow, dark), 5.32 light;
  targets 44px on phones (inline text links excepted). Sizes raw / gzip: Alabama beef 35,133 / 6,849 -> 35,297 /
  7,025; Texas beef 142,679 / 19,940 -> 137,028 / 20,039; California pork (largest list page) 196,606 / 25,326 ->
  186,971 / 25,327; Texas 324,088 / 40,037 -> 308,790 / 40,021.

- **State page v3 (2026-12-23, branch statev3):** `/state/<slug>/` uses the same `listHero`, `listTools`, tile row,
  `listBlock` and aside (no fork; `.pp-list` carries `pp-sub pp-state`). Chip "Alabama · 100 plants", trail States >
  Alabama, h1 "Meat and poultry plants in Alabama" (title tag, meta, canonical and ItemList unchanged), lede from
  `stateLede` (real counts: N slaughter, M process only, and "FSIS recorded no animal for the other K in the past 360
  days" when some plants have no animal recorded; 26 of 100 in Alabama, 236 of 527 in Texas). Number cards for the
  whole state: very small plants, slaughter plants (slaughter any animal), process only (process an animal and
  slaughter none, same as the Processing only filter), custom-exempt. The tile row starts with "All plants" on every
  state page and list (`tileRow({ all })`, links the state page; current with `aria-current="page"` on the state page).
  From 1100px the tiles are `minmax(86px, 1fr)` so 12 fit one row; states with 13 or 14 lists wrap to a second row.
  Aside: notice, Export CSV, Print, "Recent changes in <State>" (desktop, only real rows), "Nearby states · all
  plants" (5 closest within 600 mi, each state's total). Phones keep the animal rows, Special cases and Recent changes
  (`.state-grid`) between the hero and the list, so the hero card adds a line with the live count that links down to
  the list (`a.lh-jump`, `afterTools`; list.js updates every `.count-line`). Removed: the v2 `stHead` title block
  (and its `.st-head` CSS), the separate state painting card (`stateArt` is now unused; the painting is the hero),
  the old cards "slaughter livestock" / "slaughter poultry". Print hides the phone rows and the jump line.

## Imports page v3 (2026-12-23, branch importsv3)

`/imports/` (the only page `importsPages` makes) uses the list pages v3 blocks: `listHero` + `listBlock` from
`page-list.mjs`, `lay-state.css`, `list.js`; body `lay-st lay-imp`, `LAY_HEAD` and `list.js` passed by the build-site call.
- **Hero:** the port painting full width (`sceneHero('port')` in `art.mjs`, eager; an illustration, never captioned
  as a real port), the white card: chip "N import inspection facilities", crumbs Home > Import inspection (visible
  only; the page still has one crumb, so no BreadcrumbList, as before), h1 "Import inspection plants", a lede from
  real counts (facilities, states and territories, only an I number vs other EST numbers too, FSIS link), "Use my
  location". Cards: facilities, states and territories, hold only an I number, also hold other EST numbers.
- **List:** state jump pills (one scrolling row on phones), the table grouped by state (`tbody.bd-grp`, band row =
  state name + count, `id` = state slug so the old `/imports/#<state>` links from the home section still land),
  Facility + the I number(s), City · State, Work chips (size when FSIS lists one, Slaughter / Processing /
  Custom-exempt from the data, "Imported product" and "Export certification" from FSIS activities), phone pill, Save.
- **Aside:** notice "An I number covers the re-inspection of imported product..." (link to Processors by state), CSV
  (adds a State column; file `import-inspection-facilities.csv`), print, the count map ("Where they are", kept from
  the old page), Related (FSIS import procedures, Processors by state, Recalls, Methodology).
- **Shared code, additive only:** `listBlock` options `groupBy`, `stateCell`, `estOf`, `sizeChip`, `cityHead`,
  `notice`; `listTools` option `noSeg`; `asideHtml` `notice`; rows get `data-st` with `stateCell`; `list.js` reads a
  band chip only when there is one, a row's own `data-st` for Save, `data-csv` for the file name, a State CSV column
  when rows carry `.stn`. Every other page builds byte-identical.
- **Kept:** title, description, canonical, ItemList JSON-LD, the map, state pills, FSIS link, the "other EST
  numbers" note. **Removed:** the old section banner, `pg-head`, the separate notice above the map, the row lists
  (replaced by the table).
- **Measured 2026-12-23:** no overflow, no console errors or broken images, CLS 0 at 320, 390, 1440 light and dark;
  text on real pixels 4.93:1 or better (the notice link, dark), 5.47 light; phone targets 44px (inline lede link
  excepted).

## New plants, recall links, ZIP fix (2026-12-23, branch home-fixes)

- **New = grant date in the past 90 days** (`RECENT_SINCE` in `build-site.mjs`, 90 days before the data date). No
  weekly diff needed. Shown on `/changes/#new-grants` (183 on the 2026-12-23 data), the state pages' recent changes,
  the home "new grants" rows, and as a "New" chip on the facility page header (`isNew` in `page-facility.mjs`,
  `ctx.recentSince`), with "New: granted in the past 90 days" under the grant row.
- **`/changes/` says 90 days everywhere** (title, description, lede, headings). The weekly directory diffs use the same
  90-day window and their section (`#weekly`) is left out entirely while `history.json` has none in that window.
- **Recall links.** `build-data.mjs` name-matches a recall only when its notice prints an EST number we could not find
  in the directory; a notice with no EST number at all (`estNumbersInText` empty, 288 of 1,250 on 2026-12-23, e.g.
  PHA-12222026-01, the burrito alert) links to no plant, also for recalls reused from the cache. Name-only matches
  dropped from 65 to 11. Every name match reads "Possibly related (company name match)" (recall lists, facility chip
  and heading, home recent-recall rows). `check.mjs` fails the build if any recall without an EST number has a
  match or appears in any facility's recall list.
- **ZIP codes.** FSIS's CSV drops leading zeros ("7207" for Elizabeth, NJ 07207; "956" for Bayamon, PR 00956).
  `fixZip` pads 3 and 4 digit ZIPs back to 5 only in CT, MA, ME, NH, NJ, RI, VT, PR, VI (646 facilities). Two short
  ZIPs elsewhere are FSIS errors left as written: M47309 Jessup, MD "6877" and P3442 Bronx, NY "1457".
- **Spot check (2026-12-23)** of M46006, M5934, I3546, M8615 pages against `data/manual/mpi.csv` and
  `supplement.csv`: name, DBAs, phone, street, city, state, size, grant date, activities and species all match
  (activities in plain words, species grouped by animal; "N / A" size shows no size row). Only mismatch was the ZIP
  above. M46006 "AZ Grass Fed Beef" has its street hidden by the home-like rule (very small, no business word in the
  name: "beef" is not in `BUSINESS_RE`); that is policy, not a bug, but worth a look.

---

## Methodology page (design v2, 2026-12-23, owner mockup "Methodology · wide")

`/about/methodology/` body is `methodologyBody({ meta, cfg })` in `scripts/lib/page-method.mjs` (it needs the data date
and `meta.counts`); `templates/about/methodology.html` keeps only the front matter (title, description, `"dataset": true`).
CSS `static/css/lay-method.css` (prefix `mt-`, tokens only), linked only there (`METHOD_HEAD`, own `?v=` hash), `body.lay-mt`.
The Dataset JSON-LD (publisher Artivico Lab) stays in `build-site.mjs`; its description no longer says "weekly".

- **Layout:** full-bleed desk painting (eager, 800/1344 srcset), white card overlapping it (kicker, plain chip "Checked
  for new FSIS files every Tuesday", h1, lede, jump pills, "Data as of <date> · Independent site ... · Questions: contact
  page"); three source cards with the fields really read (tags), format (CSV/JSON) and links from `site.config.json`;
  five update steps; recall matching (two cases with the exact chip wording) beside Privacy for small farms; Limits
  beside Words we use. One column on phones; 2-up cards from 640px; full grid from 900px.
- **Every sentence is checked against the code**: change `build-data.mjs` (home-like rule, name-match rule, 2-decimal
  coordinates), `page-facility.mjs` ("Not shown", "Street address withheld..." note, Directions query) or the update
  flow, and change this page. Counts (hidden addresses, inactive, recalls, number/name matches) come from `meta.counts`.
- **Mockup claims changed or dropped:** no "rebuilt every week / every Tuesday night" (no cron; a Tuesday 9 AM reminder,
  the owner downloads in a browser, the site updates when files are committed); no FSIS update frequencies
  (Weekly/Monthly/Daily: not stated in the FSIS documentation we have, and FSIS pages answer 403 so they could not be
  checked); county, coordinates and size come from the Directory, not the Supplement; name matching runs only when a
  notice prints an EST number we can't find (not "when a notice lists no number"); chip wording is "Possibly related
  (company name match)" (no "recall"); the facility page says "Not shown" plus "Street address withheld: it may be a
  home or farm. Call before you drive out." and Directions searches company + town; "Gone inactive" became "No longer
  active" (FSIS inactive list; /changes/ shows the past 90 days); "FSIS says size does not correlate with volume" dropped
  (not verified); "no database" and "never edited by hand" kept (true: static files; `suppress.json` only hides or removes).
- **Measured 2026-12-23** (real pixels, text transparent, 10th percentile per text box, 390 and 1440): light 5.17 or
  better (`.sec-h`), dark 6.41 or better; CLS 0 and no overflow at 320, 390, 1440. Page 19,598 bytes (5,892 gzip),
  lay-method.css about 7 KB (1.9 KB gzip).

## About, saved, search and 404 pages (v3, 2026-12-23, branch aboutv3)

Code: `scripts/lib/page-about.mjs` (`aboutBody`, `savedBody`, `searchBody`, `notFoundBody`), `paintingImg(kind, name, cls)`
in `art.mjs`, CSS `static/css/lay-about.css` (prefix `ab-`, tokens only, linked as `ABOUT_HEAD` on these pages only).
- **Disclaimer, privacy, contact** (`body.lay-mt.lay-ab`, with `lay-method.css`): the methodology hero (full-bleed
  painting, white card with a "Look up > Page" crumb trail, plain chip, h1, lede), then cards. The copy lives in
  `templates/about/*.html`: front matter `title`, `description`, `art` (`scene:processing`, `scene:farm`,
  `section:help`), `chip`, `lede`; `<!--ico:name-->` in the body becomes an icon. The page crumbs stay one step, so no
  BreadcrumbList is added. Every legal and privacy sentence is the same as before (only split into cards with plain
  headings); the disclaimer still starts with "not affiliated ... It is created and managed by Artivico Lab." The
  contact page keeps the "Email us" button (`<a class="btn" href="mailto:hello@meatlookup.com?subject=MeatLookup" data-mail>`) and the address line,
  and the hide / remove / corrections guidance. Never click it in a test browser (it opens the owner's Mail app).
- **/saved/** (`body.lay-st.lay-ab`, with `lay-state.css`): list pages v3 hero (`.lh`, field painting, chip "Saved on
  this device only"), then a v3 `table.plist` (Facility + EST, City, Phone pill, Save toggle) drawn by
  `static/js/saved.js`, which is INLINED right after its markup (so rows or the empty card are in the first paint,
  CLS 0). The phone is not stored in `ml_saved`, so saved.js reads it from the plant's own page (`a.fx-acc` /
  `a.fx-btn-main` tel link, 4 at a time); an invisible "Loading phone" pill holds the space. Save toggles remove and
  re-add (the row stays until reload). Empty state links to `/state/` and `/`.
- **/search/** and **/404.html**: the same form and `data-est-search` code; a results box with `data-rows` gets v3
  rows from `renderRows` in `search-main.js` (Facility + EST, City, Active / No longer active chip; the index has no
  phone) and a tip card when nothing matches; other boxes (top bar, home) render as before. With `?q=` an inline line
  adds `.ab-busy`, which keeps room under the box so the "Not finding it? Try these" links never jump (CLS 0).
  404 is a small card (no painting) with the search box and the same links. Titles, meta, canonical, noindex unchanged.
- **Measured 2026-12-23** (headless Chrome, 320/390/1440, light and dark): no overflow, no console errors, no broken
  images, CLS 0 (0.002 to 0.005 on a no-match search), text on real pixels 4.97:1 or better light (search result
  title line), 6.14 dark.

## Plants by animal pages (2026-12-23, branch animalpages)

Owner bug: "i click on plants by animal and it takes me nowhere" (the home cards linked back to the home finder).
`scripts/lib/page-animal.mjs` (`animalPages({ facilities, GROUPS })`, hooked in `build-site.mjs` after the states hub),
CSS `static/css/lay-animal.css` (prefix `an-`, body `lay-an`, tokens only), sort buttons `static/js/animal.js`.

- **`/animal/<slug>/`** for the home section's group animals only (`ANIMAL_PAGES`: beef, pork, chicken, turkey, lamb,
  goat, duck, bison, rabbit; rabbit added 2026-12-23). Hero like `/recalls/`: the animal's banner
  painting (`<file>-480/960/1344.webp`, eager) with a white card: visible trail Home > Plants by animal > <Animal>
  (`.crumbs.an-crumbs`, so `page()` draws no second trail; BreadcrumbList from `crumbs`, no Home step), H1
  "<Animal> processors by state", lede and four number tiles. Definitions match the state + animal lists: active
  plants whose slaughter or processing groups include the animal (FSIS species, past 360 days); slaughter = slaughters
  it; processing only = the rest. Then a table of every state and territory with at least one such plant (exactly
  the set that has a `/state/<state>/<animal>/` page), A to Z, "Most plants" sorts by count (JS; without JS the buttons
  are hidden by a `<noscript>` style). Phones: stacked rows (name, "N slaughter · N processing only", count), whole
  row is the link (56px); a real table from 640px. Links to the home finder (`/?animal=<slug>#finder`), `/state/`
  and `/animal/`. ItemList JSON-LD of the state pages.
- **`/animal/`** hub: farm scene hero, the same nine cards as the home section, all linked (eggs and catfish removed
  2026-12-23). Three across below 1100px (3 x 3), one row of nine from 1100px.
- **No painting:** an animal without files gets a hero with the white card alone (`.an-hero.an-noimg`) and a plain
  4:3 blank box on its cards (`.card-blank`, `--field`), never a broken image; for rabbit the build prints
  "WARN rabbit painting missing" (see "Animal paintings").
- 2026-12-23 data: beef 3,073 plants, pork 3,050, chicken 2,109 (279 slaughter, 52 states and territories), lamb
  1,172, goat 703, turkey 518, bison 123, duck 99, rabbit 6 (all slaughter; Arkansas, Connecticut, Idaho, Illinois,
  Wisconsin). Measured on real pixels (text transparent, 10th percentile, fixed
  bars and the PricePrint tab hidden) at 320, 390, 1440: light 5.26 or better, dark 6.37 or better; CLS 0; no overflow.

## Link check (2026-12-23, branch linkcheck)

Owner: "we cant have pages going nowhere". `scripts/check-links.mjs [distDir] [--list-external] [--max N]` reads
every HTML file in `dist/` once (about 3 s for 15,800 pages) and fails (exit 1) on:

- an internal `href`, `src`, `srcset`, `form action`, our-site `meta content` or JSON-LD `url`/`item`, a sitemap
  `<loc>` or the robots `Sitemap:` line whose file is not in `dist/` (`/x/` = `dist/x/index.html`; `?query`
  ignored), and `/data|img|js|css|audio/...` path literals in `dist/js/*.js`;
- a `#fragment` with no `id` (or `name`) on the target page;
- a **dead end**: an `<a>` whose target is the page it is on. Fine only as a pure `#anchor` to an existing id, or
  as a "you are here" marker with `aria-current="page"` (current tab, tile, year chip). A `?query` to the same
  page always fails (that was the home "Plants by animal" bug: `/?animal=beef#finder` on `/`);
- `href=""`, `href="#"`, `javascript:`.

External links are only counted per domain (never fetched), `tel:`/`mailto:` counted. Output groups the same link
on many pages into one line. `page()` in `build-site.mjs` marks footer links and the logo that point at their own
page with `aria-current="page"` (`markHere`; `ds.css` shows the footer one as plain bold text). Never silence a
real dead end by adding `aria-current` in a body template: make the link go somewhere. Intentional exceptions go
in `scripts/check-links-allow.json` (`type`, `page`, `href`, optional `text` regexes and a required `reason`);
empty today. JS-built links and buttons are not seen by it; click-test those in a browser.
Browser click test 2026-12-23 (21 pages incl. every help page, 390 and 1440, 1,068 distinct controls clicked, mail
and Contact us controls skipped by owner rule): every control changed the URL, scroll or page, except the expected
ones (skip link, aria-current tabs/tiles/logo, an already-pressed "All" filter, the phone share sheet).

## Data files and outputs

| Path | Committed? | What |
|---|---|---|
| `data/manual/mpi.csv`, `supplement.csv`, `inactive.csv`, `recalls.json` (when present) | Yes | The real FSIS files the deploy is built from. Only real FSIS files go here. No `recalls.json` today. |
| `data/manual/README.md` | Yes | Weekly steps. |
| `data/state/last-week.json` | Yes (bot) | Counts and facility keys for the next week's checks and diff. |
| `data/state/history.json` | Yes (bot) | Weekly added/removed lists, last 400 days. |
| `data/state/pages.json` | Yes (bot) | Per-URL content hash and lastmod for the honest sitemap and IndexNow. |
| `data/state/recalls.json` | Yes (bot), not present yet | Recall cache, written only when a fresh recall file was parsed. |
| `data/state/sources.json` | Only if `fetch.mjs` ever succeeds | Last working CSV links. |
| `data/aliases.json` | Yes | Species column stems to plain English and animal groups, `groupPatterns` fallback, activity names, size notes. |
| `data/suppress.json` | Yes | `hideAddress`, `remove`, `notes`. Empty today. |
| `data/fixtures/` | Yes | 12 fake "(TEST)" facilities, `FIXTURE` marker. Never deployable. |
| `data/raw/` | No (gitignored) | `fetch.mjs` output or hand-placed FSIS CSVs for `build:local`. |
| `data/out/` | No (gitignored) | `facilities.json`, `inactive.json`, `recalls.json`, `est-index.json`, `changes.json`, `meta.json`, `changed-urls.json`. |
| `dist/` | No (gitignored) | The site. 15,643 files, 111 MB, 8,863 sitemap URLs on 2026-12-23. |

**Careful with local full builds:** `build:local` (or any full real build) rewrites the tracked `data/state/`
files. Do not commit them by hand; the bot owns them. Run `git checkout -- data/state` afterwards, or the next
`git pull --ff-only` in the updater can fail. To build exactly what the Action builds, use
`node scripts/build-data.mjs --raw data/manual && node scripts/check.mjs && node scripts/build-site.mjs`.

---

## Test data

`data/fixtures/` holds 12 made-up facilities, each named "... (TEST)". `npm run fixtures` builds from that folder
directly (never `data/raw/`), passes `check.mjs` only with `--allow-test`, adds a red "TEST DATA" banner, makes
every page noindex and disallows all in `robots.txt`. `check.mjs` fails any build with a "(TEST)" record or a
fixture marker; `build.yml` greps `dist/` for `(TEST)` and `TEST DATA` before deploying. `indexnow.mjs` skips
fixture builds and `build-site.mjs` saves no state for them. Never add more fake facilities, never point the
Action at fixtures.

---

## Config and secrets

- `site.config.json`: `siteName`, `siteUrl`, `fsis` URLs (directory
  page, recall API, recalls page, MPI search, MPI API), `userAgent` (honest, with contact), `maxFiles` (19000),
  `googleTagId` (`GTM-TJJ66G25` today; blank turns analytics off).
- GitHub secret `INDEXNOW_KEY` (optional): the only secret the workflows read. **Set it only with
  `gh secret set INDEXNOW_KEY -R MeatLookup/meatlookup` typed by the owner in his own terminal.** Never put it in
  the repo, a commit message, a file, a command an agent runs, or a chat log. Check whether it exists with
  `gh secret list -R MeatLookup/meatlookup` (gh is at `/opt/homebrew/bin/gh`). On 2026-12-23 the list was empty,
  so no IndexNow pings and no key file are produced yet.
- No other keys: deploy uses the workflow's own `GITHUB_TOKEN` and Pages OIDC.

---

## Hosting and DNS (as observed 2026-12-23)

- **GitHub Pages**, built by Actions (`build_type: workflow`), custom domain `meatlookup.com`. The blueprint's
  Cloudflare Pages + wrangler deploy was replaced (commit `cd911df`). `_headers` is still written but GitHub Pages
  ignores it; `maxFiles` stays as a size guard (GitHub Pages has no 20,000-file limit, but a 1 GB site limit).
- **DNS is at Cloudflare.** README says the records are "DNS only" (GitHub's four A records and `www` CNAME
  `meatlookup.github.io`), but on 2026-12-23 `meatlookup.com` and `www.meatlookup.com` resolved to Cloudflare proxy
  IPs `172.67.132.57` and `104.21.4.155`, and responses carry `server: cloudflare` plus GitHub's
  `x-github-request-id`. So the records are proxied (orange cloud) today. `http://meatlookup.com/` answers 301 to https.
  The GitHub Pages API reports `https_enforced: false`.
- Do not change DNS or Pages settings from an agent session; note it in `TODO.md` for the owner.

---

## Run, test and preview locally

```sh
npm test                 # EST rules
npm run fixtures         # fake data only, safe local preview (never deployable)
npm run trial:local      # Georgia only from data/raw/, prints counts
npm run build:local      # all states from data/raw/ (then: git checkout -- data/state)
npm run serve            # http://localhost:8788/
```

- **One preview server only.** `serve.mjs` listens on port **8788** (argument overrides it). Before starting one,
  check `lsof -iTCP:8788 -sTCP:LISTEN`; on 2026-12-23 one was already running. Restart that one rather than
  opening a second port. It sends `no-store`, so a refresh shows the latest `dist/`.
- Show sample records: `node -e "console.log(JSON.stringify(require('./data/out/facilities.json').slice(0,5),null,2))"`.
- Node 22 or later (`engines`).

---

## Checks before pushing

Run all of these on a real build (not fixtures) and read the output:

1. `npm test`
2. A real build: `npm run build:local` (or the `--raw data/manual` command above), which includes `check.mjs`.
   Read the build-data counts and the check warnings.
3. `node scripts/check.mjs` again if you changed data files by hand.
4. No test data: `grep -rlF "(TEST)" dist/ ; grep -rlF "TEST DATA" dist/` must print nothing.
5. `npm run check:links` (also the last step of `build:local`, and run by `build.yml` before deploy): no broken
   link, missing #fragment id, empty/`#`/`javascript:` href, or link back to its own page (see "Link check").
6. Dash grep on visitor output: `grep -rlE "$(printf '\342\200\224|\342\200\223')" dist/ | head`
   (em dash U+2014, en dash U+2013 as UTF-8 bytes; works in zsh and macOS bash 3.2) must print nothing for
   anything we wrote.
   Our own copy is clean since the 2026-12-23 redesign; the only hits left are FSIS's own data ("Kailua (en dash)
   Kona" in a Hawaii address: 5 pages plus `est-index.json`), shown as FSIS wrote it (TODO.md).
7. `git checkout -- data/state` after a local full build, then `git status` and `git diff --cached` before
   committing: commit only your own files, never `.DS_Store`, never `dist/` or `data/out/`.
8. Commits that do not touch `data/manual/` do not deploy anything; the site updates on the next data push or a
   manual `workflow_dispatch` (`gh workflow run build -R MeatLookup/meatlookup`). The owner's commits add
   `[skip ci]` to such messages.

---

## Style rules (owner's rules across his sites)

- **No em or en dashes in visitor copy** (pages, titles, descriptions, JSON-LD, templates, JS strings). Use a
  comma, period, colon or parentheses; a plain hyphen for ranges ("1-5"). Empty cells say "Not listed".
- **No emojis** in code, copy or commits. Icons are inline SVG from `scripts/lib/icons.mjs`.
- **Plain, craigslist-simple UI.** No decoration for its own sake. Everything that matters is plain HTML text; JS
  only adds search, near-me, filters and the report buttons. Keep rows in the HTML (filters hide, never remove).
- **Short files, one job per file** where practical. `build-data.mjs` (516 lines) and `build-site.mjs` (600
  lines) are the exceptions today; split them rather than grow them.
- **Contact email**: `hello@meatlookup.com`, as `mailto:` links (see "Contact address" above).
- Plain, honest wording; speak to the reader; no health claims.

---

## Design system (redesign 2026-12-23, owner mockups "Home", "State · Alabama", "Beef processors · Alabama", "Facility · Barry's Barbeque", plus desktop versions)

iOS Settings look: light grey page, white rounded grouped lists with hairline separators and chevrons, small
uppercase grey section headers, big bold page titles, a rust accent. Phones get a bottom tab bar; desktop (900px
and wider) gets a sticky top bar instead (v2 frame, see "Site frame v2" below; the left sidebar is gone). Plain HTML first: every list is links in the page, JS only adds search,
filters, near-me, the finder labels and the Saved list.

**Files.** `static/css/ds.css` = tokens and shared components (the contract; never page rules). `static/css/site.css`
= page rules and the older parts (tables, recall list, callouts, help prose). Both are loaded by `layout.html` and
hashed together into `cssVersion`. `scripts/lib/icons.mjs` = `icon(name)` (inline SVG, `aria-hidden`, stroke
`currentColor`: search, map, alert, bookmark, plus, flask, back, info, help, tag, letter, pin, book, check) and
`chev()` (row chevron). Never use emojis for icons.

**Tokens (`:root` in ds.css).** `--bg` #f2f2f7, `--card` #fff, `--sep` #d1d1d6 (hairlines), `--text` #1c1c1e,
`--text2` #636366 (secondary text), `--text3` #aeaeb2 (chevrons and dots only, never text), `--accent` #b5452b
(links, back buttons, active tab, primary button; `--accent-press` #93361f hover), `--accent-soft` #f6e3dd,
`--notice-bg` #fdf3d7 / `--notice-fg` #463810, `--side-bg` #e9e9ee, `--radius` 12px, `--mono` for EST numbers.
Chips (bg/fg): Very small butter `--chip-vsmall-*` #fcefc7/#6b5000, Slaughter pink `--chip-slaughter-*`
#fbe0da/#8f2f1c, Processing grey `--chip-processing-*` #ebebf0/#48484d, Custom-exempt green `--chip-exempt-*`
#dcf1e1/#1d6332, Small blue `--chip-small-*` #dde8fa/#21508a, Large purple `--chip-large-*` #ebe1f8/#5a378c.

**Paper background (owner 2026-12-23, supersedes the grey values above).** `--bg` #f6f1e7, `--card` #fffdf8,
`--sep` #e2d9ca, `--side-bg` #eee7da, `--accent` #aa4027 (was #b5452b; darkened so links pass on the grain),
`--label` #72624c (`.sec-h`; the owner's #7a6a55 measured 4.35 on the grain), cards get `--shadow` (1px ring +
soft drop). Washes (green top left, peach bottom right) on `html::before`, SVG-noise grain on `html::after`
(`--grain-o` .06, dark .08), both fixed at z-index 0 with `main.wrap` at z-index 1; the animal textures
(`body.tex::before`, z -1) stay under both. Dark mode (`prefers-color-scheme: dark`, first added here): `--bg`
#1c1915, `--card` #26221d, `--text2` #bcb09e, `--label` #b3a48f, `--accent` #f0977b with `--on-accent` #1c1915
(dark text on accent buttons); the home `.hero`, `.notice` and `.callout` keep light tokens. Hard-coded greys
became tokens (`--field`, `--hover`, `--press`, `--side-hover`, `--tab-bg`, `--tab-fg`, `--ph`). Measured on the
rendered pixels (text transparent, worst pixel of each text box, home, /state/alabama/, /state/alabama/beef/, 390
and 1440): light 4.59 or better (back link on the beef texture), `.sec-h` 4.64, `--text2` 4.71, chips 6.14,
notice 10.35; dark 4.79 or better (accent on the beef texture), `.sec-h` 5.50, `--text2` 4.83. Re-measure after
changing a colour or the grain: the noise darkens single pixels, flat-colour math overstates contrast here.

**Contrast (WCAG ratio, computed from these hex values, 2026-12-23).** Accent on white 5.45, on `--bg` 4.89, on
`--side-bg` 4.51; white on accent 5.45; `--text2` on white 5.99, on `--bg` 5.37, on `--side-bg` 4.95, on the
sidebar hover #e0e0e6 4.55; tab bar idle #5e5e63 (was #6c6c70, darkened 2026-12-23 for the thank-you watermark); placeholder #58585d on the grey field 5.53; chips 6.14
(exempt) to 7.65 (processing); notice text 10.35, notice link 4.93; soft button 6.08; white letters on the animal
squares 5.81 (pork) to 8.68 (bison). Recheck with a script after changing any colour; keep everything 4.5 or more.
Tap targets: rows, pills, segments, tabs, back links and footer links are 44px or taller.

**Components (class names are shared by every template).**
- `.pg-nav` page header row: `.crumbs` (desktop trail) + `.pg-back` (phone back link to the parent crumb) +
  optional `.pg-act` (right link, `page({ action: {name, url} })`). `page()` draws it from `crumbs`; a body that
  contains `class="pg-nav"` or `class="crumbs"` draws its own and the layout skips it (the facility page passes
  `crumbTrail(facilityCrumbs(f))` so both match). Trail rules (owner, 2026-12-23): it is the first line of the
  main column (the home page has no trail and carries the "Independent site" line in its hero; the footer carries it elsewhere);
  no "Home" step, it starts at the section ("States > Alabama > Beef", "Recalls > 2024"); a facility ends in the
  plant name, never the EST number or an animal; a one-step trail (Recalls, Help, States) shows no trail and no
  BreadcrumbList, phones still get "< Home". 13px, `--text2` current item, accent links, `--text3` chevron; 44px
  targets only on phones (the trail is desktop only). Title block `.pg-head` with
  `h1` and `.pg-sub`.
- `.sec-h` uppercase section header (use an `h2`), `.group-foot` small grey text under a group.
- `.group` white rounded list; `.row` (an `a` or `button`) with `.row-ico` (30px coloured square) or `.dot`
  (`.dot-red|orange|green|grey`), `.row-main` > `.row-title` + `.row-sub`, `.row-val` (grey right value),
  `.row-chev`. `.row-sep` adds a hairline to a row that is not a direct sibling. `.group-pad` for a padded block.
  Build rows in `build-site.mjs` with `rowHtml({ url, title, sub, val, ico, dot, external, cls })`.
- `.chip` + `.chip-vsmall|slaughter|processing|exempt|small|large` tag chips; `.chips-row` wraps them.
- `.seg` segmented control (buttons with `aria-pressed`, or labels wrapping radios), `.pill` filter pill
  (`aria-pressed="true"` = dark), `.pills` sideways-scrolling row. Table filter buttons in `facilityTable` are
  `.pill`s (`.chip` is the tag look, not a button).
- `.notice` yellow info box (an `.ico` then `<p>`), `.tiles` / `.tile` stat tiles (4 across, 2 under 360px).
- `.btn` (accent), `.btn.secondary`, `.btn.soft`; `.sfield` search field.
- `.tabbar` (phones, `navHtml()` in `build-site.mjs`): Look up `/`, Processors `/state/` (also facility, changes and
  cell-cultured pages), Recalls `/recalls/`, Saved `/saved/`, then the theme song's Song tab (a button, see Theme song).
- `.topbar` (desktop, `navHtml()` / `layout.html`): see "Site frame v2". `page({ side })` and `sideSec()` still exist
  (callers pass them) but `layout.html` no longer draws them.
- `.mob-only` / `.desk-only` (site.css) show a block only under / from 900px.
- Footer and theme song: see "Site frame v2".
- The top line of every page is `.disclaimer` "Independent site. Not affiliated with USDA or FSIS."

**Pages drawn by this system.** Home (`/`): body, sidebar and JSON-LD in `scripts/lib/page-home.mjs` (one call
site in `build-site.mjs`, which passes the shared helpers). Sections: search, label card with help rows, finder
(animal `.seg`: Beef, Pork, Lamb, Goat, Chicken shown; the other groups are hidden radios that appear when
`/?animal=<slug>#finder` preselects them, `search-main.js`), national stat tiles, the 6 latest recalls plus this
year's counts by class and open count, the 5 newest grants of inspection and 3 newest inactive plants (90 days
before the data date), every animal with national counts (links to the finder), special cases (custom-exempt,
religious exemptions with "exemption, not certification", cell-cultured), "How to read the label" (EST letters),
all states (top 6 plus All on phones, a 4-column grid on desktop), a visible FAQ whose text is also the FAQPage
JSON-LD (keep them identical), and Browse rows on phones. Desktop sidebar: Top states and About. State (`/state/<slug>/`): back "States", "Change" to `/state/`, tiles, animals with coloured letter
squares (`ANIMAL_COLORS`), special cases (custom, religious, halal, kosher, largest), recent changes in the state
(new grants and plants gone inactive in the 90 days before the data date, `RECENT_SINCE`), then every facility in
the `listBlock` table (see "State and list page layout"). States index (`/state/`): see "States hub" below. `/changes/` lists new grants of inspection
(`#new-grants`) and plants gone inactive (`#inactive`) in those 90 days, then the weekly diffs. `/saved/` (noindex,
not in the sitemap) is filled by `static/js/saved.js` from `localStorage.ml_saved` = `[{k, n, c, u}]` newest first,
written by the facility page bookmark; it stays on the device.

**Left out on purpose (no real data or not allowed):** "Scan a label" (nothing reads a label), the microphone in the
search field, "Or use your location" on the home finder (near-me works on list pages only; the 2026-12-23 layout
mockups ask for both again, still left out), the round "U.S.
INSPECTED ... USDA" seal (imitates the mark of inspection; never draw it), example rows and counts from the mockups.
Animal rows use the owner's paintings as thumbnails (see "Animal paintings"); an animal without one keeps its letter square.

---

### Site frame v2 (2026-12-23, owner mockups "Home · wide", "Facility · wide", "State + beef list · wide"; branch v2-frame)
- **No sidebar.** Desktop (900px and up) has a sticky top bar (`.topbar`, drawn by `navHtml()` in `build-site.mjs`,
  placed by `{{{topbar}}}` in `templates/layout.html`): logo "MeatLookup" (`.tb-brand`, `.side-logo` square), section
  links `TOP_NAV` (Look up `/`, Processors by state `/state/` (also `/est/`), Recalls, New & closed, Cell-cultured,
  Methodology `/about/methodology/`; `sectionOf()` marks the current one `aria-current`, a grey `--field` pill), and on
  the right: `.tb-find`, a "Look up another number" field (same `/search/` GET form with `data-est-search` as the home
  lookup, results in the `#tb-results` dropdown, shown only while the field has focus or the pointer; not drawn on `/`
  and `/search/`, which open with their own big search box), the song button `.tb-song` and the build watermark
  `.tb-ver`. One row from 1260px (content 1180px; the row fills it with 0px to spare in Chrome on macOS, so `.tb-nav`
  scrolls sideways rather than clip if a wider system font overfills it); from 900 to 1259 the links take a second
  row under the logo (bar 105px). `html { scroll-padding-top }` keeps anchors clear of it. `--side-w` is now 0 from
  900px (page CSS still uses it in full-bleed `calc()`s); `--frame-w` 1244px (1180 content + 2 x 32 padding) is the
  `.wrap`, top bar and footer width. Saved has no top bar link: it is in the footer on desktop and a tab on phones.
- **What the old sidebar held** (checked in the built pages, all still reachable): home "On this page" anchors (the
  sections themselves), "Top states" (in the home state list), About links (footer); state "by animal" and "Special
  cases" (custom-exempt, religious exemptions, largest) are in every state and list page body; facility "Search
  again" is the top bar field. Nothing was lost. `pages.css` still has the dead `.side-search`/`.side-results`
  rules and `art.mjs`/`page-list.mjs` still say `sizes="(min-width: 900px) calc(100vw - 248px)"` (slightly small
  now, harmless; the page owners can drop the 248px).
- **Phones** keep the bottom tab bar (Look up, Processors, Recalls, Saved, Song), now on white, and the small
  version mark at the top centre.
- **Page background**: very light grey `--bg` #f7f7f5, white `--card`, `--sep` #e5e5ea, a 1px `--line` ring as the
  card edge (`--shadow` has only a faint drop), `--label` #66666b, `--field` #f0f0f3. The paper washes and grain
  stay but faint (washes .035/.04, `--grain-o` .022). Dark mode tokens unchanged (plus `--top-bg`).
- **Footer** (`.site-footer`): the owner's sunset stays as a light decorative band (`.footer-band`, 96px phones,
  150px desktop, fixed height, lazy, `alt=""`, fades up into `--bg`, no text on it), then one plain white strip: the
  `<!--stamp-->` "USDA data updated <date> · Source: USDA FSIS public data · Call a facility to check availability
  and prices. · Independent site, not affiliated with USDA or FSIS." on the left, links on the right (Saved (desktop
  only), Help, Methodology, Disclaimer, Privacy, Contact us; phones add New & closed and Cell-cultured, which are not
  in the tab bar; separators are absolute `::before` dots on desktop only), then the analytics fine print. On phones
  the white runs under the tab bar (its bottom padding, not `body`'s). Hidden band in print.
- **Theme song**: phones keep the Song tab; desktop gets `.tb-song`, a 44px round accent button inside a 3px progress
  ring (`conic-gradient` on `--p`, which `song.js` sets on every `.song-btn` on timeupdate), name in `aria-label` and
  `title` (no room for a visible label). Same one `<audio>`, no autoplay, pause on pagehide/hidden.
- **Painted banners** (`.ph`, pages.css): `site.css` lines their title up with the 1180 column and drops the grey
  strip above a banner that opens the page.
- **Measured** (real pixels, text transparent vs shown, worst box; 1440, 1024, 390; light / dark): nav links 14.6 /
  11.6, search placeholder 5.02 / 5.55, crumbs 4.66 (beef texture) / 6.58, footer text 5.81 / 7.32, footer links
  5.89 / 6.98, tab bar idle 5.23 / 6.94. CLS under 0.01 and no overflow at 320, 390, 1024, 1440 on /, /state/alabama/,
  /state/alabama/beef/, /est/m20434/, /recalls/, /changes/, /help/, /saved/, /search/, /imports/.

- **Visitor trail** (owner 2026-12-23: "the breadcrumb shows Help, not how we navigated"): `static/js/trail.js` (about
  1.7 KB, deferred, one `<script>` line in `layout.html`, in the `jsVersion` hash list) keeps the pages opened in this
  tab in `sessionStorage.ml-trail` (`[{u: path, n: short name}]`, last 6). Name: the `.pg-nav` `data-tn` (the last
  crumb name, written by `page()`), else the `.crumbs [aria-current]` text, else the `h1`, "Home" for `/`. A page
  already in the trail cuts the trail after it (back, crumb tap, reload, hash or query change: never a duplicate); a
  `navigate` with no same-origin referrer, or a new tab (`history.length` 1), starts a new trail; a referrer that is
  in the trail cuts after it and appends. With 2+ entries every `a.pg-back` gets the previous page's name and href
  (and uses `history.back()` when the referrer is that page, so scroll comes back), and every `nav.crumbs ol` is
  redrawn as the trail ("Home > Alabama > Beef > plant", last item `aria-current="page"`; more than 5 shows the
  first, "...", the last 3; class `.trail` keeps it on one line and clips names at 28ch). Re-runs on a bfcache
  `pageshow`. The static HTML and the BreadcrumbList JSON-LD are unchanged (search engines, no JS, direct landings);
  pages without a crumb trail get none. Measured 2026-12-23 (headless Chrome, 320, 390, 1440): no overflow, CLS the
  same with and without the script, no console errors.

- **Go to top / bottom** (owner 2026-12-23): `static/js/scrollbtn.js` (1,012 bytes, deferred, one `<script>` line in
  `layout.html`, in the `jsVersion` hash list) adds `.sbw` with two 44px round `<button class="sb">`s (aria-label "Go
  to top" / "Go to bottom", inline SVG arrows, `--card` with `--sep` border and `--shadow`, `--accent` arrow). Top shows
  after 0.9 screen of scroll, bottom while more than 0.9 screen is left (rAF-throttled passive scroll listener), so
  short pages show neither. Fade only (opacity + visibility, transition only with no-preference; smooth scroll too).
  Top focuses `#main`, bottom the footer (`tabindex=-1`, `preventScroll`, no outline). Phones: 12px above the tab bar
  and safe area; from 900px 24px from the bottom, right edge in the margin outside `--frame-w` when there is one.
  `.no-print`. CSS is the "Go to top / bottom" block in ds.css. Measured 2026-12-23 (/, /state/alabama/beef/,
  /state/texas/, /est/m20434/, /recalls/ at 320, 390, 1440, light and dark): no overflow, CLS unchanged, never over the
  tab bar, arrow on its card 6.05:1 light / 7.09:1 dark on the real pixels.

- **PricePrint pull tab** (owner 2026-12-23: "add a left pull for priceprint"; PricePrint is the owner's sister site, also by Artivico Lab): `static/js/pptab.js` (about 2.2 KB, deferred, one `<script>` line in `layout.html`, in the `jsVersion` hash list) adds `.ppt.no-print` on the LEFT edge, vertically centred (the Go to top/bottom buttons are on the right): a 30px (32px from 900px) `--accent` tab with the rotated label "PricePrint" in `--on-accent` (44px hit area via `::after`), and a 272px drawer (`--card`, PricePrint icon `static/img/priceprint-48.webp` (2.2 KB, from ~/PricePrint/android-icon-96x96.png), our own one-line description, "Open PricePrint" `.btn` to `https://priceprint.artivicolab.com/?utm_source=meatlookup&utm_medium=referral&utm_campaign=side_tab` in a new tab, "From Artivico Lab", a 44px Close). Opens on mouse hover (closes on leave unless clicked), tap, or keyboard focus (`:focus-visible` only); Escape, outside tap and Close tuck it (focus back on the tab without reopening). No automatic peek. Closed drawer is `visibility: hidden` (not focusable); slide only with no-preference motion. CSS: "PricePrint pull tab" block at the end of ds.css. Measured 2026-12-23 (/, /state/alabama/beef/ at 320, 390, 1440, light and dark, real pixels): label 6.05:1 light / 7.85:1 dark, drawer secondary text 5.99 / 7.41, button 6.05 / 7.85; no overflow, CLS 0 from it, clear of the top bar and the phone tab bar.

### Build watermark (owner request 2026-12-23: "see at a glance which build is live")
- `BUILD` in `scripts/build-site.mjs` is computed once per build: `v` + `git rev-list --count HEAD` (rises with every commit; `.github/workflows/build.yml` checks out with `fetch-depth: 0`, keep it, a shallow clone would give 1), else the short hash, else `dev`; the date is the build day (UTC). `navHtml()` draws `.tb-ver` inside the desktop top bar and returns `phoneVer` (placed just before `<main>`).
- Markup: the big `.ver-num` and the `.ver-date` line are `aria-hidden`; an `.sr-only` says "Version 55, built December 23, 2026". Each mark's content is wrapped in `<!--stamp-->` (inside its div) so it never changes a page's sitemap `lastmod` hash.
- Look (`ds.css`, "Build watermark" block): Georgia italic bold with a terracotta, plum, slate gradient text fill (stops mixed 28% toward `--text`; dark mode uses lighter stops mixed 55% and a 30% halo) and a faint watercolour halo. Desktop: 40px number over an 11px "Built <date>" line at the right end of the top bar (v2 frame). Phones: 14px, top centre of the page (absolute, never pushes content, clear of the back link, `.pg-act` and facility buttons); on the home page 22px in the slim top bar, left of the info button.
- Measured 2026-12-23 on the real pixels (text hidden vs shown, 75th percentile of text pixels, worst third of the gradient): big number 5.56:1 desktop, 6.57:1 phones; date line 4.71:1. CLS 0, no overflow and no text under the phone mark at 320, 390 and 1440 on /, /recalls/, /state/alabama/, /est/g1016/, /changes/, /saved/, /search/, /cell-cultured/, /help/, /about/methodology/. The site has no dark theme yet, so dark-scheme results equal light; recheck if one is added.
- v2 frame (2026-12-23), same method: top bar number 6.52:1 light / 8.66:1 dark (was 3.27 dark before the lighter dark stops), date line 8.04 / 8.41; phone mark 6.64 / 8.61.

### Thank-you watermark (owner request 2026-12-23: "thank you on the sticky footer like a watermark", "on small devices")
- Phones only: `.tabbar::before` in `ds.css` ("Thank-you watermark" block, right after the tab bar rules) draws "Thank you, farmers" in the build watermark's family (Georgia italic bold, terracotta, plum, slate gradient; lighter stops in dark mode) at `clamp(28px, 10vw, 46px)`, centred behind the tabs (tabs are `position: relative; z-index: 1`), opacity .1 light / .08 dark. No template change: CSS text with empty alt (`content: "..." / ""`), so screen readers skip it; `pointer-events: none`; the tab bar is hidden from 900px and in print, so the watermark is too. No desktop watermark (owner: small devices only).
- To make room for it the light `--tab-fg` went from #6c6c70 to #5e5e63. Measured 2026-12-23 on the real pixels (tab text and icons made transparent, worst pixel under every tab box, the bar over real page content): light 4.90:1 or better (was 4.80 with no watermark and the old grey), dark 5.61:1 or better, at 320 and 390 on /, /state/alabama/beef/, /est/m20434/. CLS 0 and no overflow there and at 1440 and 1920. At .06 opacity with the old grey it measured 4.44, so do not raise the opacity or lighten `--tab-fg` without remeasuring.

## Companies leaderboard, /company/ pages and Small vs big (2026-12-23, plan parts 6 and 6c)

- `scripts/lib/companies.mjs`: `groupCompanies(facilities)` counts active plants by the company name on the USDA grant.
  `normalizeCompany()` drops case, punctuation and legal suffixes (Inc., LLC, Co., Corp., Company, Ltd., LP); then
  `data/company-aliases.json` joins hand-checked variants that carry the company's own name (Tyson Foods + Tyson
  Fresh Meats, Koch Foods of X, Lineage Logistics PFS). **Never add parent ownership** (Pilgrim's Pride, Swift,
  Hillshire, AdvancePierre, Keystone stay under their own names) and never merge a different business that shares a
  word (Tyson Bros., Koch's Turkey Farm, Sugar Creek Meat Processing, Allen Harim). `makers` = plants FSIS lists for
  slaughter or processing (activities or 360-day supplement fields), shown because cold storage companies (Lineage,
  Americold) top the list with warehouse grants. New spellings that normalize the same need no alias entry.
- `scripts/lib/home/leaderboard.mjs` `leaderboardSection(d)` (`#leaderboard`): top 20, a bar each, label "By company
  name on USDA grants", footnote on ties at the cut and on ownership. CSS `static/css/home-leaderboard.css`.
- `scripts/lib/page-company.mjs` `companyPages(d)`: `/company/` index plus `/company/<slug>/` for names with
  `COMPANY_PAGE_MIN` (3) or more active plants (180 pages on 2026-12-23; 2+ would have been 519 thin pages). Plants by
  state, the exact grant spellings, the not-parent-ownership notice, ItemList JSON-LD, crumbs Companies > name.
  One call line in `build-site.mjs`; sitemap through `page()`.
- **Company pages v3 (2026-12-23, branch companyv3):** `/company/<slug>/` uses the list pages v3 blocks
  (`listHero`, `listTools`, `listBlock` from `page-list.mjs`; body `lay-st lay-co`, `lay-state.css`, `list.js`).
  Hero: the "mixed" plant painting (`plantHero('mixed')` in `art.mjs`, since 2026-12-23; was `sceneHero('processing')`;
  a generic illustration, never shown as that company's plant, see "Plant paintings"), chip "N plants under USDA inspection", crumbs Companies > name, h1 the company name,
  lede from real counts (plants, states, slaughter / process without slaughtering / other work, animals on file),
  the filters, four cards (states, slaughter, process only, large). Table grouped by state, most plants first
  (the same `listBlock` options as /imports/: `groupBy` with `noteHtml` for the link "All N USDA plants in
  <State>", `stateCell`, `cityHead`, `sizeChip`); rows show City · State, size as a chip in Work. Grouped by state
  rather than size band because a company's plants span states and a band per state would make tiny groups.
  `list.js` (shared with /imports/): size falls back to the row chip, Save uses the row's `data-st`, the CSV adds a
  State column when rows carry `.stn` and takes its name from `data-csv` (`<slug>-usda-plants.csv`). Aside: the booking notice, CSV, print, "How companies are grouped" (the
  not-parent-ownership note), "Names on the USDA grants", links to the leaderboard and all companies. Title, meta,
  canonical and ItemList JSON-LD unchanged; the `/company/` index is unchanged. Sizes raw / gzip: Lineage Logistics
  (biggest, 125 plants) 86,400 / 8,743 -> 96,610 / 13,901; Crider (3 plants) 11,534 / 3,198 -> 15,092 / 4,402.
  Measured headless Chrome at 320, 390, 1440 light and dark (Lineage, Crider, Abbyland Foods, National Beef): no
  overflow, no console errors or broken images, CLS 0 to 0.003, text 5.11:1 or better on real pixels.
- `scripts/lib/home/sizes.mjs` `sizesSection(d)` (`#sizes`): active plants by the directory `size` field, Very small,
  Small, Large and "Size not listed" (FSIS "N / A" or blank), one stacked bar, FSIS's definitions quoted from
  `docs/Data-Documentation-MPI-Directory-Documentation.pdf` (size field), link to `#finder`. CSS `static/css/home-sizes.css`.

## Home maps, lab-grown box and /imports/ (plan v3 sections 2, 6b, 6d; added 2026-12-23)

| File | Job |
|---|---|
| `scripts/lib/usmap.mjs` | `usMap({ label, cls, tile(code) })`: one inline-SVG tile map (equal squares, the owner's EBTNearby `TILE_MAP` layout plus PR, MP, AS). A tile with `href` is an `<a>` with `aria-label` and `<title>`; `fill2` colours the lower-right half (a tie). Callers always print the meaning as text too (legend, lists): colour is never the only cue. |
| `scripts/lib/home/maputil.mjs` | `mapData(d)` (uses `d.facilities`, `d.GROUPS`, `d.meta` from page-home's ctx, else reads `data/out`), `row()`, `num`, `plural`, `fmtLong`, `hasI`. |
| `scripts/lib/home/meatmap.mjs` | `meatmapSection(d)`: plants per state per animal (`animals.slaughter` + `animals.processing`, one count per plant per animal), each state coloured by its top animal, ties split, fact rows "Most <animal> plants: <State>" for animals with 50+ plants nationwide, and a closed details list of every state's top animal. Labelled "Number of USDA plants, not pounds of meat". Map, legend, side panel and panel data are in `meatmap-parts.mjs` (redesign 2026-12-23, see below). |
| `scripts/lib/home/labgrown.mjs` | `labgrownSection(d)` and `cellExplainerHtml()` (home only since the 2026-12-23 v2 `/cell-cultured/` page): neutral explainer checked on FDA's "Human Food Made with Cultured Animal Cells" page, plus the one line "Some states restrict the sale of lab-grown meat. Check your state's laws." Never name states. |
| `scripts/lib/home/imports.mjs` | `importsSection(d)` and `importsPages(d)` (`/imports/`, one call in build-site, v3 list design, see "Imports page v3"): plants with an I number, map shaded in three count bands cut from the data (terciles), table grouped by state. Links FSIS's "FSIS Import Procedures for Meat, Poultry & Egg Products" page (URL from a web search, not fetched). |

- **Cell-cultured data:** the supplement has four grant columns (`meat|poultry_harvest|further_process_cell_cultured`), each with its own `<column>_last_edit_date` ("most recent date the grant was edited or changed", FSIS demographic documentation). build-data now writes `f.cellGrants = [{ type, edited }]`; pages say "Cell-cultured grant last changed <date>", and only fall back to "Plant's USDA grant date" when that is blank. On 2026-12-23 all four columns are blank for every row (checked in the raw CSV, not a parsing bug), so the box says 0 and shows no map. Upside's plant (M47807) is listed as ordinary meat and poultry processing; Mission Barns and Believer Meats are in the inactive file, which has no cell-cultured fields.
- CSS: the map, legend and `/imports/` rules are in `pages.css` (every page); section-only rules in `static/css/home-meatmap.css`, `home-labgrown.css`, `home-imports.css` (home page only). Tile text contrast: white on every animal colour 5.81+, band inks 5.96+ (`#d9826b` with `#1c1c1e`), empty tiles `#636366` on `#e9e9ee` 4.95.
- **Meat map redesign (owner spec, 2026-12-23):** `meatmap-parts.mjs` draws an HTML grid (`ol.mm-grid`, same
  `TILE_MAP` positions, 12 columns of `minmax(0,1fr)`, `aspect-ratio: 1`) instead of the SVG; each tile is a link
  `a.mm-t` to `/state/<slug>/` with `aria-label` "<State>: top animal beef, N plants in all" (ties: "top animals beef
  and pork (tie)"), the code and, once the map box is 500px wide (container query), an 18px round animal painting
  (`<file>-card-128.webp`, lazy, `alt=""`; none on ties or no-animal tiles). Watercolour colours `MAP_COLORS` (this
  map only; `ANIMAL_COLORS` in meatmap.mjs stays for the letter tiles of the fact rows): beef #a0522d, pork #b04a72,
  chicken #856300, no animal #706b64 (the owner's #d9738a, #d4a017, #b8b0a4 darkened, same hue, until white passes);
  a 135deg wash (12% white top-left to 18% black bottom-right) over the colour or the split tie, and a 1px edge
  mixed 22% toward black. Legend: pill chips with the 40px painting (32px when the map box is under 500px), name and
  count. Side panel (`#mm-panel`): default view = the home field painting, "Beef, pork or chicken?" and up to three
  facts from `mapFacts()` (places each top animal leads; "mostly/all <region>" only when more than half are in one US
  Census region, DC counted in the South, territories in none; names listed when 6 or fewer); state view filled by
  `static/js/meatmap.js` from the JSON in `#mm-data` (name, slug, plants, painting yes/no, top 3 animals; 4.1 KB, 1.5 KB
  gzipped): the state painting `-800` (or the field painting for North Dakota and territories), plants, three bars
  (count over the state's plants), "See all <State> plants". Both views share one grid cell (the state view has three
  placeholder bar rows), so the panel never changes height. Mouse: hover shows, click opens the state page; touch: a tap
  shows the panel and scrolls it into view above the tab bar, its button opens the page; keyboard: focus shows, Enter or
  Space moves focus to the button. No JS: links as before, default panel. Two columns (3fr map, 2fr panel) from 1000px,
  stacked below. Card `#fffdf8` with a warm shadow (dark: `--card`, `--shadow`); heading 28px, 32px from 900px.
  Measured on real pixels (text transparent, 10th percentile): 4.62:1 or better at 390 and 1440, light and dark
  (pork tiles 4.62, chicken 4.68; panel and chips higher). Tiles 51.6px at 1440, 25px at 390, 19px at 320 (smaller
  than 44px on phones, as before; every state is also in the lists under the map). CLS 0, no overflow at 320 to 1920.
- **Home imports section, two columns (2026-12-23, branch homeimports):** from 1000px the white card is a grid like the meat map (map 3fr spanning two rows, side panel 2fr): the count line and the tile map, which drops `usmap-small`'s 460px cap there and fills its column (tiles about 52px at 1440); the side panel "Most import plants" (top five states as rows to `/imports/#<state>`, three computed facts: the top five's share of all plants, how many of the 56 states and territories on the map have none, I-only vs other EST numbers) and a "See all N plants by state" button to `/imports/`; the FSIS sentence sits under the panel. Below 1000px it all stacks in one column (the top-states rows moved from a separate group into the card). Measured: no overflow and CLS 0 at 320, 390, 1440, 2560; text on real pixels 5.99:1 or better light, 7.09:1 dark.
- Phone tap size: map tiles are about 25px wide at 390px (12 columns); every state link is also in the lists under the map (fact rows, top states rows, the details list, `/imports/` state pills).

---

## Analytics

The Google tag (`googleTagId` in `site.config.json`, today GTM container `GTM-TJJ66G25`) is injected as the first
thing in `<head>` on real builds only (not fixtures or trials), on every page except `/search/`, as one inline script
(`tagHead()` in `scripts/build-site.mjs`) that adds the Google script itself, only after the owner check below. For a
`GTM-` ID it loads `gtm.js`; for a `G-` ID it loads `gtag.js` and calls `config`. Both define `dataLayer` and `gtag()` and call
`gtag('set', {allow_google_signals: false, allow_ad_personalization_signals: false})`. With a GTM container,
whether those settings and the event below reach GA4 depends on how the container is set up (a Google tag and a
GA4 event tag or trigger in GTM); that setup is not in this repo and was not verified. No GTM `<noscript>` iframe.
No consent banner. The 404 page loads the tag too.

| Event | Sent from | Params |
|---|---|---|
| `report_problem` | `static/js/report.js`, a tap on a reason in "Report a problem" on a facility page (once; buttons then disable) | `est` (the facility's primary EST number), `reason` (`closed`, `wrong_info`; `no_outside_animals` was dropped with the 2026-12-23 facility layout, the owner's mockup has no such button) |

That is the only custom event (grep `gtag(` and `dataLayer` in `static/` and `scripts/` after adding one, and add
its row here). Page views come from the tag itself. Never send search text, location, names or emails. The
blueprint listed two reasons; the code adds `wrong_info`.


### Owner switch (GA4)

Owner request 2026-12-25, the same switch as on his other sites. Nothing is shown to anyone.

- **Links:** https://meatlookup.com/?owner-gradi-7429 saves localStorage `owner-gradi-7429` = `1` in that browser;
  from then on the Google tag is never added on that device (no request to googletagmanager.com or
  google-analytics.com, nothing counted). https://meatlookup.com/?owner-gradi-7429=off removes the flag. Any page
  works, not just the home page.
- **Where:** `tagHead()` in `scripts/build-site.mjs` (constant `OWNER_PARAM`), written into `{{{analytics}}}` in
  `templates/layout.html`, so every page built from the layout carries it (the 404 page too; `/search/` has no tag;
  the `/est/` redirect stubs have no head scripts). The inline script first defines `dataLayer` and a `gtag()` that
  only pushes to it, so `static/js/report.js` never throws; then it reads the parameter, then returns before adding
  the Google script when the flag is set.
- **Live host only:** the tag loads only when `location.hostname` is `meatlookup.com` or `www.meatlookup.com`
  (regex `(^|\.)meatlookup\.com$`). Localhost previews, `npm run serve` and copies never load it.
- **Test opt-in:** a browser test that needs GA hits on another host sets localStorage `ga-local` = `1`.
- **Rule for future work:** any new page, template, embed or change to the tag must keep this inline check before
  the tag loads. Never add a second GA or GTM loader (a `<script src=...googletagmanager...>` tag, a `<noscript>`
  iframe, a first-party sender) that skips it; route it through `tagHead()` instead.
- **Verify:** after `node scripts/build-site.mjs`, `grep -rl --include='*.html' -e googletagmanager -e 'gtag(' dist | xargs grep -L owner-gradi-7429`
  must print nothing. Then headless Chrome (route `https://meatlookup.com/*` to `dist/`, count requests to
  googletagmanager.com and google-analytics.com): a normal visit loads the tag; after `?owner-gradi-7429` the next
  pages make 0 requests; `?owner-gradi-7429=off` loads it again; on localhost it never loads.

---

## Where the code differs from the blueprint

- GitHub Pages instead of Cloudflare Pages; no wrangler, no `CF_*` secrets.
- No weekly cron: the build runs on pushes to `data/manual/**` (from the Mac updater) or by hand, because FSIS
  blocks runners. Data arrives through the owner's browser, not `fetch.mjs`.
- State commit and IndexNow run after the deploy (blueprint: IndexNow before, state commit before deploy).
- Directory fallback is the MPI API, not the old `fsis.usda.gov/shared/xml/` CSV.
- `data/raw/` is gitignored; the committed copy is `data/manual/`. `data/state/` holds more than `last-week.json`.
- No per-page-type template files; `404.html` and `robots.txt` are generated, not in `static/`.
- Recall extraction regexes differ from the blueprint's `EST_RE` (stricter: context words or hyphen form only).
- Search also matches company names; bare numbers try M, P, G, I, V (blueprint: M, then P, then all).
- Extra pages: `religious-exemption/`, inactive establishment pages, `/search/`, `/about/*`.
- Report a problem has a third reason (`wrong_info`).
- Slaughter volume bands show FSIS's head ranges; processing shows the band only.

---

## Later (not built)

From README and the blueprint's section 14. Details and status in `TODO.md`.

- Ingredient pages ("What's in my meat?") from the Safe and Suitable Ingredients API (FSIS Directive 7120.1,
  Table 2, `https://www.fsis.usda.gov/fsis/api/fsis_directive7120_1/table/2`, GET only): one page per ingredient,
  its use, allowed products and limits, link to the directive; wording "USDA permits this for [use] up to
  [amount]", never "safe" or "bad for you"; show the pull date. Planned for month two. Note: FSIS may block this
  API from scripts too; the access-test workflow checks it.
- ProcessorFinder.com 301 to the farmer pages.
- Spanish help pages.
- "My facilities" saved on the phone.
- RSS for new recalls.
- Links from EBTNearby help pages and QuizBuffet food-safety tests.

---

## Home page layout (design v2, 2026-12-23; below the top part still Homepage Upgrade v3)

Owner's design v2 mockups "Home · wide" (desktop, 2 pages) and "Home" (phone), 2026-12-23, for the top of the page;
the plan "MeatLookup Homepage Upgrade v3", section 3, for the sections under it. `scripts/lib/page-home.mjs` draws, top
to bottom: the hero (`#lookup`), the "Where's the number?" strip (`.hw`), Start here (`#start`), the three column cards
(`section.hc3`: finder `#finder`, recent recalls `#recent-recalls`, this week in the directory `#directory`), Browse by
state (`#states`, with the phone Browse rows `#browse` inside it), then `numbers`, `animals`, `meatmap`, `label`,
`leaderboard`, `labgrown`, `sizes`, `imports`, `thisweek` (heading "Recalls and plant changes", the detailed lists),
and the FAQ (same text as the FAQPage JSON-LD). Hero, strip, Start here and the arch helper are
`scripts/lib/home/top.mjs`; the state map is `scripts/lib/home/statemap.mjs` (its `tileGrid()`/`mapLegend()` and CSS `home-map.css` are shared with `/state/`). CSS: `home-hero.css` (hero, strip, Start
here, animal cards), `home-top.css` (columns; also `body.home .wrap { max-width: 1260px }` from 900px, so the
home content runs to 1180px). Designed for the top nav with no sidebar: the hero band uses `var(--side-w, 0px)`, so it
is full bleed whether or not a sidebar exists.

- **Hero** (`heroTop()`): the field painting (`hero-field-800/1200/1600`, eager, `fetchpriority="high"`, `sizes="100vw"`)
  in a full-bleed band (270px phones, 440px from 900px), and a card (`.hv-card`, `--card`, 18px radius) pulled up over
  its bottom (-96px / -220px, max 620px wide): kicker "Establishment lookup", H1, intro, the one EST search `#home-q`
  (grey field + separate Look up button; `data-est-search`, `search-main.js` unchanged), "Works with EST. 1234 ·
  P-1234 · 01632 G · m17798 · 1234A" and "Independent site, not affiliated with USDA or FSIS." (the layout's top
  `.disclaimer` is hidden on home). Phones: the slim bar (`.home-bar`: logo pill, info icon) lies over the painting.
  The card follows dark mode (no `.hero` light-token class any more). **No round stamp** on the card (the mockup's
  "U.S. INSPECTED / EST. / USDA" seal imitates the mark of inspection).
- **"Where's the number?" strip** (`whereStrip()`): our package-corner drawing in CSS (three grey lines and a yellow
  "EST. 1234" tag, no round mark), the text, and "What the letters mean" to `/help/est-prefixes/`: a pill on desktop,
  a row with the letter icon on phones. No "Scan a label" (the site has no scanner).
- **Start here** (`startHere()`): four tilted polaroids with a red tag (`--accent` / `--on-accent`): Shoppers "Read the
  label" `/help/find-est-number/` (butcher painting), Farmers "Book a processor" `/help/book-a-usda-processor/` (farm),
  Safety "Recalls, explained" `/recalls/` (kitchen), Weekly "New & closed plants" `/changes/` (ribbon). The Safety
  line says "The latest FSIS recalls and how we match them to plants" (not the mockup's "Class I to III": `/recalls/`
  does not explain the classes). Phones: a sideways scroller of 214px cards; 4 across from 900px; they straighten on
  hover only with `prefers-reduced-motion: no-preference`.
- **Column cards** (`card()` in page-home): each `.group.hx` has a tall arched painting (`archImg()`, decorative,
  lazy: finder = processing room, recalls = kitchen, directory = ribbon), the H2 and lead beside it, then the rows.
  Phones: the arch (84x134) sits beside the heading only and the rows run full width. Desktop: arch 120x270 at the
  left, body beside it; three across from 1200px, 900 to 1199px the finder spans the row. Finder, recalls and
  directory rows are as before (real data: 3 newest recalls, new grants and no longer listed in the 90 days before
  the data date, active cell-cultured grants). The directory card is desktop only.
- **Thank you, farmers** (`thanksSection()` in `scripts/lib/home/thanks.mjs`, `home-thanks.css`, owner request
  2026-12-23): a wide `.group` card between the three column cards and Browse by state. The owner's country-road farm
  painting (`/img/home/thanks-farm-480/800/1280.webp`, 2:1, lazy, srcset, width/height 1280x640; on top on phones at
  `aspect-ratio: 2 / 1`, the left half from 900px where the box is also about 2:1, 598x299 at 1440; `object-position:
  50% 60%`; text never on the painting; the Iowa painting stays on the Iowa state page only), "Thank you, farmers and ranchers", two sentences of thanks, one counted fact (active plants with FSIS
  size "Very small" and at least one slaughter species: 799 on 2026-12-23) and a "Find a processor near you" pill to
  `/state/`. Measured on real pixels: light 5.99:1, dark 7.41:1 or better; CLS 0 and no overflow at 320, 390, 1440.
- **Browse by state** (`stateMapSection()`): the shared `TILE_MAP` from `usmap.mjs` drawn as an HTML grid of links (12 x
  9, Puerto Rico and the Virgin Islands moved to the bottom row with Guam, the N. Mariana Islands and American Samoa),
  each tile shaded by active plant count: under 60 / 60 to 150 / 150 to 300 / over 300 (`hm-1` to `hm-4`; light
  #f8ebe5, #efc9bb, #dc967e with dark text, #a63d26 with white; dark mode #3a2d25, #5c3a2d, #8c4632 with light text,
  #f0977b with dark text), a text legend, and aria-labels "California, 743 facilities". Counts show inside the tiles
  once the map box is 520px wide (container query); phones show the codes only (tiles about 28px at 390, 21px at 320:
  smaller than 44px, the Browse rows under the map are the full-size way in). From 1100px the 10 states with the most
  plants and "All N states & territories, A to Z" sit beside the map, with the territories note. Phones: the map,
  then Browse rows (Processors by state N, New & no-longer-listed N, Cell-cultured facilities, Methodology & data
  sources, with the owner's 48px thumbnails).
- **Pictures:** `static/img/home/card-<label|book|recalls|weekly>-320/480.webp` (4:3) and
  `arch-<finder|recalls|dir>-200/300.webp` (5:8), made by `python3 -I scripts/home-images.py ~/Pictures/MeatLookup/scenes`
  from the butcher, farm and processing PNGs and the repo's kitchen and ribbon section heroes (crops in the script, q76,
  10 to 40 KB each). All lazy with width/height.
- **Removed as straight duplicates (v2):** the old hero `.ht-card` (replaced by the strip), the 6-across state name grid
  (`.hb-grid`, replaced by the tile map and top 10), the farm painting divider (`.hs-art`; the farm painting is now the
  "Book a processor" polaroid), and the phone Browse rows "Recalls and alerts" and "Help" (the tab bar has Recalls, the
  footer has Help; the mockup's four rows stay). Earlier (v3): the old bottom finder block and the old bottom Browse rows.
- **Left out of the mockups:** the round seal on the hero card and in the label drawing, "Scan a label", "Or use your
  location", the mockup's example rows and counts and its note lines ("Example rows...", "Counts for 15 states...").
- Measured 2026-12-23 (text made transparent, every pixel under each text line box, 10th percentile; hero card, strip,
  Start here, columns, map; 390 and 1440, light and dark): light 4.88:1 or better (the accent "What the letters mean" on
  the pill; the `--label` "Start here" 5.05), dark 5.52:1 or better; white on the darkest tiles 5.3 or better. CLS 0 at
  320, 390, 1024, 1440; no horizontal overflow at 320, 390, 1440. Home page 127,134 bytes (22,869 gzipped) before,
  137,704 (24,221) after (the 56 tile links and the top 10 list); home CSS about 19,500 to 26,300 bytes.

- **Sections are modules** in `scripts/lib/home/<name>.mjs`, each `export function <name>Section(d)` returning one
  `<section class="hs hs-<name>" id="<name>">`; `d` is the ctx `build-site.mjs` passes to `homePage` (facilities,
  inactive, recalls, meta, cfg, stateIndexItems, GROUPS, rowHtml, fmtShort, sideSec, RECENT_SINCE, ...).
  `numbers`, `thisweek` are imported statically; the other six through `await slot('<name>',
  '<name>Section')` (one line each): a missing file leaves its slot out, a module that throws fails the build.
- **CSS:** every `static/css/home-*.css` is linked on the home page only (`homeCss()`, sorted, each with its own
  content stamp), through `page({ head })` and `{{{head}}}` in `layout.html` (on the pages.css line, so other pages'
  bytes and sitemap lastmod do not change). The layout's own rules are `home-layout.css`. Old home rules in
  `site.css` (`.home-tiles`, `.state-grid-all`, `.label-row`, `.home-stack`, ...) are unused now.
- **Animal cards** (`animals.mjs`, `.ha-*`): the `ANIMAL_PAGES` list of `page-animal.mjs`, in its order: beef, pork,
  chicken, turkey, lamb, goat, duck & goose, bison, rabbit; each the 320x240 `<file>-card.webp` (lazy, width/height
  set), name and plant count. Groups count like the meatmap rows (slaughter or process the group: 3,073 / 3,050 /
  2,109 / 518 / 1,172 / 703 / 99 / 123 / 6 on 2026-12-23) and link to their national page `/animal/<slug>/` (see
  "Plants by animal pages"; before 2026-12-23 they linked to `/?animal=<slug>#finder`, the same page, so a click
  looked like nothing happened). Eggs and Catfish cards were removed and Rabbit added 2026-12-23 (owner); the
  hen-eggs and catfish paintings stay for the facility species rows. Phones: a sideways-scrolling row of 140px
  cards; 900 to 1099px five across (5 + 4); from 1100px one row of nine.
- Old home rules left in `site.css` (`.home-head`, `.home-desk`, `.home-mobile-search`, `.home-disclaimer`) are unused.
- **Numbers** (`numbers.mjs`, 2x2 on phones, fifth tile full width, 5 across from 900px): plants; slaughter beef
  (`animals.slaughter` has beef); slaughter or process chicken; inactive in the 90 days before the data date;
  FSIS recalls in the data year (public health alerts counted apart). 2026-12-23 data: 7,260; 961; 2,109; 71; 29
  recalls plus 22 alerts.
- **This week** (`thisweek.mjs`): 5 newest recalls, 5 newest grants and 5 newest inactive plants (90 days). A
  recall links plants only when the notice lists an EST number: "Recall notice lists this EST number" (number match),
  "Possibly related (company name match)" (name match); a notice with no EST number says so and links no plant.
- **Plants by state table moved to `/state/`** (2026-12-23, owner: "looks out of place" on home): now the closed
  "Plant types by state" `<details>` on the states hub (see "States hub" below). The home map's "All 56 states &
  territories, A to Z" row links `/state/`.
- **Finder state picker** (`static/js/statepick.js`, loaded from `homeCss()` with a content stamp, about 7.1 KB, 2.8 KB
  gzipped; CSS `home-statepick.css`, owner 2026-12-23: "i dont like the browser pull down"). The native selects stay
  in the HTML (the no-JS finder, and still the source of truth: a pick sets them and fires `change`, so
  `search-main.js` updates the Find buttons as before). With JS, `form.sp-on` hides them and shows our phone row
  ("State  Alabama >") or desktop field (48px, same as Find). Both are buttons with `aria-haspopup="dialog"` and
  `aria-expanded` that open one modal `<dialog>` (inert page, Escape closes and returns focus): phones a bottom sheet
  (80dvh, scrolls inside), from 900px a popover under the field (max 380px tall, flips above when there is no room).
  Inside: "Search states" as a combobox (`aria-activedescendant`) over a listbox of all 56 with their counts
  (`data-n`, `data-st` on the options); filters by name or postal code, case and accent folded; arrows, Home/End,
  Enter picks; Tab cycles the close button and the box; a tap outside closes. Default state unchanged (the first in
  the list, not remembered). **Find buttons:** the phone "Find beef processors in <State>" and desktop "Find beef"
  are one filled accent button (48px, arrow at the end, hover/pressed `--accent-press`, focus ring). Measured on real
  pixels: Find text 6.05:1 light, 7.85:1 dark; list counts 4.83:1 (on the active row) light, 5.76:1 dark; CLS 0 and
  no overflow at 320, 390, 1440.

## States hub `/state/` (design v2, 2026-12-23)

Owner mockup "Processors by state · wide" ("redesign processor by state page"). `scripts/lib/state-hub.mjs`
(`stateHubHero`, `stateHubMap`, `stateHubList`, `stateHubLd`, `statePoints`), called from the `page('/state/')` block
in `build-site.mjs` (`bodyClass: 'state-hub'`, links `home-map.css` and `state-hub.css`, script `statehub.js`).

- **Hero:** the owner's farm scene (`/img/scenes/farm-480/960/1344.webp`, eager, `fetchpriority="high"`, width/height
  1344x538; also the "Book a processor" help hero and polaroid, no other painting was free) full bleed, 200px on
  phones, 380px from 900px; a card over its bottom (-56px / -160px, max 620px): a plain stat chip "56 states &
  territories · 7,260 plants" (rounded rectangle in `--accent-soft`, real counts: `stateIndexItems.length` and the sum
  of their counts; the mockup's round badge was not drawn, it would read like the USDA mark), kicker "Directory", H1,
  intro with the real count, the state box and "Use my location", a status line (`aria-live`), and the data line
  "Counts are plants with an active grant of inspection · USDA data updated <date> · Independent site, not affiliated
  with USDA or FSIS."
- **State box** (`static/js/statehub.js`, about 5.5 KB): an input with `role="combobox"` over a listbox of all 56
  (A to Z order, count per row, 44px rows); typing filters by name start, word start or postal code (accents and
  punctuation folded); arrows/Home/End move, Enter or a tap opens `/state/<slug>/`, Escape closes. Without JS the form
  submits to `#az` (the A to Z list). A light version of the finder picker idea; `statepick.js` is home-only (it drives
  the finder's selects).
- **Use my location:** the same geolocation call as `nearme.js` (asked only on tap). The script then downloads
  `/data/state-points.json` (built by `statePoints()`: every active plant's coordinates rounded to 0.2 degrees,
  de-duplicated, per state slug; about 30 KB, 8.5 KB gzipped, the same file for everyone) and opens the state of the
  nearest point; over 300 miles from every plant it says so. The location never leaves the device. Hidden without
  geolocation, and by a `<noscript>` style without JS.
- **On the map:** `tileGrid()` + `mapLegend()` from `home/statemap.mjs` (same tiles, shades and legend as home; CSS
  moved from `home-top.css` to `home-map.css`, linked on both pages); from 900px the top 10 rows, "Jump to the A to Z
  list below" (`#az`) and the territories note beside it. Phones: the map with codes only; top 10 hidden.
- **A to Z** (`#az`): three `.group` cards of 19 rows (name, count, chevron); the 50 states, D.C. and Puerto Rico by
  name, then Guam, U.S. Virgin Islands, American Samoa, Northern Mariana Islands (`azOrder()`). Phones: one list.
- **Plant types by state:** the old 6-column table (`state-table.mjs`, unchanged) in a closed `<details>` under the
  list, since state pages do not show all five counts side by side.
- **JSON-LD:** an ItemList of the 56 state pages (the page had none before); breadcrumbs from `page()` unchanged.
- Measured 2026-12-23 (text made transparent, 10th percentile of the pixels under each text line, card, map, list and
  open table; 390 and 1440): light 5.15:1 or better (the `--label` section heads), dark 6.56:1 or better. CLS 0 and
  no horizontal overflow at 320, 390, 1024, 1440. Page 70 KB (9.9 KB gzipped).

## Home section: How to read a meat label (2026-12-23, plan v3 section 3/5)

- Files: `scripts/lib/home/label.mjs` (`labelSection()`, ignores its data argument; facts and sources in
  `LABEL_PARTS`), `static/img/meat-label-example.svg` (our own drawing, inlined into the page by the module),
  `static/css/home-label.css`, `static/js/label.js` (the section carries its own `<script src="/js/label.js?v=...">`,
  stamped with a hash of that file).
- The drawing is a made-up package: invented brand "Sunny Acres Farm", invented number P-1234, an illustrative round
  legend marked "Example only", and a visible caption saying so. It is the only place a legend-like circle may
  appear; never reuse it as a logo or seal.
- Six markers are `<a href="#lbl-N">` links over the drawing (44px hit area, positions from `LABEL_PARTS` x/y in the
  600x460 viewBox). Without JS every explanation is shown and a marker jumps to it. With JS (`.lbl-js`) markers get
  `role="button"` and `aria-expanded`, list titles become toggle buttons, one explanation is open at a time (1 at
  load). "Got a package? Type your EST number." links `#lookup` and focuses the visible home search input
  (`home-qd` on desktop, `home-q` on phones).
- Facts checked 2026-12-23 (FSIS pages answer 403 to fetches, so only these were used): eCFR title 9 (up to date as
  of 2026-12-21) sections 312.2, 381.123, 590.413 (egg "G"), 317.2(c)(1) and (l), 381.117, 381.125(b), 317.8(b)(32),
  381.129, 412.3; Federal Register 89 FR 19470 (final rule on U.S.-origin claims, effective May 17, 2024, compliance
  date January 1, 2026; no later delay found on federalregister.gov), the 2009 "natural" notice (E9-22036: "natural"
  = no artificial ingredients, minimally processed, label explains it; a post-harvest claim, not about how the animal
  was raised) and the 2019 food product dating notice (2019-06988: except infant formula, dating not federally
  required; FSIS requires a pack date on poultry; "Sell By"/"Use By" describe quality). "EST." before meat numbers
  is in the CFR's legend figure (an image), so the text says "usually". Recheck when FSIS changes labeling rules.

---

## Animal paintings, landscape banners and page textures (2026-12-23)

The owner's own pictures (watercolour animals, a farm land photo, a pasture photo), committed as WebP in
`static/img/animals/` (about 1.4 MB for all 36 files). Sources are PNGs kept outside the repo (animals 1344x896,
pasture 1904x2544, farmland 2944x1648, field 1680x720); `python3 -I scripts/animal-images.py <src-dir> static/img/animals` (Pillow
with WebP) remakes every file with the crop boxes written in that script. Never commit the PNGs.

**Rabbit (added 2026-12-23):** source `~/Pictures/MeatLookup/animals/rabbit.png` (owner, 1344x896, three rabbits in
clover). Output name `rabbits` (`SRC_NAME` in the script maps it to `rabbit.png`); remake only it with
`python3 -I scripts/animal-images.py ~/Pictures/MeatLookup/animals static/img/animals rabbits` (names after the
out dir limit the run to those paintings and skip the landscapes). Files: `rabbits-480.webp`, `rabbits-960.webp`,
`rabbits-1344.webp`, `rabbits-card.webp`, `rabbits-card-128.webp`, `rabbits-thumb.webp`. `art.mjs` adds rabbit to
`ANIMAL_ART` only when all six exist (`RABBIT_ART`); otherwise the build prints "WARN rabbit painting missing" and
rabbit cards, the `/animal/rabbit/` hero, list banners and row tiles are drawn without a picture.

| Files | Shape, sizes | Used in |
|---|---|---|
| `<name>-480/960/1344.webp` (cattle, pigs, sheep, goats, bison, chickens, turkeys, geese, rabbits) | 5:2 strip cropped on the animals, q72; 1344 is 61 to 115 KB | Top banner of every state + animal list page (`animalBanner(slug)`, first in `.pp-list`; eager, `fetchpriority="high"`) |
| `<name>-thumb.webp` (all eleven, also hen-eggs and catfish) | 96x96 square, 2 to 3 KB, shown at 30px | State page "Find a processor by animal" rows (`animalIco`), home meatmap "Most plants by animal" rows, facility page "Animals" rows in place of the dot (egg products use hen-eggs, about 89 plants; "Catfish (Siluriformes)" uses catfish, about 98) |
| `<name>-card.webp` (all eleven) | 320x240 (4:3) crop on the animals, q76, 14 to 18 KB | Home animal cards (`cardImg()`, lazy, alt "Watercolor painting of ...") |
| `<name>-card-128.webp` (all eleven) | the card crop at 128x96, q78, 2.6 to 3.6 KB | Animal row tiles (2026-12-23): `thumbImg()` draws a 48px square, 12px radius (`.row-ico.ath`, `object-fit: cover`), srcset 128w + the 320w card, `sizes="64px"`, lazy, `alt=""` (the row text names the animal); state "Find a processor by animal", home meatmap and facility "Animals" rows. An animal with no painting gets `animalTile()`, the letter on a colour in the same 48px tile. The `-thumb.webp` files are no longer used |
| `farmland-800/1600.webp` | 4:1 strip, 19 / 66 KB | `farmBanner()` (eager, high priority); no longer on `/state/` (design v2 hub uses the farm scene) |
| `pasture-480/800.webp` | 2:1 strip (sky and grass), 11 / 34 KB | `/saved/` empty state (`pastureImg()`, decorative, lazy) |
| `home/thanks-farm-480/800/1280.webp` | owner's country-road farm watercolour (source `thanks-farm.png`, 1344x896): torn paper off the bottom (about 20 px), cropped 1344x672 (2:1, y 204 to 876) keeping the road, the truck, the cattle, the farmhouse, barns and silo; sides untouched; q80, 38 / 93 / 185 KB | Home "Thank you, farmers and ranchers" card (`thanksSection()` in `scripts/lib/home/thanks.mjs`, lazy, srcset, alt "Watercolor painting of a country road through farmland, with grazing cattle, a farmhouse and red barns") |
| `../footer-sunset-800/1600.webp` (in `static/img/`) | owner's sunset panorama (source `footer-sunset.png`, 2176x544; 12 px of torn paper off top and bottom, 4 px off the sides), q66, 21 / 75 KB | Full-bleed background of the footer on every page (`templates/layout.html`, `.footer-art` in `ds.css`): decorative (`alt=""`), lazy, width/height 1600x384, absolutely positioned behind the footer text under a 55% black overlay, `object-position: center bottom`, so nothing shifts when it loads; hidden in print |
| `../hero-field-800/1200/1600.webp` (in `static/img/`) | the whole field watercolour (source `field.png`, 1680x720) at 800/1200/1600 wide, q76, 58 / 114 / 169 KB (every image stays under 200 KB) | Home hero (`heroArt()` in `scripts/lib/home/top.mjs`; `heroImg()` in art.mjs is no longer used) and the hero of state pages without a painting (`stateHero`) |

- **Plant paintings** (owner, 2026-12-23, branch plantart): `static/img/plants/<kind>-800/1280.webp`, 3:1 strips like
  the state paintings (q74, 38 to 68 KB at 800, 81 to 138 KB at 1280), made by `python3 -I scripts/plant-images.py
  ~/Pictures/MeatLookup/plants static/img/plants` from the owner's 1344x896 PNGs (`<kind>.png`, never committed; the
  script trims only the paper edge or black bars a painting came with: goat, bison, chicken, and cuts the strip at a
  centre y per painting). Kinds: beef, pork, chicken, turkey, lamb, goat, bison, duck, rabbit, mixed,
  processing-only. `PLANT_ART` + `plantHero(key)` in `art.mjs` (img.lh-img, eager, high priority, width/height
  1280x427; `pos` = object-position, x picks the phone crop, y the desktop band above the white card). Used: the hero
  of every state + animal list `/state/<state>/<animal>/` (`plantHero(g.slug) || heroImg` in `build-site.mjs`; an
  animal without one would keep the state painting) and of every `/company/<slug>/` (mixed). The state page and the
  special lists (custom, religious, halal, kosher, largest) keep the state painting. processing-only is made but not
  used: the site has no process-only list page (Processing only is a filter); use it if one is added.
  `beef-2.png` in the source folder is the owner's second beef painting (red barn), unused. Garbled painted text,
  left as painted (owner decides): mixed ("AMID FAQUSE PROCESING" on the white building; `pos: 0% 0%` keeps it at
  the phone crop's right edge, still visible beside the card on desktop), beef (small lettering on the truck),
  beef-2 ("PLANT BEEF" on the barn, unused). Illustrations: never caption one as a real plant or place.
- **Scene paintings** (owner, 2026-12-23): `static/img/scenes/<farm|processing|butcher|family|port>-480/960/1344.webp`,
  5:2 strips (47 to 123 KB at 1344), made by `python3 -I scripts/scene-images.py <src-dir> static/img/scenes` from the
  owner's 1344x896 PNGs (kept in `~/Pictures/MeatLookup/scenes/`). `sceneBanner(name, eager)` in `art.mjs`, class
  `.art-banner.art-scene`. Used: home `label` section (butcher), `sizes` (processing), `finder` (farm), FAQ (family),
  all lazy; help pages through a `"scene"` key in their front matter, eager: find-est-number (butcher, as the v2 hero, see "Help: Where is the EST number"),
  book-a-usda-processor (farm), inspected-vs-custom-exempt (processing), product-of-usa (family). Port (container ship, cranes, container stacks, a refrigerated truck; source `port.png`, centre y 450, full width): top of `/imports/` (eager) and the home imports section (lazy); its containers and truck carry garbled painted lettering ("CCLUG", "PIG CU" and the like) that stays readable at desktop size, since cropping it out would lose the cranes; the owner decides. The script skips any name whose PNG is not in the source folder. `/search/` and `/saved/` have no banner (owner decision); `/recalls/`, `/changes/`, `/cell-cultured/`, `/help/` and `/about/methodology/` use the section heroes below. A `SCENES` entry may be a `(centre y, side px)` pair. They are
  illustrations: never caption one as a real place, plant or business (the chalkboard and poster text is made-up).

**Per-state banners (2026-12-23).** The owner painted one watercolour per state (sources 1344x896 PNG, outside the
repo; done: every state but North Dakota, 49 states; `alaska-cabin.png`, `alaska-old.png`, `florida-old.png` and `massachusetts-spare.png` are earlier paintings, unused: Alaska (log cabin, glacier, caribou), Florida (farmhouse among palms and orange trees) and Massachusetts (colonial house, stone wall, gate) were repainted 2026-12-23).
`python3 -I scripts/state-images.py <src-dir> static/img/states` trims 16 px of paper border on every side and cuts a
3:1 strip around a centre y per state (the `STATES` map in the script), writing `<slug>-800.webp` and
`<slug>-1280.webp` (q74, 25 to 118 KB; no 1600 since the sources are 1344 wide). The centre y keeps painted words and
signatures (Arkansas, California, Delaware, Kansas names; Colorado, Connecticut, Georgia, Hawaii, Illinois, Maine, Maryland, Massachusetts signatures, all below y 820; Kentucky and Massachusetts paper edges at top and bottom also stay out; Michigan to Pennsylvania signatures, the New Hampshire name and the Montana name, all below y 800; the Oklahoma state label sits in the top right sky above y 115; the Rhode Island line of text, the Wyoming text along the top edge (rows 0 to 5) and the South Dakota, Utah, Vermont, Washington, Wyoming and Alaska signatures stay out too; Utah, like North Dakota, uses a `(centre y, side px)` pair, 8 px more off each side for its wider paper edge) out of
every size; check each output by eye after changing one. `stateHero(slug, name, sub)` in `scripts/lib/art.mjs` draws
the page hero (see "Page heroes" below) with the painting when both files exist at build time, else the home field
painting (`hero-field-800/1200/1600`, its own alt "Watercolor painting of a red barn and green fields with grazing
cows", since it is not a picture of that place: North Dakota and the territories); width/height 1280x426, srcset
800w/1280w, eager, `fetchpriority="high"`. North Dakota is held back (no files, field fallback): faint ghost letters cross its clouds (rows about 420 to 463), which a `(centre y, side px)` entry of `(880, 40)` would avoid (strip from row 469, 1280 file upscaled about 4 percent), but a pale signature-like scribble in the sunflowers (x about 240 to 280, y about 740 to 765) is in every strip that keeps the house; it waits for the owner. Two states keep small in-scene lettering the crop cannot remove without losing the subject: the Oklahoma windmill's tail vane and the signpost by the New Hampshire covered bridge (both illegible scribbles). Oregon's mountain peak falls outside the strip (the barn wins). Alaska and Colorado lose their peak tops: peaks and houses are further apart than the strip, so the houses win. The hero crops with `object-position: center 60%`; `STATE_POS` in `art.mjs` overrides it where the house would be cut (x matters on phones, where the 3:1 strip is much wider than the 390x240 box; y on desktop, where the box is wider than 3:1): hawaii 15%, kansas 15%, montana 20%, nebraska 20%, tennessee 25%, virginia 75%, minnesota 80%, missouri 80% (all at 60%), washington `80% 100%`, oklahoma and colorado `50% 100%`. Check a new state at 390x240 and 1192x340 (cover). Alt is the same plain line for every state: "Watercolor painting of farmland in <State>". `/state/` and the state animal pages are unchanged (farm land and animal banners). **Add a state:** put its
PNG in the source folder, add `'<slug>': <centre y>` to `STATES`, run the script, look at both sizes and both hero
crops, add a `STATE_POS` entry if the house is cut, rebuild.

**Page heroes (owner restyle 2026-12-23).** State pages and five section pages open with a full-bleed hero (`.ph`
in `pages.css`): edge to edge (phones the viewport, from 900px the viewport minus the sidebar, same trick as the home
hero; `body { overflow-x: clip }` hides a scrollbar-width overshoot), no corners, 240px tall on phones and 340px from
900px, the image absolutely placed with `object-fit: cover`. The H1 (40px, 48px from 900px, bold, white) and on state
pages the "N USDA-inspected meat and poultry facilities" line (17px) sit on it bottom-left, 20px padding (from 900px the
text lines up with the content column). The shade box `.ph-text` fades from transparent to rgba(0,0,0,.58) over its
top 64px and holds .58 behind every line (at least 45% of the hero); a plain transparent-to-.55 gradient over the
bottom 45% measured 1.15:1 on the brightest pixels, because the H1 sat in its light upper half. The slim bar above it
keeps "< States", the breadcrumb and "Change". On state pages the four number cards (`.ph-tiles`) overlap the hero by
32px (`margin-top: -48px` against the hero's 16px bottom margin) with a soft shadow, and the hero text has 52px bottom
padding to clear them. **Contrast is measured on the real pixels**: text made transparent, screenshot, then the
brightest pixel under each text line box (Range client rects) against white, at 320, 390, 768 and 1440, every state
and every section page; never ship a hero below 4.5:1. **Section pictures:** `static/img/sections/<recalls|changes|
cell-cultured|help|methodology>-800/-1344.webp` (hero, `sectionHero(name, title)`) and `<name>-thumb.webp` (96px square,
48px rounded thumbnail with 12px corners on the home Browse rows, `sectionThumb(name)`, decorative, lazy; `states-thumb`
is the barn of the home field painting for the "Processors by state" row), made by `python3 -I
scripts/section-images.py static/img/sections <src-dir>...` from the scene paintings: recalls = kitchen (no clipboard,
oven plate or paper flecks), changes = ribbon (no sign), cell-cultured = processing (no poster or box label, so the hero
is a low 1344x290 strip and is upscaled a little at 340px), help = porch, methodology = desk. The ribbon and kitchen
scene banners and the porch and desk scene files were removed.

- Code: `scripts/lib/art.mjs` (`ANIMAL_ART` maps group slug to file, alt and desktop `object-position`; `thumbImg`,
  `speciesArtKey`, `animalBanner`, `farmBanner`, `heroImg`, `cardImg`, `pastureImg`, `ANIMAL_TEX`). CSS: the "Owner's paintings"
  and "Animal page textures" blocks at the end of `static/css/pages.css`. Boxes have a fixed `aspect-ratio` (animal
  5:2, 3:1 from 900px; farm 3:1, 4:1 from 900px; cards 4:3) plus width/height on the img, so nothing shifts.
- Alt: banners say what the picture shows ("Watercolour of three cows in a grassy field"); thumbnails sit next to a
  text label and are `alt=""`. The farm land and pasture pictures are not real US places: never caption them as one.
  No text sits on any picture except the home hero (on its sky, behind the white glow). Species without a painting keep the letter square or dot.
- **Page textures** (owner request): each state + animal list page has `body class="tex tex-<slug>"` and a tiling SVG
  of its animal (`static/img/tex/<slug>.svg`, 0.5 to 1.7 KB: cow-hide patches, pink with bristle flecks, wool curls,
  hair strokes, shaggy fur strokes, feather scallops, barred feather fans, water ripples) on a `position: fixed`
  full-viewport `body.tex::before` layer, so it stays put while the page scrolls. Never `background-attachment:
  fixed` (iOS), `will-change`, animation or `backdrop-filter`. `scripts/textures.py` writes them and lightens every
  colour until `--text2` and `--accent` keep 4.5:1; measured on rendered pixels: worst 4.60:1 (accent on lamb). The
  desktop sidebar keeps its own grey. Rabbit has no texture (its painting came later; none was made); catfish and eggs have no page of their own,
  so no texture was made for them.
- No og:image: the layout has no og:image slot today.
- Dist growth on 2026-12-23: about 2.7 MB (images about 1.9 MB of disk blocks, the rest thumbnail tags in HTML).
- Catfish has no animal group or page; its picture is used only on facility rows that FSIS lists as Siluriformes.

## New & closed page v3 (2026-12-23, branch changesv3, list pages v3 look)

`/changes/`: `changesBody` in `scripts/lib/page-changes.mjs` (called from build-site.mjs), CSS `static/css/lay-state.css`
plus `static/css/lay-changes.css` (`body.lay-st.lay-ch`), filters, Save, CSV and print in `static/js/changes.js`.
Reuses `listHero` (page-list.mjs) and the v3 table, phone pill, Save and aside rules; `sectionLhImg(name)` in
art.mjs (additive) gives the section painting as `img.lh-img`.
- **Hero:** the "changes" section painting (ribboned building) full width, white card: plain chip "Past 90 days · N new
  · N inactive", crumbs (Home > New & closed, visible only: `crumbs` passed to `page()` is unchanged, so no new
  BreadcrumbList), the same h1, title, description and canonical, a lede with the definitions (new = FSIS grant date in
  the past 90 days; no longer active = on FSIS's inactive establishment list with an inactive date in the past 90
  days), then the filters: segmented All / New / No longer active, a search (name, DBA, EST numbers, city, state,
  county; "EST", "No." and leading zeros ignored) and a state select (states with changes, with counts). Filters are
  hidden without JS (`.ch-js` noscript style). Number cards: new, gone inactive, net (new minus inactive, labelled
  gain or loss), states affected.
- **Table:** `tbody#new-grants` (band row `th#new`) then `tbody#inactive`, each newest first. Columns Facility + EST,
  City · State, Date ("Granted" / "Inactive"), Work (Slaughter / Processing chips from the past 360 days, else "No
  animals recorded"; empty for inactive plants, FSIS keeps no animals for them), Phone pill (active plants only),
  Save (same `ml_saved` list). Phones: cards; inactive rows have no phone line, Save sits beside the date. A
  hashchange to #new-grants / #inactive clears the filters so the band is there.
- **Aside:** notice (the old "a new grant can also mean a new owner or a new number" and "closed, merged or changed
  numbers" notes, plus "Call to check availability and prices"), Export this list as CSV (rows shown: change, date,
  EST, facility, city, state, slaughter, processing, phone), Print-friendly list, "By state" counts (most changes
  first, new and inactive split) linking to the state page (plain row when the state has no page).
- **Kept:** h1, title, meta, canonical, every plant link, both definitions, the weekly directory diffs section
  (`#weekly`, still only when `history.json` has diffs in the window, now under the table). **Removed:** the old
  separate h2 headings for the two lists (the band rows say it) and the plain `sectionHero` header.
- Measured 2026-12-23 (headless Chrome): no overflow, no console errors or broken images, CLS 0 to 0.0003 at 320,
  390, 1440, light and dark; text on real pixels 5.15:1 or better (count line, light), 6.14 dark; 44px targets on
  phones.

## Recalls page v2 (2026-12-23, branch recallsv2, owner mockup "Recalls · wide")

`scripts/lib/page-recalls.mjs` (`recallsPages`, called from build-site.mjs), CSS `static/css/lay-recalls.css`
(`body.lay-rc`, loaded only on these pages), filter and search `static/js/recalls.js`. Real data only.
- **Hero:** the kitchen painting (`/img/sections/recalls-*`, eager, width/height set) full width, a white card over its
  lower edge: kicker Safety, h1 "Meat & poultry recalls", intro, search box, the EST note. The mockup's round
  "FSIS 1,250 NOTICES" seal is a plain rounded chip (`.rc-total`) with the real total. No "Get alerts" button: the
  site has no email service and no recall feed yet (RSS stays on the wish list); add a "Follow recalls (RSS)" link
  in the side column if a feed is ever built, never a form that goes nowhere.
- **Stats (five cards):** active notices = FSIS's own `field_active_notice` flag (`r.active`), labelled "marked
  active by FSIS" (not "this week"); recalls in the newest data year (not public health alerts); public health alerts
  that year; Class I that year; all notices since the earliest year. 2026-12-23: 8, 29, 22, 28, 1,250 since 2014.
- **Latest list:** /recalls/ lists every notice of the newest year (51), or the 30 newest when that year has under
  20. Row: dot and chip by class (Class I red, II orange, III gold, public health alert indigo), Active chip, the
  FSIS reasons (up to 3, "Unreported Allergens" shown as "Undeclared allergens"), title (FSIS's, minus a leading
  "FSIS Issues Public Health Alert for"), "date · states (codes when more than one) · FSIS number", and plant
  chips from the existing matching: "Recall notice lists this EST number:" (number match) or "Possibly related
  (company name match):". The title link covers the row (`::after`); plant chips sit above it. Filters All /
  Active / Class I / Alerts and the search (words in title, company, FSIS number, states, reasons, EST numbers,
  matched plant names and numbers; "EST", "No." ignored; leading zeros dropped) hide rows and update "Showing N of
  M this year · newest first". Without JS the filters are hidden (`<noscript>` style in the head) and every row
  shows; the search form then goes to `/search/?q=` (plant lookup).
- **Side column** (under the list on phones): "What the labels mean" (FSIS classification definitions, Class I/II/III
  and public health alert), "By year" chips (`#by-year`, current year highlighted on year pages), "Check a plant"
  (`/#lookup`, `/state/`). The mockup's "Recalls matched to Barry's Barbeque" (an example) is left out.
- **Year pages** use the same list, filters, search (in the list head) and side column, under a plain header.
- Measured 2026-12-23 on the real pixels (text made transparent, 10th percentile under each text box; fixed overlays
  hidden) at 390 and 1440, light and dark, /recalls/ and /recalls/2025/: 5.19:1 or better. CLS 0, no overflow at
  320, 390, 1440. Sizes: /recalls/ 76 KB raw, /recalls/2019/ (largest year, 131 rows) 172 KB raw.

---

## Cell-cultured page (design v2, 2026-12-23)

`scripts/lib/page-cell.mjs` (`cellPage({ facilities, inactive, meta })`, one call in build-site) and `static/css/cell.css`
(page only, `body.cell-pg`). Owner mockup "Cell-cultured · wide". Layout: full-bleed section painting
(`sections/cell-cultured-800/-1344`, 160px phones, 300px from 900px) with the white card (chip "N active cell-cultured
grants this week" from `f.cellCultured`, TRACKER kicker, H1, intro, "How it's regulated" button to `#regulated`, last
checked line); then "This week in the FSIS directory" (empty notice at 0, else rows with EST, city, grant types and date)
and "Grants on record" beside "States that restrict sale" (two columns from 900px); four "How it's regulated" cards;
three FAQ cards. Phones: one column. No email signup or "Notify me" (no email service); no RSS exists.
- **Every fact is from an official page, checked 2026-12-23.** Grants on record (`COMPANIES`): FDA inventory of
  completed consultations (hfpappexternal.fda.gov, updated 2026-02-19) for company, food and FDA date; status and
  grant date looked up in this week's data by EST number (active directory, then the inactive file). UPSIDE = The
  Upside Group Inc. M47807+P47807 (active, grant Mar 14, 2024, cell columns blank); Mission Barns M3498 and Believer
  Meats (Future Meat Technologies) P2816 are inactive; GOOD Meat M1744+P1744 (Alameda, grant Jun 21, 2023) is from
  FSIS's establishment page and is in neither of our files. Joinn Biologics P47328 (granted Jun 21, 2023, inactive
  Mar 19, 2024) is left out: no official page ties it to cell-cultured product. The page says the directory does not
  mark which grants covered cell-cultured products. The June 2023 UPSIDE grant date is not shown (only news sources).
- **States (`LAWS`)**: only laws read on the legislature's or governor's own page: FL (Fla. Stat. 500.452, ch.
  2024-137, Jul 1, 2024), AL (SB 23 enrolled, Oct 1, 2024), MS (HB 1006, Jul 1, 2025), TX (SB 261, Sep 1, 2025,
  expires Sep 1, 2027), NE (LB 246, Sep 3, 2025 per the governor), MT (HB 401, Oct 1, 2025 per the governor), SD (SB 124
  session law, Jul 1, 2026 to Jun 30, 2031). Indiana's 2025 moratorium (HEA 1425) is left out because iga.in.gov
  would not open; add it after reading the enrolled act there. Recheck each legislative season (`CELL_CHECKED`).
- **Regulation wording**: FDA and USDA formal agreement (Mar 7, 2019, fda.gov), FDA "Human Food Made with Cultured
  Animal Cells", FSIS labeling ANPR (86 FR 49491, Sep 3, 2021) and the reginfo agenda for RIN 0583-AD89 (Fall 2025:
  long-term, NPRM to be determined). So the page says labels need FSIS approval before use, and no naming rule exists
  yet. Recheck the agenda; when FSIS publishes a proposed or final rule, update card 4 and the label FAQ.
- fsis.usda.gov returns 403 to fetches; FSIS facts came from our own FSIS files or search-indexed FSIS pages.
- Measured 2026-12-23: text contrast on real pixels 5.08:1 or better (light) and 6.47:1 (dark) at 390 and 1440; CLS 0
  and no overflow at 320, 390, 1440. Page 19.7 KB HTML, cell.css about 8 KB.


## Help: Where is the EST number (v2 2026-12-23, branch helpv2, owner mockup "est-number-wide")

`/help/find-est-number/` is built by `scripts/lib/page-help-est.mjs` (`helpEstPage({ estIndex })`, called from the
help loop in `build-site.mjs`); title and description stay in `templates/help/find-est-number.html`. CSS
`static/css/lay-help-est.css` (`body.lay-he`, linked only here), JS `static/js/help-est.js` (in the `jsVersion` list).
- **Hero:** butcher painting full width (eager), white card: chip "Look for EST. or P-" (the mockup's round stamp,
  flattened: no round seal), crumbs Home > Help > Where is the EST number (BreadcrumbList JSON-LD: Help > Where is
  the EST number), H1, intro, the real Look up form (`data-est-search`, results in `#he-results`), formats line.
- **Where to look, tap a number:** a made-up label ("Example Farms", marked "Made-up label, example only") with a
  dashed RECTANGLE "Inspection legend area / P-1234 / Example only, not the real mark" instead of the round USDA
  legend. Never draw the mark. Markers 1 (legend), 2 (next to net weight), 3 (back of tray) are links to
  `#he-tip-n` without JS (all three explanations listed); `help-est.js` turns them into buttons with
  `aria-expanded`/`aria-controls` showing one explanation. An inline script adds `.he-js` to the list before paint and
  the explanations share one grid cell, so the panel height never changes (CLS 0). Facts: 9 CFR 317.2(i) and
  381.123 (number inside the legend, elsewhere outside with EST/P, or on a clip, tray or back of label with a
  location statement next to the legend).
- **Letters** (EST./M meat, P poultry, G egg products, I import inspection, V voluntary inspection, link to
  `/help/est-prefixes/`), "What the number tells you", "No match?" (notice colours), **format tiles** with real
  examples checked at build time by the same lookup as the browser (`resolve()`): EST. 1234 and P-1234 (Mountaire
  Farms), 01105 G (American Egg Products), m20434 (Barry's Barbeque), 1633A (Abbyland Foods, Curtiss; 1633 is
  Abbotsford). A tile whose example stops finding exactly one plant loses its link and "Finds" line (build warning).
- **Sources line** links eCFR 9 CFR 312.2, 317.2, 381.96, 381.123, 590.413. Footer, version and dates are the layout's.
- Measured 2026-12-23 (text made transparent, 10th percentile under each text box) at 390 and 1440, light and dark:
  4.82:1 or better ("Back of tray"). CLS 0, no overflow, no console errors at 320, 390, 1440; markers 44x44.

## Help: How farmers book a processor (v2 2026-12-23, branch bookv2, owner mockup "book-processor-wide")

`/help/book-a-usda-processor/` is built by `scripts/lib/page-book.mjs` (`bookBody(...)`, `BOOK_HEAD()`, called from
the help loop in `build-site.mjs`); title and description stay in `templates/help/book-a-usda-processor.html` (its body
is unused). CSS `static/css/lay-book.css` (`body.lay-bk`, prefix `bk-`, linked only here) plus `home-statepick.css`;
JS `static/js/book.js` (in the `jsVersion` list) and `statepick.js` (it also picks up any `form[data-statepick]`).
- **Hero:** farm painting full width (eager), white card: crumbs Home > Help > Book a processor (BreadcrumbList
  JSON-LD: Help > Book a processor), plain chip "For farmers and ranchers" (the mockup's round stamp, flattened), H1,
  intro with the selling rule, the finder (Beef, Pork, Lamb, Goat, Chicken: the site's real groups, "Poultry" in the
  mockup is the Chicken list; the row slides sideways when narrow), the state picker and "Find <animal> plants".
  Each `<option>` carries `data-a` (which of the five animals have a `/state/<slug>/<animal>/` page) and `data-c`
  (a `/custom/` list exists), computed with the same rule as the state loop, so the button never links a missing
  page: with no list for that animal it reads "See all <state> plants" and says so. Without JS the form submits to
  `/state/`. Note line: no booking slots or prices, "Call to check availability and prices.", not affiliated.
- **Checklist:** five real checkboxes, ticks in `localStorage.ml_book_checks` (this device only), "n of 5 done" live.
- **Call sheet** (`#call-sheet`): six questions; "Print the call sheet" (hidden without JS) copies the sheet into
  `.bk-printout` at the end of `<body>` and prints with `body.bk-print`, so only the sheet prints (one page, room to
  write under each question). Ctrl+P prints the whole page without the painting and finder.
- **Own freezer card:** custom-exempt ("Not for Sale", household, nonpaying guests, employees: 9 CFR 303.1(a)(2)),
  link to `/state/<slug>/custom/` for the picked state (`/state/` when that state has none), and the note that those
  lists are inspected plants with a custom exemption.
- **Slaughter vs processing** cards ("Slaughter" chip is the one list rows show), **Labels** tile (a dashed
  rectangle "EST. 1234", never a seal; generic vs submitted approval per 9 CFR 412.1/412.2), **Transport** tile,
  sources line (eCFR 303.1, 317.2, Part 412, 321.3 for Cooperative Interstate Shipment).
- Measured 2026-12-23 (text transparent, 10th percentile under each text box) at 390 and 1440, light and dark:
  5.15:1 or better. CLS 0, no overflow, no console errors, no broken images at 320, 390, 1440; phone targets 44px.

## Help index and help articles v3 (2026-12-23, branch helpv3)

`/help/` and four articles (`est-prefixes`, `product-of-usa`, `inspected-vs-custom-exempt`, `deer-and-wild-game`) are
built by `scripts/lib/page-help.mjs` (`helpIndex(helpPages)`, `helpArticle(slug, h, helpPages)`, `HELP_V3`,
`HELP_SHORT`), called from the help loop in `build-site.mjs`. Titles, descriptions and the `scene` key stay in the
template front matter; the article text lives in `BODIES` in page-help.mjs (the template bodies are not read). CSS
`static/css/lay-help.css` (`body.lay-hp`, prefix `hp-`, tokens only), linked only on these five pages.
- **Hero** as on /help/find-est-number/: full-bleed painting (eager), white card with a plain chip, crumbs
  Home > Help > short name (`HELP_SHORT`; BreadcrumbList JSON-LD uses the same short name), H1 = page title, lede,
  "Independent site, not affiliated with USDA or FSIS."
- **Paintings** (`ART`): butcher, family, farm, processing scenes; est-prefixes and deer-and-wild-game had no scene, so
  they use the methodology desk painting and the home thanks-card farmland painting. Never retouch them.
- **Body:** section heads, a styled table (real table from 600px, stacked label rows on phones: prefixes, inspected vs
  custom-exempt), tiles, the four-step "born, raised, slaughtered, processed" row, link cards, sources line (eCFR
  9 CFR 317.2, 381.123, 590.413, Parts 352 and 354, 412.3, 303.1; Federal Register 2024-05479). Side column from 900px
  (under the article on phones): Related help (the other help pages with thumbnails) and Lists (real list pages).
- **Index:** hero card plus one card per help page in `helpOrder` (painting, title, description).
- **Text changed for accuracy:** product-of-usa said "except small amounts of spices and flavorings"; 9 CFR 412.3(b)(2)
  says spices and flavorings need not be domestic, with no amount, so "small amounts of" was dropped.
- Measured 2026-12-23 (text transparent, 10th percentile under each text box, fixed bars hidden) at 390 and 1440:
  light 5.02:1 or better (table heads), dark 5.58:1 or better. CLS 0, no overflow, no console errors, no broken images
  at 320, 390, 1440; phone targets 44px.
