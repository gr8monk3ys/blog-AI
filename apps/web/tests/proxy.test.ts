// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPathMatcher } from '@clerk/shared/pathMatcher'
import { NextRequest, NextResponse, type NextFetchEvent } from 'next/server'

/**
 * `proxy.ts` is the request gate for every page: it mints the CSP nonce and
 * decides who reaches a protected route. It reads its configuration from the
 * environment at import time, so each test stubs the env, resets the module
 * registry and imports it fresh.
 *
 * Clerk is replaced by a stand-in whose route matcher is Clerk's own
 * `createPathMatcher` (what `createRouteMatcher` wraps), so protected-route
 * semantics are the real ones; only the auth decision is scripted.
 */

type ClerkHandler = (
  auth: { protect: () => Promise<void> },
  req: NextRequest,
) => Promise<void> | void

const clerk = vi.hoisted(() => ({
  protect: vi.fn(async () => {}),
  // What the wrapped middleware resolves to after running the handler.
  result: undefined as Response | undefined,
}))

vi.mock('@clerk/nextjs/server', () => ({
  createRouteMatcher: (patterns: (string | RegExp)[]) => {
    const match = createPathMatcher(patterns)
    return (req: NextRequest) => match(req.nextUrl.pathname)
  },
  clerkMiddleware:
    (handler: ClerkHandler) => async (req: NextRequest) => {
      await handler({ protect: clerk.protect }, req)
      return clerk.result
    },
}))

const event = {} as NextFetchEvent
const ORIGIN = 'https://blog.example.test'

async function loadProxy(env: Record<string, string>) {
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value)
  vi.resetModules()
  return (await import('../proxy')).default
}

const noClerk = {
  NODE_ENV: 'test',
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: '',
  CLERK_SECRET_KEY: '',
  SUPPRESS_PROXY_AUTH_WARNING: '1',
}
const withClerk = {
  NODE_ENV: 'production',
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_abc',
  CLERK_SECRET_KEY: 'sk_test_abc',
}

function request(path: string) {
  return new NextRequest(new URL(path, ORIGIN))
}

/** The nonce Next forwards to Server Components on the rewritten request. */
function forwardedNonce(res: Response) {
  return res.headers.get('x-middleware-request-x-nonce')
}

function nonceIn(csp: string | null) {
  return csp?.match(/'nonce-([^']+)'/)?.[1]
}

