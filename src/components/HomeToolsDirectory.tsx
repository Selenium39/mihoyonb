'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ToolCard } from '@/components/ToolCard'
import {
  filterTools,
  getAllTools,
  getNavGroups,
  type ToolCategoryKey,
} from '@/config/navigation'
import type { Locale } from '@/lib/i18n'

const DIRECTORY_COPY = {
  zh: {
    searchPlaceholder: '搜索全部 26 款工具（支持中英文，如：压缩、qr、字幕、拼豆）',
    searchAria: '搜索工具',
    clearSearch: '清除搜索',
    resultsCount: (count: number, query: string) => `找到 ${count} 个与「${query}」相关的工具`,
    emptyTitle: (query: string) => `没有找到与「${query}」匹配的工具`,
    emptyHint: '试试换个关键词，如：压缩、裁剪、二维码、音频、字幕。',
    viewAll: '查看全部',
    openTool: '打开工具',
    categoryNavAria: '工具分类快速导航',
  },
  en: {
    searchPlaceholder: 'Search all 26 tools (e.g. compress, qr, subtitle, audio, bead)...',
    searchAria: 'Search tools',
    clearSearch: 'Clear search',
    resultsCount: (count: number, query: string) =>
      `${count} ${count === 1 ? 'tool' : 'tools'} found for "${query}"`,
    emptyTitle: (query: string) => `No tools matched "${query}"`,
    emptyHint: 'Try another keyword such as compress, crop, qr, audio, or subtitle.',
    viewAll: 'View all',
    openTool: 'Open tool',
    categoryNavAria: 'Tool category quick navigation',
  },
} as const

export function HomeToolsDirectory({ locale }: { locale: Locale }) {
  const copy = DIRECTORY_COPY[locale]
  const navGroups = useMemo(() => getNavGroups(locale), [locale])
  const allTools = useMemo(() => getAllTools(locale), [locale])

  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<ToolCategoryKey>(navGroups[0].key)

  const trimmedQuery = query.trim()
  const isSearching = trimmedQuery.length > 0
  const matchedTools = useMemo(
    () => (isSearching ? filterTools(allTools, trimmedQuery) : []),
    [allTools, isSearching, trimmedQuery],
  )

  // Scrollspy：滚动时高亮当前视口内的分类分区
  useEffect(() => {
    if (isSearching) return

    let rafId = 0
    const updateActive = () => {
      const offset = 168 // Header (64px) + sticky category bar (~56px) + buffer
      let current: ToolCategoryKey = navGroups[0].key

      for (const group of navGroups) {
        const el = document.getElementById(`category-${group.key}`)
        if (!el) continue
        if (el.getBoundingClientRect().top <= offset) {
          current = group.key
        }
      }

      setActiveCategory(current)
    }

    const onScroll = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(updateActive)
    }

    updateActive()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
    }
  }, [isSearching, navGroups])

  const handleCategoryClick = (key: ToolCategoryKey) => {
    setActiveCategory(key)
    const el = document.getElementById(`category-${key}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <div>
      {/* 搜索框 */}
      <div className="relative mb-4">
        <Search
          className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={copy.searchPlaceholder}
          aria-label={copy.searchAria}
          className="w-full h-11 pl-10 pr-10 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
        />
        {isSearching && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label={copy.clearSearch}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isSearching ? (
        /* 搜索过滤态：平铺结果网格 + 命中数 / 空状态 */
        <div className="pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {copy.resultsCount(matchedTools.length, trimmedQuery)}
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-sm font-medium text-primary hover:underline"
            >
              {copy.clearSearch}
            </button>
          </div>

          {matchedTools.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {matchedTools.map((tool) => (
                <ToolCard key={tool.slug} tool={tool} ctaLabel={copy.openTool} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed bg-muted/20 px-6 py-12 text-center">
              <p className="text-base font-medium text-foreground">
                {copy.emptyTitle(trimmedQuery)}
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">{copy.emptyHint}</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => setQuery('')}>
                {copy.clearSearch}
              </Button>
            </div>
          )}
        </div>
      ) : (
        /* 默认态：sticky 分类导航条 + 四个分类分区 */
        <>
          <div
            role="navigation"
            aria-label={copy.categoryNavAria}
            className="sticky top-16 z-30 -mx-4 px-4 py-3 mb-8 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b"
          >
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {navGroups.map((group) => {
                const isActive = activeCategory === group.key
                return (
                  <button
                    key={group.key}
                    type="button"
                    onClick={() => handleCategoryClick(group.key)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`flex-shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                        : 'bg-muted/60 text-muted-foreground border-transparent hover:text-foreground hover:bg-muted'
                    }`}
                  >
                    <span>{group.label}</span>
                    <span
                      className={`text-xs ${
                        isActive ? 'text-primary-foreground/80' : 'text-muted-foreground/70'
                      }`}
                    >
                      · {group.tools.length}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-12">
            {navGroups.map((group) => (
              <div key={group.key} id={`category-${group.key}`} className="scroll-mt-36">
                <div className="flex items-center justify-between gap-4 mb-5">
                  <Link
                    href={group.href}
                    className="group/heading inline-flex items-baseline gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                  >
                    <h3 className="text-xl font-semibold text-foreground group-hover/heading:text-primary transition-colors">
                      {group.label}
                    </h3>
                    <span className="text-sm font-medium text-muted-foreground">
                      · {group.tools.length}
                    </span>
                  </Link>
                  <Link
                    href={group.href}
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline flex-shrink-0"
                  >
                    <span>{copy.viewAll}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {group.tools.map((tool) => (
                    <ToolCard key={tool.slug} tool={tool} ctaLabel={copy.openTool} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
