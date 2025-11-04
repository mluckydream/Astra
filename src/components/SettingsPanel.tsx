import React, { useState, useEffect } from "react"
import { aiService } from "../services/ai-service"
import { Storage } from "@plasmohq/storage"

interface SettingsPanelProps {
  onClose: () => void
  onProviderChange: () => void
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ onClose, onProviderChange }) => {
  const storage = new Storage()
  const [provider, setProvider] = useState<"anthropic" | "gemini" | "openai">("gemini")
  const [anthropicKey, setAnthropicKey] = useState("")
  const [anthropicBaseUrl, setAnthropicBaseUrl] = useState("")
  const [anthropicModel, setAnthropicModel] = useState("claude-3-5-sonnet-20241022")
  const [geminiKey, setGeminiKey] = useState("")
  const [geminiBaseUrl, setGeminiBaseUrl] = useState("")
  const [geminiModel, setGeminiModel] = useState("gemini-2.5-pro")
  const [openaiKey, setOpenaiKey] = useState("")
  const [openaiBaseUrl, setOpenaiBaseUrl] = useState("https://api.openai.com/v1")
  const [openaiModel, setOpenaiModel] = useState("gpt-4o-2024-11-20")
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    const savedProvider = (await storage.get("ai_provider")) as string || "gemini"
    const savedAnthropicKey = (await storage.get("anthropic_api_key")) as string || ""
    const savedAnthropicBaseUrl = (await storage.get("anthropic_base_url")) as string || ""
    const savedAnthropicModel = (await storage.get("anthropic_model")) as string || "claude-3-5-sonnet-20241022"
    const savedGeminiKey = (await storage.get("gemini_api_key")) as string || ""
    const savedGeminiBaseUrl = (await storage.get("gemini_base_url")) as string || ""
    const savedGeminiModel = (await storage.get("gemini_model")) as string || "gemini-2.5-pro"
    const savedOpenaiKey = (await storage.get("openai_api_key")) as string || ""
    const savedOpenaiBaseUrl = (await storage.get("openai_base_url")) as string || "https://api.openai.com/v1"
    const savedOpenaiModel = (await storage.get("openai_model")) as string || "gpt-4o-2024-11-20"

    setProvider(savedProvider as "anthropic" | "gemini" | "openai")
    setAnthropicKey(savedAnthropicKey)
    setAnthropicBaseUrl(savedAnthropicBaseUrl)
    setAnthropicModel(savedAnthropicModel)
    setGeminiKey(savedGeminiKey)
    setGeminiBaseUrl(savedGeminiBaseUrl)
    setGeminiModel(savedGeminiModel)
    setOpenaiKey(savedOpenaiKey)
    setOpenaiBaseUrl(savedOpenaiBaseUrl)
    setOpenaiModel(savedOpenaiModel)
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await aiService.saveConfig({
        provider,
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
      })
      onProviderChange()
      onClose()
    } catch (error) {
      alert("Failed to save settings: " + (error instanceof Error ? error.message : "Unknown error"))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="absolute inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full max-h-[80vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              Settings
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Provider Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              AI Provider
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setProvider("anthropic")}
                className={`py-2 px-3 rounded-lg border-2 transition-colors text-sm ${
                  provider === "anthropic"
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-100"
                    : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300"
                }`}
              >
                Claude
              </button>
              <button
                onClick={() => setProvider("gemini")}
                className={`py-2 px-3 rounded-lg border-2 transition-colors text-sm ${
                  provider === "gemini"
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-100"
                    : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300"
                }`}
              >
                Gemini
              </button>
              <button
                onClick={() => setProvider("openai")}
                className={`py-2 px-3 rounded-lg border-2 transition-colors text-sm ${
                  provider === "openai"
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-100"
                    : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300"
                }`}
              >
                OpenAI
              </button>
            </div>
          </div>

          {/* Anthropic/Claude Settings */}
          {provider === "anthropic" && (
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Anthropic API Key
                </label>
                <input
                  type="password"
                  value={anthropicKey}
                  onChange={(e) => setAnthropicKey(e.target.value)}
                  placeholder="sk-ant-..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Get your API key from{" "}
                  <a
                    href="https://console.anthropic.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-500 hover:underline"
                  >
                    console.anthropic.com
                  </a>
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Base URL (optional, for custom endpoints)
                </label>
                <input
                  type="text"
                  value={anthropicBaseUrl}
                  onChange={(e) => setAnthropicBaseUrl(e.target.value)}
                  placeholder="https://api.anthropic.com (leave empty for official API)"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Leave empty for official API, or provide custom endpoint/proxy
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Model
                </label>
                <select
                  value={anthropicModel}
                  onChange={(e) => setAnthropicModel(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet V2 (Latest, Best Tool Use)</option>
                  <option value="claude-3-5-haiku-20241022">Claude 3.5 Haiku (Fast)</option>
                  <option value="claude-3-opus-20240229">Claude 3 Opus (Most Capable)</option>
                </select>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  🏆 Best for browser automation: Claude 3.5 Sonnet V2
                </p>
              </div>
            </div>
          )}

          {/* Gemini Settings */}
          {provider === "gemini" && (
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Gemini API Key
                </label>
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="Enter your Gemini API key"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Get your API key from{" "}
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-500 hover:underline"
                  >
                    aistudio.google.com
                  </a>
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Base URL (optional, for custom endpoints)
                </label>
                <input
                  type="text"
                  value={geminiBaseUrl}
                  onChange={(e) => setGeminiBaseUrl(e.target.value)}
                  placeholder="Leave empty for official API, or provide custom endpoint"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Leave empty for official Gemini API, or provide custom endpoint/proxy
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Model
                </label>
                <select
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="gemini-2.5-pro">🏆 Gemini 2.5 Pro (Best, Most Powerful)</option>
                  <option value="gemini-2.0-flash-thinking-exp-1219">Gemini 2.0 Flash Thinking (Latest, Free)</option>
                  <option value="gemini-2.0-flash-exp">Gemini 2.0 Flash (Fast, Free)</option>
                  <option value="gemini-exp-1206">Gemini Exp 1206 (Experimental)</option>
                  <option value="gemini-2.0-flash-thinking-exp">Gemini 2.0 Flash Thinking</option>
                  <option value="gemini-1.5-pro-latest">Gemini 1.5 Pro (Long Context)</option>
                  <option value="gemini-1.5-flash">Gemini 1.5 Flash (Balanced)</option>
                </select>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  🏆 Recommended: Gemini 2.5 Pro for best performance
                </p>
              </div>
            </div>
          )}

          {/* OpenAI Settings */}
          {provider === "openai" && (
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  OpenAI API Key
                </label>
                <input
                  type="password"
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Get your API key from{" "}
                  <a
                    href="https://platform.openai.com/api-keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-500 hover:underline"
                  >
                    platform.openai.com
                  </a>
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Base URL (required)
                </label>
                <input
                  type="text"
                  value={openaiBaseUrl}
                  onChange={(e) => setOpenaiBaseUrl(e.target.value)}
                  placeholder="https://api.openai.com/v1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Official API or custom endpoint (e.g., Azure OpenAI, proxies)
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Model
                </label>
                <select
                  value={openaiModel}
                  onChange={(e) => setOpenaiModel(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="gpt-4o-2024-11-20">GPT-4o (Latest, Nov 2024)</option>
                  <option value="gpt-4o">GPT-4o (Standard)</option>
                  <option value="gpt-4o-mini">GPT-4o Mini (Fast)</option>
                  <option value="o1-preview">o1 Preview (Reasoning)</option>
                  <option value="o1-mini">o1 Mini (Fast Reasoning)</option>
                </select>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  🏆 Best for browser-use: GPT-4o Latest (Nov 2024)
                </p>
              </div>
            </div>
          )}

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full py-2 px-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors"
          >
            {isSaving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </div>
    </div>
  )
}