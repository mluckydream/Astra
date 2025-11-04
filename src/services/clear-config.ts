import { Storage } from "@plasmohq/storage"

export async function clearStoredConfig() {
  const storage = new Storage()

  const keys = [
    "ai_provider",
    "gemini_api_key",
    "gemini_base_url",
    "gemini_model",
    "openai_api_key",
    "openai_base_url",
    "openai_model"
  ]

  for (const key of keys) {
    await storage.remove(key)
  }

  console.log("🗑️ Stored config cleared. Will re-initialize on next load.")
}

// Add to window for easy access in console
if (typeof window !== "undefined") {
  ;(window as any).clearAstraConfig = clearStoredConfig
}