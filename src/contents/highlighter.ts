import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: ["<all_urls>"],
  all_frames: false
}

export type HighlightType =
  | "idea"
  | "problem"
  | "task"
  | "summary"
  | "keyword"
  | "important"

export interface Highlight {
  id: string
  type: HighlightType
  text: string
  context: string
  element: HTMLElement
  color: string
  note?: string
}

class SmartHighlighter {
  private highlights: Map<string, Highlight> = new Map()
  private colors: Record<HighlightType, string> = {
    idea: "#FFD700", // Gold
    problem: "#FF6B6B", // Red
    task: "#4ECDC4", // Teal
    summary: "#95E1D3", // Mint
    keyword: "#FFA07A", // Light Salmon
    important: "#DDA0DD" // Plum
  }

  constructor() {
    this.injectStyles()
    this.setupMessageListener()
  }

  /**
   * 注入样式
   */
  private injectStyles() {
    if (!document.getElementById("smart-highlighter-styles")) {
      const style = document.createElement("style")
      style.id = "smart-highlighter-styles"
      style.textContent = `
        .smart-highlight {
          background-color: var(--highlight-color);
          padding: 2px 4px;
          border-radius: 3px;
          cursor: pointer;
          transition: all 0.2s;
          position: relative;
        }

        .smart-highlight:hover {
          filter: brightness(0.9);
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }

        .smart-highlight-tooltip {
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(0, 0, 0, 0.9);
          color: white;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 12px;
          white-space: nowrap;
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.2s;
          z-index: 10000;
          margin-bottom: 8px;
        }

        .smart-highlight:hover .smart-highlight-tooltip {
          opacity: 1;
        }

        .smart-highlight-badge {
          display: inline-block;
          background: white;
          color: #333;
          padding: 2px 6px;
          border-radius: 3px;
          font-size: 10px;
          font-weight: bold;
          margin-left: 4px;
          text-transform: uppercase;
        }

        .smart-highlight-sidebar {
          position: fixed;
          right: 0;
          top: 50%;
          transform: translateY(-50%);
          background: white;
          border: 2px solid #e0e0e0;
          border-radius: 8px 0 0 8px;
          padding: 12px;
          box-shadow: -2px 0 8px rgba(0,0,0,0.1);
          z-index: 9999;
          max-width: 300px;
          max-height: 80vh;
          overflow-y: auto;
        }

        .smart-highlight-item {
          padding: 8px;
          margin: 4px 0;
          border-radius: 4px;
          cursor: pointer;
          font-size: 13px;
          transition: all 0.2s;
        }

        .smart-highlight-item:hover {
          transform: translateX(-4px);
        }
      `
      document.head.appendChild(style)
    }
  }

  /**
   * 高亮文本
   */
  highlightText(text: string, type: HighlightType, note?: string): boolean {
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
      null
    )

    let found = false
    const nodes: Text[] = []

    while (walker.nextNode()) {
      const node = walker.currentNode as Text
      if (node.textContent?.includes(text)) {
        nodes.push(node)
      }
    }

    for (const node of nodes) {
      if (!node.parentElement || node.parentElement.classList.contains("smart-highlight")) {
        continue
      }

      const content = node.textContent || ""
      const index = content.indexOf(text)

      if (index !== -1) {
        const before = content.substring(0, index)
        const match = content.substring(index, index + text.length)
        const after = content.substring(index + text.length)

        const highlight = document.createElement("span")
        highlight.className = "smart-highlight"
        highlight.style.setProperty("--highlight-color", this.colors[type])
        highlight.textContent = match

        // 添加tooltip
        const tooltip = document.createElement("div")
        tooltip.className = "smart-highlight-tooltip"
        tooltip.innerHTML = `
          <span class="smart-highlight-badge">${type}</span>
          ${note ? `<br>${note}` : ""}
        `
        highlight.appendChild(tooltip)

        // 保存高亮信息
        const id = this.generateId()
        highlight.dataset.highlightId = id

        this.highlights.set(id, {
          id,
          type,
          text: match,
          context: content,
          element: highlight,
          color: this.colors[type],
          note
        })

        // 替换节点
        const parent = node.parentElement
        const fragment = document.createDocumentFragment()

        if (before) fragment.appendChild(document.createTextNode(before))
        fragment.appendChild(highlight)
        if (after) fragment.appendChild(document.createTextNode(after))

        parent?.replaceChild(fragment, node)

        found = true
        break
      }
    }

