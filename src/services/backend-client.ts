/**
 * Backend API Client for Astra AI
 * 
 * Connects browser extension to FastAPI backend
 * Supports SSE streaming and tool execution
 */

import { Storage } from "@plasmohq/storage"

const storage = new Storage()

// Get backend URL from storage or use default
let BACKEND_URL = "http://localhost:8000"

// Load backend URL from storage
storage.get("backend_url").then((url) => {
  if (url) {
    BACKEND_URL = url as string
  }
})

export interface Message {
  role: "user" | "assistant" | "system"
  content: string
  timestamp?: string
}

export interface ChatRequest {
  messages: Message[]
  provider?: string
  model?: string
  temperature?: number
  max_tokens?: number
  stream?: boolean
  use_tools?: boolean
}

export interface ChatResponse {
  content: string
  model: string
  provider: string
  usage?: {
    prompt_tokens?: number
    completion_tokens?: number
    total_tokens?: number
  }
  tool_calls?: Array<{
    id: string
    name: string
    arguments: string
  }>
  timestamp?: string
}

export interface ToolExecutionRequest {
  tool_name: string
  arguments: Record<string, any>
}

export interface HealthStatus {
  status: string
  version: string
  redis: string
  llm_configured: boolean
}

/**
 * Backend API Client
 */
export class BackendClient {
  private baseUrl: string

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || BACKEND_URL
  }

  /**
   * Update backend URL
   */
  async setBackendUrl(url: string): Promise<void> {
    this.baseUrl = url
    await storage.set("backend_url", url)
  }

  /**
   * Check backend health
   */
  async checkHealth(): Promise<HealthStatus> {
    const response = await fetch(`${this.baseUrl}/api/health`)
    if (!response.ok) {
      throw new Error(`Health check failed: ${response.statusText}`)
    }
    return response.json()
  }

  /**
   * Send chat message (non-streaming)
   */
  async sendMessage(request: ChatRequest): Promise<ChatResponse> {
    const response = await fetch(`${this.baseUrl}/api/chat/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...request,
        stream: false,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Chat request failed")
    }

    return response.json()
  }

  /**
   * Stream chat message with SSE
   * 
   * @param request Chat request
   * @param callbacks Event callbacks
   */
  async streamMessage(
    request: ChatRequest,
    callbacks: {
      onChunk?: (chunk: string) => void
      onStart?: (data: { session_id: string; provider: string; model: string; use_tools?: boolean }) => void
      onToolsLoaded?: (data: { tool_count: number; tools: string[] }) => void
      onToolCallStart?: (data: { tool_name: string; tool_id: string; arguments: string }) => void
      onToolCallResult?: (data: { tool_name: string; tool_id: string; result: any; success: boolean }) => void
      onToolCallError?: (data: { tool_name: string; tool_id: string; error: string }) => void
      onDone?: (data: { timestamp: string }) => void
      onError?: (error: string) => void
    }
  ): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...request,
          stream: true,
        }),
      })

      if (!response.ok) {
        throw new Error(`Stream request failed: ${response.statusText}`)
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error("Response body is not readable")
      }

      const decoder = new TextDecoder()
      let buffer = ""

      while (true) {
        const { done, value } = await reader.read()
        
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n")
        
        // Keep last incomplete line in buffer
        buffer = lines.pop() || ""

        for (const line of lines) {
          let currentEvent = "message"
          
          if (line.startsWith("event: ")) {
            currentEvent = line.slice(7).trim()
            continue
          }

          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6))

              // Handle different event types based on currentEvent or data structure
              if (data.session_id && callbacks.onStart) {
                callbacks.onStart(data)
              } else if (data.tool_count !== undefined && callbacks.onToolsLoaded) {
                callbacks.onToolsLoaded(data)
              } else if (data.tool_name && data.tool_id && data.arguments && callbacks.onToolCallStart) {
                callbacks.onToolCallStart(data)
              } else if (data.tool_name && data.tool_id && data.result && callbacks.onToolCallResult) {
                callbacks.onToolCallResult(data)
              } else if (data.tool_name && data.tool_id && data.error && callbacks.onToolCallError) {
                callbacks.onToolCallError(data)
              } else if (data.content && callbacks.onChunk) {
                callbacks.onChunk(data.content)
              } else if (data.timestamp && callbacks.onDone) {
                callbacks.onDone(data)
              } else if (data.error && callbacks.onError) {
                callbacks.onError(data.error)
              }
            } catch (e) {
              console.error("Failed to parse SSE data:", e)
            }
          }
        }
      }
    } catch (error) {
      if (callbacks.onError) {
        callbacks.onError(error instanceof Error ? error.message : "Unknown error")
      }
      throw error
    }
  }

  /**
   * Get available tools
   */
  async listTools(): Promise<Array<any>> {
    const response = await fetch(`${this.baseUrl}/api/tools/list`)
    if (!response.ok) {
      throw new Error("Failed to fetch tools")
    }
    const data = await response.json()
    return data.tools
  }

  /**
   * Execute a tool
   */
  async executeTool(request: ToolExecutionRequest): Promise<any> {
    const response = await fetch(`${this.baseUrl}/api/tools/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || "Tool execution failed")
    }

    return response.json()
  }

  /**
   * Fetch news (shortcut for news tool)
   */
  async fetchNews(
    category: string = "technology",
    limit: number = 10
  ): Promise<Array<any>> {
    const result = await this.executeTool({
      tool_name: "fetch_news",
      arguments: { category, limit },
    })
    return result.result
  }

  /**
   * Search news (shortcut for search tool)
   */
  async searchNews(query: string, limit: number = 10): Promise<Array<any>> {
    const result = await this.executeTool({
      tool_name: "search_news",
      arguments: { query, limit },
    })
    return result.result
  }

  /**
   * Analyze news article (shortcut for analyze tool)
   */
  async analyzeArticle(url: string): Promise<any> {
    const result = await this.executeTool({
      tool_name: "analyze_news_article",
      arguments: { url },
    })
    return result.result
  }

  /**
   * Scrape webpage (shortcut for scrape tool)
   */
  async scrapeWebpage(url: string, selector?: string): Promise<any> {
    const result = await this.executeTool({
      tool_name: "scrape_webpage",
      arguments: { url, selector },
    })
    return result.result
  }
}

// Global backend client instance
export const backendClient = new BackendClient()

// Make available in console for debugging
if (typeof window !== "undefined") {
  ;(window as any).backendClient = backendClient
}

