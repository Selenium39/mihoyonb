import type { Metadata } from 'next'
import { siteConfig, getPageTitle, getPageUrl } from '@/config/site'
import { hreflang } from '@/lib/i18n'

const ZH_URL = getPageUrl('/zh/triple-cover')
const EN_URL = getPageUrl('/triple-cover')

const TITLE = getPageTitle('三联封面制作')
const DESCRIPTION =
  '一张宽图均分三格，制作抖音、小红书、B站、视频号与 Instagram 主页三联封面。支持 16:9、4:3、3:4 比例预设、画布拖拽平移与缩放取景、三格实时预览，像素级无缝切分，单张导出或一键打包 ZIP，纯浏览器本地处理不上传。'

export const metadata: Metadata = {
  title: TITLE,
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
    '三联封面制作,三联封面切图,抖音三联封面,小红书三联封面,B站三联封面,横图切三张,三等分封面,主页三联图,在线三联封面工具',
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
}

export default function ZhTripleCoverLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
