/**
 * Link Library Service
 * 管理常用站点和快速访问
 */

import { Storage } from "@plasmohq/storage"

const storage = new Storage()

export type SiteCategory =
  | "academic"
  | "news"
  | "research"
  | "documentation"
  | "blog"
  | "other"

export interface SiteTemplate {
  id: string
  name: string
  url: string
  category: SiteCategory
  description?: string
  icon?: string
  
  // 分析策略
  analysisStrategy?: {
    contentSelectors?: string[] // 内容选择器
    titleSelector?: string
    authorSelector?: string
    dateSelector?: string
    abstractSelector?: string
    keywordsSelector?: string
  }
  
  // 推荐的分析任务
  recommendedTasks?: Array<"summary" | "ideas" | "problems" | "essay_tasks">
  
  // 高亮规则
  autoHighlightRules?: {
    keywords?: string[]
    patterns?: string[]
  }
  
  // 元数据
  tags?: string[]
  addedAt: string
  lastVisited?: string
  visitCount?: number
}

// 预设的常用站点
const PRESET_SITES: SiteTemplate[] = [
  {
    id: "sciencedaily",
    name: "ScienceDaily",
    url: "https://www.sciencedaily.com",
    category: "news",
    description: "科学新闻和研究快讯",
    icon: "🔬",
    analysisStrategy: {
      contentSelectors: ["#story_text", ".story-body"],
      titleSelector: "#headline",
      dateSelector: "#date_posted"
    },
    recommendedTasks: ["summary", "ideas"],
    tags: ["science", "news", "research"],
    addedAt: new Date().toISOString()
  },
  {
    id: "neurology",
    name: "Neurology Journal",
    url: "https://www.neurology.org",
    category: "academic",
    description: "神经学期刊论文",
    icon: "🧠",
    analysisStrategy: {
      contentSelectors: [".article__body", ".content"],
      titleSelector: ".citation__title",
      authorSelector: ".author-list",
      abstractSelector: ".abstract"
    },
    recommendedTasks: ["summary", "ideas", "problems", "essay_tasks"],
    tags: ["neurology", "medical", "journal"],
    addedAt: new Date().toISOString()
  },
  {
    id: "arxiv",
    name: "arXiv",
    url: "https://arxiv.org",
    category: "research",
    description: "预印本论文库",
    icon: "📄",
    analysisStrategy: {
      contentSelectors: [".abstract"],
      titleSelector: ".title",
      authorSelector: ".authors"
    },
    recommendedTasks: ["summary", "ideas", "problems"],
    tags: ["preprint", "research", "academic"],
    addedAt: new Date().toISOString()
  },
  {
    id: "nature",
    name: "Nature",
    url: "https://www.nature.com",
    category: "academic",
    description: "Nature 期刊",
    icon: "🌿",
    analysisStrategy: {
      contentSelectors: [".article__body", ".c-article-body"],
      titleSelector: ".c-article-title",
      abstractSelector: ".article__abstract"
    },
    recommendedTasks: ["summary", "ideas", "problems"],
    tags: ["journal", "science", "academic"],
    addedAt: new Date().toISOString()
  },
  {
    id: "pubmed",
    name: "PubMed",
    url: "https://pubmed.ncbi.nlm.nih.gov",
    category: "research",
    description: "医学文献数据库",
    icon: "⚕️",
    analysisStrategy: {
      contentSelectors: [".abstract-content", "#abstract"],
      titleSelector: ".heading-title",
      authorSelector: ".authors-list"
    },
    recommendedTasks: ["summary", "ideas"],
    tags: ["medical", "database", "research"],
    addedAt: new Date().toISOString()
  },
  {
    id: "hackernews",
    name: "Hacker News",
    url: "https://news.ycombinator.com",
    category: "news",
    description: "技术新闻和讨论",
    icon: "🔶",
    analysisStrategy: {
      contentSelectors: [".storylink", ".athing"]
    },
    recommendedTasks: ["summary"],
    tags: ["tech", "news", "community"],
    addedAt: new Date().toISOString()
  },
  {
    id: "techcrunch",
    name: "TechCrunch",
    url: "https://techcrunch.com",
    category: "news",
    description: "科技新闻",
    icon: "💻",
    recommendedTasks: ["summary", "ideas"],
    tags: ["tech", "news", "startup"],
    addedAt: new Date().toISOString()
  },
  {
    id: "wikipedia",
    name: "Wikipedia",
    url: "https://en.wikipedia.org",
    category: "documentation",
    description: "百科全书",
    icon: "📖",
    analysisStrategy: {
      contentSelectors: ["#mw-content-text", ".mw-parser-output"],
      titleSelector: "#firstHeading"
    },
    recommendedTasks: ["summary", "ideas"],
    tags: ["encyclopedia", "reference"],
    addedAt: new Date().toISOString()
  }
]

class LinkLibraryService {
  private storageKey = "link_library"
  
  /**
   * 获取所有站点
   */
  async getAllSites(): Promise<SiteTemplate[]> {
    const customSites = await storage.get<SiteTemplate[]>(this.storageKey) || []
    return [...PRESET_SITES, ...customSites]
  }
  
