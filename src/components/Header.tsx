'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'
import { ArrowRight, ChevronDown, Github } from 'lucide-react'
import { siteConfig } from '@/config/site'
import { getNavGroups, isGroupActive } from '@/config/navigation'
import { getLocaleFromPathname, localizedPath, type Locale } from '@/lib/i18n'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'

const MEGA_MENU_THRESHOLD = 8

/**
 * 站点外壳文案：中英各一份。
 * 桌面端分组下拉与移动端菜单均由 src/config/navigation.ts 单源驱动。
 */
const HEADER_COPY = {
  zh: {
    brand: siteConfig.name,
    tagline: siteConfig.slogan,
    home: '首页',
    viewAllCategory: (label: string, count: number) => `查看全部${label}（${count}）`,
    githubAria: 'GitHub 源码仓库',
    githubLabel: 'GitHub 源码',
    toggleMenu: '切换菜单',
  },
  en: {
    brand: 'mihoyonb',
    tagline: 'Browser-based creative tools',
    home: 'Home',
    viewAllCategory: (label: string, count: number) => `All ${label} (${count})`,
    githubAria: 'GitHub source repository',
    githubLabel: 'GitHub source',
    toggleMenu: 'Toggle menu',
  },
} as const

export function Header() {
  const pathname = usePathname() || '/'
  // 以当前路由推导语言（静态导出下无请求头可读，无 props 兜底）。
  const locale: Locale = getLocaleFromPathname(pathname)
  const copy = HEADER_COPY[locale]
  const homeHref = localizedPath(locale, '/')
  const navGroups = getNavGroups(locale)

  const [isMenuOpen, setIsMenuOpen] = useState(false)
  // 当前展开的分组下拉（category key），同一时刻至多一组
  const [openGroup, setOpenGroup] = useState<string | null>(null)

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen)
  }

  // 当前路由是否激活（首页需精确匹配，工具页/分类页按前缀匹配）
  const isActive = (href: string) =>
    href === '/' || href === '/zh'
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`)

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap ${
      active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
    }`

  // 展开分组下拉时支持全局 Esc 关闭（无论悬停或点击触发）
  useEffect(() => {
    if (!openGroup) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenGroup(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [openGroup])

  // 控制body滚动 - 仅在移动端菜单打开时禁用滚动
  useEffect(() => {
    if (isMenuOpen) {
      const originalOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'

      return () => {
        document.body.style.overflow = originalOverflow || ''
      }
    }
  }, [isMenuOpen])

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        {/* 桌面端和移动端头部 */}
        <div className="relative flex h-16 items-center justify-between gap-6">
          {/* Logo、标题与口号 */}
          <Link href={homeHref} className="flex items-center hover:opacity-80 transition-opacity">
            <Image
              src={siteConfig.logo.src}
              alt={`${copy.brand} Logo`}
              width={32}
              height={32}
              className="rounded flex-shrink-0"
            />
            <span className="ml-2 text-xl font-bold text-foreground whitespace-nowrap">
              {copy.brand}
            </span>
            <span className="hidden lg:block ml-3 pl-3 border-l text-xs text-muted-foreground whitespace-nowrap">
              {copy.tagline}
            </span>
          </Link>

          {/* 桌面端导航：中英文统一分组下拉；绝对定位精确居中 */}
          <nav className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center space-x-4 lg:space-x-6">
            <Link href={homeHref} className={navLinkClass(isActive(homeHref))}>
              {copy.home}
            </Link>
            {navGroups.map((group) => {
              const groupActive = isGroupActive(group, pathname)
              const isOpen = openGroup === group.key
              const isMegaMenu = group.tools.length > MEGA_MENU_THRESHOLD
              return (
                <div
                  key={group.key}
                  className="relative"
                  onMouseEnter={() => setOpenGroup(group.key)}
                  onMouseLeave={() => setOpenGroup(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setOpenGroup(null)
                  }}
                >
                  <button
                    type="button"
                    className={`flex items-center gap-1 ${navLinkClass(groupActive)}`}
                    onClick={() => setOpenGroup(isOpen ? null : group.key)}
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                  >
                    {group.label}
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2">
                      <div
                        className={`rounded-lg border bg-popover shadow-lg overflow-hidden ${
                          isMegaMenu ? 'w-[35rem] max-w-[calc(100vw-2rem)] pt-2' : 'w-72 pt-2'
                        }`}
                      >
                        <div className={isMegaMenu ? 'grid grid-cols-2 gap-x-1 px-1.5' : ''}>
                          {group.tools.map((tool) => {
                            const Icon = tool.icon
                            return (
                              <Link
                                key={tool.href}
                                href={tool.href}
                                onClick={() => setOpenGroup(null)}
                                className={`flex items-start gap-2.5 transition-colors ${
                                  isMegaMenu ? 'px-2.5 py-1.5 rounded-md' : 'px-4 py-2'
                                } ${
                                  isActive(tool.href)
                                    ? 'bg-accent text-foreground'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                                }`}
                              >
                                <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                <span className="min-w-0">
                                  <span
                                    className={`block text-sm font-medium ${isMegaMenu ? 'leading-tight' : ''}`}
                                  >
                                    {tool.name}
                                  </span>
                                  <span
                                    className={`block text-xs text-muted-foreground/80 ${
                                      isMegaMenu ? 'leading-snug mt-0.5 truncate' : ''
                                    }`}
                                  >
                                    {tool.description}
                                  </span>
                                </span>
                              </Link>
                            )
                          })}
                        </div>
                        <Link
                          href={group.href}
                          onClick={() => setOpenGroup(null)}
                          className={`flex items-center justify-between px-4 py-2.5 mt-1.5 border-t text-xs font-semibold transition-colors ${
                            isActive(group.href)
                              ? 'text-foreground bg-accent/60'
                              : 'text-primary hover:bg-accent'
                          }`}
                        >
                          <span>{copy.viewAllCategory(group.label, group.tools.length)}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </nav>

          {/* 右侧：语言切换、GitHub 源码入口（桌面）与汉堡菜单按钮（移动） */}
          <div className="flex items-center gap-2">
            <LanguageSwitcher variant="header" locale={locale} className="hidden md:flex" />
            <a
              href={siteConfig.links.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={copy.githubAria}
              className="hidden md:flex items-center justify-center w-8 h-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              <Github className="w-5 h-5" />
            </a>
            <button
              className="md:hidden flex flex-col items-center justify-center w-8 h-8 space-y-1"
              onClick={toggleMenu}
              aria-label={copy.toggleMenu}
            >
              <span
                className={`block w-5 h-0.5 bg-foreground transition-all duration-300 ${
                  isMenuOpen ? 'rotate-45 translate-y-1.5' : ''
                }`}
              />
              <span
                className={`block w-5 h-0.5 bg-foreground transition-all duration-300 ${
                  isMenuOpen ? 'opacity-0' : ''
                }`}
              />
              <span
                className={`block w-5 h-0.5 bg-foreground transition-all duration-300 ${
                  isMenuOpen ? '-rotate-45 -translate-y-1.5' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* 移动端透明点击区域 - 用于关闭菜单 */}
        {isMenuOpen && (
          <div
            className="md:hidden fixed inset-0 z-30 bg-black/20"
            onClick={() => setIsMenuOpen(false)}
            aria-hidden="true"
            style={{ top: '64px' }}
          />
        )}

        {/* 移动端导航菜单 - 全屏滑出式（中英文统一按四组分类渲染） */}
        <div
          className={`md:hidden fixed inset-x-0 top-16 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/95 border-b transition-all duration-300 ease-in-out z-40 ${
            isMenuOpen
              ? 'translate-y-0 opacity-100'
              : '-translate-y-full opacity-0 pointer-events-none'
          }`}
          style={{ maxHeight: 'calc(100vh - 64px)' }}
        >
          <nav className="container mx-auto px-4 py-4 max-h-[calc(100vh-4rem)] overflow-y-auto">
            <div className="flex flex-col space-y-1">
              <Link
                href={homeHref}
                className={`flex items-center text-sm font-medium rounded-md px-3 py-2.5 transition-colors ${
                  isActive(homeHref)
                    ? 'bg-accent text-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                }`}
                onClick={() => setIsMenuOpen(false)}
              >
                {copy.home}
              </Link>
            </div>
            {navGroups.map((group) => {
              const isCompactMobile = group.tools.length > MEGA_MENU_THRESHOLD
              return (
                <div key={group.key} className="mt-4">
                  <Link
                    href={group.href}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center justify-between px-3 py-1 mb-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <span>
                      {group.label} · {group.tools.length}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <div className={`flex flex-col ${isCompactMobile ? 'space-y-0.5' : 'space-y-1'}`}>
                    {group.tools.map((tool) => {
                      const Icon = tool.icon
                      return (
                        <Link
                          key={tool.href}
                          href={tool.href}
                          className={`flex items-center text-sm font-medium rounded-md px-3 transition-colors ${
                            isCompactMobile ? 'gap-2.5 py-1.5 leading-snug' : 'gap-3 py-2.5'
                          } ${
                            isActive(tool.href)
                              ? 'bg-accent text-foreground'
                              : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                          }`}
                          onClick={() => setIsMenuOpen(false)}
                        >
                          <Icon className="w-4 h-4 flex-shrink-0" />
                          {tool.name}
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )
            })}

            {/* 移动端 GitHub 入口与语言切换 */}
            <div className="mt-5 pt-4 border-t flex flex-wrap items-center gap-x-4 gap-y-2">
              <a
                href={siteConfig.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <Github className="w-3.5 h-3.5" />
                {copy.githubLabel}
              </a>
              <LanguageSwitcher
                variant="mobile"
                locale={locale}
                onSelect={() => setIsMenuOpen(false)}
              />
            </div>
          </nav>
        </div>
      </div>
    </header>
  )
}
