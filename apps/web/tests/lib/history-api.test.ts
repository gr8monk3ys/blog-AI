import { beforeEach, describe, expect, it, vi } from 'vitest'
import { historyApi } from '../../lib/history-api'

/**
 * The history client talks to same-origin route handlers. Signed-out and
 * not-configured responses (401/403/503) must read as "no history" rather than
 * an error, and anything else must surface the server's message.
 */

const fetchMock = vi.mocked(global.fetch)

function respond(status: number, body: unknown) {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

function item(tool_id: string, id = tool_id) {
  return {
    id,
    tool_id,
    created_at: '',
    updated_at: '',
    tool_name: null,
    title: null,
    inputs: {},
    output: '',
    provider: 'anthropic',
    execution_time_ms: 1,
    user_id: 'u',
    is_favorite: false,
  }
}

beforeEach(() => {
  fetchMock.mockReset()
})

describe('historyApi.getHistory', () => {
  it('sends the filters as query parameters with default paging', async () => {
    respond(200, { items: [], total: 0, limit: 20, offset: 0, has_more: false })

    await historyApi.getHistory({ favorites_only: true, tool_id: 'seo-title', search: 'q a' })

    const url = new URL(String(fetchMock.mock.calls[0][0]), 'http://x')
    expect(url.pathname).toBe('/api/history')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      favorites_only: 'true',
      tool_id: 'seo-title',
      search: 'q a',
      limit: '20',
      offset: '0',
    })
  })

  it('filters by category on the client', async () => {
    respond(200, {
      items: [item('twitter-thread'), item('seo-title'), item('unknown-tool')],
      total: 3,
      limit: 20,
      offset: 0,
      has_more: false,
    })

    const result = await historyApi.getHistory({ category: 'social-media' })
    expect(result.items.map((i) => i.tool_id)).toEqual(['twitter-thread'])
  })

  it.each([401, 403, 503])('reads a %i as an empty history', async (status) => {
    respond(status, { error: 'nope' })
    const result = await historyApi.getHistory({ limit: 5, offset: 10 })
    expect(result).toEqual({ items: [], total: 0, limit: 5, offset: 10, has_more: false })
  })

  it("throws the server's error message on other failures", async () => {
    respond(500, { error: 'database exploded' })
    await expect(historyApi.getHistory()).rejects.toMatchObject({
      name: 'HistoryApiError',
      status: 500,
      message: 'database exploded',
    })
  })

  it('falls back to a generic message when the error body is not JSON', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>', { status: 502 }))
    await expect(historyApi.getHistory()).rejects.toThrow('Request failed (502)')
  })
})

describe('historyApi item calls', () => {
  it('encodes ids into the URL', async () => {
    respond(200, { data: item('seo-title', 'a/b') })
    await historyApi.getById('a/b')
    expect(fetchMock.mock.calls[0][0]).toBe('/api/history/a%2Fb')
  })

  it.each([404, 401, 403, 503])('getById returns null on %i', async (status) => {
    respond(status, {})
    expect(await historyApi.getById('x')).toBeNull()
  })

  it('toggleFavorite and setFavorite send their own bodies and return the new state', async () => {
    respond(200, { is_favorite: true })
    expect(await historyApi.toggleFavorite('x')).toBe(true)
    expect(JSON.parse(fetchMock.mock.calls[0][1]!.body as string)).toEqual({ toggle: true })

    respond(200, { is_favorite: false })
    expect(await historyApi.setFavorite('x', false)).toBe(false)
    expect(JSON.parse(fetchMock.mock.calls[1][1]!.body as string)).toEqual({ isFavorite: false })
  })

  it('treats deleting an already-deleted item as done, and surfaces other errors', async () => {
    respond(404, {})
    await expect(historyApi.deleteGeneration('x')).resolves.toBeUndefined()

    respond(500, { error: 'locked' })
    await expect(historyApi.deleteGeneration('x')).rejects.toThrow('locked')
  })

  it('saveGeneration posts the input and returns the saved row', async () => {
    const saved = item('seo-title', 'new')
    respond(201, { data: saved })
    const input = { tool_id: 'seo-title', inputs: {}, output: 'x', provider: 'anthropic' }

    expect(await historyApi.saveGeneration(input as never)).toEqual(saved)
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'POST', body: JSON.stringify(input) })
  })
})

describe('historyApi.getStats', () => {
  it('computes categories from tools when the server leaves them empty', async () => {
    respond(200, {
      total_generations: 6,
      total_favorites: 1,
      by_category: {},
      by_tool: { 'twitter-thread': 2, 'linkedin-post': 1, 'seo-title': 3, 'mystery': 9 },
      recent_count: 2,
    })

    const stats = await historyApi.getStats()
    expect(stats.by_category).toEqual({ 'social-media': 3, seo: 3 })
  })

  it("keeps the server's categories when it sends them", async () => {
    respond(200, {
      total_generations: 1,
      total_favorites: 0,
      by_category: { blog: 1 },
      by_tool: { 'seo-title': 1 },
      recent_count: 0,
    })
    expect((await historyApi.getStats()).by_category).toEqual({ blog: 1 })
  })

  it('reads a signed-out response as zero stats', async () => {
    respond(401, {})
    expect(await historyApi.getStats()).toMatchObject({ total_generations: 0, by_tool: {} })
  })

  it('getFavorites asks for favourites only', async () => {
    respond(200, { items: [], total: 0, limit: 3, offset: 6, has_more: false })
    await historyApi.getFavorites(3, 6)
    expect(String(fetchMock.mock.calls[0][0])).toContain('favorites_only=true&limit=3&offset=6')
  })
})
