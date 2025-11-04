import React, { useState, useEffect } from "react"
import {
  Book,
  Lightbulb,
  AlertCircle,
  FileText,
  Hash,
  Highlighter,
  Sparkles,
  Trash2,
  Eye,
  Download,
  Library
} from "lucide-react"
import type { PageAnalysis } from "../contents/page-analyzer"
import { LinkLibrary } from "./LinkLibrary"
import { linkLibraryService, type SiteTemplate } from "../services/link-library"

interface ReadingAssistantProps {
  onAnalyze: (prompt: string) => void
  isLoading: boolean
}

type AnalysisTask = "summary" | "ideas" | "problems" | "essay_tasks"

export const ReadingAssistant: React.FC<ReadingAssistantProps> = ({
  onAnalyze,
  isLoading
}) => {
  const [pageAnalysis, setPageAnalysis] = useState<PageAnalysis | null>(null)
  const [activeTab, setActiveTab] = useState<"analyze" | "highlights" | "library">("analyze")
  const [currentSite, setCurrentSite] = useState<SiteTemplate | null>(null)
  const [highlightCount, setHighlightCount] = useState(0)

  // 分析当前页面
  const analyzeCurrentPage = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) return

    chrome.tabs.sendMessage(
      tab.id,
      { action: "analyzeCurrentPage" },
      (response) => {
        if (response?.success) {
          setPageAnalysis(response.analysis)
        }
      }
    )
  }

  // 执行分析任务
  const executeTask = async (task: AnalysisTask) => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) return

    // 生成提示词
    chrome.tabs.sendMessage(
      tab.id,
      { action: "generatePrompt", task },
      (response) => {
        if (response?.success) {
          // 发送到对话系统
          onAnalyze(response.prompt)
        }
      }
    )
  }

  // 高亮段落
  const highlightSelection = async (type: string) => {
    const selection = await getSelection()
    if (!selection) return

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) return

    chrome.tabs.sendMessage(
      tab.id,
      {
        action: "highlightText",
        text: selection,
        type: type,
        note: `Highlighted as ${type}`
      },
      (response) => {
        if (response?.success) {
          setHighlightCount((prev) => prev + 1)
        }
      }
    )
  }

  // 自动高亮（基于AI分析）
  const autoHighlight = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) return
    
    const tabId = tab.id

    // 步骤 1: 从页面获取内容
    chrome.tabs.sendMessage(
      tabId,
      { action: "getPageContent" },
      async (contentResponse) => {
        if (!contentResponse?.success) {
          alert("❌ 无法获取页面内容")
          return
        }
        
        // 步骤 2: 调用后端 AI 识别关键句子
        try {
          const pageContent = contentResponse.content
          
          // 这里需要导入 backendClient
          const { backendClient } = await import("../services/backend-client")
          
          const aiResponse = await backendClient.sendMessage({
            messages: [
              {
                role: 'system',
                content: `你是一个学术论文分析专家。请从给定的文本中识别出最重要的3-5个关键句子。
这些句子应该是：
1. 研究的主要发现或结论
2. 重要的数据或结果
3. 核心方法或创新点

请直接返回句子列表，每行一个句子，不要添加任何解释或编号。`
              },
              {
                role: 'user',
                content: `请从以下文本中提取关键句子：\n\n${pageContent.substring(0, 4000)}`
              }
            ],
            use_tools: false
          })
          
          // 解析 AI 返回的句子
          const sentences = aiResponse.content
            .split('\n')
            .map(s => s.trim())
            .filter(s => s.length > 20 && !s.match(/^\d+[\.、]/))
            .slice(0, 5)
          
          if (sentences.length === 0) {
            alert("❌ AI 未能识别出关键句子")
            return
          }
          
          // 步骤 3: 发送句子列表给 content script 进行高亮
          chrome.tabs.sendMessage(
            tabId,
            {
              action: "highlightSentences",
              sentences: sentences,
              color: '#FFD700'
            },
            (highlightResponse) => {
              if (highlightResponse?.success) {
                setHighlightCount(highlightResponse.count)
                alert(`✅ 已高亮 ${highlightResponse.count} 个关键句子`)
              }
            }
          )
        } catch (error) {
          console.error("AI 分析失败:", error)
          alert(`❌ AI 分析失败: ${error}`)
        }
      }
    )
  }

  // 打开PDF
  const openPDF = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) return

    chrome.tabs.sendMessage(
      tab.id,
      {
        action: "executeInteraction",
        command: "打开PDF"
      },
      (response) => {
        if (response?.success) {
          alert(response.message)
        }
      }
    )
  }

  // 显示图表
  const showFigure = async (index: number = 0) => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) return

    chrome.tabs.sendMessage(
      tab.id,
      {
        action: "executeInteraction",
        command: `显示图表${index + 1}`
      },
      (response) => {
        if (response?.success) {
          alert(response.message)
        }
      }
    )
  }

  // 显示高亮侧边栏
  const showHighlightsSidebar = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) return

    chrome.tabs.sendMessage(tab.id, { action: "showSidebar" })
  }

  // 清除所有高亮
  const clearHighlights = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) return

    chrome.tabs.sendMessage(tab.id, { action: "clearHighlights" }, () => {
      setHighlightCount(0)
    })
  }

  // 导出高亮
  const exportHighlights = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) return

    chrome.tabs.sendMessage(
      tab.id,
      { action: "exportHighlights" },
      (response) => {
        if (response?.success) {
          // 下载为JSON
          const dataStr = JSON.stringify(response.highlights, null, 2)
          const dataBlob = new Blob([dataStr], { type: "application/json" })
          const url = URL.createObjectURL(dataBlob)
          const link = document.createElement("a")
          link.href = url
          link.download = `highlights_${Date.now()}.json`
          link.click()
        }
      }
    )
  }

  // 获取选中文本
  const getSelection = async (): Promise<string | null> => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) return null

    return new Promise((resolve) => {
      chrome.tabs.sendMessage(
        tab.id!,
        { action: "getSelection" },
        (response) => {
          resolve(response?.text || null)
        }
      )
    })
  }

  // 组件加载时分析页面并检测站点
  useEffect(() => {
    analyzeCurrentPage()
    detectCurrentSite()
  }, [])

  // 检测当前站点
  const detectCurrentSite = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (tab.url) {
      const detected = await linkLibraryService.detectCurrentSite(tab.url)
      setCurrentSite(detected)
    }
  }

  // 处理站点选择
  const handleSelectSite = async (site: SiteTemplate) => {
    // 使用站点的分析策略
    if (site.recommendedTasks && site.recommendedTasks.length > 0) {
      const task = site.recommendedTasks[0]
      await executeTask(task)
    }
    
    // 切换到分析标签
    setActiveTab("analyze")
  }

  const tasks: Array<{
    id: AnalysisTask
    label: string
    icon: React.ReactNode
    color: string
    description: string
  }> = [
    {
      id: "summary",
      label: "智能摘要",
      icon: <FileText className="w-4 h-4" />,
      color: "bg-emerald-500",
      description: "生成核心要点和结论"
    },
    {
      id: "ideas",
      label: "Ideas 提取",
      icon: <Lightbulb className="w-4 h-4" />,
      color: "bg-teal-500",
      description: "识别创新观点和关键概念"
    },
    {
      id: "problems",
      label: "Problems 分析",
      icon: <AlertCircle className="w-4 h-4" />,
      color: "bg-orange-500",
      description: "分析问题和挑战"
    },
    {
      id: "essay_tasks",
      label: "Essay Tasks",
      icon: <Book className="w-4 h-4" />,
      color: "bg-cyan-500",
      description: "识别写作任务和论证结构"
    }
  ]

  const highlightTypes = [
    { id: "idea", label: "💡 Idea", color: "#FFD700" },
    { id: "problem", label: "❗ Problem", color: "#FF6B6B" },
    { id: "task", label: "✍️ Task", color: "#4ECDC4" },
    { id: "important", label: "⭐ Important", color: "#DDA0DD" }
  ]

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* 标签切换 */}
      <div className="flex border-b border-gray-200 bg-white">
        <button
          onClick={() => setActiveTab("analyze")}
          className={`flex-1 py-3 px-4 font-medium text-sm transition-colors ${
            activeTab === "analyze"
              ? "text-emerald-600 border-b-2 border-emerald-600"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          📚 智能分析
        </button>
        <button
          onClick={() => setActiveTab("highlights")}
          className={`flex-1 py-3 px-4 font-medium text-sm transition-colors relative ${
            activeTab === "highlights"
              ? "text-emerald-600 border-b-2 border-emerald-600"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          ✨ 高亮标注
          {highlightCount > 0 && (
            <span className="absolute top-2 right-2 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
              {highlightCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("library")}
          className={`flex-1 py-3 px-4 font-medium text-sm transition-colors ${
            activeTab === "library"
              ? "text-emerald-600 border-b-2 border-emerald-600"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          📖 链接库
        </button>
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "library" ? (
          <LinkLibrary onSelectSite={handleSelectSite} />
        ) : activeTab === "analyze" ? (
          <>
            {/* 站点信息提示 */}
            {currentSite && (
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-lg p-3 mb-4 border border-emerald-200">
                <div className="flex items-start gap-2">
                  <span className="text-2xl">{currentSite.icon || "🔖"}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm text-emerald-900">
                      {currentSite.name}
                    </div>
                    <div className="text-xs text-emerald-700 mt-1">
                      {currentSite.description}
                    </div>
                    {currentSite.recommendedTasks && (
                      <div className="flex gap-1 mt-2">
                        {currentSite.recommendedTasks.map(task => {
                          const labels = {
                            summary: "📝 摘要",
                            ideas: "💡 Ideas",
                            problems: "❗ Problems",
                            essay_tasks: "✍️ Tasks"
                          }
                          return (
                            <span
                              key={task}
                              className="px-2 py-0.5 bg-white/80 text-emerald-800 rounded text-xs font-medium"
                            >
                              {labels[task]}
                            </span>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 页面信息 */}
            {pageAnalysis && (
              <div className="bg-white rounded-lg p-4 mb-4 shadow-sm border border-gray-200">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    {pageAnalysis.type === "paper" && "📄"}
                    {pageAnalysis.type === "news" && "📰"}
                    {pageAnalysis.type === "article" && "📝"}
                    {pageAnalysis.type === "webpage" && "🌐"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-sm text-gray-900 line-clamp-2">
                      {pageAnalysis.title}
                    </h3>
                    <div className="mt-2 space-y-1 text-xs text-gray-600">
                      {pageAnalysis.metadata.source && (
                        <div>来源: {pageAnalysis.metadata.source}</div>
                      )}
                      {pageAnalysis.metadata.author && (
                        <div>作者: {pageAnalysis.metadata.author}</div>
                      )}
                      {pageAnalysis.metadata.date && (
                        <div>日期: {pageAnalysis.metadata.date}</div>
                      )}
                    </div>
                    {pageAnalysis.structure.sections.length > 0 && (
                      <div className="mt-2 text-xs text-gray-500">
                        📑 {pageAnalysis.structure.sections.length} 个章节
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 分析任务 */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                🤖 AI 分析任务
              </h3>
              {tasks.map((task) => (
                <button
                  key={task.id}
                  onClick={() => executeTask(task.id)}
                  disabled={isLoading}
                  className="w-full bg-white rounded-lg p-4 border border-gray-200 hover:border-emerald-300 hover:shadow-md transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`${task.color} text-white rounded-lg p-2 flex-shrink-0`}
                    >
                      {task.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-gray-900">
                        {task.label}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        {task.description}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* 快速操作 */}
            <div className="mt-4 space-y-2">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                ⚡ 快速操作
              </h3>
              <button
                onClick={autoHighlight}
                disabled={!pageAnalysis}
                className="w-full bg-gradient-to-r from-yellow-400 to-orange-400 text-white rounded-lg p-3 font-medium text-sm hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                自动高亮关键内容
              </button>
              
              {/* 页面交互按钮 */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={openPDF}
                  className="bg-red-500 text-white rounded-lg p-3 font-medium text-sm hover:bg-red-600 transition-all flex items-center justify-center gap-2"
                >
                  📄 打开PDF
                </button>
                <button
                  onClick={() => showFigure(0)}
                  className="bg-cyan-500 text-white rounded-lg p-3 font-medium text-sm hover:bg-cyan-600 transition-all flex items-center justify-center gap-2"
                >
                  📊 显示图表
                </button>
              </div>
              
              <button
                onClick={analyzeCurrentPage}
                className="w-full bg-white border border-gray-300 text-gray-700 rounded-lg p-3 font-medium text-sm hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
              >
                🔄 重新分析页面
              </button>
            </div>
          </>
        ) : (
          <>
            {/* 高亮工具 */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                🎨 高亮工具
              </h3>

              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs text-emerald-800">
                💡 提示: 在页面上选中文本，然后点击下方按钮进行高亮标注
              </div>

              <div className="grid grid-cols-2 gap-2">
                {highlightTypes.map((type) => (
                  <button
                    key={type.id}
                    onClick={() => highlightSelection(type.id)}
                    className="p-3 rounded-lg border-2 hover:shadow-md transition-all text-sm font-medium"
                    style={{
                      borderColor: type.color,
                      backgroundColor: type.color + "20"
                    }}
                  >
                    {type.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-2">
                <button
                  onClick={showHighlightsSidebar}
                  disabled={highlightCount === 0}
                  className="w-full bg-white border border-gray-300 text-gray-700 rounded-lg p-3 font-medium text-sm hover:bg-gray-50 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  查看所有高亮 ({highlightCount})
                </button>

                <button
                  onClick={exportHighlights}
                  disabled={highlightCount === 0}
                  className="w-full bg-green-500 text-white rounded-lg p-3 font-medium text-sm hover:bg-green-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  导出高亮
                </button>

                <button
                  onClick={clearHighlights}
                  disabled={highlightCount === 0}
                  className="w-full bg-red-500 text-white rounded-lg p-3 font-medium text-sm hover:bg-red-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  清除所有高亮
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default ReadingAssistant

