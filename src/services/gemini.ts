import { GoogleGenerativeAI } from "@google/generative-ai"
import type { AIProvider, AIMessage, AIResponse } from "./types"

export class GeminiProvider implements AIProvider {
  private client: GoogleGenerativeAI
  private model: string

  constructor(apiKey: string, model: string = "gemini-2.0-flash-exp") {
    this.client = new GoogleGenerativeAI(apiKey)
    this.model = model
  }

  async sendMessage(messages: AIMessage[]): Promise<AIResponse> {
    try {
      const model = this.client.getGenerativeModel({ model: this.model })

      // Convert messages to Gemini format
      const contents = messages
        .filter((msg) => msg.role !== "system")
        .map((msg) => ({
          role: msg.role === "user" ? "user" : "model",
          parts: [{ text: msg.content }]
        }))

      // Add system message as first user message if exists
      const systemMessage = messages.find((msg) => msg.role === "system")
      if (systemMessage) {
        contents.unshift({
          role: "user",
          parts: [{ text: `System: ${systemMessage.content}` }]
        })
      }

      const chat = model.startChat({
        history: contents.slice(0, -1),
        generationConfig: {
          maxOutputTokens: 2048,
          temperature: 0.7
        }
      })

      const lastMessage = contents[contents.length - 1]
      const result = await chat.sendMessage(lastMessage.parts[0].text)
      const response = await result.response
      const text = response.text()

      return { content: text }
    } catch (error) {
      console.error("Gemini API error:", error)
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
      const model = this.client.getGenerativeModel({ model: this.model })

      const contents = messages
        .filter((msg) => msg.role !== "system")
        .map((msg) => ({
          role: msg.role === "user" ? "user" : "model",
          parts: [{ text: msg.content }]
        }))

      const systemMessage = messages.find((msg) => msg.role === "system")
      if (systemMessage) {
        contents.unshift({
          role: "user",
          parts: [{ text: `System: ${systemMessage.content}` }]
        })
      }

      const chat = model.startChat({
        history: contents.slice(0, -1),
        generationConfig: {
          maxOutputTokens: 2048,
          temperature: 0.7
        }
      })

      const lastMessage = contents[contents.length - 1]
      const result = await chat.sendMessageStream(lastMessage.parts[0].text)

      for await (const chunk of result.stream) {
        const chunkText = chunk.text()
        onChunk(chunkText)
      }
    } catch (error) {
      console.error("Gemini streaming error:", error)
      onChunk("\n\n[Error: " + (error instanceof Error ? error.message : "Unknown error") + "]")
    }
  }
}