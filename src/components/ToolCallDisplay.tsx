/**
 * Tool Call Display Component
 * 
 * Shows tool execution status and results in the chat interface
 * Supports real-time updates during SSE streaming
 */

import React from "react"
import { CheckCircle, XCircle, Loader2, Wrench, ExternalLink } from "lucide-react"

export interface ToolCall {
  id: string
  tool_name: string
  arguments?: string | Record<string, any>
  status: "pending" | "running" | "success" | "error"
  result?: any
  error?: string
  timestamp?: string
}

interface ToolCallDisplayProps {
  toolCalls: ToolCall[]
}

export const ToolCallDisplay: React.FC<ToolCallDisplayProps> = ({ toolCalls }) => {
  if (!toolCalls || toolCalls.length === 0) {
    return null
  }

  return (
    <div className="space-y-2 my-3">
      {toolCalls.map((toolCall) => (
        <ToolCallCard key={toolCall.id} toolCall={toolCall} />
      ))}
    </div>
  )
}

interface ToolCallCardProps {
  toolCall: ToolCall
}

const ToolCallCard: React.FC<ToolCallCardProps> = ({ toolCall }) => {
  const getStatusIcon = () => {
    switch (toolCall.status) {
      case "pending":
        return <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
      case "running":
        return <Loader2 className="w-4 h-4 text-emerald-500 animate-spin" />
      case "success":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case "error":
        return <XCircle className="w-4 h-4 text-red-500" />
      default:
        return <Wrench className="w-4 h-4 text-gray-400" />
    }
  }

  const getStatusColor = () => {
    switch (toolCall.status) {
      case "success":
        return "border-green-200 bg-green-50"
      case "error":
        return "border-red-200 bg-red-50"
      case "running":
        return "border-emerald-200 bg-emerald-50"
      default:
        return "border-gray-200 bg-gray-50"
    }
  }

  const formatToolName = (name: string) => {
    // Convert snake_case to Title Case
    return name
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  }

  const parseArguments = () => {
    if (!toolCall.arguments) return null
    
    try {
      const args = typeof toolCall.arguments === "string" 
        ? JSON.parse(toolCall.arguments)
        : toolCall.arguments
      
      return args
    } catch {
      return toolCall.arguments
    }
  }

  const renderResult = () => {
    if (!toolCall.result) return null

    const result = toolCall.result

    // Handle news articles
    if (result.title && result.url) {
      return (
        <div className="mt-2 space-y-1">
          <a
            href={result.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-600 hover:text-emerald-800 flex items-center gap-1 text-sm font-medium"
          >
            {result.title}
            <ExternalLink className="w-3 h-3" />
          </a>
          {result.description && (
            <p className="text-xs text-gray-600">{result.description}</p>
          )}
        </div>
      )
    }

    // Handle browser screenshot
    if (result.screenshot) {
      return (
        <div className="mt-2">
          <img
            src={`data:image/png;base64,${result.screenshot}`}
            alt="Screenshot"
            className="max-w-full h-auto rounded border border-gray-300"
          />
        </div>
      )
    }

    // Handle text content
    if (result.content || result.text) {
      const content = result.content || result.text
      return (
        <div className="mt-2 text-xs text-gray-700 bg-white p-2 rounded border border-gray-200 max-h-32 overflow-y-auto">
          {typeof content === "string" ? content.slice(0, 500) : JSON.stringify(content, null, 2)}
        </div>
      )
    }

    // Handle array results (e.g., news list)
    if (Array.isArray(result)) {
      return (
        <div className="mt-2 space-y-1">
          {result.slice(0, 3).map((item, idx) => (
            <div key={idx} className="text-xs text-gray-700 p-2 bg-white rounded border border-gray-200">
              {item.title || item.url || JSON.stringify(item).slice(0, 100)}
            </div>
          ))}
          {result.length > 3 && (
            <p className="text-xs text-gray-500 italic">+{result.length - 3} more items</p>
          )}
        </div>
      )
    }

    // Default: show JSON
    return (
      <pre className="mt-2 text-xs text-gray-700 bg-white p-2 rounded border border-gray-200 overflow-auto max-h-32">
        {JSON.stringify(result, null, 2)}
      </pre>
    )
  }

  const args = parseArguments()

  return (
    <div className={`p-3 rounded-lg border ${getStatusColor()} transition-colors`}>
      {/* Header */}
      <div className="flex items-start gap-2">
        <div className="mt-0.5">{getStatusIcon()}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Wrench className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" />
            <span className="text-sm font-medium text-gray-900">
              {formatToolName(toolCall.tool_name)}
            </span>
          </div>

          {/* Arguments */}
          {args && Object.keys(args).length > 0 && (
            <div className="mt-1 text-xs text-gray-600">
              {Object.entries(args).map(([key, value]) => (
                <div key={key} className="truncate">
                  <span className="font-medium">{key}:</span>{" "}
                  <span className="text-gray-500">
                    {typeof value === "string" ? value : JSON.stringify(value)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Status message */}
          {toolCall.status === "running" && (
            <p className="mt-1 text-xs text-emerald-600">Executing...</p>
          )}
          {toolCall.status === "success" && (
            <p className="mt-1 text-xs text-green-600">Completed successfully</p>
          )}
          {toolCall.error && (
            <p className="mt-1 text-xs text-red-600">{toolCall.error}</p>
          )}

          {/* Result */}
          {toolCall.status === "success" && renderResult()}
        </div>
      </div>
    </div>
  )
}

export default ToolCallDisplay


