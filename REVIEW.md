# Review guide

For Claude Code Review, `/code-review` and human reviewers of this repo.

## Important

Report a finding as Important only when it is one of these:

- A bug that changes what a user or caller gets: wrong output, a crash, lost or corrupted data.
- A security problem: a secret in code or logs, missing validation or auth at a trust boundary, injection.
- Behaviour that changed with no test covering it, or a test weakened, skipped or deleted to get green.
- A change that breaks this repo's check (`bun run verify`, plus `bun run verify:e2e` for UI changes) or a rule in `CLAUDE.md`.

Everything else is a nit.

## Nits

At most 3 nits per review, each prefixed `nit:`. If there are more, add one line saying "plus N similar" and stop. Do not report anything the formatter or linter already settles.

## Skip

Do not review, and do not count toward any finding:

- Lockfiles: `bun.lock`, `apps/api/uv.lock`
- Generated or vendored files: `CHANGELOG.md` and `.release-please-manifest.json` (release-please), `apps/web/next-env.d.ts` (Next.js), the brand assets written by `bun run brand:generate` (`apps/web/public/brand/*.svg`, the favicons and app icons in `apps/web/public/`, `docs/brand/lockups.png`; review `scripts/generate-brand.mjs` instead), `api/requirements.txt` (a copy of `apps/api/requirements.txt`, kept equal by a test)

## Evidence

Every finding cites `path/to/file:line` and says what breaks and which input or state triggers it. A finding without a `file:line` is not reported.
