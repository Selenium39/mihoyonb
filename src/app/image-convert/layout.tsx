import type { Metadata } from 'next'
import { siteConfig, getPageUrl } from '@/config/site'

const EN_URL = getPageUrl('/image-convert')
const ZH_URL = getPageUrl('/zh/image-convert')

const TITLE = 'Free Online Image Format Converter – Convert JPG, PNG, WebP in Browser, No Upload, No Signup'
const DESCRIPTION =
  'Batch convert images between JPEG, PNG, and WebP right in your browser. Fill transparent PNG backgrounds with white, black, or custom colors when converting to JPEG, adjust quality, and export as ZIP. Zero uploads.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  publisher: 'mihoyonb',
  keywords: [
    'image converter',
    'convert image format online',
    'png to jpg',
    'webp to png',
    'jpg to webp',
    'transparent png to jpeg',
    'batch image converter',
    'browser image converter',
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
  name: 'Online Image Format Converter',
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
    'Batch convert images to JPEG, PNG, or WebP locally in the browser',
    'Custom background fill color (white, black, or hex) for transparent PNG/WebP to JPEG',
    'Quality control slider for JPEG and WebP outputs',
    'Single image download or bulk ZIP archive export without uploads',
  ],
}

export default function EnImageConvertLayout({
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
