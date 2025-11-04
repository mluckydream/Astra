// Background service worker for Astra extension

// Handle side panel open
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error(error))

// Listen for toolbar icon clicks to open sidepanel
chrome.action.onClicked.addListener(async (tab) => {
  if (tab.id) {
    try {
      await chrome.sidePanel.open({ windowId: tab.windowId })
    } catch (error) {
      console.error("Failed to open sidepanel:", error)
    }
  }
})

// Playwright MCP Integration
interface PlaywrightCommand {
  action: string
  params?: any
}

// Execute Playwright-like commands
async function executePlaywrightCommand(
  command: PlaywrightCommand,
  tabId: number
): Promise<any> {
  const { action, params } = command

  switch (action) {
    case "navigate":
      await chrome.tabs.update(tabId, { url: params.url })
      return { success: true }

    case "click":
      await chrome.scripting.executeScript({
        target: { tabId },
        func: (selector: string) => {
          const element = document.querySelector(selector)
          if (element instanceof HTMLElement) {
            element.click()
            return true
          }
          return false
        },
        args: [params.selector]
      })
      return { success: true }

    case "fill":
      await chrome.scripting.executeScript({
        target: { tabId },
        func: (selector: string, value: string) => {
          const element = document.querySelector(selector)
          if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
            element.value = value
            element.dispatchEvent(new Event("input", { bubbles: true }))
            return true
          }
          return false
        },
        args: [params.selector, params.value]
      })
      return { success: true }

    case "getText":
      const result = await chrome.scripting.executeScript({
        target: { tabId },
        func: (selector: string) => {
          const element = document.querySelector(selector)
          return element?.textContent || ""
        },
        args: [params.selector]
      })
      return { text: result[0]?.result || "" }

    case "screenshot":
      const dataUrl = await chrome.tabs.captureVisibleTab(undefined, {
        format: "png"
      })
      return { dataUrl }

    case "evaluate":
      const evalResult = await chrome.scripting.executeScript({
        target: { tabId },
        func: params.func,
        args: params.args || []
      })
      return { result: evalResult[0]?.result }

    default:
      throw new Error(`Unknown action: ${action}`)
  }
}

// Message handler for Playwright commands
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "PLAYWRIGHT_COMMAND") {
    const { command, tabId } = message

    executePlaywrightCommand(command, tabId)
      .then((result) => {
        sendResponse({ success: true, result })
      })
      .catch((error) => {
        sendResponse({ success: false, error: error.message })
      })

    return true // Keep message channel open for async response
  }

  // Handle sidepanel open request
  if (message.type === "OPEN_SIDEPANEL") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.windowId) {
        chrome.sidePanel
          .open({ windowId: tabs[0].windowId })
          .then(() => sendResponse({ success: true }))
          .catch((error) => sendResponse({ success: false, error: error.message }))
      }
    })
    return true
  }

  return false
})

// Context menu for quick actions
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "analyze-article",
    title: "Analyze Article with Astra",
    contexts: ["selection", "page"]
  })

  chrome.contextMenus.create({
    id: "open-sidepanel",
    title: "Open Astra Sidepanel",
    contexts: ["page"]
  })
})

// Context menu click handler
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) return

  if (info.menuItemId === "open-sidepanel" && tab.windowId) {
    chrome.sidePanel.open({ windowId: tab.windowId })
  }

  if (info.menuItemId === "analyze-article" && tab.windowId) {
    chrome.sidePanel.open({ windowId: tab.windowId }).then(() => {
      // Send message to sidepanel to trigger analysis
      chrome.runtime.sendMessage({
        type: "TRIGGER_ANALYSIS",
        text: info.selectionText || ""
      })
    })
  }
})

console.log("Astra background service worker initialized")