    return found
  }

  /**
   * 智能高亮段落
   */
  highlightParagraph(paragraphText: string, type: HighlightType, note?: string) {
    const paragraphs = Array.from(document.querySelectorAll("p"))

    for (const p of paragraphs) {
      const text = p.textContent?.trim() || ""

      // 模糊匹配（允许一定差异）
      if (this.fuzzyMatch(text, paragraphText)) {
        p.classList.add("smart-highlight")
        p.style.setProperty("--highlight-color", this.colors[type])
        p.style.borderLeft = `4px solid ${this.colors[type]}`
        p.style.paddingLeft = "12px"

        const id = this.generateId()
        p.dataset.highlightId = id

        this.highlights.set(id, {
          id,
          type,
          text: paragraphText,
          context: text,
          element: p as HTMLElement,
          color: this.colors[type],
          note
        })

        return true
      }
    }

    return false
  }

  /**
   * 自动高亮关键内容
   */
  autoHighlight(analysis: {
    ideas?: string[]
    problems?: string[]
    tasks?: string[]
    keywords?: string[]
  }) {
    let count = 0

    // 高亮 Ideas
    if (analysis.ideas) {
      for (const idea of analysis.ideas) {
        if (this.highlightText(idea, "idea", "Key Idea")) {
          count++
        }
      }
    }

    // 高亮 Problems
    if (analysis.problems) {
      for (const problem of analysis.problems) {
        if (this.highlightText(problem, "problem", "Problem")) {
          count++
        }
      }
    }

    // 高亮 Tasks
    if (analysis.tasks) {
      for (const task of analysis.tasks) {
        if (this.highlightText(task, "task", "Essay Task")) {
          count++
        }
      }
    }

    // 高亮 Keywords
    if (analysis.keywords) {
      for (const keyword of analysis.keywords) {
        if (this.highlightText(keyword, "keyword", "Keyword")) {
          count++
        }
      }
    }

    return count
  }

  /**
   * 显示高亮侧边栏
   */
  showHighlightsSidebar() {
    // 移除旧的侧边栏
    const old = document.getElementById("smart-highlight-sidebar")
    if (old) old.remove()

    const sidebar = document.createElement("div")
    sidebar.id = "smart-highlight-sidebar"
    sidebar.className = "smart-highlight-sidebar"

    const title = document.createElement("h3")
    title.textContent = "📝 Highlights"
    title.style.cssText = "margin: 0 0 12px 0; font-size: 16px;"
    sidebar.appendChild(title)

    // 按类型分组
    const grouped = new Map<HighlightType, Highlight[]>()
    for (const highlight of this.highlights.values()) {
      if (!grouped.has(highlight.type)) {
        grouped.set(highlight.type, [])
      }
      grouped.get(highlight.type)!.push(highlight)
    }

    // 显示每个类型的高亮
    for (const [type, highlights] of grouped) {
      const section = document.createElement("div")
      section.style.marginBottom = "16px"

      const sectionTitle = document.createElement("div")
      sectionTitle.textContent = `${this.getTypeEmoji(type)} ${type.toUpperCase()} (${highlights.length})`
      sectionTitle.style.cssText =
        "font-weight: bold; margin-bottom: 8px; font-size: 12px;"
      section.appendChild(sectionTitle)

      for (const highlight of highlights) {
        const item = document.createElement("div")
        item.className = "smart-highlight-item"
        item.style.backgroundColor = highlight.color
        item.textContent =
          highlight.text.length > 50
            ? highlight.text.slice(0, 50) + "..."
            : highlight.text

        item.onclick = () => {
          highlight.element.scrollIntoView({
            behavior: "smooth",
            block: "center"
          })
          highlight.element.style.animation = "pulse 0.5s"
        }

        section.appendChild(item)
      }

      sidebar.appendChild(section)
    }

    // 关闭按钮
    const closeBtn = document.createElement("button")
    closeBtn.textContent = "✕"
    closeBtn.style.cssText =
      "position: absolute; top: 8px; right: 8px; background: none; border: none; font-size: 18px; cursor: pointer;"
    closeBtn.onclick = () => sidebar.remove()
    sidebar.appendChild(closeBtn)

    document.body.appendChild(sidebar)
  }

  /**
   * 清除所有高亮
   */
  clearAll() {
    for (const highlight of this.highlights.values()) {
      highlight.element.classList.remove("smart-highlight")
      highlight.element.style.removeProperty("--highlight-color")
      highlight.element.style.removeProperty("border-left")
      highlight.element.style.removeProperty("padding-left")
    }
    this.highlights.clear()

    const sidebar = document.getElementById("smart-highlight-sidebar")
    if (sidebar) sidebar.remove()
  }

  /**
   * 导出高亮
   */
  export(): Highlight[] {
    return Array.from(this.highlights.values()).map(h => ({
      ...h,
      element: undefined as any // 不序列化 DOM 元素
    }))
  }

  /**
   * 模糊匹配
   */
  private fuzzyMatch(text1: string, text2: string): boolean {
    const normalize = (s: string) =>
      s
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim()

    const n1 = normalize(text1)
    const n2 = normalize(text2)

    // 完全匹配
    if (n1 === n2) return true

    // 包含匹配
    if (n1.includes(n2) || n2.includes(n1)) return true

    // 相似度匹配（简单版本）
    const similarity = this.calculateSimilarity(n1, n2)
    return similarity > 0.8
  }

  /**
   * 计算相似度
   */
  private calculateSimilarity(s1: string, s2: string): number {
    const longer = s1.length > s2.length ? s1 : s2
    const shorter = s1.length > s2.length ? s2 : s1

    if (longer.length === 0) return 1.0

    const editDistance = this.levenshteinDistance(longer, shorter)
    return (longer.length - editDistance) / longer.length
  }

  /**
   * 编辑距离
   */
  private levenshteinDistance(s1: string, s2: string): number {
    const costs = []
    for (let i = 0; i <= s1.length; i++) {
      let lastValue = i
      for (let j = 0; j <= s2.length; j++) {
        if (i === 0) {
          costs[j] = j
        } else if (j > 0) {
          let newValue = costs[j - 1]
          if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
            newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1
          }
          costs[j - 1] = lastValue
          lastValue = newValue
        }
      }
      if (i > 0) costs[s2.length] = lastValue
    }
    return costs[s2.length]
  }

  /**
   * 生成唯一ID
   */
  private generateId(): string {
    return `highlight_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * 获取类型emoji
   */
  private getTypeEmoji(type: HighlightType): string {
    const emojis: Record<HighlightType, string> = {
      idea: "💡",
      problem: "❗",
      task: "✍️",
      summary: "📝",
      keyword: "🔑",
      important: "⭐"
    }
    return emojis[type] || "📌"
  }

  /**
   * 设置消息监听
   */
  private setupMessageListener() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === "highlightText") {
        const success = this.highlightText(
          request.text,
          request.type,
          request.note
        )
        sendResponse({ success })
        return true
      }

      if (request.action === "highlightParagraph") {
        const success = this.highlightParagraph(
          request.text,
          request.type,
          request.note
        )
        sendResponse({ success })
        return true
      }

      if (request.action === "autoHighlight") {
        const count = this.autoHighlight(request.analysis)
        sendResponse({ success: true, count })
    return true
  }

      if (request.action === "showSidebar") {
        this.showHighlightsSidebar()
    sendResponse({ success: true })
    return true
  }

      if (request.action === "clearHighlights") {
        this.clearAll()
    sendResponse({ success: true })
    return true
  }

      if (request.action === "exportHighlights") {
        const highlights = this.export()
        sendResponse({ success: true, highlights })
        return true
      }
    })
  }
}

// 初始化高亮器
const highlighter = new SmartHighlighter()

console.log("✨ Smart Highlighter loaded")
