# Top features

The five things a visitor must be able to do, each with the check the `verify` skill's Drive step runs, against the
web app on :3100 and the API on :3101 (no secrets). Every other feature, including the signed-in ones, is in
`docs/feature-map.md`. `doc-gardening` reruns these weekly and fixes this file when one drifts.

| Feature | Check | Expect |
|---|---|---|
| Land on the product | `curl -s localhost:3100/ \| grep -o '<title>[^<]*</title>'` | `<title>Blog AI — Brand-Consistent AI Content</title>` |
| The web app reaches the API | `curl -s localhost:3100/api/health` | `"api":{"status":"ok"` |
| See the plans and prices | `curl -s localhost:3101/api/payments/pricing \| head -c 40` and `/pricing` on :3100 | `{"success":true,"tiers":[`, and the page names Starter |
| Browse the AI tools | `curl -s localhost:3100/tools \| grep -o 'Free Only' \| head -1` | `Free Only` |
| Follow the blog | `curl -s -o /dev/null -w '%{http_code} %{content_type}' localhost:3100/rss` | `200 application/rss+xml; charset=utf-8` |
