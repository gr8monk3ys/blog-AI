'use client'

import { useEffect, useMemo, useState } from 'react'

import { API_ENDPOINTS, apiFetch } from '../lib/api'
import type { LlmConfig, LlmFeatureFlags, LlmProviderType } from '../types/llm'

// Claude first: it is the default text provider when the backend can't be reached.
const FALLBACK_PROVIDERS: LlmProviderType[] = ['anthropic', 'openai', 'gemini']

export function useLlmConfig(): {
  loading: boolean
  error: string | null
  config: LlmConfig | null
  availableProviders: LlmProviderType[]
  defaultProvider: LlmProviderType
  /** Optional features; null until loaded or when the backend doesn't report them. */
  features: LlmFeatureFlags | null
} {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [config, setConfig] = useState<LlmConfig | null>(null)

  const finalizeLoad = (nextConfig: LlmConfig | null, nextError: string | null) => {
    setConfig(nextConfig)
    setError(nextError)
    setLoading(false)
  }

  useEffect(() => {
    let mounted = true

    ;(async () => {
      try {
        const cfg = await apiFetch<LlmConfig>(API_ENDPOINTS.config.llm)
        if (!mounted) return
        finalizeLoad(cfg, null)
      } catch (err) {
        if (!mounted) return
        finalizeLoad(
          null,
          err instanceof Error ? err.message : 'Failed to load model providers'
        )
      }
    })()

    return () => {
      mounted = false
    }
  }, [])

  const availableProviders = useMemo(() => {
    const list = config?.available_providers
    return list && Array.isArray(list) && list.length > 0 ? list : FALLBACK_PROVIDERS
  }, [config])

  const defaultProvider = useMemo(() => {
    const v = config?.default_provider
    if (v && availableProviders.includes(v)) return v
    return availableProviders[0] || 'anthropic'
  }, [availableProviders, config])

  const features = config?.features ?? null

  return { loading, error, config, availableProviders, defaultProvider, features }
}
