import type { Metadata, Viewport } from 'next'
import HomePageClient from './HomePageClient'
import JsonLd from '../components/JsonLd'
import { homeJsonLd } from '../lib/structured-data'

export const metadata: Metadata = {
  title: {
    absolute: 'Blog AI — Drafts your editor doesn’t have to rewrite',
  },
  description:
    'Blog AI learns your brand’s voice from writing you’ve already published, drafts SEO posts in it, and scores every draft against it.',
  alternates: { canonical: '/' },
}

// The home page is the proofing desk (DESIGN.md → Proposal), so the browser
// chrome matches its cool desk rather than the notebook's warm paper.
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f7fa' },
    { media: '(prefers-color-scheme: dark)', color: '#121317' },
  ],
}

export default function HomePage() {
  return (
    <>
      <JsonLd data={homeJsonLd()} />
      <HomePageClient />
    </>
  )
}
