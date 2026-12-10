import { defineConfig } from '@playwright/test'

import base from './playwright.config'

/**
 * The signed-in journeys: a real session against Clerk's development instance.
 * Needs NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and a development CLERK_SECRET_KEY
 * (CI reads it from the CLERK_TESTING_SECRET_KEY secret). The main suite runs
 * with no Clerk keys, so these live in their own config and their own dev server.
 */
export default defineConfig({
  ...base,
  testDir: './e2e/signed-in',
  testIgnore: [],
  globalSetup: './e2e/signed-in/global-setup.ts',
  // Its own folder: Playwright empties outputDir at start, and the main run's
  // screenshots in test-results/ are uploaded as ui-evidence after this runs.
  outputDir: 'test-results/signed-in',
  reporter: [['list'], ['json', { outputFile: 'reports/e2e-signed-in.json' }]],
})
