import React, { useState } from "react"

interface ArticleAnalysisProps {
  onClose: () => void
}

export interface AnalysisResult {
  essay: string[]
  ideas: string[]
  problems: string[]
  summary: string
}

export const ArticleAnalysis: React.FC<ArticleAnalysisProps> = ({ onClose }) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)

  const handleAnalyze = async () => {
    setIsAnalyzing(true)
    try {
      // Send message to content script to extract and analyze article
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!tab.id) return

      // Request article extraction
      const response = await chrome.tabs.sendMessage(tab.id, {
        type: "EXTRACT_ARTICLE"
      })

      if (response && response.text) {
        // Send to AI for analysis
        const result = await analyzeArticle(response.text)
        setAnalysis(result)

        // Highlight sections
        await chrome.tabs.sendMessage(tab.id, {
          type: "HIGHLIGHT_ANALYSIS",
          data: result
        })
      }
    } catch (error) {
      console.error("Analysis error:", error)
      alert("Failed to analyze article. Make sure you're on a page with article content.")
    } finally {
      setIsAnalyzing(false)
    }
  }

  const analyzeArticle = async (text: string): Promise<AnalysisResult> => {
    // Import AI service dynamically to avoid circular deps
    const { aiService } = await import("../services/ai-service")

    const prompt = `Analyze the following article and provide:
1. Essay Tasks: Main objectives or goals the essay addresses
2. Ideas of the Topic: Key concepts and themes discussed
3. Problems: Issues, challenges, or questions raised
4. Summary: A concise 2-3 sentence summary

Article:
${text.substring(0, 5000)}

Please respond in the following JSON format:
{
  "essay": ["task1", "task2", ...],
  "ideas": ["idea1", "idea2", ...],
  "problems": ["problem1", "problem2", ...],
  "summary": "summary text here"
}`

    try {
      const provider = aiService.getProvider()
      const response = await provider.sendMessage([
        { role: "user", content: prompt }
      ])

      // Try to parse JSON from response
      const jsonMatch = response.content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0])
      }

      // Fallback parsing
      return {
        essay: ["Analysis available in chat"],
        ideas: [],
        problems: [],
        summary: response.content
      }
    } catch (error) {
      console.error("AI analysis error:", error)
      return {
        essay: [],
        ideas: [],
        problems: [],
        summary: "Failed to analyze article"
      }
    }
  }

  const handleClearHighlights = async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (tab.id) {
        await chrome.tabs.sendMessage(tab.id, { type: "CLEAR_HIGHLIGHTS" })
        setAnalysis(null)
      }
    } catch (error) {
      console.error("Clear highlights error:", error)
    }
  }

  return (
    <div className="absolute inset-0 bg-white dark:bg-gray-900 z-40 overflow-y-auto">
      <div className="p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Article Analysis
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

        {/* Action Buttons */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="flex-1 py-2 px-4 bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors"
          >
            {isAnalyzing ? "Analyzing..." : "Analyze Current Page"}
          </button>
          {analysis && (
            <button
              onClick={handleClearHighlights}
              className="py-2 px-4 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-lg font-medium transition-colors"
            >
              Clear
            </button>
          )}
        </div>

        {/* Analysis Results */}
        {analysis && (
          <div className="space-y-4">
            {/* Summary */}
            <div className="p-4 bg-teal-50 dark:bg-teal-900 rounded-lg">
              <h3 className="text-sm font-semibold text-teal-900 dark:text-teal-100 mb-2">
                📝 Summary
              </h3>
              <p className="text-sm text-teal-800 dark:text-teal-200">
                {analysis.summary}
              </p>
            </div>

            {/* Essay Tasks */}
            {analysis.essay.length > 0 && (
              <div className="p-4 bg-emerald-50 dark:bg-emerald-900 rounded-lg">
                <h3 className="text-sm font-semibold text-emerald-900 dark:text-emerald-100 mb-2">
                  🎯 Essay Tasks
                </h3>
                <ul className="space-y-1">
                  {analysis.essay.map((task, idx) => (
                    <li key={idx} className="text-sm text-emerald-800 dark:text-emerald-200">
                      • {task}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Ideas */}
            {analysis.ideas.length > 0 && (
              <div className="p-4 bg-green-50 dark:bg-green-900 rounded-lg">
                <h3 className="text-sm font-semibold text-green-900 dark:text-green-100 mb-2">
                  💡 Ideas of the Topic
                </h3>
                <ul className="space-y-1">
                  {analysis.ideas.map((idea, idx) => (
                    <li key={idx} className="text-sm text-green-800 dark:text-green-200">
                      • {idea}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Problems */}
            {analysis.problems.length > 0 && (
              <div className="p-4 bg-orange-50 dark:bg-orange-900 rounded-lg">
                <h3 className="text-sm font-semibold text-orange-900 dark:text-orange-100 mb-2">
                  ⚠️ Problems
                </h3>
                <ul className="space-y-1">
                  {analysis.problems.map((problem, idx) => (
                    <li key={idx} className="text-sm text-orange-800 dark:text-orange-200">
                      • {problem}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {!analysis && !isAnalyzing && (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p>Click "Analyze Current Page" to start</p>
          </div>
        )}
      </div>
    </div>
  )
}