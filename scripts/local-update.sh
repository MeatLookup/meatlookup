#!/bin/bash
# Weekly data update, run on your Mac (FSIS blocks scripts from cloud servers like GitHub Actions).
#
#   1. Try a normal download with scripts/fetch.mjs. FSIS currently answers 403 to scripts, even
#      on a home connection; this starts working by itself if FSIS ever allows the updater.
#   2. Otherwise, take the newest FSIS CSVs you downloaded in your browser from ~/Downloads:
#        MPI_Directory_by_Establishment_Number.csv (or _by_Establishment_Name.csv)
#        Dataset_Establishment_Demographic_Data.csv
#        recalls.json (optional: open the recall API link in a browser, save the page as recalls.json)
#   3. Run build-data + all safety checks locally. Nothing is pushed if a check fails.
#   4. Commit data/manual/ and push. The push starts the GitHub Action, which builds and deploys.
#
# No new files: shows a reminder notification and exits. The site keeps last week's data.
# DRY_RUN=1 bash scripts/local-update.sh  runs everything except the commit and push.
# Never use test data here. Never route around FSIS's blocking (proxies, fake browsers).
set -uo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO" || exit 1
DL="${MEATLOOKUP_DOWNLOADS:-$HOME/Downloads}"
MANUAL="data/manual"
DIR_PAGE="https://www.fsis.usda.gov/inspection/establishments/meat-poultry-and-egg-product-inspection-directory"
RECALL_API="https://www.fsis.usda.gov/fsis/api/recall/v/1"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }
notify() { osascript -e "display notification \"$2\" with title \"MeatLookup\" subtitle \"$1\"" >/dev/null 2>&1 || true; }
newest() { # newest file in $DL matching a glob pattern, or nothing
  local f
  f=$(ls -t "$DL"/$1 2>/dev/null | head -1)
  [ -n "$f" ] && echo "$f"
}

log "MeatLookup weekly update starting in $REPO"
git pull --ff-only --quiet || { log "git pull failed"; notify "Update failed" "git pull failed. See the log."; exit 1; }

source_used=""
if node scripts/fetch.mjs > /tmp/meatlookup-fetch.log 2>&1; then
  log "Direct FSIS download worked."
  cp data/raw/mpi.csv "$MANUAL/mpi.csv.new" && cp data/raw/supplement.csv "$MANUAL/supplement.csv.new"
  [ -f data/raw/recalls.json ] && cp data/raw/recalls.json "$MANUAL/recalls.json.new"
  source_used="direct download"
else
  log "Direct FSIS download refused ($(grep -m1 -o 'HTTP [0-9]*' /tmp/meatlookup-fetch.log || echo 'error')). Looking in $DL."
  dir_csv=$(newest "MPI_Directory_by_Establishment_*.csv")
  sup_csv=$(newest "Dataset_Establishment_Demographic_Data*.csv")
  rec_json=$(newest "recalls*.json")
  if [ -z "$dir_csv" ] || [ -z "$sup_csv" ]; then
    log "No FSIS CSVs in $DL."
    notify "Download this week's FSIS files" "Get the 2 CSVs from the FSIS directory page, then run the updater again."
    open "$DIR_PAGE" 2>/dev/null || true
    exit 0
  fi
  if [ -f "$MANUAL/supplement.csv" ] && cmp -s "$sup_csv" "$MANUAL/supplement.csv" && cmp -s "$dir_csv" "$MANUAL/mpi.csv"; then
    log "Files in $DL are the same as last time."
    notify "Download this week's FSIS files" "The files in Downloads are last week's. Download fresh ones."
    open "$DIR_PAGE" 2>/dev/null || true
    exit 0
  fi
  log "Using $(basename "$dir_csv") + $(basename "$sup_csv")${rec_json:+ + $(basename "$rec_json")}"
  cp "$dir_csv" "$MANUAL/mpi.csv.new" && cp "$sup_csv" "$MANUAL/supplement.csv.new"
  [ -n "$rec_json" ] && cp "$rec_json" "$MANUAL/recalls.json.new"
  source_used="browser downloads"
fi

# Check the new files before replacing anything: build-data + safety checks on a scratch copy.
TMP=$(mktemp -d)
cp "$MANUAL/mpi.csv.new" "$TMP/mpi.csv" && cp "$MANUAL/supplement.csv.new" "$TMP/supplement.csv"
[ -f "$MANUAL/recalls.json.new" ] && cp "$MANUAL/recalls.json.new" "$TMP/recalls.json"
if ! { node scripts/build-data.mjs --raw "$TMP" && node scripts/check.mjs; }; then
  log "Safety checks FAILED. Nothing pushed; the site keeps last week's data."
  rm -f "$MANUAL"/*.new; rm -rf "$TMP"
  notify "Safety checks failed" "Nothing was pushed. See ~/Library/Logs/meatlookup-update.log"
  exit 1
fi
rm -rf "$TMP"

# Replace last week's files (only the newest set is kept; git history has the old ones).
rm -f "$MANUAL"/*.csv
mv "$MANUAL/mpi.csv.new" "$MANUAL/mpi.csv"
mv "$MANUAL/supplement.csv.new" "$MANUAL/supplement.csv"
[ -f "$MANUAL/recalls.json.new" ] && mv "$MANUAL/recalls.json.new" "$MANUAL/recalls.json"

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
  && { log "Pushed. The GitHub Action will build and deploy."; notify "Data pushed" "The site will rebuild in a few minutes."; } \
  || { log "git push failed"; notify "Update failed" "git push failed. See the log."; exit 1; }
