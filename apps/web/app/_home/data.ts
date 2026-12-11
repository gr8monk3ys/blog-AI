// Static marketing content for the homepage (benefits, steps, pricing, tool
// categories, capabilities). Kept out of HomePageClient.tsx so the page
// component stays focused on layout rather than copy. Copy is sentence case
// and says only what the app does; flagged capabilities go through
// `advertised()` so a page never sells what the API will refuse.

import type { ToolCategory } from '../../types/tools'
import { features, type FeatureName } from '../../lib/features'
import { RESEARCH_MODE_FEATURE } from '../pricing/tiers'

/** Entries whose `feature` flag is off are not advertised (see lib/features.ts). */
export function advertised<T extends { feature?: FeatureName }>(items: T[]): T[] {
  return items.filter((item) => !item.feature || features[item.feature])
}

export interface Benefit {
  title: string
  description: string
  feature?: FeatureName
}

/**
 * What the proofing desk promises, in plain words, under the example proof.
 * It replaces the spec-sheet strip ("2 AI providers", "29+ tools"): each line
 * says what a team gets, and each is something the app does today.
 */
export const BENEFITS: Benefit[] = [
  {
    title: 'Starts from your voice',
    description:
      'Every draft is written from the tone, vocabulary and sample copy you saved, not from a blank prompt.',
  },
  {
    title: 'Checks itself against it',
    description:
      'Each draft gets a voice-match score for tone, vocabulary and style, with suggestions where it drifts.',
  },
  {
    title: 'Ready for search',
    description:
      'Outlines, keyword targeting and headings come with the draft, so it is structured before anyone edits it.',
  },
  {
    title: 'Sources you can check',
    feature: 'webResearch',
    description:
      'Drafts can pull from live web sources, and claims are cross-checked so you see what was verified.',
  },
  {
    title: 'Written by Claude',
    description:
      'Claude is the default model. OpenAI is there too, if your team prefers it.',
  },
]

export interface Step {
  number: string
  title: string
  description: string
}

export const STEPS: Step[] = [
  {
    number: '1',
    title: 'Save your voice',
    description:
      'Paste a few pieces you are proud of, plus your audience and the words you avoid. Blog AI turns them into a voice profile.',
  },
  {
    number: '2',
    title: 'Run the workflow',
    description:
      'Pick a content type, add a topic and a keyword, or upload a CSV of topics to draft a batch in one run.',
  },
  {
    number: '3',
    title: 'Read, then publish',
    description:
      'Check the score and the suggestions, make the edits that matter, and export to wherever you publish.',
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
    cta: 'Start free',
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

export interface ToolCategoryLink {
  key: ToolCategory
  label: string
}

export const TOOL_CATEGORY_LINKS: ToolCategoryLink[] = [
  { key: 'blog', label: 'Blog & articles' },
  { key: 'seo', label: 'SEO & keywords' },
  { key: 'email', label: 'Email & outreach' },
  { key: 'social-media', label: 'Social media' },
  { key: 'business', label: 'Business & strategy' },
  { key: 'naming', label: 'Naming & branding' },
  { key: 'video', label: 'Video scripts' },
  { key: 'rewriting', label: 'Rewriting & editing' },
]

export interface Capability {
  title: string
  description: string
  tier: 'Starter+' | 'Pro'
  feature?: FeatureName
}

export const CAPABILITIES: Capability[] = [
  {
    title: 'Brand voice training',
    description: 'Train on your own samples, then score every draft against the voice you saved.',
    tier: 'Pro',
  },
  {
    title: 'Bulk generation',
    description: 'Upload a CSV of topics and produce a batch of drafts in one run.',
    tier: 'Pro',
  },
  {
    title: 'Book generation',
    description: 'Full chapter-by-chapter book drafts with structured outlines and section hierarchy.',
    tier: 'Starter+',
  },
  {
    title: 'Image generation',
    description: 'DALL-E 3 and Stability AI illustrations generated alongside your content.',
    tier: 'Pro',
    feature: 'imageGeneration',
  },
  {
    title: 'Live web research',
    description: 'SerpAPI, Tavily AI, and Metaphor search integrated into the drafting pipeline.',
    tier: 'Starter+',
    feature: 'webResearch',
  },
  {
    title: 'Fact-checking',
    description: 'Claims extracted and cross-referenced against sources with confidence scores.',
    tier: 'Pro',
    feature: 'webResearch',
  },
  {
    title: 'Export and publish',
    description: 'JSON, CSV, Markdown, and ZIP exports for any publishing workflow.',
    tier: 'Starter+',
  },
]
