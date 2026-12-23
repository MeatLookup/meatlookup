#!/bin/bash
# Install (or reinstall) the MeatLookup updater for this Mac user:
#   com.meatlookup.update  Tuesdays 9:00 AM: try a download, else remind you (opens the FSIS page + inbox)
#   com.meatlookup.watch   runs the update as soon as both CSVs are saved into inbox/
#   bash scripts/launchd/install.sh            install / update
#   bash scripts/launchd/install.sh --remove   uninstall
# If the Mac is asleep at 9:00 AM Tuesday, launchd runs the job when it wakes (not if it was shut down).
set -euo pipefail
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
NODE_DIR="$(dirname "$(command -v node)")"
PATHS="$NODE_DIR:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs" "$REPO/inbox"
for job in update watch; do
  DEST="$HOME/Library/LaunchAgents/com.meatlookup.$job.plist"
  launchctl bootout "gui/$(id -u)" "$DEST" 2>/dev/null || true
  if [ "${1:-}" = "--remove" ]; then rm -f "$DEST"; continue; fi
  sed -e "s|__REPO__|$REPO|g" -e "s|__PATH__|$PATHS|g" -e "s|__HOME__|$HOME|g" \
    "$REPO/scripts/launchd/com.meatlookup.$job.plist" > "$DEST"
  plutil -lint "$DEST" >/dev/null
  launchctl bootstrap "gui/$(id -u)" "$DEST"
done
[ "${1:-}" = "--remove" ] && { echo "Removed the MeatLookup updater."; exit 0; }
echo "Installed. Tuesdays 9:00 AM reminder + automatic update when CSVs land in $REPO/inbox/"
echo "Log: ~/Library/Logs/meatlookup-update.log"
