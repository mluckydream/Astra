import React from "react"

interface MessageProps {
  role: "user" | "assistant"
  content: string
  timestamp?: Date
}

export const Message: React.FC<MessageProps> = ({ role, content, timestamp }) => {
  const isUser = role === "user"

  return (
    <div className={`flex w-full gap-3 py-4 px-4 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
          <span className="text-white text-sm font-medium">AI</span>
        </div>
      )}

      <div className={`flex flex-col max-w-[80%] ${isUser ? "items-end" : "items-start"}`}>
        <div
          className={`rounded-2xl px-4 py-3 ${
            isUser
              ? "bg-emerald-500 text-white"
              : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          }`}
        >
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
            {content}
          </p>
        </div>

        {timestamp && (
          <span className="text-xs text-gray-500 dark:text-gray-400 mt-1 px-2">
            {timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>

      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center">
          <span className="text-white text-sm font-medium">Me</span>
        </div>
      )}
    </div>
  )
}