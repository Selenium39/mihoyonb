import type { Metadata } from 'next'
import { siteConfig, getPageTitle, getPageUrl } from '@/config/site'
import { hreflang } from '@/lib/i18n'

const ZH_URL = getPageUrl('/zh/teleprompter')
const EN_URL = getPageUrl('/teleprompter')

const PAGE_TITLE = '在线提词器：全屏匀速滚动与镜像翻转'
const DESCRIPTION =
  '免费在线提词器：支持全屏匀速自动滚动、10 档语速调节、字号与行距设置、黑底白字/白底黑字切换以及反射玻璃提词器专用镜像模式。支持导入 .txt 与本地自动存草稿，纯浏览器运行不上传。'

export const metadata: Metadata = {
  title: getPageTitle(PAGE_TITLE),
  description: DESCRIPTION,
  alternates: {
    canonical: ZH_URL,
    languages: {
      [hreflang('zh')]: ZH_URL,
      [hreflang('en')]: EN_URL,
      'x-default': EN_URL,
    },
  },
  keywords:
    '在线提词器,免费提词器,网页提词器,镜像提词器,反射玻璃提词器,口播提词器,全屏提词器,主播提词工具,手机提词器',
  openGraph: {
    title: getPageTitle(PAGE_TITLE),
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
        alt: getPageTitle(PAGE_TITLE),
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function ZhTeleprompterLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
