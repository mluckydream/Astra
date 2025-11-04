import React, { useState, useEffect } from "react"
import { MessageList, type ChatMessage } from "./components/MessageList"
import { ChatInput } from "./components/ChatInput"
import { SettingsPanel } from "./components/SettingsPanel"
import { ArticleAnalysis } from "./components/ArticleAnalysis"
import { BackendSettings } from "./components/BackendSettings"
import { ReadingAssistant } from "./components/ReadingAssistant"
import { aiService } from "./services/ai-service"
import { backendClient } from "./services/backend-client"
import { initializeConfigFromEnv } from "./services/init-config"
import { clearStoredConfig } from "./services/clear-config"
import { pageInteractionService } from "./services/page-interaction"
import { aiHighlighterService } from "./services/ai-highlighter"
import type { AIMessage } from "./services/types"
import "./style.css"

// Make clear config available in console for debugging
if (typeof window !== "undefined") {
  ;(window as any).clearAstraConfig = clearStoredConfig
  ;(window as any).astraService = aiService
  ;(window as any).backendClient = backendClient
}

function SidePanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showAnalysis, setShowAnalysis] = useState(false)
  const [showBackendSettings, setShowBackendSettings] = useState(false)
  const [showReadingAssistant, setShowReadingAssistant] = useState(false) // Initialize to false to show chat interface
  const [currentProvider, setCurrentProvider] = useState<string>("gemini")
  const [useBackend, setUseBackend] = useState(true)
  const [initError, setInitError] = useState<string>("")
  const [autoHighlightEnabled, setAutoHighlightEnabled] = useState(false) // Initialize to false to show OFF state
  const [showMenu, setShowMenu] = useState(false)

  useEffect(() => {
    // Initialize config from .env then initialize AI service
    initializeConfigFromEnv().then(() => {
      return aiService.initialize()
    }).then(() => {
      setCurrentProvider(aiService.getCurrentProviderName())
    }).catch((error) => {
      console.error("Failed to initialize AI service:", error)
      setInitError(error.message)
    })
  }, [])

  const handleSendMessage = async (content: string) => {
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content,
      timestamp: new Date()
    }

    setMessages((prev) => [...prev, userMessage])
    setIsLoading(true)

    try {
      // 1. Check if it's a page interaction command
      const interactionCommand = pageInteractionService.parseCommand(content)
      if (interactionCommand) {
        const result = await chrome.tabs.query({ active: true, currentWindow: true })
        if (result[0]?.id) {
          const tabId = result[0].id

          // Execute page interaction in content script
          chrome.tabs.sendMessage(
            tabId,
            {
              action: "executeInteraction",
              command: content
            },
            (response) => {
              const commandResult = response?.message || "Command executed"
              setMessages((prev) => [
                ...prev,
                {
                  id: (Date.now() + 1).toString(),
                  role: "assistant",
                  content: `✅ ${commandResult}`,
                  timestamp: new Date()
                }
              ])
              setIsLoading(false)
            }
          )
          return
        }
      }

      // 2. Check if it's a highlight request
      if (content.includes('高亮') || content.includes('highlight')) {
        if (content.includes('关键') || content.includes('key')) {
          const result = await chrome.tabs.query({ active: true, currentWindow: true })
          if (result[0]?.id) {
            const tabId = result[0].id

            // Step 1: Get page content
            chrome.tabs.sendMessage(
              tabId,
              { action: "getPageContent" },
              async (contentResponse) => {
                if (!contentResponse?.success) {
                  setMessages((prev) => [
                    ...prev,
                    {
                      id: (Date.now() + 1).toString(),
                      role: "assistant",
                      content: "❌ Failed to get page content",
                      timestamp: new Date()
                    }
                  ])
                  setIsLoading(false)
                  return
                }

                // Step 2: Call backend AI to identify key sentences
                try {
                  const pageContent = contentResponse.content
                  const aiResponse = await backendClient.sendMessage({
                    messages: [
                      {
                        role: 'system',
                        content: `You are an academic paper analysis expert. Identify the 3-5 most important key sentences from the given text.
These sentences should be:
1. Main findings or conclusions of the research
2. Important data or results
3. Core methods or innovations

Return the sentence list directly, one sentence per line, without any explanations or numbering.`
                      },
                      {
                        role: 'user',
                        content: `Extract key sentences from the following text:\n\n${pageContent.substring(0, 4000)}`
                      }
                    ],
                    use_tools: false
                  })

                  // Parse sentences returned by AI
                  const sentences = aiResponse.content
                    .split('\n')
                    .map(s => s.trim())
                    .filter(s => s.length > 20 && !s.match(/^\d+[\.、]/))
                    .slice(0, 5)

                  if (sentences.length === 0) {
                    setMessages((prev) => [
                      ...prev,
                      {
                        id: (Date.now() + 1).toString(),
                        role: "assistant",
                        content: "❌ AI failed to identify key sentences",
                        timestamp: new Date()
                      }
                    ])
                    setIsLoading(false)
                    return
                  }

                  // Step 3: Send sentence list to content script for highlighting
                  chrome.tabs.sendMessage(
                    tabId,
                    {
                      action: "highlightSentences",
                      sentences: sentences,
                      color: '#FFD700'
                    },
                    (highlightResponse) => {
                      setMessages((prev) => [
                        ...prev,
                        {
                          id: (Date.now() + 1).toString(),
                          role: "assistant",
                          content: `✅ Highlighted ${highlightResponse?.count || 0} key sentences\n\nIdentified key sentences:\n${sentences.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
                          timestamp: new Date()
                        }
                      ])
                      setIsLoading(false)
                    }
                  )
                } catch (error) {
                  console.error("AI analysis failed:", error)
                  setMessages((prev) => [
                    ...prev,
                    {
                      id: (Date.now() + 1).toString(),
                      role: "assistant",
                      content: `❌ AI analysis failed: ${error}`,
                      timestamp: new Date()
                    }
                  ])
                  setIsLoading(false)
                }
              }
            )
            return
          }
        }
      }

      // Create empty assistant message for streaming
      const assistantMessageId = (Date.now() + 1).toString()
      setMessages((prev) => [
        ...prev,
        {
          id: assistantMessageId,
          role: "assistant",
          content: "Thinking...",
          timestamp: new Date()
        }
      ])

      // Use backend API if enabled
      if (useBackend) {
        try {
          const backendMessages = messages.map((msg) => ({
            role: msg.role as "user" | "assistant" | "system",
            content: msg.content
          }))
          backendMessages.push({ role: "user", content })

          let fullContent = ""
          let hasReceivedData = false

          await backendClient.streamMessage(
            {
              messages: backendMessages,
              stream: true,
              use_tools: true
            },
            {
              onChunk: (chunk) => {
                hasReceivedData = true
                fullContent += chunk
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantMessageId
                      ? { ...msg, content: fullContent }
                      : msg
                  )
                )
              },
              onError: (error) => {
                console.error("Backend streaming error:", error)
                // If no data received yet, fallback to local AI
                if (!hasReceivedData) {
                  console.log("No data received, falling back to local AI")
                  handleLocalAI(content, assistantMessageId).catch(err => {
                    console.error("Local AI also failed:", err)
                    setMessages((prev) =>
                      prev.map((msg) =>
                        msg.id === assistantMessageId
                          ? { ...msg, content: `Error: Cannot connect to backend or local AI. Please check configuration.\n\nDetails: ${error}` }
                          : msg
                      )
                    )
                  })
                } else {
                  // If data already received, show partial content
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === assistantMessageId
                        ? { ...msg, content: fullContent + `\n\n⚠️ Stream interrupted: ${error}` }
                        : msg
                    )
                  )
                }
              }
            }
          )
        } catch (backendError) {
          console.error("Backend connection failed, falling back to local AI:", backendError)
          // Fall back to local AI if backend fails
          await handleLocalAI(content, assistantMessageId)
        }
      } else {
        // Use local AI service
        await handleLocalAI(content, assistantMessageId)
      }
    } catch (error) {
      console.error("Error sending message:", error)
      const errorMessage: ChatMessage = {
        id: (Date.now() + 2).toString(),
        role: "assistant",
        content: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
        timestamp: new Date()
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleLocalAI = async (content: string, assistantMessageId: string) => {
    const provider = aiService.getProvider()

    // Convert to AI messages format
    const aiMessages: AIMessage[] = [
      ...messages.map((msg) => ({
        role: msg.role,
        content: msg.content
      })),
      { role: "user", content }
    ]

    // Use streaming if available
    if (provider.streamMessage) {
      let fullContent = ""
      await provider.streamMessage(aiMessages, (chunk) => {
        fullContent += chunk
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? { ...msg, content: fullContent }
              : msg
          )
        )
      })
    } else {
      const response = await provider.sendMessage(aiMessages)
      if (response.error) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? { ...msg, content: `Error: ${response.error}` }
              : msg
          )
        )
      } else {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? { ...msg, content: response.content }
              : msg
          )
        )
      }
    }
  }

  const handleAnalyzeArticle = () => {
    setShowAnalysis(!showAnalysis)
  }

  const handleToggleAutoHighlight = async () => {
    const newState = !autoHighlightEnabled
    setAutoHighlightEnabled(newState)

    if (newState) {
      // Enable auto-highlight
      try {
        console.log("🎨 [Auto-Highlight] Starting...")
        const result = await chrome.tabs.query({ active: true, currentWindow: true })
        if (!result[0]?.id) {
          console.error("❌ [Auto-Highlight] No active tab")
          alert("❌ Unable to get current tab")
          setAutoHighlightEnabled(false)
          return
        }

        const tabId = result[0].id
        console.log("✅ [Auto-Highlight] Tab ID:", tabId)

        // Step 1: Get page content
        console.log("📄 [Auto-Highlight] Getting page content...")
        const contentResponse = await new Promise<any>((resolve) => {
          chrome.tabs.sendMessage(tabId, { action: "getPageContent" }, (response) => {
            if (chrome.runtime.lastError) {
              console.error("❌ [Auto-Highlight] Chrome error:", chrome.runtime.lastError)
              resolve({ success: false, error: chrome.runtime.lastError.message })
            } else {
              resolve(response)
            }
          })
        })

        console.log("📄 [Auto-Highlight] Content response:", contentResponse)

        if (!contentResponse?.success) {
          console.error("❌ [Auto-Highlight] Failed to get content")
          alert("❌ Unable to get page content.\n\nPossible reasons:\n1. Page needs to be refreshed\n2. This is a Chrome internal page (cannot access)\n3. Content script not loaded\n\nPlease refresh the page and try again.")
          setAutoHighlightEnabled(false)
          return
        }

        // Step 2: Use AI or fallback to extract sentences
        const pageContent = contentResponse.content
        console.log("📝 [Auto-Highlight] Page content length:", pageContent.length)

        let sentences: string[] = []

        try {
          // Try using backend API
          if (useBackend) {
            console.log("🤖 [Auto-Highlight] Using backend API...")
            const aiResponse = await backendClient.sendMessage({
              messages: [
                {
                  role: 'system',
                  content: `You are a professional text analysis assistant. Identify the 3-5 most important key sentences from the given text.
Requirements:
1. Select sentences containing core viewpoints, important data, or key conclusions
2. Return one complete sentence per line
3. Do not add numbering or explanations
4. Ensure sentences are complete and meaningful (at least 20 characters)`
                },
                {
                  role: 'user',
                  content: `Extract key sentences from the following text:\n\n${pageContent.substring(0, 4000)}`
                }
              ],
              use_tools: false,
              stream: false
            })

            console.log("🤖 [Auto-Highlight] AI response:", aiResponse.content.substring(0, 200))

            sentences = aiResponse.content
              .split('\n')
              .map(s => s.trim())
              .filter(s => s.length > 20 && !s.match(/^\d+[\\.、：]/))
              .slice(0, 5)
          } else {
            console.log("📌 [Auto-Highlight] Backend disabled, using fallback")
            throw new Error("Backend disabled")
          }
        } catch (backendError) {
          console.warn("⚠️ [Auto-Highlight] Backend failed, using fallback strategy:", backendError)
          // Fallback: Simple paragraph extraction
          const paragraphs = pageContent.split('\n')
            .map(p => p.trim())
            .filter(p => p.length > 50 && p.length < 500)
            .slice(0, 5)

          sentences = paragraphs
          console.log("📌 [Auto-Highlight] Fallback found", sentences.length, "paragraphs")
        }

        console.log("📝 [Auto-Highlight] Extracted sentences:", sentences.length)
        sentences.forEach((s, i) => console.log(`  ${i + 1}. ${s.substring(0, 50)}...`))

        if (sentences.length === 0) {
          console.error("❌ [Auto-Highlight] No sentences found")
          alert("❌ Failed to identify key sentences\n\nPage content may be too short or formatted unusually")
          setAutoHighlightEnabled(false)
          return
        }

        // Step 3: Highlight sentences on page
        console.log("🎨 [Auto-Highlight] Sending highlight request...")
        chrome.tabs.sendMessage(
          tabId,
          {
            action: "highlightSentences",
            sentences: sentences,
            color: '#FFD700'
          },
          (response) => {
            if (chrome.runtime.lastError) {
              console.error("❌ [Auto-Highlight] Highlight error:", chrome.runtime.lastError)
            } else if (response?.success) {
              console.log(`✅ [Auto-Highlight] Highlighted ${response.count} sentences`)
            } else {
              console.warn("⚠️ [Auto-Highlight] Highlight may have failed")
            }
          }
        )

      } catch (error) {
        console.error("❌ [Auto-Highlight] Fatal error:", error)
        alert(`❌ Auto-highlight failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
        setAutoHighlightEnabled(false)
      }
    } else {
      // Disable auto-highlight: clear highlights
      console.log("🧹 [Auto-Highlight] Clearing highlights...")
      try {
        const result = await chrome.tabs.query({ active: true, currentWindow: true })
        if (result[0]?.id) {
          chrome.tabs.sendMessage(result[0].id, { action: "clearHighlights" })
        }
      } catch (error) {
        console.error("❌ [Auto-Highlight] Clear error:", error)
      }
    }
  }

  return (
    <div className="flex flex-col h-screen w-full bg-gray-50 dark:bg-gray-900">
      {/* Header - Modern design */}
      <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md">
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              Astra AI
            </h1>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Smart Reading Assistant
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Auto-Highlight Toggle - Green Theme */}
          <button
            onClick={handleToggleAutoHighlight}
            className={`p-2 rounded-lg transition-all ${
              autoHighlightEnabled
                ? "bg-gradient-to-r from-emerald-400 to-teal-500 text-white shadow-md"
                : "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600"
            }`}
            title={autoHighlightEnabled ? "Disable Auto-Highlight" : "Enable Auto-Highlight"}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 4 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
              />
            </svg>
          </button>

          {/* Reading Assistant Toggle */}
          <button
            onClick={() => setShowReadingAssistant(!showReadingAssistant)}
            className={`p-2 rounded-lg transition-colors ${
              showReadingAssistant
                ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
                : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
            }`}
            title="Reading Assistant"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
          </button>

          {/* Settings Menu Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Settings"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
                />
              </svg>
            </button>

            {/* Dropdown Menu - Modern design */}
            {showMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 z-50 overflow-hidden">
                <button
                  onClick={() => {
                    setShowSettings(true)
                    setShowMenu(false)
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 flex items-center gap-3 transition-colors"
                >
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span>AI Settings</span>
                </button>

                <button
                  onClick={() => {
                    handleAnalyzeArticle()
                    setShowMenu(false)
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 flex items-center gap-3 transition-colors"
                >
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>Analyze Article</span>
                </button>

                {useBackend && (
                  <button
                    onClick={() => {
                      setShowBackendSettings(!showBackendSettings)
                      setShowMenu(false)
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 flex items-center gap-3 transition-colors"
                  >
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>Backend Settings</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setUseBackend(!useBackend)
                    setShowMenu(false)
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 flex items-center gap-3 transition-colors"
                >
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                  </svg>
                  <span className="flex-1">{useBackend ? "Backend API" : "Local AI"}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${useBackend ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'}`}>
                    {useBackend ? 'ON' : 'OFF'}
                  </span>
                </button>

                <div className="h-px bg-gray-200 dark:bg-gray-700 my-1"></div>

                <button
                  onClick={() => {
                    setMessages([])
                    setShowMenu(false)
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-3 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  <span>Clear Chat</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Backend Settings Panel */}
      {showBackendSettings && useBackend && (
        <div className="border-b border-gray-200 dark:border-gray-700">
          <BackendSettings />
        </div>
      )}

      {/* Settings Panel - Fixed positioned overlay */}
      {showSettings && (
        <div className="absolute inset-0 z-50 bg-black/50">
          <SettingsPanel
            onClose={() => setShowSettings(false)}
            onProviderChange={() => setCurrentProvider(aiService.getCurrentProviderName())}
          />
        </div>
      )}

      {/* Article Analysis Panel - Fixed positioned overlay */}
      {showAnalysis && (
        <div className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-auto">
            <ArticleAnalysis onClose={() => setShowAnalysis(false)} />
          </div>
        </div>
      )}

      {/* Reading Assistant or Chat Interface */}
      {showReadingAssistant ? (
        <ReadingAssistant onAnalyze={handleSendMessage} isLoading={isLoading} />
      ) : (
        <>
          {/* Messages */}
          <MessageList messages={messages} isLoading={isLoading} />

          {/* Input */}
          <ChatInput
            onSendMessage={handleSendMessage}
            disabled={isLoading}
            placeholder="Ask me anything..."
          />
        </>
      )}
    </div>
  )
}

export default SidePanel