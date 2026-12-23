FSIS data the site is built from. FSIS blocks automated downloads from cloud servers (and from scripts
on home connections), so the files come from a browser on your Mac and are committed here.
Pushing a change to this folder starts the GitHub Action (build → safety checks → deploy).

Weekly (scripts/local-update.sh does steps 2–4; scripts/launchd/install.sh runs it Tuesdays 9 AM):
1. In your browser, open the FSIS MPI directory page and download:
   - "Numerically by Establishment Number | CSV" (or the "by Establishment Name" CSV: same rows)
   - "Dataset: Establishment Demographic Data" (CSV)
   - Optional: open https://www.fsis.usda.gov/fsis/api/recall/v/1 and save the page as recalls.json
2. The script copies the newest ones from ~/Downloads here as mpi.csv, supplement.csv, recalls.json.
3. It runs build-data + all safety checks locally; nothing is pushed if a check fails.
4. It commits and pushes.

The site's "USDA data updated" date is the commit date of this folder. Only real FSIS files go here.
