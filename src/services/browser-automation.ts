// Playwright MCP-style browser automation utilities

export interface PlaywrightAction {
  type: "navigate" | "click" | "fill" | "getText" | "screenshot" | "evaluate"
  selector?: string
  url?: string
  value?: string
  func?: string
}

export class BrowserAutomation {
  /**
   * Navigate to a URL
   */
  static async navigate(url: string): Promise<void> {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) throw new Error("No active tab")

    await chrome.runtime.sendMessage({
      type: "PLAYWRIGHT_COMMAND",
      command: { action: "navigate", params: { url } },
      tabId: tab.id
    })
  }

  /**
   * Click an element
   */
  static async click(selector: string): Promise<void> {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) throw new Error("No active tab")

    const response = await chrome.runtime.sendMessage({
      type: "PLAYWRIGHT_COMMAND",
      command: { action: "click", params: { selector } },
      tabId: tab.id
    })

    if (!response.success) {
      throw new Error(`Click failed: ${response.error}`)
    }
  }

  /**
   * Fill an input field
   */
  static async fill(selector: string, value: string): Promise<void> {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) throw new Error("No active tab")

    const response = await chrome.runtime.sendMessage({
      type: "PLAYWRIGHT_COMMAND",
      command: { action: "fill", params: { selector, value } },
      tabId: tab.id
    })

    if (!response.success) {
      throw new Error(`Fill failed: ${response.error}`)
    }
  }

  /**
   * Get text content of an element
   */
  static async getText(selector: string): Promise<string> {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) throw new Error("No active tab")

    const response = await chrome.runtime.sendMessage({
      type: "PLAYWRIGHT_COMMAND",
      command: { action: "getText", params: { selector } },
      tabId: tab.id
    })

    if (!response.success) {
      throw new Error(`getText failed: ${response.error}`)
    }

    return response.result.text
  }

  /**
   * Take a screenshot
   */
  static async screenshot(): Promise<string> {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) throw new Error("No active tab")

    const response = await chrome.runtime.sendMessage({
      type: "PLAYWRIGHT_COMMAND",
      command: { action: "screenshot" },
      tabId: tab.id
    })

    if (!response.success) {
      throw new Error(`Screenshot failed: ${response.error}`)
    }

    return response.result.dataUrl
  }

  /**
   * Evaluate JavaScript in the page
   */
  static async evaluate<T>(func: (...args: any[]) => T, ...args: any[]): Promise<T> {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab.id) throw new Error("No active tab")

    const response = await chrome.runtime.sendMessage({
      type: "PLAYWRIGHT_COMMAND",
      command: {
        action: "evaluate",
        params: {
          func: func.toString(),
          args
        }
      },
      tabId: tab.id
    })

    if (!response.success) {
      throw new Error(`Evaluate failed: ${response.error}`)
    }

    return response.result.result as T
  }

  /**
   * Wait for a selector to appear (simplified version)
   */
  static async waitForSelector(selector: string, timeout: number = 5000): Promise<void> {
    const startTime = Date.now()

    while (Date.now() - startTime < timeout) {
      try {
        const text = await this.getText(selector)
        if (text !== null) return
      } catch (e) {
        // Element not found yet
      }

      await new Promise(resolve => setTimeout(resolve, 100))
    }

    throw new Error(`Timeout waiting for selector: ${selector}`)
  }
}

// Export AI-powered automation commands
export const AIBrowserCommands = {
  /**
   * AI command: "Navigate to URL"
   */
  async goto(url: string) {
    await BrowserAutomation.navigate(url)
    return `Navigated to ${url}`
  },

  /**
   * AI command: "Click on element"
   */
  async clickOn(description: string, selector: string) {
    await BrowserAutomation.click(selector)
    return `Clicked on ${description}`
  },

  /**
   * AI command: "Type text into field"
   */
  async typeInto(description: string, selector: string, text: string) {
    await BrowserAutomation.fill(selector, text)
    return `Typed "${text}" into ${description}`
  },

  /**
   * AI command: "Read text from element"
   */
  async readFrom(description: string, selector: string) {
    const text = await BrowserAutomation.getText(selector)
    return `Text from ${description}: ${text}`
  },

  /**
   * AI command: "Take screenshot"
   */
  async captureScreen() {
    const dataUrl = await BrowserAutomation.screenshot()
    return `Screenshot captured (${dataUrl.length} bytes)`
  }
}