  /**
   * 获取自定义站点
   */
  async getCustomSites(): Promise<SiteTemplate[]> {
    return await storage.get<SiteTemplate[]>(this.storageKey) || []
  }
  
  /**
   * 添加站点
   */
  async addSite(site: Omit<SiteTemplate, "id" | "addedAt">): Promise<SiteTemplate> {
    const customSites = await this.getCustomSites()
    
    const newSite: SiteTemplate = {
      ...site,
      id: `custom_${Date.now()}`,
      addedAt: new Date().toISOString(),
      visitCount: 0
    }
    
    customSites.push(newSite)
    await storage.set(this.storageKey, customSites)
    
    return newSite
  }
  
  /**
   * 更新站点
   */
  async updateSite(id: string, updates: Partial<SiteTemplate>): Promise<void> {
    const customSites = await this.getCustomSites()
    const index = customSites.findIndex(s => s.id === id)
    
    if (index !== -1) {
      customSites[index] = { ...customSites[index], ...updates }
      await storage.set(this.storageKey, customSites)
    }
  }
  
  /**
   * 删除站点
   */
  async deleteSite(id: string): Promise<void> {
    const customSites = await this.getCustomSites()
    const filtered = customSites.filter(s => s.id !== id)
    await storage.set(this.storageKey, filtered)
  }
  
  /**
   * 按分类获取站点
   */
  async getSitesByCategory(category: SiteCategory): Promise<SiteTemplate[]> {
    const allSites = await this.getAllSites()
    return allSites.filter(s => s.category === category)
  }
  
  /**
   * 搜索站点
   */
  async searchSites(query: string): Promise<SiteTemplate[]> {
    const allSites = await this.getAllSites()
    const lowerQuery = query.toLowerCase()
    
    return allSites.filter(site =>
      site.name.toLowerCase().includes(lowerQuery) ||
      site.description?.toLowerCase().includes(lowerQuery) ||
      site.tags?.some(tag => tag.toLowerCase().includes(lowerQuery))
    )
  }
  
  /**
   * 记录访问
   */
  async recordVisit(id: string): Promise<void> {
    const customSites = await this.getCustomSites()
    const index = customSites.findIndex(s => s.id === id)
    
    if (index !== -1) {
      customSites[index].lastVisited = new Date().toISOString()
      customSites[index].visitCount = (customSites[index].visitCount || 0) + 1
      await storage.set(this.storageKey, customSites)
    }
  }
  
  /**
   * 获取最常访问的站点
   */
  async getMostVisited(limit: number = 5): Promise<SiteTemplate[]> {
    const allSites = await this.getAllSites()
    return allSites
      .filter(s => s.visitCount && s.visitCount > 0)
      .sort((a, b) => (b.visitCount || 0) - (a.visitCount || 0))
      .slice(0, limit)
  }
  
  /**
   * 检测当前页面匹配的站点
   */
  async detectCurrentSite(url: string): Promise<SiteTemplate | null> {
    const allSites = await this.getAllSites()
    
    // 精确匹配
    for (const site of allSites) {
      if (url.includes(site.url)) {
        return site
      }
    }
    
    // 域名匹配
    try {
      const currentDomain = new URL(url).hostname
      for (const site of allSites) {
        const siteDomain = new URL(site.url).hostname
        if (currentDomain === siteDomain || currentDomain.endsWith(`.${siteDomain}`)) {
          return site
        }
      }
    } catch (e) {
      console.error("URL parsing error:", e)
    }
    
    return null
  }
  
  /**
   * 从当前页面创建站点
   */
  async createFromCurrentPage(): Promise<SiteTemplate> {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    
    if (!tab.url || !tab.title) {
      throw new Error("无法获取当前页面信息")
    }
    
    const url = new URL(tab.url)
    const baseUrl = `${url.protocol}//${url.hostname}`
    
    return await this.addSite({
      name: tab.title,
      url: baseUrl,
      category: "other",
      description: `添加自 ${tab.title}`,
      tags: [url.hostname]
    })
  }
  
  /**
   * 导出站点库
   */
  async exportLibrary(): Promise<string> {
    const customSites = await this.getCustomSites()
    return JSON.stringify(customSites, null, 2)
  }
  
  /**
   * 导入站点库
   */
  async importLibrary(jsonData: string): Promise<void> {
    try {
      const sites = JSON.parse(jsonData) as SiteTemplate[]
      const customSites = await this.getCustomSites()
      
      // 合并并去重
      const merged = [...customSites]
      for (const site of sites) {
        if (!merged.some(s => s.url === site.url)) {
          merged.push(site)
        }
      }
      
      await storage.set(this.storageKey, merged)
    } catch (e) {
      throw new Error("导入失败：JSON 格式错误")
    }
  }
}

export const linkLibraryService = new LinkLibraryService()

// 导出分类选项
export const SITE_CATEGORIES: Array<{ value: SiteCategory; label: string; icon: string }> = [
  { value: "academic", label: "学术期刊", icon: "🎓" },
  { value: "news", label: "新闻资讯", icon: "📰" },
  { value: "research", label: "研究数据库", icon: "🔬" },
  { value: "documentation", label: "文档资料", icon: "📚" },
  { value: "blog", label: "技术博客", icon: "✍️" },
  { value: "other", label: "其他", icon: "🔖" }
]

