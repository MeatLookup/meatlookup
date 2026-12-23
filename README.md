# MeatLookup.com

Static site (HTML, CSS, vanilla JS, JSON) on GitHub Pages (custom domain meatlookup.com, DNS at Cloudflare), rebuilt every week by a GitHub Action
from public USDA FSIS data. No server, no database, no framework, no runtime dependencies.

## Run it

```sh
npm test                 # EST number rules (tricky inputs from the launch checklist)

# Real data you downloaded yourself: put the two FSIS CSVs in data/raw/ (keep FSIS's file names)
npm run trial:local      # Georgia only: build-data + check, prints counts
npm run build:local      # all states: build-data → check → build-site
npm run serve            # preview dist/ at http://localhost:8788/

npm run build            # download from FSIS + full build (needs a network FSIS doesn't block)
npm run fixtures         # local preview on the 12 TEST records only (never deployable)
```

Show five sample records after a trial run:
`node -e "console.log(JSON.stringify(require('./data/out/facilities.json').slice(0,5),null,2))"`

## Test data can't be deployed

`data/fixtures/` holds 12 made-up facilities, each named "… (TEST)". Fixture builds read that folder directly
(never `data/raw/`), carry a red banner and noindex, and only pass `check.mjs` with `--allow-test`, which only
`npm run fixtures` uses. `check.mjs` fails on any build containing a "(TEST)" record or built from fixtures, and the
Action greps `dist/` for test markers before deploying. Don't add more fake facilities.

## Pipeline

| Step | Script | Notes |
|---|---|---|
| Fetch | `scripts/fetch.mjs` | Reads the FSIS directory page and picks the CSV links **by label**. Exits 1 if either CSV is missing. A failed recall feed is not fatal. `--local <dir>` uses hand-downloaded files; `--docs` saves the documentation PDFs. Overrides: `MPI_CSV_URL`, `SUPPLEMENT_CSV_URL`. |
| Data | `scripts/build-data.mjs` | Finds columns by name patterns, groups EST numbers per facility, joins the supplement (by establishment ID, then by number), matches recalls (number first, then "possibly related" by name), hides home-like addresses. `--state GA` = trial. |
| Check | `scripts/check.mjs` | Required columns, ±5% facilities / ±10% supplement vs last week, supplement join rate, every facility has a state, no duplicate URLs/numbers, projected file count. |
| Site | `scripts/build-site.mjs` | Renders `dist/`, writes the sitemap with honest lastmod (content hash), and on full real builds saves `data/state/` (last week's counts/IDs, change history, page hashes, recall cache). |
| Ping | `scripts/indexnow.mjs` | Submits changed URLs after deploy. |

## Where the data comes from (FSIS blocks scripts)

FSIS returns **403 Access Denied** to scripts: from GitHub Actions *and* from a home connection (tested Dec 23, 2026,
with an honest User-Agent). Browsers work. Don't route around the block (proxies, rented IPs, fake browsers).

- **Weekly, on your Mac:** `scripts/local-update.sh` tries a normal download first (it starts working if FSIS ever allows
  it). Otherwise it takes the FSIS CSVs you downloaded in your browser from `~/Downloads`, runs build-data + every
  safety check, and commits them to `data/manual/` and pushes. Save the browser files into `~/meatlookup/inbox/`
  (macOS keeps background jobs out of Downloads); the watcher job runs the update as soon as both CSVs land there.
  No new files on Tuesday: a reminder notification opens the FSIS page and the inbox.
  `DRY_RUN=1 bash scripts/local-update.sh` does everything but the commit and push.
- **Schedule it:** `bash scripts/launchd/install.sh` installs the Tuesday 9 AM job and the inbox watcher (log in `~/Library/Logs/meatlookup-update.log`).
  `--remove` uninstalls it.
- **GitHub Action** (`build.yml`) runs on pushes to `data/manual/**` (or by hand): checks, build, test-data guard,
  GitHub Pages deploy, state commit, IndexNow. It warns when the data is more than 14 days old.
- **Ask FSIS:** email fsis.webmaster@usda.gov about allowed automated downloads. `fsis-access-test.yml` re-tests access.

## Configuration

- `site.config.json`: site URL, contact email, `googleTagId` (Google tag: `GTM-…` container or `G-…` GA4 ID; blank = no analytics; never loaded on /search/), FSIS URLs, file limit.
- `data/aliases.json`: species columns → plain English + animal groups; activity names; size notes.
- `data/suppress.json`: `hideAddress` / `remove` lists for removal requests (EST numbers).
- GitHub secret (optional): `INDEXNOW_KEY`. Never put keys in the repo.
- GitHub Pages: Settings → Pages → Source "GitHub Actions", custom domain meatlookup.com. DNS at Cloudflare: apex A records
  185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 and `www` CNAME `meatlookup.github.io`, all "DNS only".

## Changes from the blueprint

- Hosting is GitHub Pages instead of Cloudflare Pages (`_headers` is ignored there; the file limit check stays as a size guard).
- The state commit and the IndexNow ping run **after** the deploy, so a failed deploy
  doesn't advance the weekly diff and engines aren't pinged for pages that aren't live yet.
- `search.js` is generated from `scripts/lib/est.mjs` so the browser and the build share one `normalizeEst()`.
- The search box also matches company names when the input isn't an EST number.
- Name-only recall matches are skipped when a company name is shared by more than 3 plants.
- Hidden addresses also get coordinates rounded to ~1 km.
- `/state/<state>/religious-exemption/` lists all religious exemptions; `halal-exemption/` and
  `kosher-exemption/` appear when FSIS's data says which.

## Later (not built)

- **Ingredient pages ("What's in my meat?")** from the Safe and Suitable Ingredients API (FSIS Directive 7120.1, Table 2):
  `https://www.fsis.usda.gov/fsis/api/fsis_directive7120_1/table/2` (JSON, GET only). One page per ingredient:
  its use, the products it's allowed in, and the limits, with a link to the official directive. Wording: "USDA permits this
  for [use] up to [amount]", never health claims like "safe" or "bad for you". Show the date the data was pulled on
  every page. Planned for month two, after plant pages, farmer pages and recalls are live. The access-test workflow already checks this URL.
- ProcessorFinder.com redirect to the farmer pages; Spanish help pages; "My facilities" saved on the phone; RSS for new recalls.
