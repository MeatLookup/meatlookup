#!/bin/bash
# Weekly data update, run on your Mac. FSIS answers 403 to scripts (GitHub Actions and home connections
# alike), so the files come from your browser.
#
#   bash scripts/local-update.sh            (or --schedule) try a normal download, else use browser files
#   bash scripts/local-update.sh --watch    only look in the inbox; stay quiet if nothing new (launchd watcher)
#   DRY_RUN=1 bash scripts/local-update.sh  everything except the commit and push
#
# Browser files: save these from the FSIS directory page into ~/meatlookup/inbox/ (best: the update then
# starts by itself) or ~/Downloads (only works when you run this from Terminal; macOS keeps background jobs
# out of Downloads):
#     MPI_Directory_by_Establishment_Number.csv (or _by_Establishment_Name.csv)
#     Dataset_Establishment_Demographic_Data.csv
#     MPI_Inactive_Directory_by_Establishment_Number.csv (optional: plants closed in the past 3 years)
#     recalls.json (optional: open the recall API link in a browser, save the page as recalls.json)
#
# Then: build-data + all safety checks locally (nothing is pushed if a check fails), commit data/manual/,
# push. The push starts the GitHub Action, which builds and deploys.
# Never use test data here. Never route around FSIS's blocking (proxies, fake browsers).
set -uo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO" || exit 1
MODE="${1:---schedule}"
INBOX="$REPO/inbox"
DL="${MEATLOOKUP_DOWNLOADS:-$HOME/Downloads}"
MANUAL="data/manual"
DIR_PAGE="https://www.fsis.usda.gov/inspection/establishments/meat-poultry-and-egg-product-inspection-directory"
mkdir -p "$INBOX"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }
notify() { osascript -e "display notification \"$2\" with title \"MeatLookup\" subtitle \"$1\"" >/dev/null 2>&1 || true; }
newest() { local f; f=$(ls -t "$1"/$2 2>/dev/null | head -1); [ -n "$f" ] && echo "$f"; }
remind() { # scheduled runs remind you; the watcher stays quiet
  log "$1"
  if [ "$MODE" != "--watch" ]; then
    notify "Download this week's FSIS files" "Save the 2 CSVs into the meatlookup/inbox folder. The update then runs by itself."
    open "$DIR_PAGE" 2>/dev/null || true; open "$INBOX" 2>/dev/null || true
  fi
  exit 0
}
clear_inbox() { rm -f "$INBOX"/*.csv "$INBOX"/*.json; }

# Watcher: do nothing until both CSVs are in the inbox (browsers rename .crdownload/.download when done).
if [ "$MODE" = "--watch" ] && { [ -z "$(newest "$INBOX" 'MPI_Directory_by_Establishment_*.csv')" ] || [ -z "$(newest "$INBOX" 'Dataset_Establishment_Demographic_Data*.csv')" ]; }; then
  exit 0
fi

log "MeatLookup update ($MODE) starting in $REPO"
git pull --ff-only --quiet || { log "git pull failed"; notify "Update failed" "git pull failed. See the log."; exit 1; }

source_used=""
if [ "$MODE" != "--watch" ] && node scripts/fetch.mjs > /tmp/meatlookup-fetch.log 2>&1; then
  log "Direct FSIS download worked."
  cp data/raw/mpi.csv "$MANUAL/mpi.csv.new" && cp data/raw/supplement.csv "$MANUAL/supplement.csv.new"
  [ -f data/raw/recalls.json ] && cp data/raw/recalls.json "$MANUAL/recalls.json.new"
  source_used="direct download"
else
  [ "$MODE" != "--watch" ] && log "Direct FSIS download refused ($(grep -m1 -o 'HTTP [0-9]*' /tmp/meatlookup-fetch.log || echo 'error'))."
  src=""
  for d in "$INBOX" "$DL"; do
    if [ -n "$(newest "$d" 'MPI_Directory_by_Establishment_*.csv')" ] && [ -n "$(newest "$d" 'Dataset_Establishment_Demographic_Data*.csv')" ]; then src="$d"; break; fi
  done
  [ -z "$src" ] && remind "No FSIS CSVs in $INBOX or $DL (macOS may hide Downloads from background jobs)."
  dir_csv=$(newest "$src" "MPI_Directory_by_Establishment_*.csv")
  sup_csv=$(newest "$src" "Dataset_Establishment_Demographic_Data*.csv")
  rec_json=$(newest "$src" "recalls*.json")
  ina_csv=$(newest "$src" "MPI_Inactive_Directory*.csv")
  new_extra=""   # a new inactive list or recall file is worth an update even if the two main CSVs are unchanged
  [ -n "$ina_csv" ] && ! cmp -s "$ina_csv" "$MANUAL/inactive.csv" && new_extra=1
  [ -n "$rec_json" ] && ! cmp -s "$rec_json" "$MANUAL/recalls.json" && new_extra=1
  if [ -z "$new_extra" ] && [ -f "$MANUAL/supplement.csv" ] && cmp -s "$sup_csv" "$MANUAL/supplement.csv" && cmp -s "$dir_csv" "$MANUAL/mpi.csv"; then
    [ "$src" = "$INBOX" ] && clear_inbox
    remind "Files in $src are the same as the last ones pushed."
  fi
  log "Using $(basename "$dir_csv") + $(basename "$sup_csv")${rec_json:+ + $(basename "$rec_json")} from $src"
  cp "$dir_csv" "$MANUAL/mpi.csv.new" && cp "$sup_csv" "$MANUAL/supplement.csv.new"
  [ -n "$rec_json" ] && cp "$rec_json" "$MANUAL/recalls.json.new"
  [ -n "$ina_csv" ] && cp "$ina_csv" "$MANUAL/inactive.csv.new"
  source_used="browser files"
fi

# Check the new files before replacing anything: build-data + safety checks on a scratch copy.
TMP=$(mktemp -d)
cp "$MANUAL/mpi.csv.new" "$TMP/mpi.csv" && cp "$MANUAL/supplement.csv.new" "$TMP/supplement.csv"
[ -f "$MANUAL/recalls.json.new" ] && cp "$MANUAL/recalls.json.new" "$TMP/recalls.json"
[ -f "$MANUAL/inactive.csv.new" ] && cp "$MANUAL/inactive.csv.new" "$TMP/inactive.csv"
if ! { node scripts/build-data.mjs --raw "$TMP" && node scripts/check.mjs; }; then
  log "Safety checks FAILED. Nothing pushed; the site keeps last week's data."
  rm -f "$MANUAL"/*.new; rm -rf "$TMP"
  notify "Safety checks failed" "Nothing was pushed. See ~/Library/Logs/meatlookup-update.log"
  exit 1
fi
rm -rf "$TMP"

# Replace last week's files (only the newest set is kept; git history has the old ones).
rm -f "$MANUAL/mpi.csv" "$MANUAL/supplement.csv"   # inactive.csv stays until a newer one arrives
mv "$MANUAL/mpi.csv.new" "$MANUAL/mpi.csv"
mv "$MANUAL/supplement.csv.new" "$MANUAL/supplement.csv"
[ -f "$MANUAL/inactive.csv.new" ] && mv "$MANUAL/inactive.csv.new" "$MANUAL/inactive.csv"
if [ -f "$MANUAL/recalls.json.new" ]; then
  mv "$MANUAL/recalls.json.new" "$MANUAL/recalls.json"
else
  # No new recall file this week: drop last week's so the build reuses its saved copy and labels it out of date.
  rm -f "$MANUAL/recalls.json"
fi

if [ -n "${DRY_RUN:-}" ]; then
  log "DRY_RUN: checks passed; would commit and push $MANUAL now."
  exit 0
fi
git add "$MANUAL"
if git diff --cached --quiet; then
  log "No changes to commit."
  exit 0
fi
git commit --quiet -m "FSIS data $(date +%F) ($source_used)" && git push --quiet \
  && { [ "${src:-}" = "$INBOX" ] && clear_inbox; log "Pushed. The GitHub Action will build and deploy."; notify "Data pushed" "The site will rebuild in a few minutes."; } \
  || { log "git push failed"; notify "Update failed" "git push failed. See the log."; exit 1; }
