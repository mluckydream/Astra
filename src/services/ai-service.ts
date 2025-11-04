import { GeminiProvider } from "./gemini"
import { OpenAIProvider } from "./openai"
import type { AIProvider, AIConfig } from "./types"
import { Storage } from "@plasmohq/storage"

export class AIService {
  private provider: AIProvider | null = null
  private config: AIConfig | null = null
  private storage = new Storage()

  async initialize(): Promise<void> {
    // Load config from storage first, then fall back to defaults
    const provider = (await this.storage.get("ai_provider")) as string || "gemini"

    const anthropicKey = (await this.storage.get("anthropic_api_key")) as string || ""
    const anthropicBaseUrl = (await this.storage.get("anthropic_base_url")) as string || ""
    const anthropicModel = (await this.storage.get("anthropic_model")) as string || "claude-3-5-sonnet-20241022"

    const geminiKey = (await this.storage.get("gemini_api_key")) as string || ""
    const geminiBaseUrl = (await this.storage.get("gemini_base_url")) as string || ""
    const geminiModel = (await this.storage.get("gemini_model")) as string || "gemini-2.5-pro"

    const openaiKey = (await this.storage.get("openai_api_key")) as string || ""
    const openaiBaseUrl = (await this.storage.get("openai_base_url")) as string || "https://api.openai.com/v1"
    const openaiModel = (await this.storage.get("openai_model")) as string || "gpt-4o-mini"

    this.config = {
      provider: provider as "anthropic" | "gemini" | "openai",
      anthropic: {
        apiKey: anthropicKey,
        baseUrl: anthropicBaseUrl,
        model: anthropicModel
      },
      gemini: {
        apiKey: geminiKey,
        baseUrl: geminiBaseUrl,
        model: geminiModel
      },
      openai: {
        apiKey: openaiKey,
        baseUrl: openaiBaseUrl,
        model: openaiModel
      }
    }

    // If no API keys are configured, show helpful message
    if (!anthropicKey && !geminiKey && !openaiKey) {
      console.warn("No API keys configured. Please configure in settings panel.")
      return
    }

    // Only switch provider for local providers (gemini/openai)
    // Anthropic uses backend only
    if (provider === "gemini" || provider === "openai") {
      this.switchProvider(provider)
    }
  }

  switchProvider(provider: "gemini" | "openai"): void {
    if (!this.config) {
      throw new Error("AIService not initialized")
    }

    if (provider === "gemini") {
      if (!this.config.gemini?.apiKey) {
        throw new Error("Gemini API key not configured")
      }

      // Check if Gemini is using OpenAI-compatible API (like unifyllm)
      if (this.config.gemini.baseUrl && this.config.gemini.baseUrl.includes("/v1")) {
        // Use OpenAI provider with Gemini-compatible settings
        this.provider = new OpenAIProvider(
          this.config.gemini.apiKey,
          this.config.gemini.baseUrl,
          this.config.gemini.model
        )
      } else {
        // Use native Gemini provider
        this.provider = new GeminiProvider(
          this.config.gemini.apiKey,
          this.config.gemini.model
        )
      }
    } else {
      if (!this.config.openai?.apiKey) {
        throw new Error("OpenAI API key not configured")
      }
      this.provider = new OpenAIProvider(
        this.config.openai.apiKey,
        this.config.openai.baseUrl,
        this.config.openai.model
      )
    }

    this.config.provider = provider
  }

  getProvider(): AIProvider {
    if (!this.provider) {
      throw new Error("AI provider not initialized")
    }
    return this.provider
  }

  getCurrentProviderName(): string {
    return this.config?.provider || "unknown"
  }

  async saveConfig(config: Partial<AIConfig>): Promise<void> {
    if (config.provider) {
      await this.storage.set("ai_provider", config.provider)
    }
    if (config.anthropic?.apiKey !== undefined) {
      await this.storage.set("anthropic_api_key", config.anthropic.apiKey)
    }
    if (config.anthropic?.baseUrl !== undefined) {
      await this.storage.set("anthropic_base_url", config.anthropic.baseUrl)
    }
    if (config.anthropic?.model !== undefined) {
      await this.storage.set("anthropic_model", config.anthropic.model)
    }
    if (config.gemini?.apiKey !== undefined) {
      await this.storage.set("gemini_api_key", config.gemini.apiKey)
    }
    if (config.gemini?.baseUrl !== undefined) {
      await this.storage.set("gemini_base_url", config.gemini.baseUrl)
    }
    if (config.gemini?.model !== undefined) {
      await this.storage.set("gemini_model", config.gemini.model)
    }
    if (config.openai?.apiKey !== undefined) {
      await this.storage.set("openai_api_key", config.openai.apiKey)
    }
    if (config.openai?.baseUrl !== undefined) {
      await this.storage.set("openai_base_url", config.openai.baseUrl)
    }
    if (config.openai?.model !== undefined) {
      await this.storage.set("openai_model", config.openai.model)
    }

    await this.initialize()
  }

  getConfig(): AIConfig | null {
    return this.config
  }
}

export const aiService = new AIService()