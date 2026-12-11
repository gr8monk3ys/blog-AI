import type { Metadata } from 'next'
import HomePageClient from './HomePageClient'
import JsonLd from '../components/JsonLd'
import { SITE_DESCRIPTION, homeJsonLd } from '../lib/structured-data'

export const metadata: Metadata = {
  title: {
    absolute: 'Blog AI — Brand-Consistent AI Content for Marketing Teams',
  },
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/' },
}

export default function HomePage() {
  return (
    <>
      <JsonLd data={homeJsonLd()} />
      <HomePageClient />
    </>
  )
}
