/**
 * .github/dependabot.yml: Dependabot supports version updates for the `bun`
 * ecosystem but not security updates (GitHub's "supported ecosystems" table).
 * A `security-updates` group under `bun` is never applied, and it reads as if
 * security PRs were covered when they are not. Fixes for the bun workspace
 * come from Renovate's weekly PRs (renovate.json) instead.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// @ts-expect-error -- root devDependency with no type declarations
import { load } from 'js-yaml'

type Update = {
  'package-ecosystem': string
  directory: string
  'open-pull-requests-limit'?: number
  groups?: Record<string, { 'applies-to'?: string }>
}

const config = load(
  readFileSync(resolve(__dirname, '../../../../.github/dependabot.yml'), 'utf8')
) as { updates: Update[] }

const bun = config.updates.filter((u) => u['package-ecosystem'] === 'bun')

describe('dependabot.yml', () => {
  it('updates the bun workspace from the root, where bun.lock lives', () => {
    expect(bun.map((u) => u.directory)).toEqual(['/'])
  })

  it('has no npm entry, whose PRs leave bun.lock stale and fail the frozen install', () => {
    expect(config.updates.some((u) => u['package-ecosystem'] === 'npm')).toBe(false)
  })

  it('opens no version-update PRs, which are Renovate\'s since the 2026-12-10 pilot', () => {
    expect(config.updates.map((u) => u['open-pull-requests-limit'])).toEqual(
      config.updates.map(() => 0)
    )
  })

  it('puts no security-updates group under bun, which Dependabot does not support', () => {
    for (const update of bun) {
      const securityGroups = Object.entries(update.groups ?? {}).filter(
        ([, group]) => group['applies-to'] === 'security-updates'
      )
      expect(securityGroups.map(([name]) => name)).toEqual([])
    }
  })
})
