import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: ["<all_urls>"],
  all_frames: false
}

export interface PageAnalysis {
  type: "article" | "paper" | "news" | "webpage"
  title: string
  content: string
  mainText: string
  metadata: {
    author?: string
    date?: string
    source?: string
    abstract?: string
  }
  structure: {
    sections: Section[]
    keywords: string[]
  }
}

export interface Section {
  title: string
  content: string
  type: "abstract" | "introduction" | "methods" | "results" | "discussion" | "conclusion" | "other"
}

class PageAnalyzer {
  /**
   * 提取页面主要内容
   */
  extractMainContent(): string {
    // 尝试多种方法提取主内容
    
    // 1. Article 标签
    const article = document.querySelector("article")
    if (article) {
      return this.cleanText(article.innerText)
    }

    // 2. 常见内容选择器
    const selectors = [
      ".article-content",
      ".post-content",
      ".entry-content",
      "[role='article']",
      "main article",
      ".content",
      "#content",
      ".story-body",
      ".article-body"
    ]

    for (const selector of selectors) {
      const element = document.querySelector(selector)
      if (element && element.textContent && element.textContent.length > 200) {
        return this.cleanText(element.innerText)
      }
    }

    // 3. 智能选择：找最长的文本块
    const paragraphs = Array.from(document.querySelectorAll("p"))
    const mainContent = paragraphs
      .filter(p => p.innerText.length > 50)
      .map(p => p.innerText)
      .join("\n\n")

    return this.cleanText(mainContent)
  }

  /**
   * 分析页面类型
   */
  detectPageType(): PageAnalysis["type"] {
    const url = window.location.href
    const title = document.title.toLowerCase()
    const content = document.body.innerText.toLowerCase()

    // 学术论文特征
    if (
      content.includes("abstract") &&
      (content.includes("methods") || content.includes("methodology")) &&
      (content.includes("results") || content.includes("discussion"))
    ) {
      return "paper"
    }

    // 新闻特征
    if (
      url.includes("news") ||
      title.includes("news") ||
      document.querySelector(".article-date, .publish-date, time")
    ) {
      return "news"
    }

    // 文章特征
    if (document.querySelector("article") || content.length > 500) {
      return "article"
    }

    return "webpage"
  }

  /**
   * 提取元数据
   */
  extractMetadata() {
    const metadata: PageAnalysis["metadata"] = {}

    // 作者
    const authorSelectors = [
      'meta[name="author"]',
      'meta[property="article:author"]',
      ".author",
      ".byline",
      '[rel="author"]'
    ]

    for (const selector of authorSelectors) {
      const element = document.querySelector(selector)
      if (element) {
        metadata.author =
          element.getAttribute("content") || element.textContent?.trim()
        break
      }
    }

    // 日期
    const dateSelectors = [
      'meta[property="article:published_time"]',
      'meta[name="publication_date"]',
      "time",
      ".publish-date",
      ".article-date"
    ]

    for (const selector of dateSelectors) {
      const element = document.querySelector(selector)
      if (element) {
        metadata.date =
          element.getAttribute("content") ||
          element.getAttribute("datetime") ||
          element.textContent?.trim()
        break
      }
    }

    // 来源
    metadata.source = window.location.hostname

    // 摘要
    const abstractSelectors = [
      'meta[name="description"]',
      'meta[property="og:description"]',
      ".abstract",
      "#abstract"
    ]

    for (const selector of abstractSelectors) {
      const element = document.querySelector(selector)
      if (element) {
        metadata.abstract =
          element.getAttribute("content") || element.textContent?.trim()
        break
      }
    }

    return metadata
  }

  /**
   * 分析文档结构
   */
  analyzeStructure(): PageAnalysis["structure"] {
    const sections: Section[] = []
    const keywords: string[] = []

    // 查找所有标题
    const headings = Array.from(
      document.querySelectorAll("h1, h2, h3, h4, h5, h6")
    )

    for (const heading of headings) {
      const title = heading.textContent?.trim() || ""
      if (!title) continue

      // 找到标题后的内容
      const content = this.getContentAfterHeading(heading)

      // 判断章节类型
      const type = this.classifySectionType(title)

      sections.push({
        title,
        content,
        type
      })
    }

    // 提取关键词（从 meta 标签或内容）
    const keywordsMeta = document.querySelector('meta[name="keywords"]')
    if (keywordsMeta) {
      const keywordsContent = keywordsMeta.getAttribute("content")
      if (keywordsContent) {
        keywords.push(...keywordsContent.split(",").map(k => k.trim()))
      }
    }

    return { sections, keywords }
  }

