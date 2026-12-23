Fallback for when FSIS blocks GitHub's servers. Once a week, open the FSIS directory page in your
browser, download these two CSVs, put them here (replacing last week's), and commit:

- "Numerically by Establishment Number | CSV" (the MPI Directory)
- "Dataset: Establishment Demographic Data" (CSV)

Keep FSIS's file names; the build tells them apart by their columns. The site's "USDA data updated"
date is taken from the commit date of this folder. Only real FSIS files go here, never test data.
