import type { Metadata } from 'next'
import PricingPageClient from './PricingPageClient'
import { loadPricingTiers } from './tiers'
import { PRICING_FAQ } from './faq'
import JsonLd from '../../components/JsonLd'
import { faqJsonLd } from '../../lib/structured-data'

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'Compare plans for Blog AI and choose the right tier for content generation limits, features, and billing options.',
  alternates: { canonical: '/pricing' },
}

export default async function PricingPage() {
  // Resolved on the server so the plan cards are in the document. See the note
  // on FALLBACK_PRICING_TIERS in ./tiers for why this is not a client fetch.
  const initialTiers = await loadPricingTiers()

  // The FAQ is shown on the page, so it may also be marked up as FAQPage.
  return (
    <>
      <JsonLd data={faqJsonLd(PRICING_FAQ)} />
      <PricingPageClient initialTiers={initialTiers} />
    </>
  )
}
