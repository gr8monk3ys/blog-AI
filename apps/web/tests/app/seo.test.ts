import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import robots, { AI_AND_SEARCH_BOTS } from '../../app/robots'
import { metadata as homeMetadata } from '../../app/page'
import { FALLBACK_PRICING_TIERS } from '../../app/pricing/tiers'
import { PRICING_FAQ } from '../../app/pricing/faq'
import { PRODUCTION_SITE_URL } from '../../lib/site-url'
import { PROTECTED_ROUTE_PATTERNS } from '../../lib/protected-routes'
import {
  PERSON_ID,
  ORGANIZATION_ID,
  blogPostingJsonLd,
  faqJsonLd,
  homeJsonLd,
} from '../../lib/structured-data'

/**
 * Search engines and AI answer engines (ChatGPT search, Claude, Perplexity,
 * Gemini) can only cite pages they may crawl and understand. These tests pin
 * what the crawlers are told: which bots may read the site, which paths stay
 * private, and the facts the structured data states about the product.
 */

type Rule = { userAgent?: string | string[]; allow?: string | string[]; disallow?: string | string[] }

const asList = (value: string | string[] | undefined): string[] =>
  value === undefined ? [] : Array.isArray(value) ? value : [value]

describe('robots.txt', () => {
  const result = robots()
  const rules: Rule[] = Array.isArray(result.rules) ? result.rules : [result.rules]

  it('lets every search and AI answer bot read the public site', () => {
    const named = rules.flatMap((rule) => asList(rule.userAgent))
    for (const bot of [
      'OAI-SearchBot',
      'ChatGPT-User',
      'GPTBot',
      'Claude-SearchBot',
      'Claude-User',
      'ClaudeBot',
      'PerplexityBot',
      'Perplexity-User',
      'Google-Extended',
      'Applebot-Extended',
      'Bingbot',
      'DuckAssistBot',
      'Amzn-SearchBot',
      'MistralAI-User',
    ]) {
      expect(AI_AND_SEARCH_BOTS).toContain(bot)
      expect(named).toContain(bot)
    }
    expect(named).toContain('*')
  })

  it('gives every group the same private paths, since a named group replaces *', () => {
    const disallows = rules.map((rule) => asList(rule.disallow).sort())
    expect(disallows[0]).toEqual(expect.arrayContaining(['/api/', '/sign-in', '/history', '/generate']))
    for (const list of disallows) expect(list).toEqual(disallows[0])
    for (const rule of rules) expect(asList(rule.allow)).toContain('/')
  })

  it('keeps every signed-in workspace out of the crawl', () => {
    const disallowed = asList(rules[0].disallow)
    for (const pattern of PROTECTED_ROUTE_PATTERNS) {
      if (typeof pattern !== 'string') continue
      const prefix = pattern.replace('(.*)', '')
      expect(disallowed.some((path) => path.startsWith(prefix))).toBe(true)
    }
  })

  it('points at the sitemap on the canonical host', () => {
    expect(result.sitemap).toBe(`${PRODUCTION_SITE_URL}/sitemap.xml`)
  })
})

describe('home metadata', () => {
  it('declares the canonical URL and a full-length title and description', () => {
    expect(homeMetadata.alternates?.canonical).toBe('/')
    const title = (homeMetadata.title as { absolute: string }).absolute
    expect(title.length).toBeGreaterThanOrEqual(50)
    expect(title.length).toBeLessThanOrEqual(60)
    const description = homeMetadata.description ?? ''
    expect(description.length).toBeGreaterThanOrEqual(120)
    expect(description.length).toBeLessThanOrEqual(160)
  })
})

describe('structured data', () => {
  const graph = homeJsonLd()['@graph'] as Array<Record<string, unknown>>
  const byType = (type: string) => graph.find((node) => node['@type'] === type)

  it('describes the app with only the prices the code charges', () => {
    const app = byType('WebApplication')
    expect(app).toMatchObject({
      name: 'Blog AI',
      url: `${PRODUCTION_SITE_URL}/`,
      operatingSystem: 'Web',
      creator: { '@id': PERSON_ID },
      publisher: { '@id': ORGANIZATION_ID },
    })
    const prices = (app?.offers as Array<{ price: string }>).map((offer) => offer.price)
    expect(prices).toEqual(FALLBACK_PRICING_TIERS.map((tier) => String(tier.price_monthly)))
    expect(app).not.toHaveProperty('aggregateRating')
  })

  it('names the person and the company with the shared @ids', () => {
    expect(byType('Person')).toMatchObject({
      '@id': 'https://lscaturchio.xyz/#person',
      name: 'Lorenzo Scaturchio',
      url: 'https://lscaturchio.xyz',
    })
    expect(byType('Organization')).toMatchObject({
      '@id': 'https://vivancedata.com/#organization',
      founder: { '@id': PERSON_ID },
    })
    expect(byType('WebSite')).toMatchObject({ url: `${PRODUCTION_SITE_URL}/` })
  })

  it('mirrors the FAQ the pricing page shows', () => {
    const faq = faqJsonLd(PRICING_FAQ)
    expect(faq.mainEntity).toHaveLength(PRICING_FAQ.length)
    expect(faq.mainEntity[0]).toMatchObject({
      '@type': 'Question',
      name: PRICING_FAQ[0].q,
      acceptedAnswer: { '@type': 'Answer', text: PRICING_FAQ[0].a },
    })
  })

  it('marks a blog post up as a BlogPosting at its canonical URL', () => {
    const post = blogPostingJsonLd({
      title: 'How SEO score works',
      excerpt: 'What the score measures.',
      date: '2026-10-01',
      slug: 'how-seo-score-works',
    })
    expect(post).toMatchObject({
      '@type': 'BlogPosting',
      headline: 'How SEO score works',
      datePublished: '2026-10-01',
      url: `${PRODUCTION_SITE_URL}/blog/how-seo-score-works`,
      publisher: { '@id': ORGANIZATION_ID },
    })
  })
})

describe('llms.txt', () => {
  const text = readFileSync(join(__dirname, '../../public/llms.txt'), 'utf8')

  it('opens with the name and a one-line summary', () => {
    expect(text.startsWith('# Blog AI\n\n> ')).toBe(true)
    expect(text).toContain('https://lscaturchio.xyz')
  })

  it('quotes the same monthly prices as the plans', () => {
    for (const tier of FALLBACK_PRICING_TIERS) {
      expect(text).toContain(`${tier.name}: $${tier.price_monthly}/month`)
    }
  })
})
