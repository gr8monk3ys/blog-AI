# Plan: blog-AI ready for hands-off agents

Date: 2026-12-04. Part of making the three flagships (`orchestrator/docs/flagships.md`)
places where an agent can change code and prove the change without the owner watching.

## Where it stands (measured 2026-12-04)

| | |
|---|---|
| `./scripts/verify` in a cloud session | green: lint, depcruise, design check, types, 451 web tests, API smoke 47, routes 173 (88% on the core routes, floor 85%), ratchet routes 83 (61%, floor 50%) |
| Web unit coverage | 17.7% statements, 15.5% branches, against floors of 12 / 10 (the ratchet had drifted 6 points below measured) |
| Untested core paths | `proxy.ts` (CSP nonce and protected routes) 0%, `lib/blog-index.ts` (the public blog) 0%, `lib/history-api.ts` 0%, `app/api/**` 11% |
| CI on PRs, last 30 days | 59 green, 13 red, 14 waiting for approval (fork/bot runs), 4 cancelled |
| Why PRs went red | every npm Dependabot PR fails `bun install --frozen-lockfile` (Dependabot bumped `apps/web/package.json` and never the root `bun.lock`); 2 real backend regressions on the Better Auth revert; 1 web verify failure on #270 |
| Required checks | Backend DB Tests (Postgres), Backend Tests (FastAPI), Frontend Checks (Next.js); strict "up to date" is off |
| Merged PRs since 2026-11-04 | Claude sessions 16 (2 closed unmerged), loops 6, Dependabot 4, release-please 3; one revert (#269) |
| Evidence in merged PR bodies | Claude sessions 6 of 16, loops 6 of 6 |
| Open and stuck | #272-#274 (Dependabot, red on the lockfile), #275 (loop content PR, review failed on a real bug, nobody picks it up) |

## Gaps that stop an agent proving its own change

1. **Dependabot cannot produce a mergeable PR.** Fixed for version updates by switching the
   ecosystem to `bun` at the workspace root, with a 7-day cooldown. Not for security updates:
   Dependabot does not support them for bun, so a security PR it raises against
   `apps/web/package.json` still leaves `bun.lock` stale. Those fixes come from the dep-hygiene
   loop (`bun audit`, then a bump) or by hand with `bun update`.
2. **The security gate has no tests.** `proxy.ts` decides who reaches a protected route and mints
   the CSP nonce; a change there could only be checked by hand.
3. **The coverage floor is not a floor.** At 6 points below measured, a change could delete a
   third of the web tests and stay green.
4. **The public read path is untested.** `lib/blog-index.ts` serves every published post, from
   Postgres or Markdown, and guards the slug against path traversal.
5. **`app/api/**` route handlers sit at 11%.** History, analytics and tools routes are what the
   client libraries call; only the client side is covered after this pass.
6. **No end-to-end proof of the product's "done": sign-up to a published post.** The Playwright
   suite covers pages and protected-route redirects with no session. A real journey needs a Clerk
   test user (a credential, so the owner's call) or a Clerk testing token in CI.
7. **Failed reviews stall.** `merge-gate/review` fails a loop PR on a real bug and nothing returns
   to fix it (#275). That is fleet machinery, tracked in orchestrator, not here.

## This pass

- [x] Dependabot version updates on `bun` at `/` with a cooldown, and a test that rejects a
      `security-updates` group under `bun`, which Dependabot never applies (gap 1, version updates only).
- [x] `tests/proxy.test.ts`: 13 tests over the CSP, nonce forwarding and every auth branch, with
      Clerk's real path matcher (gap 2).
- [x] `tests/lib/blog-index.test.ts` and `tests/lib/history-api.test.ts` (gap 4 and the history client).
- [x] `tests/app/api/history.test.ts`: the history routes keep every query scoped to the signed-in
      user, bind every value as a parameter, cap the page size, and answer 401 / 404 / 503 (part of gap 5).
- [x] Coverage floors raised to measured: statements 22, branches 20, functions 19, lines 22 (gap 3).
      Web coverage 17.7% -> 22.4% statements.
- Each new test file was checked against deliberate breakage of the code it covers (wrong
  `frame-ancestors`, inverted protected-route check, permissive slug regex, dropped 503 handling,
  removed sort, a history query without the user scope, a POST that trusts the body's `user_id`,
  no page cap): each mutation turned tests red.

## Next

- Route-handler tests for the other `app/api/**` handlers (brand profiles, blog posts, templates) in the same style, then raise the floor again (gap 5).
- Ask the owner whether a Clerk test user or testing token may be added to CI secrets, then add
  one Playwright journey: sign in, generate, save to history, publish (gap 6).
