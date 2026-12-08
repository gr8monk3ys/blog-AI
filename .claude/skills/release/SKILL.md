---
name: release
description: How blog-AI releases are cut by release-please and how to check and merge the release PR (which four files it may touch, the --admin merge, the uv.lock filter). Load before merging a release PR, forcing a version, or editing release-please-config.json.
---

Moved verbatim from `CLAUDE.md`.

## Releases

Releases are cut by `release-please` (`.github/workflows/release-please.yml`,
`release-please-config.json`, `.release-please-manifest.json`) from the conventional commits on
main. Every push to main refreshes one release PR that bumps the version in four files — root
`package.json`, `apps/web/package.json`, `apps/api/pyproject.toml` (`[project] version`) and
`apps/api/uv.lock` (the `blog-ai-api` package entry) — and writes `CHANGELOG.md`. Merging it
tags `vX.Y.Z`, publishes a GitHub Release, and deploys like any main push. A `feat` bumps
minor, a `fix` bumps patch, a `!`/`BREAKING CHANGE` bumps major; `Release-As: x.y.z` in a
commit footer forces a version. `docs`, `chore`, `build`, `ci`, `test`, `refactor` and `style`
commits are hidden from the changelog and do not trigger a release on their own.

The release PR is opened with `GITHUB_TOKEN`, so no CI runs on it and the required checks never
report; merge it with `gh pr merge <N> --squash --admin`, and only after `gh pr diff <N>` shows
exactly `CHANGELOG.md` plus the version line in those four files. Anything else in that diff
means something is wrong (most likely a dependency landed in `pyproject.toml` without
`uv lock`), not that the bypass should widen. The `uv.lock` entry in the config filters on
`@.name.value`, not `@.name`: release-please's TOML parser wraps scalars in a
`{start, end, value}` record to replace them in place, and a filter on the bare key matches
nothing (verified against release-please 17.x).
