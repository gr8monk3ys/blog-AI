# Changelog

## [1.2.0](https://github.com/gr8monk3ys/blog-ai/compare/v1.1.2...v1.2.0) (2026-12-12)


### Features

* **seo:** canonicals, AI-crawler robots, JSON-LD and llms.txt ([#298](https://github.com/gr8monk3ys/blog-ai/issues/298)) ([5efab4a](https://github.com/gr8monk3ys/blog-ai/commit/5efab4a1042aa25040e36d0d8df5b5714818970d))
* **web:** propose the proofing desk identity for the landing page ([#299](https://github.com/gr8monk3ys/blog-ai/issues/299)) ([c1bf6d3](https://github.com/gr8monk3ys/blog-ai/commit/c1bf6d33540b70c5c9be2110fd37a7d9a725d632))
* **web:** show the narrated demo video under the homepage hero ([#302](https://github.com/gr8monk3ys/blog-ai/issues/302)) ([6423d6c](https://github.com/gr8monk3ys/blog-ai/commit/6423d6c047cb6307b4dcc29004c613060d13384f))


### Performance

* **web:** bring the home document back under its byte budget ([#301](https://github.com/gr8monk3ys/blog-ai/issues/301)) ([3bcaa88](https://github.com/gr8monk3ys/blog-ai/commit/3bcaa88406c1b91c1f404243ff4c317edcdf27df))

## [1.1.2](https://github.com/gr8monk3ys/blog-ai/compare/v1.1.1...v1.1.2) (2026-12-10)


### Bug Fixes

* **web:** stop advertising research, fact-checking and images the API can't do ([#290](https://github.com/gr8monk3ys/blog-ai/issues/290)) ([ede7d81](https://github.com/gr8monk3ys/blog-ai/commit/ede7d819d3aa95cba741f67ee946dd90f1efd067))

## [1.1.1](https://github.com/gr8monk3ys/blog-ai/compare/v1.1.0...v1.1.1) (2026-12-08)


### Bug Fixes

* **ci:** deploy watchdog recognises Vercel's per-project environments ([#285](https://github.com/gr8monk3ys/blog-ai/issues/285)) ([09addfe](https://github.com/gr8monk3ys/blog-ai/commit/09addfebbaa56e279b2d3979b0227c9d9a343b24))

## [1.1.0](https://github.com/gr8monk3ys/blog-ai/compare/v1.0.0...v1.1.0) (2026-12-08)


### Features

* make Claude the default text provider; gate images and KB on their keys ([#270](https://github.com/gr8monk3ys/blog-ai/issues/270)) ([3cc4756](https://github.com/gr8monk3ys/blog-ai/commit/3cc4756f9cf1e8dc2f0b0761181573074e289db2))

## [1.0.0](https://github.com/gr8monk3ys/blog-AI/compare/v0.2.2...v1.0.0) (2026-12-02)


### ⚠ BREAKING CHANGES

* **auth:** production needs BETTER_AUTH_SECRET, BETTER_AUTH_URL, RESEND_API_KEY and EMAIL_FROM on the web app, AUTH_JWKS_URL, AUTH_JWT_ISSUER and AUTH_JWT_AUDIENCE on the API, and migration 011 applied. Existing Clerk accounts are not migrated.

### Features

* **auth:** replace Clerk with Better Auth; move to blog-ai.lscaturchio.xyz ([#261](https://github.com/gr8monk3ys/blog-AI/issues/261)) ([272b326](https://github.com/gr8monk3ys/blog-AI/commit/272b326e2b632796f25d00e9fc67268ec754b37e))
* serve the FastAPI app from the web project under /backend ([#265](https://github.com/gr8monk3ys/blog-AI/issues/265)) ([ab6141f](https://github.com/gr8monk3ys/blog-AI/commit/ab6141f4286bbaaf0989aef1a9c560b770818e5c))


### Bug Fixes

* **api:** default Claude to claude-sonnet-5-5 and drop settings current models reject ([#268](https://github.com/gr8monk3ys/blog-AI/issues/268)) ([478373e](https://github.com/gr8monk3ys/blog-AI/commit/478373e170a0b1ab82a0b6ba140ca01c13ea09a0))


### Reverts

* keep Clerk (undo Better Auth migration [#261](https://github.com/gr8monk3ys/blog-AI/issues/261)) ([#269](https://github.com/gr8monk3ys/blog-AI/issues/269)) ([ec310a8](https://github.com/gr8monk3ys/blog-AI/commit/ec310a8f31d2764780c9ac427e7affabab46a5de))

## [0.2.2](https://github.com/gr8monk3ys/blog-AI/compare/v0.2.1...v0.2.2) (2026-11-25)


### Bug Fixes

* **api:** keep API keys and conversations in Postgres when DATABASE_URL is set ([#257](https://github.com/gr8monk3ys/blog-AI/issues/257)) ([375b463](https://github.com/gr8monk3ys/blog-AI/commit/375b46362762543d5698afc45db6e788dba9e922))
* keep query strings out of Vercel Analytics ([#244](https://github.com/gr8monk3ys/blog-AI/issues/244)) ([f02cfc3](https://github.com/gr8monk3ys/blog-AI/commit/f02cfc38b0470b238fd0425e35a524695f7001cc))
* **pricing:** gate research copy on capability and show checkout unavailable ([#256](https://github.com/gr8monk3ys/blog-AI/issues/256)) ([02c4982](https://github.com/gr8monk3ys/blog-AI/commit/02c4982c18190736c996ccd362de7a973e50bd45))
* **seo:** list only public pages in the sitemap ([#248](https://github.com/gr8monk3ys/blog-AI/issues/248)) ([fceffe1](https://github.com/gr8monk3ys/blog-AI/commit/fceffe1ac846220b8689321ef9b9db8d2b15381c))
* site-wide crash with Clerk 7, Stripe webhooks failing, usage never recorded ([#247](https://github.com/gr8monk3ys/blog-AI/issues/247)) ([b77626d](https://github.com/gr8monk3ys/blog-AI/commit/b77626deadf6eebdcc67af7d1db1afde19274137))
* **web:** send public pages as finished HTML, not behind the workspace spinner ([#254](https://github.com/gr8monk3ys/blog-AI/issues/254)) ([ac60231](https://github.com/gr8monk3ys/blog-AI/commit/ac60231f92e0eb648282c7f8cfb7ac2992ecd870))
* **web:** stop console errors on /pricing and /tools for signed-out visitors ([#251](https://github.com/gr8monk3ys/blog-AI/issues/251)) ([c411829](https://github.com/gr8monk3ys/blog-AI/commit/c41182994e775f4e59aa905a13b0b7ccd849c7d5))

## [0.2.1](https://github.com/gr8monk3ys/blog-AI/compare/v0.2.0...v0.2.1) (2026-11-10)


### Bug Fixes

* **deps:** bump certifi to 2026.10.19 in apps/api ([#231](https://github.com/gr8monk3ys/blog-AI/issues/231)) ([6fa5963](https://github.com/gr8monk3ys/blog-AI/commit/6fa5963c72da015bad18c6210ba37e7982da0b5b))

## [0.2.0](https://github.com/gr8monk3ys/blog-AI/compare/v0.1.0...v0.2.0) (2026-10-21)


### Features

* **design:** Manuscript notebook tokens, fonts, primitives, brand and enforcement ([#227](https://github.com/gr8monk3ys/blog-AI/issues/227)) ([760fb92](https://github.com/gr8monk3ys/blog-AI/commit/760fb92ff717ba9dae6d31e9b9586c9a69c3fc57))
* **design:** marketing and public pages on the notebook ([#229](https://github.com/gr8monk3ys/blog-AI/issues/229)) ([9ef27b7](https://github.com/gr8monk3ys/blog-AI/commit/9ef27b788be6d3c1d740a26afb5541b362c82af3))


### Bug Fixes

* truthful deployment docs, feature flags, web health endpoint and env audit ([#226](https://github.com/gr8monk3ys/blog-AI/issues/226)) ([f7fdad0](https://github.com/gr8monk3ys/blog-AI/commit/f7fdad0dda55f582e0ed00d9f33100a7f52e7629))

## 0.1.0 (2026-10-13)


### Features

* **research:** add SerpBase as an optional Google SERP provider ([#172](https://github.com/gr8monk3ys/blog-AI/issues/172)) ([b8c1faf](https://github.com/gr8monk3ys/blog-AI/commit/b8c1faff81cb022983cb24718857d6a783ded0d8))


### Build System

* **release:** start versioning at 0.1.0, not 1.0.0 ([#224](https://github.com/gr8monk3ys/blog-AI/issues/224)) ([63748ff](https://github.com/gr8monk3ys/blog-AI/commit/63748ff22b515f61a76b52968d1dc3d54c6a947f))
