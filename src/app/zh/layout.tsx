import type { Metadata } from 'next'
import '../globals.css'
import { SiteChrome, SiteHead, inter } from '@/components/SiteShell'
import { getPageUrl, siteConfig } from '@/config/site'
import { SHARED_SITE_METADATA } from '@/lib/site-metadata'

const ZH_URL = getPageUrl('/zh')
const EN_URL = siteConfig.domain
const TITLE = siteConfig.title
const DESCRIPTION = siteConfig.description

/** 中文首页与中文工具页共用的站点级元数据（英文为根路径默认语言） */
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: ZH_URL,
    languages: {
      'zh-CN': ZH_URL,
      en: EN_URL,
      'x-default': EN_URL,
    },
  },
  keywords: siteConfig.keywords,
  authors: [{ name: siteConfig.author.name, url: siteConfig.author.twitterUrl }],
  creator: siteConfig.author.name,
  publisher: siteConfig.name,
  metadataBase: new URL(siteConfig.domain),
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: ZH_URL,
    siteName: siteConfig.name,
    locale: 'zh_CN',
    type: 'website',
    images: [
      {
        url: siteConfig.logo.ogZh,
        width: 1200,
        height: 630,
        alt: TITLE,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    creator: siteConfig.author.twitter,
    images: [siteConfig.logo.ogZh],
  },
  ...SHARED_SITE_METADATA,
}

/**
 * 中文根布局：/zh 前缀下所有页面，静态输出 `<html lang="zh-CN">`。
 * 与英文根布局 src/app/(en)/layout.tsx 平级（无公共父布局），共用 SiteShell 外壳。
 */
export default function ZhRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <SiteHead />
      <body className={inter.className}>
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  )
}
