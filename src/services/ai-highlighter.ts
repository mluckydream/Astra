import { backendClient } from "./backend-client"
import { pageInteractionService } from "./page-interaction"

export interface HighlightResult {
  sentences: string[]
  type: 'key_points' | 'methods' | 'results' | 'conclusions' | 'problems' | 'ideas'
  color: string
}

export class AIHighlighterService {
  private colors = {
    key_points: '#FFD700',    // 金色 - 关键点
    methods: '#87CEEB',       // 天蓝色 - 方法
    results: '#90EE90',       // 浅绿色 - 结果
    conclusions: '#FFB6C1',   // 粉色 - 结论
    problems: '#FFA500',      // 橙色 - 问题
    ideas: '#DDA0DD'          // 紫色 - 想法
  }

  /**
   * 让AI识别并高亮页面关键句子
   */
  async highlightKeyPoints(pageContent: string): Promise<HighlightResult> {
    try {
      // 调用后端API，让AI识别关键句子
      const response = await backendClient.sendMessage({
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
        provider: 'gemini',
        model: 'gemini-2.5-pro',
        use_tools: false
      })

      const sentences = response.content
        .split('\n')
        .map(s => s.trim())
        .filter(s => s.length > 20 && !s.match(/^\d+[\.、]/)) // 过滤掉编号和太短的句子
        .slice(0, 5) // 最多5个句子

      // 在页面上高亮这些句子
      const count = pageInteractionService.highlightSentences(
        sentences,
        this.colors.key_points
      )

      return {
        sentences,
        type: 'key_points',
        color: this.colors.key_points
      }
    } catch (error) {
      console.error('Failed to highlight key points:', error)
      throw error
    }
  }

  /**
   * 高亮方法部分
   */
  async highlightMethods(pageContent: string): Promise<HighlightResult> {
    try {
      const response = await backendClient.sendMessage({
        messages: [
          {
            role: 'system',
            content: '请从文本中提取描述研究方法的关键句子（2-4句），直接返回句子列表，每行一个。'
          },
          {
            role: 'user',
            content: pageContent.substring(0, 4000)
          }
        ],
        provider: 'gemini',
        model: 'gemini-2.5-pro',
        use_tools: false
      })

      const sentences = response.content
        .split('\n')
        .map(s => s.trim())
        .filter(s => s.length > 20)
        .slice(0, 4)

      const count = pageInteractionService.highlightSentences(
        sentences,
        this.colors.methods
      )

      return {
        sentences,
        type: 'methods',
        color: this.colors.methods
      }
    } catch (error) {
      console.error('Failed to highlight methods:', error)
      throw error
    }
  }

  /**
   * 高亮结果部分
   */
  async highlightResults(pageContent: string): Promise<HighlightResult> {
    try {
      const response = await backendClient.sendMessage({
        messages: [
          {
            role: 'system',
            content: '请从文本中提取描述研究结果和数据的关键句子（2-4句），直接返回句子列表，每行一个。'
          },
          {
            role: 'user',
            content: pageContent.substring(0, 4000)
          }
        ],
        provider: 'gemini',
        model: 'gemini-2.5-pro',
        use_tools: false
      })

      const sentences = response.content
        .split('\n')
        .map(s => s.trim())
        .filter(s => s.length > 20)
        .slice(0, 4)

      const count = pageInteractionService.highlightSentences(
        sentences,
        this.colors.results
      )

      return {
        sentences,
        type: 'results',
        color: this.colors.results
      }
    } catch (error) {
      console.error('Failed to highlight results:', error)
      throw error
    }
  }

  /**
   * 清除所有AI高亮
   */
  clearHighlights(): void {
    pageInteractionService.clearAutoHighlights()
  }

  /**
   * 高亮用户指定的句子
   */
  highlightCustomSentences(sentences: string[], color?: string): number {
    return pageInteractionService.highlightSentences(
      sentences,
      color || this.colors.key_points
    )
  }
}

export const aiHighlighterService = new AIHighlighterService()

