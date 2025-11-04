import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: ["<all_urls>"],
  all_frames: false
}

interface PageElement {
  type: 'pdf' | 'figure' | 'table' | 'link' | 'button' | 'section'
  text: string
  selector: string
  url?: string
  index?: number
}

class PageInteractionService {
  findPDFLinks(): PageElement[] {
    const pdfLinks: PageElement[] = []
    const selectors = [
      'a[href*=".pdf"]',
      'a[href*="pdf"]',
      'a[title*="PDF"]',
      'button[title*="PDF"]',
      '.pdf-link',
      '[data-article-pdf]',
      'a[data-track-action="PDF"]',
      'a.download-pdf',
      'a.article-pdf-download'
    ]
    
    selectors.forEach(selector => {
      document.querySelectorAll(selector).forEach((el, index) => {
        const element = el as HTMLElement
        pdfLinks.push({
          type: 'pdf',
          text: element.textContent?.trim() || 'PDF',
          selector: selector,
          url: (el as HTMLAnchorElement).href,
          index
        })
      })
    })
    
    return pdfLinks
  }

  findFigures(): PageElement[] {
    const figures: PageElement[] = []
    document.querySelectorAll('figure, .figure, [class*="figure"]').forEach((el, index) => {
      const element = el as HTMLElement
      const caption = element.querySelector('figcaption, .caption')?.textContent?.trim()
      figures.push({
        type: 'figure',
        text: caption || `Figure ${index + 1}`,
        selector: `figure:nth-of-type(${index + 1})`,
        index
      })
    })
    return figures
  }

  findTables(): PageElement[] {
    const tables: PageElement[] = []
    document.querySelectorAll('table').forEach((el, index) => {
      const element = el as HTMLElement
      const caption = element.querySelector('caption')?.textContent?.trim()
      tables.push({
        type: 'table',
        text: caption || `Table ${index + 1}`,
        selector: `table:nth-of-type(${index + 1})`,
        index
      })
    })
    return tables
  }

  scrollToElement(selector: string): boolean {
    try {
      const element = document.querySelector(selector) as HTMLElement
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        element.style.outline = '3px solid #4A90E2'
        element.style.outlineOffset = '4px'
        setTimeout(() => {
          element.style.outline = ''
          element.style.outlineOffset = ''
        }, 2000)
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to scroll to element:', error)
      return false
    }
  }

  async openPDF(): Promise<boolean> {
    const pdfLinks = this.findPDFLinks()
    if (pdfLinks.length > 0) {
      const firstPDF = pdfLinks[0]
      if (firstPDF.url) {
        window.open(firstPDF.url, '_blank')
        return true
      }
    }
    return false
  }

  highlightSentences(sentences: string[], color: string = '#FFD700'): number {
    let highlightedCount = 0
    
    const contentAreas = [
      'article',
      'main',
      '[role="main"]',
      '.article-content',
      '.content',
      '#content',
      'body'
    ]
    
    let contentElement: Element | null = null
    for (const selector of contentAreas) {
      contentElement = document.querySelector(selector)
      if (contentElement) break
    }
    
    if (!contentElement) return 0
    
    const walker = document.createTreeWalker(
      contentElement,
      NodeFilter.SHOW_TEXT,
      null
    )
    
    const nodesToProcess: { node: Text; sentence: string }[] = []
    
    let node: Text | null
    while ((node = walker.nextNode() as Text)) {
      const text = node.textContent || ''
      
      for (const sentence of sentences) {
        if (text.includes(sentence)) {
          nodesToProcess.push({ node, sentence })
        }
      }
    }
    
    nodesToProcess.forEach(({ node, sentence }) => {
      const text = node.textContent || ''
      const index = text.indexOf(sentence)
      
      if (index !== -1 && node.parentElement) {
        const before = text.substring(0, index)
        const match = text.substring(index, index + sentence.length)
        const after = text.substring(index + sentence.length)
        
        const span = document.createElement('span')
        span.className = 'astra-highlight astra-auto-highlight'
        span.style.backgroundColor = color
        span.style.padding = '2px 4px'
        span.style.borderRadius = '3px'
        span.style.fontWeight = 'bold'
        span.textContent = match
        
        const parent = node.parentElement
        const fragment = document.createDocumentFragment()
        
        if (before) fragment.appendChild(document.createTextNode(before))
        fragment.appendChild(span)
        if (after) fragment.appendChild(document.createTextNode(after))
        
        parent.replaceChild(fragment, node)
        highlightedCount++
      }
    })
    
    return highlightedCount
  }

  clearAutoHighlights(): void {
    document.querySelectorAll('.astra-auto-highlight').forEach(el => {
      const parent = el.parentElement
      if (parent) {
        parent.replaceChild(document.createTextNode(el.textContent || ''), el)
      }
    })
  }

