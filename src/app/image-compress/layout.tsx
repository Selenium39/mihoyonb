import type { Metadata } from 'next'
import { siteConfig, getPageUrl } from '@/config/site'

const EN_URL = getPageUrl('/image-compress')
const ZH_URL = getPageUrl('/zh/image-compress')

const TITLE = 'Free Online Image Compressor – Compress JPG, PNG, WebP in Browser, No Upload, No Signup'
const DESCRIPTION =
  'Batch compress JPG, PNG, WebP, GIF, and BMP images locally in your browser with quality control, optional max dimensions, before/after savings stats, and ZIP export. 100% private, zero uploads.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  publisher: 'mihoyonb',
  keywords: [
    'image compressor',
    'compress image online',
    'reduce image size',
    'batch image compressor',
    'compress jpg png webp',
    'browser image compressor',
    'free image optimizer',
    'compress photos without uploading',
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
  name: 'Online Image Compressor',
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
    'Batch compress JPG, PNG, WebP, GIF (first frame), and BMP images locally',
    'Adjustable quality slider and optional proportional max width/height limit',
    'Keep original format or convert to WebP / JPEG on the fly',
    'Before/after file size and savings percentage per image',
    'Single image download or bulk ZIP archive export without uploads',
  ],
}

export default function EnImageCompressLayout({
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
