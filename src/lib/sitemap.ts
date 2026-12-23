import { TOOL_CATEGORIES, TOOL_CATEGORY_KEYS } from '@/config/navigation'
import { siteConfig } from '@/config/site'
import { hreflang, localePrefix, type Locale } from '@/lib/i18n'

/**
 * 站点地图数据源。
 *
 * 路由集合由 src/config/navigation.ts（工具与分类的单源注册表）派生，
 * 新增工具只需改注册表，sitemap 自动同步；中英互指（en / zh-CN / x-default）
 * 在这里统一生成，与各页面 metadata.alternates 的口径保持一致。
 */

export type ChangeFrequency =
  | 'always'
  | 'hourly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'never'

export interface SitemapRoute {
  /** 英文根路径；首页为空串 */
  path: string
  priority: number
  changeFrequency: ChangeFrequency
}

/** 工具页默认权重；主推工具与长尾工具在 overrides 里单独调权 */
const DEFAULT_TOOL_PRIORITY = 0.8
const TOOL_PRIORITY_OVERRIDES: Record<string, number> = {
  pindou: 0.9,
  'ai-watermark-checker': 0.9,
  'stamp-maker': 0.9,
  'video-frame': 0.7,
  'subtitle-tools': 0.7,
  'remove-silence': 0.7,
  'audio-trimmer': 0.7,
  'audio-merge': 0.7,
  'audio-split': 0.7,
  'audio-convert': 0.7,
}

const CATEGORY_PRIORITY = 0.85
const LEGAL_PRIORITY = 0.5
/** 中文首页权重略低于英文首页（英文为主攻市场） */
const ZH_HOME_PRIORITY = 0.8

export const SITEMAP_ROUTES: readonly SitemapRoute[] = [
  { path: '', priority: 1, changeFrequency: 'daily' },
  ...TOOL_CATEGORY_KEYS.map((key) => ({
    path: `/tools/${key}`,
    priority: CATEGORY_PRIORITY,
    changeFrequency: 'weekly' as const,
  })),
  ...TOOL_CATEGORIES.flatMap((category) =>
    category.tools.map((tool) => ({
      path: `/${tool.slug}`,
      priority: TOOL_PRIORITY_OVERRIDES[tool.slug] ?? DEFAULT_TOOL_PRIORITY,
      changeFrequency: 'weekly' as const,
    })),
  ),
  { path: '/privacy', priority: LEGAL_PRIORITY, changeFrequency: 'monthly' },
  { path: '/terms', priority: LEGAL_PRIORITY, changeFrequency: 'monthly' },
]

export interface SitemapAlternate {
  hreflang: string
  href: string
}

export interface SitemapEntry {
  loc: string
  lastmod: string
  changefreq: ChangeFrequency
  priority: number
  alternates: readonly SitemapAlternate[]
}

/**
 * 绝对地址。
 *
 * 英文首页必须是带尾斜杠的 `https://mihoyonb.com/`：Next 用 `new URL()` 归一化
 * metadata.alternates，页面 head 里输出的 canonical / hreflang / og:url 都是带尾斜杠的，
 * sitemap 必须逐字符一致，避免同一页面出现两种 URL 形态。
 */
export function absoluteUrl(locale: Locale, enPath: string): string {
  if (enPath === '') {
    return locale === 'zh' ? `${siteConfig.domain}/zh` : `${siteConfig.domain}/`
  }
  return `${siteConfig.domain}${localePrefix(locale)}${enPath}`
}

/** 一条路由的中英互指：en / zh-CN / x-default（x-default 指向英文根路径） */
export function alternateLinks(enPath: string): readonly SitemapAlternate[] {
  const en = absoluteUrl('en', enPath)
  const zh = absoluteUrl('zh', enPath)
  return [
    { hreflang: hreflang('en'), href: en },
    { hreflang: hreflang('zh'), href: zh },
    { hreflang: 'x-default', href: en },
  ]
}

/** 生成中英两套条目（英文根路径 + /zh 前缀） */
export function buildSitemapEntries(lastModified: Date = new Date()): SitemapEntry[] {
  const lastmod = lastModified.toISOString()
  const entries: SitemapEntry[] = []

  for (const route of SITEMAP_ROUTES) {
    const alternates = alternateLinks(route.path)
    for (const locale of ['en', 'zh'] as const) {
      entries.push({
        loc: absoluteUrl(locale, route.path),
        lastmod,
        changefreq: route.changeFrequency,
        priority: route.path === '' && locale === 'zh' ? ZH_HOME_PRIORITY : route.priority,
        alternates,
      })
    }
  }

  return entries
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * sitemap.xml 全文（含 xhtml:link alternates）。
 *
 * Next 14.0.3 的 app/sitemap.ts 序列化器只输出 loc/lastmod/changefreq/priority
 * （MetadataRoute.Sitemap 类型里也没有 alternates 字段），无法声明 hreflang；
 * 因此改由 src/app/sitemap.xml/route.ts 这个 force-static route handler 输出，
 * 构建期预渲染成 out/sitemap.xml，URL 集合与原 sitemap.ts 完全一致。
 */
export function sitemapXml(lastModified: Date = new Date()): string {
  const urls = buildSitemapEntries(lastModified)
    .map((entry) => {
      const links = entry.alternates
        .map(
          (alt) =>
            `    <xhtml:link rel="alternate" hreflang="${escapeXml(alt.hreflang)}" href="${escapeXml(alt.href)}"/>`,
        )
        .join('\n')
      return [
        '  <url>',
        `    <loc>${escapeXml(entry.loc)}</loc>`,
        `    <lastmod>${entry.lastmod}</lastmod>`,
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        links,
        '  </url>',
      ].join('\n')
    })
    .join('\n')

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urls,
    '</urlset>',
    '',
  ].join('\n')
}