  parseCommand(command: string): { action: string; params?: any } | null {
    const lowerCommand = command.toLowerCase()
    
    if (lowerCommand.includes('打开') && lowerCommand.includes('pdf')) {
      return { action: 'openPDF' }
    }
    if (lowerCommand.match(/open.*pdf|view.*pdf|show.*pdf/i)) {
      return { action: 'openPDF' }
    }
    
    const figureMatch = lowerCommand.match(/(?:显示|查看|show|view).*(?:图|figure)\s*(\d+)?/i)
    if (figureMatch) {
      const index = figureMatch[1] ? parseInt(figureMatch[1]) - 1 : 0
      return { action: 'showFigure', params: { index } }
    }
    
    const tableMatch = lowerCommand.match(/(?:显示|查看|show|view).*(?:表|table)\s*(\d+)?/i)
    if (tableMatch) {
      const index = tableMatch[1] ? parseInt(tableMatch[1]) - 1 : 0
      return { action: 'showTable', params: { index } }
    }
    
    return null
  }

  async executeCommand(command: string): Promise<{ success: boolean; message: string }> {
    const parsed = this.parseCommand(command)
    
    if (!parsed) {
      return {
        success: false,
        message: '无法理解该命令。支持的命令：打开PDF、显示图表、显示表格'
      }
    }
    
    switch (parsed.action) {
      case 'openPDF':
        const pdfOpened = await this.openPDF()
        return {
          success: pdfOpened,
          message: pdfOpened ? '✅ 已打开PDF' : '❌ 未找到PDF链接'
        }
      
      case 'showFigure':
        const figures = this.findFigures()
        if (parsed.params.index >= 0 && parsed.params.index < figures.length) {
          const shown = this.scrollToElement(figures[parsed.params.index].selector)
          return {
            success: shown,
            message: shown ? `✅ 已定位到图表 ${parsed.params.index + 1}` : `❌ 未找到图表`
          }
        }
        return {
          success: false,
          message: `❌ 未找到图表 ${parsed.params.index + 1}`
        }
      
      case 'showTable':
        const tables = this.findTables()
        if (parsed.params.index >= 0 && parsed.params.index < tables.length) {
          const shown = this.scrollToElement(tables[parsed.params.index].selector)
          return {
            success: shown,
            message: shown ? `✅ 已定位到表格 ${parsed.params.index + 1}` : `❌ 未找到表格`
          }
        }
        return {
          success: false,
          message: `❌ 未找到表格 ${parsed.params.index + 1}`
        }
      
      default:
        return {
          success: false,
          message: '未知命令'
        }
    }
  }
}

const pageInteractionService = new PageInteractionService()

// 监听来自sidepanel的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "executeInteraction") {
    handleInteraction(request.command)
      .then((result) => {
        sendResponse(result)
      })
      .catch((error) => {
        sendResponse({
          success: false,
          message: `错误: ${error.message}`
        })
      })
    return true // 保持消息通道开放
  }

  if (request.action === "highlightSentences") {
    // Sidepanel 已经从 AI 获取了句子列表，现在要在页面上高亮
    const { sentences, color } = request
    const count = pageInteractionService.highlightSentences(
      sentences || [],
      color || '#FFD700'
    )
    sendResponse({
      success: true,
      count,
      sentences
    })
    return true
  }

  if (request.action === "getPageContent") {
    // 获取页面内容，供 sidepanel 发送给 AI
    const pageContent = document.body.innerText
    sendResponse({
      success: true,
      content: pageContent
    })
    return true
  }

  if (request.action === "clearHighlights") {
    pageInteractionService.clearAutoHighlights()
    sendResponse({
      success: true,
      message: "已清除所有高亮"
    })
    return true
  }
})

/**
 * 处理页面交互命令
 */
async function handleInteraction(command: string): Promise<{
  success: boolean
  message: string
}> {
  const result = await pageInteractionService.executeCommand(command)
  return result
}

// 页面加载时自动检测可交互元素
window.addEventListener("load", () => {
  const pdfLinks = pageInteractionService.findPDFLinks()
  const figures = pageInteractionService.findFigures()
  const tables = pageInteractionService.findTables()
  
  // 如果是学术论文网站，自动提示用户
  if (pdfLinks.length > 0 || figures.length > 3) {
    console.log("[Astra AI] 检测到学术论文页面")
    console.log(`- PDF链接: ${pdfLinks.length}个`)
    console.log(`- 图表: ${figures.length}个`)
    console.log(`- 表格: ${tables.length}个`)
    
    // 可以在这里发送消息到sidepanel，告知用户可用的交互选项
    chrome.runtime.sendMessage({
      type: "pageElementsDetected",
      elements: {
        pdfCount: pdfLinks.length,
        figureCount: figures.length,
        tableCount: tables.length
      }
    })
  }
})

console.log("[Astra AI] Interaction Handler loaded")

