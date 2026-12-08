// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

/**
 * The history routes hold every user's generated content in one table. What
 * must never break: every query is scoped to the signed-in user's id, values
 * reach SQL only as bound parameters, a signed-out request is a 401, and a
 * missing database is a 503 (which the client reads as "no history").
 */

const db = vi.hoisted(() => ({
  query: vi.fn(),
  configured: true,
  userId: 'user_alice' as string | null,
}))

vi.mock('../../../lib/db', () => ({
  getSqlOrNull: () => (db.configured ? { query: db.query } : null),
}))

vi.mock('../../../lib/clerk-auth', () => ({
  requireClerkUserId: async () => {
    if (!db.userId) throw new Error('UNAUTHORIZED')
    return db.userId
  },
}))

import * as list from '../../../app/api/history/route'
import * as item from '../../../app/api/history/[id]/route'
import * as stats from '../../../app/api/history/stats/route'

const ORIGIN = 'https://blog.example.test'
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

function get(path: string) {
  return new NextRequest(new URL(path, ORIGIN))
}

function send(method: string, path: string, body: unknown) {
  return new NextRequest(new URL(path, ORIGIN), {
    method,
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

/** Every SQL call so far, as [text, params]. */
const calls = () => db.query.mock.calls as [string, unknown[]][]

beforeEach(() => {
  db.query.mockReset()
  db.query.mockResolvedValue([])
  db.configured = true
  db.userId = 'user_alice'
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('GET /api/history', () => {
  it("scopes both queries to the signed-in user's id", async () => {
    db.query.mockResolvedValueOnce([{ count: 0 }]).mockResolvedValueOnce([])

    await list.GET(get('/api/history'))

    expect(calls()).toHaveLength(2)
    for (const [text, params] of calls()) {
      expect(text).toMatch(/WHERE user_id = \$1/)
      expect(params[0]).toBe('user_alice')
    }
  })

  it('binds every filter as a parameter, never into the SQL text', async () => {
    const search = "x' OR '1'='1"
    await list.GET(
      get(
        `/api/history?favorites_only=true&tool_id=seo-title&date_from=2026-01-01&date_to=2026-02-01&search=${encodeURIComponent(search)}`,
      ),
    )

    const [text, params] = calls()[1]
    expect(text).not.toContain(search)
    expect(text).toContain('is_favorite = true')
    expect(params).toEqual([
      'user_alice',
      'seo-title',
      '2026-01-01',
      '2026-02-01',
      `%${search}%`,
      `%${search}%`,
      20,
      0,
    ])
  })

  it('caps the page at 100 and floors a negative offset at 0', async () => {
    await list.GET(get('/api/history?limit=5000&offset=-7'))
    expect(calls()[1][1].slice(-2)).toEqual([100, 0])
  })

  it('reports has_more from the count', async () => {
    db.query.mockImplementation(async (text: string) =>
      text.includes('COUNT(*)') ? [{ count: 25 }] : [{ id: 'a' }],
    )
    const res = await list.GET(get('/api/history?limit=10&offset=10'))
    expect(await res.json()).toMatchObject({ total: 25, limit: 10, offset: 10, has_more: true })
  })

  it('answers 401 when signed out and 503 without a database', async () => {
    db.userId = null
    expect((await list.GET(get('/api/history'))).status).toBe(401)

    db.configured = false
    expect((await list.GET(get('/api/history'))).status).toBe(503)
  })

  it('hides database errors behind a 500', async () => {
    db.query.mockRejectedValue(new Error('relation "secret_table" does not exist'))
    const res = await list.GET(get('/api/history'))
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Internal server error' })
  })
})

describe('POST /api/history', () => {
  const valid = {
    tool_id: 'seo-title',
    inputs: { topic: 'x' },
    output: 'A title',
    provider: 'anthropic',
    execution_time_ms: 12,
  }

  it('saves the row as the signed-in user, whatever user_id the body claims', async () => {
    db.query.mockResolvedValue([{ id: 'new' }])

    const res = await list.POST(send('POST', '/api/history', { ...valid, user_id: 'user_mallory' }))

    expect(await res.json()).toEqual({ data: { id: 'new' } })
    const params = calls()[0][1]
    expect(params[7]).toBe('user_alice')
    expect(params).not.toContain('user_mallory')
  })

  it('rejects bad JSON and missing fields with a 400 before touching the database', async () => {
    expect((await list.POST(send('POST', '/api/history', '{not json'))).status).toBe(400)
    const missing: Partial<typeof valid> = { ...valid }
    delete missing.execution_time_ms
    expect((await list.POST(send('POST', '/api/history', missing))).status).toBe(400)
    expect(db.query).not.toHaveBeenCalled()
  })

  it('answers 401 when signed out', async () => {
    db.userId = null
    expect((await list.POST(send('POST', '/api/history', valid))).status).toBe(401)
  })
})

describe('/api/history/[id]', () => {
  it("only ever reads, updates or deletes the signed-in user's own row", async () => {
    db.query.mockResolvedValue([{ id: 'item-1', is_favorite: true }])

    await item.GET(get('/api/history/item-1'), ctx('item-1'))
    await item.PATCH(send('PATCH', '/api/history/item-1', { toggle: true }), ctx('item-1'))
    await item.PATCH(send('PATCH', '/api/history/item-1', { isFavorite: false }), ctx('item-1'))
    await item.DELETE(get('/api/history/item-1'), ctx('item-1'))

    expect(calls()).toHaveLength(4)
    for (const [text, params] of calls()) {
      expect(text).toMatch(/WHERE user_id = \$1 AND id = \$2/)
      expect(params.slice(0, 2)).toEqual(['user_alice', 'item-1'])
    }
    expect(calls()[2][1][2]).toBe(false)
  })

  it("answers 404 for another user's item, which the scoped query does not find", async () => {
    db.query.mockResolvedValue([])
    expect((await item.GET(get('/api/history/x'), ctx('x'))).status).toBe(404)
    expect(
      (await item.PATCH(send('PATCH', '/api/history/x', { toggle: true }), ctx('x'))).status,
    ).toBe(404)
    expect((await item.DELETE(get('/api/history/x'), ctx('x'))).status).toBe(404)
  })

  it('rejects a PATCH body that asks for nothing', async () => {
    const res = await item.PATCH(send('PATCH', '/api/history/x', { isFavorite: 'yes' }), ctx('x'))
    expect(res.status).toBe(400)
    expect(db.query).not.toHaveBeenCalled()
  })

  it('answers 401 when signed out', async () => {
    db.userId = null
    expect((await item.GET(get('/api/history/x'), ctx('x'))).status).toBe(401)
    expect((await item.DELETE(get('/api/history/x'), ctx('x'))).status).toBe(401)
  })
})

describe('GET /api/history/stats', () => {
  it("counts only the signed-in user's rows and turns counts into numbers", async () => {
    db.query.mockImplementation(async (text: string) => {
      if (text.includes('GROUP BY tool_id'))
        return [
          { tool_id: 'seo-title', count: '3' },
          { tool_id: 'twitter-thread', count: 2 },
        ]
      if (text.includes('is_favorite')) return [{ count: 1 }]
      if (text.includes('INTERVAL')) return [{ count: 4 }]
      return [{ count: 5 }]
    })

    const res = await stats.GET()

    expect(await res.json()).toEqual({
      total_generations: 5,
      total_favorites: 1,
      recent_count: 4,
      by_category: {},
      by_tool: { 'seo-title': 3, 'twitter-thread': 2 },
    })
    expect(calls()).toHaveLength(4)
    for (const [text, params] of calls()) {
      expect(text).toMatch(/WHERE user_id = \$1/)
      expect(params).toEqual(['user_alice'])
    }
  })

  it('answers 401 when signed out and 503 without a database', async () => {
    db.userId = null
    expect((await stats.GET()).status).toBe(401)
    db.configured = false
    expect((await stats.GET()).status).toBe(503)
  })
})
