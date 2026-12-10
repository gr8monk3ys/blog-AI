import { clerk } from '@clerk/testing/playwright'
import { expect, test } from '@playwright/test'

/**
 * A real Clerk session, not a mocked one: the test user lives in the blog-ai
 * development instance (e2e+clerk_test@example.com, no password). clerk.signIn
 * finds it by email and signs in with a backend-issued ticket.
 */
const TEST_USER = process.env.E2E_CLERK_USER_EMAIL ?? 'e2e+clerk_test@example.com'

test('a signed-out visitor to /history is sent to sign in', async ({ page }) => {
  await page.goto('/history')
  await expect(page).toHaveURL(/\/sign-in/)
})

test('a signed-in user reaches their content history', async ({ page }) => {
  await page.goto('/')
  await clerk.signIn({ page, emailAddress: TEST_USER })

  await page.goto('/history')

  await expect(page).toHaveURL(/\/history$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Content History' })).toBeVisible()
})
