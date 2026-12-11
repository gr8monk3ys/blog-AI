import type { Metadata } from 'next'

import PrivacyPageClient from './PrivacyPageClient'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Learn how Blog AI collects, uses, and protects your personal information.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage(): React.ReactElement {
  return <PrivacyPageClient />
}
