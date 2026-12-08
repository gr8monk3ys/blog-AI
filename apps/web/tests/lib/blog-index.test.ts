// @vitest-environment node
import fs from 'fs'
import os from 'os'
import path from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The public blog reads published posts from Postgres and falls back to
 * Markdown files in content/blog when the database has none (or is not
 * configured). `BLOG_DIR` is fixed from `process.cwd()` at import time, so each
 * test points cwd at a temp folder and imports the module fresh.
 */

const db = vi.hoisted(() => ({ query: vi.fn(), configured: false }))

vi.mock('../../lib/db', () => ({
  getSqlOrNull: () => (db.configured ? { query: db.query } : null),
}))

let root: string

async function load() {
  vi.spyOn(process, 'cwd').mockReturnValue(root)
  vi.resetModules()
  return import('../../lib/blog-index')
}

function writePost(name: string, contents: string) {
  fs.writeFileSync(path.join(root, 'content', 'blog', name), contents)
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-index-'))
  fs.mkdirSync(path.join(root, 'content', 'blog'), { recursive: true })
  db.configured = false
  db.query.mockReset()
})

afterEach(() => {
  vi.restoreAllMocks()
  fs.rmSync(root, { recursive: true, force: true })
})

describe('loadBlogPosts from Markdown', () => {
  it('reads frontmatter and sorts newest first', async () => {
    // File names sort the opposite way to the dates, so the order is the code's.
    writePost(
      'a-older.md',
      '---\ntitle: Older post\ndate: 2026-01-01\nexcerpt: An old one\ntags: [ai, seo]\n---\nBody',
    )
    writePost('b-newer.mdx', '---\ntitle: Newer: a colon\ndate: 2026-06-01\n---\nBody')
    writePost('notes.txt', 'not a post')

    const { loadBlogPosts } = await load()
    const posts = await loadBlogPosts()

    expect(posts.map((p) => p.slug)).toEqual(['b-newer', 'a-older'])
    expect(posts[0].title).toBe('Newer: a colon')
    expect(posts[1]).toMatchObject({ excerpt: 'An old one', tags: ['ai', 'seo'] })
  })

  it('derives a title from the slug and an excerpt from the body when frontmatter is missing', async () => {
    const body = `# Heading\n\n${'word '.repeat(60)}`
    writePost('no-frontmatter.md', body)

    const { loadBlogPosts } = await load()
    const [post] = await loadBlogPosts()

    expect(post.title).toBe('no frontmatter')
    expect(post.excerpt.endsWith('…')).toBe(true)
    expect(post.excerpt).not.toContain('#')
    expect(post.excerpt.length).toBeLessThanOrEqual(161)
  })

  it('lets a frontmatter slug override the file name and splits comma tags', async () => {
    writePost('file-name.md', '---\nslug: chosen-slug\ntags: one, two ,\n---\nBody')

    const { loadBlogPosts } = await load()
    const [post] = await loadBlogPosts()

    expect(post.slug).toBe('chosen-slug')
    expect(post.tags).toEqual(['one', 'two'])
  })

  it('returns no posts when the content folder is missing', async () => {
    fs.rmSync(path.join(root, 'content'), { recursive: true })
    const { loadBlogPosts } = await load()
    expect(await loadBlogPosts()).toEqual([])
  })
})

describe('loadBlogPosts from the database', () => {
  it('prefers published database posts over Markdown files', async () => {
    writePost('file-post.md', '---\ntitle: From a file\n---\nBody')
    db.configured = true
    db.query.mockResolvedValue([
      {
        title: 'From the CMS',
        slug: 'cms-post',
        excerpt: null,
        body: 'Body',
        tags: null,
        published_at: null,
        updated_at: '2026-03-02T00:00:00Z',
        created_at: '2026-03-01T00:00:00Z',
      },
    ])

    const { loadBlogPosts } = await load()
    const posts = await loadBlogPosts()

    expect(posts).toEqual([
      {
        title: 'From the CMS',
        slug: 'cms-post',
        excerpt: '',
        tags: [],
        date: '2026-03-02T00:00:00Z',
      },
    ])
    expect(db.query.mock.calls[0][0]).toMatch(/status = 'published'/)
  })

  it('falls back to Markdown when the database query fails', async () => {
    writePost('file-post.md', '---\ntitle: From a file\n---\nBody')
    db.configured = true
    db.query.mockRejectedValue(new Error('connection refused'))

    const { loadBlogPosts } = await load()
    expect((await loadBlogPosts()).map((p) => p.title)).toEqual(['From a file'])
  })
})

describe('loadBlogPost', () => {
  it('refuses a slug that could walk out of the content folder', async () => {
    fs.writeFileSync(path.join(root, 'secret.md'), 'secret')
    db.configured = true

    const { loadBlogPost } = await load()

    for (const slug of ['../secret', 'a/b', 'with space', '']) {
      expect(await loadBlogPost(slug), slug).toBeNull()
    }
    expect(db.query).not.toHaveBeenCalled()
  })

  it('reads a Markdown post with its body', async () => {
    writePost('hello-world.md', '---\ntitle: Hello\ndate: 2026-02-02\n---\n\nThe body.')

    const { loadBlogPost } = await load()
    const post = await loadBlogPost('hello-world')

    expect(post).toMatchObject({ title: 'Hello', date: '2026-02-02', body: 'The body.' })
  })

  it('returns null for a slug with no post', async () => {
    const { loadBlogPost } = await load()
    expect(await loadBlogPost('missing')).toBeNull()
  })

  it('reads a published database post by slug with a bound parameter', async () => {
    db.configured = true
    db.query.mockResolvedValue([
      {
        title: 'CMS',
        slug: 'cms',
        excerpt: 'Ex',
        body: 'Text',
        tags: ['a'],
        published_at: '2026-04-01T00:00:00Z',
        updated_at: null,
        created_at: null,
      },
    ])

    const { loadBlogPost } = await load()
    const post = await loadBlogPost('cms')

    expect(post).toEqual({
      title: 'CMS',
      slug: 'cms',
      excerpt: 'Ex',
      tags: ['a'],
      body: 'Text',
      date: '2026-04-01T00:00:00Z',
    })
    expect(db.query.mock.calls[0][1]).toEqual(['cms'])
  })
})
