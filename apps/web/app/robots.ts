import type { MetadataRoute } from 'next'
import { PRODUCTION_SITE_URL } from '../lib/site-url'

/**
 * Search engines and the bots behind AI answers (ChatGPT search, Claude,
 * Perplexity, Gemini, Copilot) may read every public page; they can only cite
 * what they can fetch. A bot that matches a named group ignores the `*` group,
 * so every group repeats the same private paths.
 */
export const AI_AND_SEARCH_BOTS = [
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
]

// Signed-in workspaces (lib/protected-routes.ts) and the auth pages. /tools and
// /tools/category/* are public; the per-tool workspace /tools/<slug> is not.
// /brand/*.svg are public logo files, so only the brand pages are listed.
const PRIVATE_PATHS = [
  '/api/',
  '/admin',
  '/auth',
  '/sign-in',
  '/sign-up',
  '/onboarding',
  '/history',
  '/brand$',
  '/brand/train',
  '/brand/score',
  '/bulk',
  '/remix',
  '/analytics',
  '/tools/',
  '/templates',
  '/plagiarism',
  '/images',
  '/settings',
  '/social',
  '/generate',
  '/knowledge',
  '/team',
]

export default function robots(): MetadataRoute.Robots {
  const group = { allow: ['/', '/tools/category/'], disallow: PRIVATE_PATHS }
  return {
    rules: [
      { userAgent: '*', ...group },
      { userAgent: AI_AND_SEARCH_BOTS, ...group },
    ],
    sitemap: `${PRODUCTION_SITE_URL}/sitemap.xml`,
  }
}
