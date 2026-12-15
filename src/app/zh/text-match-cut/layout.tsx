import type { Metadata } from 'next'
import { siteConfig, getPageTitle, getPageUrl } from '@/config/site'
import { hreflang } from '@/lib/i18n'

const ZH_URL = getPageUrl('/zh/text-match-cut')
const EN_URL = getPageUrl('/text-match-cut')

export const metadata: Metadata = {
  title: getPageTitle(siteConfig.pages.textMatchCut.title),
  description: siteConfig.pages.textMatchCut.description,
  alternates: {
    canonical: ZH_URL,
    languages: {
      [hreflang('zh')]: ZH_URL,
      [hreflang('en')]: EN_URL,
      'x-default': EN_URL,
    },
  },
  keywords: siteConfig.pages.textMatchCut.keywords,
  openGraph: {
    title: getPageTitle(siteConfig.pages.textMatchCut.title),
    description: siteConfig.pages.textMatchCut.description,
    url: ZH_URL,
    siteName: siteConfig.name,
    locale: 'zh_CN',
    type: 'website',
    images: [
      {
        url: siteConfig.logo.ogZh,
        width: 1200,
        height: 630,
        alt: siteConfig.title,
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function ZhTextMatchCutLayout({ children }: { children: React.ReactNode }) {
  return children
}
