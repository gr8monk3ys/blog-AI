import { clerkSetup } from '@clerk/testing/playwright'

/** Fetches a Clerk testing token, which lets the browser past Clerk's bot protection. */
export default async function globalSetup(): Promise<void> {
  if (!process.env.CLERK_SECRET_KEY?.startsWith('sk_test_')) {
    throw new Error('Signed-in journeys need a development CLERK_SECRET_KEY (sk_test_...).')
  }
  await clerkSetup()
}
