/**
 * schema.org JSON-LD for search engines and AI answer engines.
 *
 * Every fact here is already in the code: the prices come from
 * FALLBACK_PRICING_TIERS (which mirror the API), the URLs from the canonical
 * host. Never add ratings, review counts or user numbers the product cannot
 * show. The Person and Organization @ids are shared with Lorenzo's other sites
 * so engines see one author and one company.
 */
import { FALLBACK_PRICING_TIERS } from '../app/pricing/tiers'
import { PRODUCTION_SITE_URL } from './site-url'

export const PERSON_ID = 'https://lscaturchio.xyz/#person'
export const ORGANIZATION_ID = 'https://vivancedata.com/#organization'

const SITE_URL = `${PRODUCTION_SITE_URL}/`

const PERSON = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Lorenzo Scaturchio',
  url: 'https://lscaturchio.xyz',
  sameAs: ['https://github.com/gr8monk3ys', 'https://linkedin.com/in/lorenzo-scaturchio'],
}

const ORGANIZATION = {
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: 'VivanceData',
  url: 'https://vivancedata.com',
  founder: { '@id': PERSON_ID },
}

export const SITE_DESCRIPTION =
  'Blog AI is an AI writing tool for founders and lean marketing teams: train your brand voice once, then generate SEO blog posts, books and campaign copy.'

export function homeJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}#website`,
        name: 'Blog AI',
        url: SITE_URL,
        publisher: { '@id': ORGANIZATION_ID },
      },
      {
        '@type': 'WebApplication',
        '@id': `${SITE_URL}#app`,
        name: 'Blog AI',
        description: SITE_DESCRIPTION,
        url: SITE_URL,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        offers: FALLBACK_PRICING_TIERS.map((tier) => ({
          '@type': 'Offer',
          name: tier.name,
          price: String(tier.price_monthly),
          priceCurrency: 'USD',
          url: `${PRODUCTION_SITE_URL}/pricing`,
        })),
        creator: { '@id': PERSON_ID },
        publisher: { '@id': ORGANIZATION_ID },
      },
      PERSON,
      ORGANIZATION,
    ],
  }
}

export function faqJsonLd(faq: ReadonlyArray<{ q: string; a: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
}

export function blogPostingJsonLd(post: {
  title: string
  excerpt: string
  date: string
  slug: string
}) {
  const url = `${PRODUCTION_SITE_URL}/blog/${post.slug}`
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    url,
    mainEntityOfPage: url,
    author: { '@id': ORGANIZATION_ID },
    publisher: ORGANIZATION,
  }
}
