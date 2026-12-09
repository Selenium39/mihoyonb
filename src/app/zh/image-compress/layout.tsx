import type { Metadata } from 'next'
import { siteConfig, getPageTitle, getPageUrl } from '@/config/site'
import { hreflang } from '@/lib/i18n'

const ZH_URL = getPageUrl('/zh/image-compress')
const EN_URL = getPageUrl('/image-compress')

const TITLE = getPageTitle('在线图片压缩：批量压缩 JPG/PNG/WebP')
const DESCRIPTION =
  '纯浏览器本地批量压缩 JPG、PNG、WebP、GIF 与 BMP 图片，支持调节压缩质量、限制最大宽高、对比压缩前后体积与节省比例，单张下载或一键打包 ZIP，图片不上传。'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords:
    '图片压缩,在线图片压缩,批量压缩图片,JPG压缩,PNG压缩,WebP压缩,图片瘦身,浏览器本地压缩,免费图片压缩',
  alternates: {
    canonical: ZH_URL,
    languages: {
      [hreflang('zh')]: ZH_URL,
      [hreflang('en')]: EN_URL,
      'x-default': EN_URL,
    },
  },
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

export default function ZhImageCompressLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
