// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const DRAFTS = path.resolve(__dirname, '../../../../content/drafts')
const PROPER_NOUNS = ['Blog AI', 'AI', 'CSV', 'SEO', 'WordPress', 'Medium', 'Markdown']
const PROPER_NOUN = new RegExp(`\\b(${PROPER_NOUNS.join('|')})\\b`, 'g')

describe('content/drafts titles', () => {
  it.each(readdirSync(DRAFTS).filter((file) => file.endsWith('.md')))('%s is sentence case', (file) => {
    const title = readFileSync(path.join(DRAFTS, file), 'utf8').match(/^title: (.+)$/m)?.[1]
    expect(title, `${file}: add a "title:" line to the frontmatter`).toBeDefined()

    // A capital is allowed only at the start of a sentence or in a proper noun.
    const capitalized = title!
      .replace(/^["']|["']$/g, '')
      .split(/(?<=[.?!:]) /)
      .flatMap((sentence) => sentence.slice(1).replace(PROPER_NOUN, '').match(/\b[A-Z][\w']*/g) ?? [])

    expect(
      capitalized,
      `${file}: write the title in sentence case (lowercase these words), or add a real proper noun to PROPER_NOUNS in this test`,
    ).toEqual([])
  })
})
