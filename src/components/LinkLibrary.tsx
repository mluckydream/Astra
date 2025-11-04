/**
 * Link Library Component
 * Manage frequently used site links
 */

import React, { useState, useEffect } from "react"
import {
  Plus,
  Search,
  ExternalLink,
  Edit,
  Trash2,
  Star,
  BookMarked,
  Download,
  Upload,
  FolderOpen,
  TrendingUp
} from "lucide-react"
import {
  linkLibraryService,
  type SiteTemplate,
  type SiteCategory,
  SITE_CATEGORIES
} from "../services/link-library"

interface LinkLibraryProps {
  onSelectSite: (site: SiteTemplate) => void
}

export const LinkLibrary: React.FC<LinkLibraryProps> = ({ onSelectSite }) => {
  const [sites, setSites] = useState<SiteTemplate[]>([])
  const [filteredSites, setFilteredSites] = useState<SiteTemplate[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<SiteCategory | "all">("all")
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingSite, setEditingSite] = useState<SiteTemplate | null>(null)
  const [currentSite, setCurrentSite] = useState<SiteTemplate | null>(null)

  useEffect(() => {
    loadSites()
    detectCurrentSite()
  }, [])

  useEffect(() => {
    let filtered = sites

    if (selectedCategory !== "all") {
      filtered = filtered.filter(s => s.category === selectedCategory)
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        s =>
          s.name.toLowerCase().includes(query) ||
          s.description?.toLowerCase().includes(query) ||
          s.tags?.some(t => t.toLowerCase().includes(query))
      )
    }

    setFilteredSites(filtered)
  }, [sites, searchQuery, selectedCategory])

  const loadSites = async () => {
    const allSites = await linkLibraryService.getAllSites()
    setSites(allSites)
  }

  const detectCurrentSite = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (tab.url) {
      const detected = await linkLibraryService.detectCurrentSite(tab.url)
      setCurrentSite(detected)
    }
  }

  const handleVisitSite = async (site: SiteTemplate) => {
    await linkLibraryService.recordVisit(site.id)
    onSelectSite(site)
    chrome.tabs.create({ url: site.url })
  }

  const handleAddFromCurrent = async () => {
    try {
      await linkLibraryService.createFromCurrentPage()
      await loadSites()
      alert("✅ Added current page to library")
    } catch (e) {
      alert("❌ " + (e as Error).message)
    }
  }

  const handleDeleteSite = async (id: string) => {
    if (confirm("Delete this site?")) {
      await linkLibraryService.deleteSite(id)
      await loadSites()
    }
  }

  const handleExport = async () => {
    const json = await linkLibraryService.exportLibrary()
    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `link-library-${Date.now()}.json`
    a.click()
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const text = await file.text()
    try {
      await linkLibraryService.importLibrary(text)
      await loadSites()
      alert("✅ Import successful")
    } catch (e) {
      alert("❌ " + (e as Error).message)
    }
  }

  const getCategoryIcon = (category: SiteCategory) => {
    return SITE_CATEGORIES.find(c => c.value === category)?.icon || "🔖"
  }

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Compact header */}
      <div className="p-3 bg-white border-b space-y-2">
        {/* Current site indicator (compact) */}
        {currentSite && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-lg">{currentSite.icon || getCategoryIcon(currentSite.category)}</span>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-emerald-900 truncate">
                  {currentSite.name}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Search box */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search sites..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Action buttons (compact) */}
        <div className="flex gap-1.5">
          <button
            onClick={handleAddFromCurrent}
            className="flex-1 py-1.5 px-2 bg-emerald-500 text-white rounded-lg text-xs font-medium hover:bg-emerald-600 transition-colors flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Current
          </button>
          <button
            onClick={handleExport}
            className="p-1.5 border border-gray-300 rounded-lg hover:bg-gray-50"
            title="Export"
          >
            <Download className="w-3.5 h-3.5 text-gray-600" />
          </button>
          <label className="p-1.5 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer" title="Import">
            <Upload className="w-3.5 h-3.5 text-gray-600" />
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
          </label>
        </div>

        {/* Category filter (compact, horizontal scroll) */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              selectedCategory === "all"
                ? "bg-emerald-500 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            All ({sites.length})
          </button>
          {SITE_CATEGORIES.map(cat => {
            const count = sites.filter(s => s.category === cat.value).length
            return (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat.value
                    ? "bg-emerald-500 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {cat.icon} {count}
              </button>
            )
          })}
        </div>
      </div>

      {/* Site list (compact cards) */}
      <div className="flex-1 overflow-y-auto p-2">
        {filteredSites.length === 0 ? (
          <div className="text-center py-8">
            <FolderOpen className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-gray-500 text-xs">
              {searchQuery ? "No matching sites" : "No sites added yet"}
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {filteredSites.map(site => (
              <div
                key={site.id}
                className="bg-white rounded-lg border border-gray-200 p-2.5 hover:shadow-md hover:border-emerald-200 transition-all"
              >
                <div className="flex items-start gap-2">
                  {/* Icon */}
                  <div className="text-xl flex-shrink-0">
                    {site.icon || getCategoryIcon(site.category)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="font-medium text-gray-900 text-xs truncate">
                        {site.name}
                      </h3>

                      {/* Visit count */}
                      {site.visitCount && site.visitCount > 0 && (
                        <div className="flex items-center gap-0.5 text-[10px] text-gray-500 bg-gray-50 px-1.5 py-0.5 rounded">
                          <TrendingUp className="w-2.5 h-2.5" />
                          {site.visitCount}
                        </div>
                      )}
                    </div>

                    {/* Description */}
                    {site.description && (
                      <p className="text-[10px] text-gray-600 line-clamp-1 mb-1.5">
                        {site.description}
                      </p>
                    )}

                    {/* Tags (inline, compact) */}
                    {site.tags && site.tags.length > 0 && (
                      <div className="flex gap-1 mb-1.5 flex-wrap">
                        {site.tags.slice(0, 2).map(tag => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded text-[10px]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Action buttons (compact, inline) */}
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleVisitSite(site)}
                        className="flex-1 py-1 px-2 bg-emerald-500 text-white rounded text-[10px] font-medium hover:bg-emerald-600 transition-colors flex items-center justify-center gap-1"
                      >
                        <ExternalLink className="w-2.5 h-2.5" />
                        Visit
                      </button>
                      <button
                        onClick={() => onSelectSite(site)}
                        className="flex-1 py-1 px-2 bg-teal-500 text-white rounded text-[10px] font-medium hover:bg-teal-600 transition-colors flex items-center justify-center gap-1"
                      >
                        <BookMarked className="w-2.5 h-2.5" />
                        Analyze
                      </button>
                      {/* Recommended tasks inline */}
                      {site.recommendedTasks && site.recommendedTasks.length > 0 && (
                        <div className="flex items-center gap-0.5 px-1.5 bg-emerald-50 rounded">
                          {site.recommendedTasks.slice(0, 2).map(task => {
                            const taskIcons = {
                              summary: "📝",
                              ideas: "💡",
                              problems: "❗",
                              essay_tasks: "✍️"
                            }
                            return (
                              <span
                                key={task}
                                className="text-[10px]"
                                title={task}
                              >
                                {taskIcons[task]}
                              </span>
                            )
                          })}
                        </div>
                      )}
                      {!site.id.startsWith("custom_") || (
                        <button
                          onClick={() => handleDeleteSite(site.id)}
                          className="p-1 border border-gray-300 rounded text-gray-500 hover:bg-red-50 hover:border-red-300 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default LinkLibrary
