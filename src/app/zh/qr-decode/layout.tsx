import type { Metadata } from 'next'
import { siteConfig, getPageTitle, getPageUrl } from '@/config/site'
import { hreflang } from '@/lib/i18n'

const ZH_URL = getPageUrl('/zh/qr-decode')
const EN_URL = getPageUrl('/qr-decode')

const PAGE_TITLE = '二维码识别 - 免费在线图片/截图粘贴解码工具'
const DESCRIPTION =
  '免费在线二维码识别工具，支持点击上传、拖拽图片与 Ctrl+V / ⌘V 粘贴截图，自动兼容反色二维码与实拍照片。全程浏览器本地解码，图片绝不上传服务器。'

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
  keywords: [
    '二维码识别',
    '在线识别二维码',
    '二维码解码',
    '截图识别二维码',
    '粘贴图片识别二维码',
    '反色二维码识别',
    '本地二维码识别',
  ],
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
        alt: siteConfig.title,
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: '二维码识别',
  url: ZH_URL,
  description: DESCRIPTION,
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Any (browser-based)',
  isAccessibleForFree: true,
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'CNY',
  },
  featureList: [
    '支持点击上传、拖拽图片与剪贴板 Ctrl+V 粘贴截图',
    '自动尝试反色二维码、多尺度缩放与对比度增强',
    '一键复制识别结果，链接类型可直接新标签打开',
    '保留本次会话识别历史，支持逐条复制',
    '全程浏览器本地解码，图片不上传服务器',
  ],
}

export default function QrDecodeLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      {children}
    </>
  )
}
