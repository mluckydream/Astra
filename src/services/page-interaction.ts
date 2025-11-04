export interface PageElement {
  type: 'pdf' | 'figure' | 'table' | 'link' | 'button' | 'section'
  text: string
  selector: string
  url?: string
  index?: number
}

export class PageInteractionService {
  /**
   * 查找页面中的PDF链接
   */
  findPDFLinks(): PageElement[] {
    const pdfLinks: PageElement[] = []
    
    // 常见的PDF链接选择器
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

  /**
   * 查找页面中的图表
   */
  findFigures(): PageElement[] {
    const figures: PageElement[] = []
    
    // 查找figure标签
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

  /**
   * 查找页面中的表格
   */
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

  /**
   * 点击元素
   */
  clickElement(selector: string): boolean {
    try {
      const element = document.querySelector(selector) as HTMLElement
      if (element) {
        element.click()
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to click element:', error)
      return false
    }
  }

  /**
   * 滚动到元素
   */
  scrollToElement(selector: string): boolean {
    try {
      const element = document.querySelector(selector) as HTMLElement
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        // 高亮显示该元素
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

  /**
   * 打开PDF
   */
  async openPDF(): Promise<boolean> {
    const pdfLinks = this.findPDFLinks()
    if (pdfLinks.length > 0) {
      const firstPDF = pdfLinks[0]
      if (firstPDF.url) {
        window.open(firstPDF.url, '_blank')
        return true
      } else {
        return this.clickElement(firstPDF.selector)
      }
    }
    return false
  }

  /**
   * 显示指定的图表
   */
  async showFigure(index: number): Promise<boolean> {
    const figures = this.findFigures()
    if (index >= 0 && index < figures.length) {
      return this.scrollToElement(figures[index].selector)
    }
    return false
  }

  /**
   * 显示指定的表格
   */
  async showTable(index: number): Promise<boolean> {
    const tables = this.findTables()
    if (index >= 0 && index < tables.length) {
      return this.scrollToElement(tables[index].selector)
    }
    return false
  }

  /**
   * 高亮页面中的关键句子
   */
  highlightSentences(sentences: string[], color: string = '#FFD700'): number {
    let highlightedCount = 0
    
    // 获取页面主要内容区域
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
    
    // 遍历文本节点并高亮匹配的句子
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
    
    // 处理找到的节点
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
        span.style.padding = '2px 0'
        span.style.borderRadius = '3px'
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

  /**
   * 清除自动高亮
   */
  clearAutoHighlights(): void {
    document.querySelectorAll('.astra-auto-highlight').forEach(el => {
      const parent = el.parentElement
      if (parent) {
        parent.replaceChild(document.createTextNode(el.textContent || ''), el)
      }
    })
  }

  /**
   * 获取页面可交互元素摘要
   */
  getInteractiveElements(): {
    pdfs: PageElement[]
    figures: PageElement[]
    tables: PageElement[]
  } {
    return {
      pdfs: this.findPDFLinks(),
      figures: this.findFigures(),
      tables: this.findTables()
    }
  }

  /**
   * 解析用户交互命令
   */
  parseCommand(command: string): {
    action: string
    params?: any
  } | null {
    const lowerCommand = command.toLowerCase()
    
    // 打开PDF
    if (lowerCommand.includes('打开') && lowerCommand.includes('pdf')) {
      return { action: 'openPDF' }
    }
    if (lowerCommand.match(/open.*pdf|view.*pdf|show.*pdf/i)) {
      return { action: 'openPDF' }
    }
    
    // 显示图表
    const figureMatch = lowerCommand.match(/(?:显示|查看|show|view).*(?:图|figure)\s*(\d+)?/i)
    if (figureMatch) {
      const index = figureMatch[1] ? parseInt(figureMatch[1]) - 1 : 0
      return { action: 'showFigure', params: { index } }
    }
    
    // 显示表格
    const tableMatch = lowerCommand.match(/(?:显示|查看|show|view).*(?:表|table)\s*(\d+)?/i)
    if (tableMatch) {
      const index = tableMatch[1] ? parseInt(tableMatch[1]) - 1 : 0
      return { action: 'showTable', params: { index } }
    }
    
    // 高亮关键句子
    if (lowerCommand.includes('高亮') || lowerCommand.includes('highlight')) {
      return { action: 'highlightKey' }
    }
    
    return null
  }

  /**
   * 执行交互命令
   */
  async executeCommand(command: string): Promise<{
    success: boolean
    message: string
  }> {
    const parsed = this.parseCommand(command)
    
    if (!parsed) {
      return {
        success: false,
        message: '无法理解该命令。支持的命令：打开PDF、显示图表、显示表格、高亮关键句子'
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
        const figureShown = await this.showFigure(parsed.params.index)
        return {
          success: figureShown,
          message: figureShown 
            ? `✅ 已定位到图表 ${parsed.params.index + 1}` 
            : `❌ 未找到图表 ${parsed.params.index + 1}`
        }
      
      case 'showTable':
        const tableShown = await this.showTable(parsed.params.index)
        return {
          success: tableShown,
          message: tableShown 
            ? `✅ 已定位到表格 ${parsed.params.index + 1}` 
            : `❌ 未找到表格 ${parsed.params.index + 1}`
        }
      
      case 'highlightKey':
        return {
          success: true,
          message: '请发送需要高亮的句子，我会在页面上标记出来'
        }
      
      default:
        return {
          success: false,
          message: '未知命令'
        }
    }
  }
}

export const pageInteractionService = new PageInteractionService()

