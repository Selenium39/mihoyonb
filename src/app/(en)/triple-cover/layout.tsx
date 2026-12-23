import type { Metadata } from 'next'
import { siteConfig, getPageUrl } from '@/config/site'

const EN_URL = getPageUrl('/triple-cover')
const ZH_URL = getPageUrl('/zh/triple-cover')

const TITLE = 'Triple Cover Maker – Split One Banner into 3 Seamless Profile Covers, Free, No Upload, No Signup'
const DESCRIPTION =
  'Turn one wide image into three seamless vertical covers for TikTok, Douyin, Instagram, Xiaohongshu, and Bilibili profile grids. Live 3-column guides, pan & zoom framing, 16:9 / 4:3 / 3:4 presets, PNG or JPEG export, and one-click ZIP — 100% browser-local.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  publisher: 'mihoyonb',
  keywords: [
    'triple cover maker',
    '3 panel cover maker',
    'split image into 3 covers',
    'tiktok triple cover',
    'instagram 3 column banner',
    'douyin triple cover',
    'xiaohongshu triple cover',
    'banner splitter 3 panels',
    'triptych cover creator',
    'seamless 3 panel grid',
    'free online cover splitter',
  ],
  alternates: {
    canonical: EN_URL,
    languages: {
      en: EN_URL,
      'zh-CN': ZH_URL,
      'x-default': EN_URL,
    },
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: EN_URL,
    siteName: 'mihoyonb',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: siteConfig.logo.og,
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
    images: [siteConfig.logo.og],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Triple Cover Maker',
  url: EN_URL,
  description: DESCRIPTION,
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'Any (browser-based)',
  isAccessibleForFree: true,
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  featureList: [
    'Live 3-column vertical guides over interactive framing canvas',
    '16:9, 4:3, and 3:4 aspect ratio presets',
    'Pan and zoom framing with mouse, wheel, and touch pinch',
    'Pixel-exact seamless 3-panel split with zero overlap or dropped columns',
    'Download 3 individual PNG/JPEG covers or one numbered ZIP',
  ],
}

export default function EnTripleCoverLayout({
  children,
}: {
  children: React.ReactNode
}) {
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
