import type { Metadata } from 'next'
import { siteConfig, getPageUrl } from '@/config/site'

const EN_URL = getPageUrl('/qr-decode')
const ZH_URL = getPageUrl('/zh/qr-decode')

const TITLE = 'QR Code Decoder – Free Online QR Scanner from Image or Paste, No Upload, No Signup'
const DESCRIPTION =
  'Decode any QR code from an image, screenshot, or clipboard paste (Ctrl+V / ⌘V). Supports inverted colors and tilted phone photos, 100% locally in your browser with zero uploads.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  publisher: 'mihoyonb',
  keywords: [
    'qr code decoder',
    'qr code reader online',
    'scan qr code from image',
    'decode qr code from screenshot',
    'paste qr code online',
    'read qr code from photo',
    'free qr scanner',
    'local qr decoder',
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
  name: 'QR Code Decoder',
  url: EN_URL,
  description: DESCRIPTION,
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Any (browser-based)',
  isAccessibleForFree: true,
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  featureList: [
    'Upload, drag and drop, or paste QR code screenshots from clipboard',
    'Handles inverted (light-on-dark) and transparent QR codes',
    'One-click copy and direct link opening for URLs',
    'In-memory session history for consecutive scans',
    '100% local browser decoding with zero uploads',
  ],
}

export default function EnQrDecodeLayout({ children }: { children: React.ReactNode }) {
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
