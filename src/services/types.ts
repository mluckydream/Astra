export interface AIMessage {
  role: "user" | "assistant" | "system"
  content: string
}

export interface AIResponse {
  content: string
  error?: string
}

export interface AIProvider {
  sendMessage(messages: AIMessage[]): Promise<AIResponse>
  streamMessage?(messages: AIMessage[], onChunk: (chunk: string) => void): Promise<void>
}

export type ProviderType = "anthropic" | "gemini" | "openai"

export interface AIConfig {
  provider: ProviderType
  anthropic?: {
    apiKey: string
    baseUrl?: string
    model?: string
  }
  gemini?: {
    apiKey: string
    baseUrl?: string
    model?: string
  }
  openai?: {
    apiKey: string
    baseUrl?: string
    model?: string
  }
}