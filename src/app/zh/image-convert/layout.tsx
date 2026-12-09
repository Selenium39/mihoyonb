import type { Metadata } from 'next'
import { siteConfig, getPageTitle, getPageUrl } from '@/config/site'
import { hreflang } from '@/lib/i18n'

const ZH_URL = getPageUrl('/zh/image-convert')
const EN_URL = getPageUrl('/image-convert')

const TITLE = getPageTitle('在线图片格式转换：批量互转 JPEG / PNG / WebP')
const DESCRIPTION =
  '纯浏览器本地批量转换图片格式，支持 JPEG、PNG、WebP 互转；透明底 PNG 转 JPEG 可自定义填充背景色避免黑底，支持质量调节与一键打包 ZIP，图片不上传。'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords:
    '图片格式转换,在线图片转换,PNG转JPG,WebP转PNG,JPG转WebP,透明背景转JPG,批量图片转换,浏览器本地转换',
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

export default function ZhImageConvertLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
