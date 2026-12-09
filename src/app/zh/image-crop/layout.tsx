import type { Metadata } from 'next'
import { siteConfig, getPageTitle, getPageUrl } from '@/config/site'
import { hreflang } from '@/lib/i18n'

const ZH_URL = getPageUrl('/zh/image-crop')
const EN_URL = getPageUrl('/image-crop')

const TITLE = getPageTitle('在线图片裁剪：自由比例/预设比例裁剪、旋转与翻转')
const DESCRIPTION =
  '纯浏览器本地在线图片裁剪工具，支持自由裁剪与 1:1、4:3、3:2、16:9、9:16、3:4 精确比例预设，支持 90° 旋转、水平翻转、触屏拖拽与实时像素显示，导出 JPEG/PNG/WebP，图片不上传。'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords:
    '图片裁剪,在线裁剪图片,照片裁剪,16:9裁剪,1:1裁剪,图片旋转翻转,免费裁剪工具,浏览器本地裁剪',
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

export default function ZhImageCropLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