beforeEach(() => {
  clerk.protect.mockClear()
  clerk.result = undefined
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('proxy CSP', () => {
  it('puts the same fresh nonce in the CSP and the forwarded request header', async () => {
    const proxy = await loadProxy(noClerk)
    const res = (await proxy(request('/'), event)) as Response

    const csp = res.headers.get('Content-Security-Policy')
    const nonce = nonceIn(csp)
    expect(nonce).toBeTruthy()
    expect(forwardedNonce(res)).toBe(nonce)
  })

  it('mints a different nonce for every request', async () => {
    const proxy = await loadProxy(noClerk)
    const a = (await proxy(request('/'), event)) as Response
    const b = (await proxy(request('/'), event)) as Response
    expect(nonceIn(a.headers.get('Content-Security-Policy'))).not.toBe(
      nonceIn(b.headers.get('Content-Security-Policy')),
    )
  })

  it('forbids framing and form posts off-site, and keeps script nonces off style-src', async () => {
    const proxy = await loadProxy(noClerk)
    const csp = ((await proxy(request('/'), event)) as Response).headers.get(
      'Content-Security-Policy',
    )!
    const directives = Object.fromEntries(
      csp.split('; ').map((d) => {
        const [name, ...values] = d.split(' ')
        return [name, values.join(' ')]
      }),
    )
    expect(directives['frame-ancestors']).toBe("'none'")
    expect(directives['form-action']).toBe("'self'")
    expect(directives['base-uri']).toBe("'self'")
    expect(directives['style-src']).not.toMatch(/nonce-/)
    expect(directives['script-src']).not.toContain("'unsafe-eval'")
  })

  it("allows 'unsafe-eval' and local websockets only in development", async () => {
    const proxy = await loadProxy({ ...noClerk, NODE_ENV: 'development' })
    const csp = ((await proxy(request('/'), event)) as Response).headers.get(
      'Content-Security-Policy',
    )!
    expect(csp).toContain("'unsafe-eval'")
    expect(csp).toContain('ws://localhost:*')
  })

  it('adds a custom Clerk domain to script, connect and frame sources', async () => {
    const proxy = await loadProxy({
      ...noClerk,
      NEXT_PUBLIC_CLERK_DOMAIN: 'clerk.example.test',
    })
    const csp = ((await proxy(request('/'), event)) as Response).headers.get(
      'Content-Security-Policy',
    )!
    expect(csp).toMatch(/script-src [^;]*https:\/\/clerk\.example\.test/)
    expect(csp).toMatch(/connect-src [^;]*wss:\/\/clerk\.example\.test/)
    expect(csp).toMatch(/frame-src [^;]*https:\/\/clerk\.example\.test/)
  })
})

describe('proxy auth without a valid Clerk config', () => {
  it('redirects a protected route to /auth in production', async () => {
    const proxy = await loadProxy({ ...noClerk, NODE_ENV: 'production' })
    const res = (await proxy(request('/history'), event)) as Response

    expect(res.status).toBe(307)
    const location = new URL(res.headers.get('location')!)
    expect(location.pathname).toBe('/auth')
    expect(location.searchParams.get('reason')).toBe('auth-not-configured')
    expect(res.headers.get('Content-Security-Policy')).toMatch(/'nonce-/)
  })

  it('treats a key without the pk_/sk_ prefix as not configured', async () => {
    const proxy = await loadProxy({
      ...withClerk,
      CLERK_SECRET_KEY: 'not-a-clerk-key',
    })
    const res = (await proxy(request('/settings'), event)) as Response
    expect(res.status).toBe(307)
    expect(clerk.protect).not.toHaveBeenCalled()
  })

  it('serves public routes in production', async () => {
    const proxy = await loadProxy({ ...noClerk, NODE_ENV: 'production' })
    for (const path of ['/', '/pricing', '/tools', '/tools/category/seo']) {
      const res = (await proxy(request(path), event)) as Response
      expect(res.status, path).toBe(200)
    }
  })

  it('lets every route through outside production, for local development', async () => {
    const proxy = await loadProxy(noClerk)
    const res = (await proxy(request('/history'), event)) as Response
    expect(res.status).toBe(200)
  })
})

describe('proxy auth with Clerk configured', () => {
  it('asks Clerk to protect a protected route', async () => {
    const proxy = await loadProxy(withClerk)
    await proxy(request('/tools/blog-post-generator'), event)
    expect(clerk.protect).toHaveBeenCalledOnce()
  })

  it('does not ask Clerk to protect a public route', async () => {
    const proxy = await loadProxy(withClerk)
    await proxy(request('/tools/category/seo'), event)
    expect(clerk.protect).not.toHaveBeenCalled()
  })

  it("keeps Clerk's own response (a sign-in redirect) and stamps the CSP and nonce on it", async () => {
    clerk.result = NextResponse.redirect(new URL('/sign-in', ORIGIN))
    const proxy = await loadProxy(withClerk)
    const res = (await proxy(request('/history'), event)) as Response

    expect(res.status).toBe(307)
    expect(new URL(res.headers.get('location')!).pathname).toBe('/sign-in')
    const nonce = nonceIn(res.headers.get('Content-Security-Policy'))
    expect(nonce).toBeTruthy()
    expect(res.headers.get('x-nonce')).toBe(nonce)
  })

  it('passes the request through with the nonce when Clerk returns nothing', async () => {
    const proxy = await loadProxy(withClerk)
    const res = (await proxy(request('/history'), event)) as Response

    expect(res.status).toBe(200)
    const nonce = nonceIn(res.headers.get('Content-Security-Policy'))
    expect(forwardedNonce(res)).toBe(nonce)
  })
})

describe('proxy matcher', () => {
  it('lets the homepage demo video skip auth and CSP, like other static files', async () => {
    await loadProxy(noClerk)
    const { config } = await import('../proxy')
    const runsOn = (path: string) =>
      config.matcher.some((m) => new RegExp(`^${m}$`).test(path))

    expect(runsOn('/videos/blog-ai-demo.mp4')).toBe(false)
    expect(runsOn('/')).toBe(true)
    expect(runsOn('/generate')).toBe(true)
  })
})
