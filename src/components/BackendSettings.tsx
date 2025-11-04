import React, { useState, useEffect } from "react"
import { Storage } from "@plasmohq/storage"
import { backendClient } from "../services/backend-client"

const storage = new Storage()

export function BackendSettings() {
  const [backendUrl, setBackendUrl] = useState("http://localhost:8000")
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [healthStatus, setHealthStatus] = useState<any>(null)

  useEffect(() => {
    // Load saved backend URL
    storage.get("backend_url").then((url) => {
      if (url) {
        setBackendUrl(url as string)
      }
    })

    // Test connection on mount
    testConnection()
  }, [])

  const testConnection = async () => {
    setIsLoading(true)
    setError("")

    try {
      const health = await backendClient.checkHealth()
      setHealthStatus(health)
      setIsConnected(true)
      console.log("Backend connected:", health)
    } catch (err) {
      setIsConnected(false)
      setError(err instanceof Error ? err.message : "Connection failed")
      console.error("Backend connection failed:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    await backendClient.setBackendUrl(backendUrl)
    await storage.set("backend_url", backendUrl)
    await testConnection()
  }

  return (
    <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md">
      <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">
        Backend Configuration
      </h3>

      {/* Backend URL Input */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Backend URL
        </label>
        <input
          type="text"
          value={backendUrl}
          onChange={(e) => setBackendUrl(e.target.value)}
          placeholder="http://localhost:8000"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md
                     bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100
                     focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {/* Actions */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={handleSave}
          disabled={isLoading}
          className="flex-1 px-4 py-2 bg-emerald-500 text-white rounded-md
                     hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed
                     transition-colors"
        >
          {isLoading ? "Testing..." : "Save & Test"}
        </button>

        <button
          onClick={testConnection}
          disabled={isLoading}
          className="px-4 py-2 bg-gray-500 text-white rounded-md
                     hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed
                     transition-colors"
        >
          Test
        </button>
      </div>

      {/* Connection Status */}
      {isConnected && healthStatus && (
        <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm font-medium text-green-800 dark:text-green-300">
              Connected
            </span>
          </div>
          <div className="text-xs text-green-700 dark:text-green-400 space-y-1">
            <div>Version: {healthStatus.version}</div>
            <div>Redis: {healthStatus.redis}</div>
            <div>LLM: {healthStatus.llm_configured ? "✓ Configured" : "✗ Not configured"}</div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
            <span className="text-sm font-medium text-red-800 dark:text-red-300">
              Connection Failed
            </span>
          </div>
          <p className="text-xs text-red-700 dark:text-red-400">{error}</p>
          <p className="text-xs text-red-600 dark:text-red-500 mt-2">
            Make sure the backend is running: <code>docker-compose up</code>
          </p>
        </div>
      )}

      {/* Help Text */}
      <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-md">
        <p className="text-xs text-emerald-800 dark:text-emerald-300">
          💡 <strong>Quick Start:</strong>
        </p>
        <ol className="text-xs text-emerald-700 dark:text-emerald-400 mt-2 space-y-1 ml-4 list-decimal">
          <li>Configure .env file with API keys</li>
          <li>Run: <code className="bg-emerald-100 dark:bg-emerald-900 px-1 rounded">docker-compose up -d</code></li>
          <li>Test connection above</li>
        </ol>
      </div>
    </div>
  )
}

