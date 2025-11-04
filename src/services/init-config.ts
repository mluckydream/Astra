// Initialize config from .env file to Chrome Storage
import { Storage } from "@plasmohq/storage"

export async function initializeConfigFromEnv() {
  const storage = new Storage()

  // Check if config already exists
  const existingProvider = await storage.get("ai_provider")
  if (existingProvider) {
    console.log("Config already initialized, keeping existing settings")
    return
  }

  // Initialize from .env file values - LOCAL BACKEND
  const config = {
    ai_provider: "gemini",
    gemini_api_key: "sk-jsiE3Le9Dh8V7h1UJ202x15uPyIoK909FkaFX8HmAKC0h1ha",
    gemini_base_url: "http://localhost:8700/v1",  // LOCAL BACKEND
    gemini_model: "gemini-2.5-pro",
    openai_api_key: "sk-jsiE3Le9Dh8V7h1UJ202x15uPyIoK909FkaFX8HmAKC0h1ha",
    openai_base_url: "http://localhost:8700/v1",  // LOCAL BACKEND
    openai_model: "gpt-4o-mini"
  }

  // Save to storage
  for (const [key, value] of Object.entries(config)) {
    if (value) {
      await storage.set(key, value)
    }
  }

  console.log("✅ Config initialized with LOCAL backend (localhost:8700)")
}