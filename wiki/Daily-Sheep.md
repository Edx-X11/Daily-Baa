# How the daily sheep is picked

For a date like 2026-12-14:

1. Take the text `daily-baa:2026-12-14`.
2. Hash it with SHA-256.
3. Read the first 4 bytes as a big-endian number.
4. The sheep is that number mod 100, plus 1.

The date is your own, so the new sheep arrives at your midnight. Puzzle numbers count from #1 on 14 December 2026. `spec/daily-numbers.tsv` lists 400 days; the website and the Python game are both tested against it.