  /**
   * 获取标题后的内容
   */
  private getContentAfterHeading(heading: Element): string {
    const contents: string[] = []
    let sibling = heading.nextElementSibling

    while (sibling) {
      // 遇到下一个标题就停止
      if (sibling.tagName.match(/^H[1-6]$/)) {
        break
      }

      if (sibling.textContent) {
        contents.push(sibling.textContent.trim())
      }

      sibling = sibling.nextElementSibling
    }

    return contents.join("\n\n")
  }

  /**
   * 分类章节类型
   */
  private classifySectionType(title: string): Section["type"] {
    const lower = title.toLowerCase()

    if (lower.includes("abstract")) return "abstract"
    if (lower.includes("introduction") || lower.includes("background"))
      return "introduction"
    if (
      lower.includes("method") ||
      lower.includes("material") ||
      lower.includes("procedure")
    )
      return "methods"
    if (lower.includes("result") || lower.includes("finding")) return "results"
    if (lower.includes("discussion") || lower.includes("analysis"))
      return "discussion"
    if (lower.includes("conclusion") || lower.includes("summary"))
      return "conclusion"

    return "other"
  }

  /**
   * 清理文本
   */
  private cleanText(text: string): string {
    return text
      .replace(/\s+/g, " ") // 合并空白
      .replace(/\n{3,}/g, "\n\n") // 最多两个换行
      .trim()
  }

  /**
   * 执行完整分析
   */
  analyze(): PageAnalysis {
    const type = this.detectPageType()
    const title = document.title
    const mainText = this.extractMainContent()
    const metadata = this.extractMetadata()
    const structure = this.analyzeStructure()

    return {
      type,
      title,
      content: mainText,
      mainText,
      metadata,
      structure
    }
  }

  /**
   * 生成智能提示词
   */
  generatePrompt(task: "summary" | "ideas" | "problems" | "essay_tasks"): string {
    const analysis = this.analyze()

    const baseContext = `
# 页面信息
类型: ${analysis.type}
标题: ${analysis.title}
来源: ${analysis.metadata.source}
${analysis.metadata.author ? `作者: ${analysis.metadata.author}` : ""}
${analysis.metadata.date ? `日期: ${analysis.metadata.date}` : ""}

# 内容
${analysis.mainText.slice(0, 8000)}
`

    const prompts = {
      summary: `${baseContext}

请用中文提供这篇${analysis.type === "paper" ? "论文" : "文章"}的智能摘要，包括：
1. 核心观点（3-5点）
2. 关键发现
3. 重要数据或事实
4. 结论

要求简洁、准确、易懂。`,

      ideas: `${baseContext}

请从这篇${analysis.type === "paper" ? "论文" : "文章"}中提取关键Ideas：
1. 创新点和新颖观点
2. 重要概念和理论
3. 可能的应用方向
4. 启发性思考

用要点形式列出，每个idea简短说明。`,

      problems: `${baseContext}

请分析这篇${analysis.type === "paper" ? "论文" : "文章"}中的问题：
1. 研究问题/要解决的问题
2. 方法论挑战
3. 局限性
4. 未解决的问题
5. 可能的改进方向

用批判性思维分析。`,

      essay_tasks: `${baseContext}

请识别这篇${analysis.type === "paper" ? "论文" : "文章"}中的Essay Tasks（写作任务）：
1. 主要论述任务
2. 需要解释的概念
3. 需要论证的观点
4. 需要比较/对比的内容
5. 需要评估/批判的方面

帮我理解作者的写作结构和论证方式。`
    }

    return prompts[task]
  }
}

// 导出全局实例
export const pageAnalyzer = new PageAnalyzer()

// 监听来自 sidepanel 的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "analyzeCurrentPage") {
    const analysis = pageAnalyzer.analyze()
    sendResponse({ success: true, analysis })
    return true
  }

  if (request.action === "generatePrompt") {
    const prompt = pageAnalyzer.generatePrompt(request.task)
    sendResponse({ success: true, prompt })
    return true
  }

  if (request.action === "getPageContent") {
    const content = pageAnalyzer.extractMainContent()
    sendResponse({ success: true, content })
    return true
  }
})

// 页面加载完成后分析
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    console.log("📄 Page Analyzer ready")
  })
} else {
  console.log("📄 Page Analyzer ready")
}

