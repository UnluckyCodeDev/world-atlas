# Architecture

- `content/`  → source truth (seed, region params). Committed. Small.
- `scripts/`  → Node ESM generator pipeline: content → dist.
- `src/`      → client app, copied to dist as-is.
- `dist/`     → generated site. Gitignored. Deployed by GitHub Actions.