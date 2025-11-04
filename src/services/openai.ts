import OpenAI from "openai"
import type { AIProvider, AIMessage, AIResponse } from "./types"

export class OpenAIProvider implements AIProvider {
  private client: OpenAI
  private model: string

  constructor(apiKey: string, baseUrl?: string, model: string = "gpt-4o-mini") {
    this.client = new OpenAI({
      apiKey,
      baseURL: baseUrl,
      dangerouslyAllowBrowser: true // Required for browser extension
    })
    this.model = model
  }

  async sendMessage(messages: AIMessage[]): Promise<AIResponse> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: messages.map((msg) => ({
          role: msg.role,
          content: msg.content
        })),
        max_tokens: 2048,
        temperature: 0.7
      })

      const content = response.choices[0]?.message?.content || ""
      return { content }
    } catch (error) {
      console.error("OpenAI API error:", error)
      return {
        content: "",
        error: error instanceof Error ? error.message : "Unknown error"
      }
    }
  }

  async streamMessage(
    messages: AIMessage[],
    onChunk: (chunk: string) => void
  ): Promise<void> {
    try {
      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages: messages.map((msg) => ({
          role: msg.role,
          content: msg.content
        })),
        max_tokens: 2048,
        temperature: 0.7,
        stream: true
      })

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || ""
        if (content) {
          onChunk(content)
        }
      }
    } catch (error) {
      console.error("OpenAI streaming error:", error)
      onChunk("\n\n[Error: " + (error instanceof Error ? error.message : "Unknown error") + "]")
    }
  }
}