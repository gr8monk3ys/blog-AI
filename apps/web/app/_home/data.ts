// Static marketing content for the homepage (features, steps, pricing, trust
// line, tool categories, capabilities). Extracted from HomePageClient.tsx so
// the page component stays focused on layout rather than copy. The notebook
// sets every list as hairline-divided rows with a mono label in the margin
// (DESIGN.md → Components → Cards / Rows), so the entries carry no icons.

import type { ToolCategory } from '../../types/tools'
import { features, type FeatureName } from '../../lib/features'
import { RESEARCH_MODE_FEATURE } from '../pricing/tiers'

/** Entries whose `feature` flag is off are not advertised (see lib/features.ts). */
export function advertised<T extends { feature?: FeatureName }>(items: T[]): T[] {
  return items.filter((item) => !item.feature || features[item.feature])
}

export interface Feature {
  number: string
  title: string
  description: string
  feature?: FeatureName
}

export const FEATURES: Feature[] = [
  {
    number: '01',
    title: 'Brand Voice Training',
    description:
      'Turn your best writing into reusable guidance for every draft. Keep tone, vocabulary, and positioning consistent across blogs, landing pages, and campaign copy.',
  },
  {
    number: '02',
    title: 'SEO Content Production',
    description:
      'Generate structured blog posts, landing page copy, and campaign assets with built-in outlines, keyword targeting, and publish-ready formatting.',
  },
  {
    number: '03',
    title: 'Bulk Campaign Workflows',
    description:
      'Queue up multiple topics, estimate cost before you run, and produce batches of content for publishing calendars without managing prompts one by one.',
  },
  {
    number: '04',
    title: 'Research & Fact-Checking',
    feature: 'webResearch',
    description:
      'Drafts pull from live web sources via SerpAPI, Tavily, and Metaphor. Claims are extracted and cross-referenced automatically so you publish with confidence scores, not guesswork.',
  },
]

export interface Step {
  number: string
  title: string
  description: string
}

export const STEPS: Step[] = [
  {
    number: '01',
    title: 'Capture Your Brand Voice',
    description:
      'Save your tone, vocabulary, audience, and sample copy so every output starts from your positioning instead of a blank prompt.',
  },
  {
    number: '02',
    title: 'Run A Repeatable Workflow',
    description:
      'Choose a content workflow, add topics and keywords, and generate SEO-ready drafts in bulk when needed.',
  },
  {
    number: '03',
    title: 'Review And Publish Faster',
    description:
      'Export, edit, and publish with less rewriting because the content already matches your structure, angle, and voice.',
  },
]

export interface PricingTier {
  name: string
  price: string
  period: string
  description: string
  features: string[]
  cta: string
  href: string
  highlighted: boolean
}

export const PRICING_TIERS: PricingTier[] = [
  {
    name: 'Free',
    price: '$0',
    period: '/month',
    description: 'For testing the core workflow before you commit.',
    features: [
      '5 generations per month',
      'Basic blog generation',
      'Starter SEO workflow access',
      'Standard support',
    ],
    cta: 'Start Free',
    href: '/sign-up',
    highlighted: false,
  },
  {
    name: 'Starter',
    price: '$19',
    period: '/month',
    description: 'For solo operators publishing on a real schedule.',
    features: [
      'Everything in Free',
      '50 generations per month',
      'Book generation',
      RESEARCH_MODE_FEATURE,
      'Export formats (JSON, CSV, Markdown)',
      'Priority support',
    ],
    cta: 'Choose Starter',
    href: '/pricing',
    highlighted: false,
  },
  {
    name: 'Pro',
    price: '$49',
    period: '/month',
    description: 'For lean marketing teams running brand-safe content ops.',
    features: [
      'Everything in Starter',
      '200 generations per month',
      'All content types',
      'Brand voice training',
      'Bulk generation',
      'Priority support',
    ],
    cta: 'Choose Pro',
    href: '/pricing',
    highlighted: true,
  },
]

export interface Stat {
  value: string
  label: string
}

/** The trust line under the masthead, set as one row of wall labels. */
export const SOCIAL_STATS: Stat[] = [
  { value: '29+', label: 'AI writing tools and templates' },
  { value: '2', label: 'AI providers (OpenAI, Anthropic)' },
  { value: 'bulk', label: 'CSV-powered batch generation' },
  { value: 'brand', label: 'voice training with scoring' },
]

export interface ToolCategoryLink {
  key: ToolCategory
  label: string
}

/** Tag lists are not chips: one line of wall-label links (DESIGN.md → Chips). */
export const TOOL_CATEGORY_LINKS: ToolCategoryLink[] = [
  { key: 'blog', label: 'Blog & Articles' },
  { key: 'seo', label: 'SEO & Keywords' },
  { key: 'email', label: 'Email & Outreach' },
  { key: 'social-media', label: 'Social Media' },
  { key: 'business', label: 'Business & Strategy' },
  { key: 'naming', label: 'Naming & Branding' },
  { key: 'video', label: 'Video Scripts' },
  { key: 'rewriting', label: 'Rewriting & Editing' },
]

export interface Capability {
  title: string
  description: string
  tier: 'Starter+' | 'Pro'
  feature?: FeatureName
}

export const CAPABILITIES: Capability[] = [
  {
    title: 'Brand Voice Training',
    description: 'Train on your own samples, then score every draft against the voice you saved.',
    tier: 'Pro',
  },
  {
    title: 'Bulk Generation',
    description: 'Upload a CSV of topics and produce a batch of drafts in one run.',
    tier: 'Pro',
  },
  {
    title: 'Book Generation',
    description: 'Full chapter-by-chapter book drafts with structured outlines and section hierarchy.',
    tier: 'Starter+',
  },
  {
    title: 'AI Image Generation',
    description: 'DALL-E 3 and Stability AI illustrations generated alongside your content.',
    tier: 'Pro',
    feature: 'imageGeneration',
  },
  {
    title: 'Live Web Research',
    description: 'SerpAPI, Tavily AI, and Metaphor search integrated into the drafting pipeline.',
    tier: 'Starter+',
    feature: 'webResearch',
  },
  {
    title: 'Fact-Checking',
    description: 'Claims extracted and cross-referenced against sources with confidence scores.',
    tier: 'Pro',
    feature: 'webResearch',
  },
  {
    title: 'Export & Publish',
    description: 'JSON, CSV, Markdown, and ZIP exports for any publishing workflow.',
    tier: 'Starter+',
  },
]
