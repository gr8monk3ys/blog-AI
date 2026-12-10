---
name: verify
description: Launch the blog-AI FastAPI API and the Next.js dev server side by side with no secrets, drive the top features from features/README.md, and collect evidence for a PR.
---

# Verify the running app

Needs no `.env`, database or Clerk keys: the API runs in dev mode with a dummy OpenAI key and the web app
falls back to in-memory storage. Do not create a populated `.env` for this (it makes `/health` report
`degraded`). Use one shell from the repo root, so Cleanup can find both servers.

## Launch

```sh
bun install --frozen-lockfile && (cd apps/api && uv sync --frozen)
(cd apps/api && PORT=3101 DEV_MODE=true OPENAI_API_KEY=test exec uv run --frozen python server.py >/tmp/blog-api.log 2>&1) & api=$!
NEXT_PUBLIC_API_URL=http://localhost:3101 PORT=3100 bun dev >/tmp/blog-web.log 2>&1 & web=$!
until curl -fs -o /dev/null localhost:3101/health; do sleep 1; done
until curl -s -o /dev/null localhost:3100/api/health; do sleep 1; done
```

## Doctor

- The API never answers: `tail -30 /tmp/blog-api.log`. A populated `apps/api/.env` (a symlink to the root `.env`) is
  the usual cause.
- The web app never answers: `tail -30 /tmp/blog-web.log`, then `bun run type-check`.
- `/api/health` returns 503: a check is `down`. `api` down means the web app cannot reach `localhost:3101`, so check
  `NEXT_PUBLIC_API_URL`.
- A port is taken: `lsof -ti tcp:3100,3101` and pick other ports.

## Drive

Always run the health check, then the checks in `features/README.md` for every feature your change touches:

```sh
curl -s -w ' %{http_code}\n' localhost:3100/api/health
```

Expect 200 with `"api":{"status":"ok"`. `db` and `clerk` read `degraded` because they are not configured. For
a UI change, also open `http://localhost:3100` in a browser and run `bun run verify:e2e`. Every other feature is
in `docs/feature-map.md`.

## Evidence

Paste each command and its output line under `## Evidence` in the PR, next to the `VERIFY …` lines that
`bun run verify` prints. Add screenshots for a visual change.

## Cleanup

```sh
kill $web $api
git checkout apps/web/next-env.d.ts && rm -f apps/web/AGENTS.md   # `next dev` writes both
```
