/**
 * Types for LLM provider selection in the UI.
 */

export type LlmProviderType = 'openai' | 'anthropic' | 'gemini'

export interface LlmFeatureFlags {
  /** Image generation needs an OpenAI (DALL-E) or Stability AI key. */
  image_generation: boolean
  /** The knowledge base needs an embeddings key (OpenAI, Voyage or Cohere). */
  knowledge_base: boolean
}

export interface LlmConfig {
  default_provider: LlmProviderType | null
  available_providers: LlmProviderType[]
  models?: Partial<Record<LlmProviderType, string>>
  /** Absent on older backends; treat missing as "unknown", not "off". */
  features?: LlmFeatureFlags
}

