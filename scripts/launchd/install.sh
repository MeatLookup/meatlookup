#!/bin/bash
# Install (or reinstall) the weekly MeatLookup updater as a launchd job for this Mac user.
#   bash scripts/launchd/install.sh            install / update
#   bash scripts/launchd/install.sh --remove   uninstall
# If the Mac is asleep at 9:00 AM Tuesday, launchd runs the job when it wakes (not if it was shut down).
set -euo pipefail
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
DEST="$HOME/Library/LaunchAgents/com.meatlookup.update.plist"
launchctl bootout "gui/$(id -u)" "$DEST" 2>/dev/null || true
if [ "${1:-}" = "--remove" ]; then rm -f "$DEST"; echo "Removed weekly updater."; exit 0; fi
NODE_DIR="$(dirname "$(command -v node)")"
PATHS="$NODE_DIR:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs"
sed -e "s|__REPO__|$REPO|g" -e "s|__PATH__|$PATHS|g" -e "s|__HOME__|$HOME|g" \
  "$REPO/scripts/launchd/com.meatlookup.update.plist" > "$DEST"
plutil -lint "$DEST" >/dev/null
launchctl bootstrap "gui/$(id -u)" "$DEST"
echo "Installed: runs Tuesdays 9:00 AM. Log: ~/Library/Logs/meatlookup-update.log"
echo "Run it now:  launchctl kickstart gui/$(id -u)/com.meatlookup.update"
