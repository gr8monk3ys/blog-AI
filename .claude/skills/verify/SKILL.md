---
name: verify
description: Boots the blog-AI FastAPI API and the Next.js dev server side by side with no secrets and checks the API's /health, the web app's /api/health and the home page.
---

# Verify the running app

Needs no `.env`, database or Clerk keys: the API runs in dev mode with a dummy
OpenAI key and the web app falls back to in-memory storage. Do not create a
populated `.env` for this (it makes `/health` report `degraded`).

Install: `bun install --frozen-lockfile && (cd apps/api && uv sync --frozen)`

Start both, probe and stop, in one shell (ports are free to change):

```sh
(cd apps/api && PORT=3101 DEV_MODE=true OPENAI_API_KEY=test exec uv run --frozen python server.py >/dev/null 2>&1) & api=$!
NEXT_PUBLIC_API_URL=http://localhost:3101 PORT=3100 bun dev >/dev/null 2>&1 & web=$!
until curl -fs -o /dev/null localhost:3101/health; do sleep 1; done
until curl -s -o /dev/null localhost:3100/api/health; do sleep 1; done
curl -s localhost:3101/health | head -c 60; echo
curl -s -w ' %{http_code}\n' localhost:3100/api/health
curl -s localhost:3100/ | grep -o '<title>[^<]*</title>'
kill $web $api
```

Expected:

- API: `{"status":"healthy","version":"...`
- Web: HTTP 200 and `"checks":{"db":{"status":"degraded"},"api":{"status":"ok",...},"clerk":{"status":"degraded"}}`.
  `db` and `clerk` are `degraded` because they are not configured; `api` must be `ok`,
  which proves the web app reached the API. Any `down` gives a 503.
- `<title>Blog AI — Brand-Consistent AI Content</title>`

`next dev` rewrites `apps/web/next-env.d.ts` and writes `apps/web/AGENTS.md`; do not
commit either as part of an unrelated change. For a UI change, also open
`http://localhost:3100` in a browser, and run `bun run verify:e2e`.
