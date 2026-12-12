# Limits & Budgets

GitHub-imposed:
- Published site (Pages): 1 GB max
- Repository size: 1 GB recommended
- Per-file push: 100 MB hard limit (Git); we target 90 MB

Project budgets (enforced by `npm run verify`, added later):
- Total published site: ≤ 950 MB (headroom under 1 GB)
- Any single file: ≤ 90 MB
- Any JSON chunk: ≤ 500 KB
- Any tile: ≤ 250 KB
- Total file count: capped and reported (high counts slow Pages builds)

Strategy: `dist/` is generated in CI from committed seed + params.
Nothing generated is ever committed.