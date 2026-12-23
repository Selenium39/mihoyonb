import type { Metadata } from 'next'
import { siteConfig, getPageUrl } from '@/config/site'

const EN_URL = getPageUrl('/audio-convert')
const ZH_URL = getPageUrl('/zh/audio-convert')

const TITLE = 'Audio Converter – Convert MP3, WAV, OGG, M4A Online Free, No Upload, No Signup'
const DESCRIPTION =
  'Convert MP3, WAV, OGG, WEBM, or M4A audio to MP3 (128/192/320 kbps) or lossless 16-bit WAV directly in your browser. Compare file size and duration before and after conversion with zero uploads.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  publisher: 'mihoyonb',
  keywords: [
    'audio converter',
    'convert audio online',
    'mp3 to wav',
    'wav to mp3',
    'ogg to mp3',
    'm4a to mp3',
    'webm to mp3',
    'browser audio converter',
    'free online audio converter',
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
  name: 'Online Audio Converter',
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
    'Convert MP3, WAV, OGG, WEBM, M4A, AAC, and FLAC in your browser',
    'Export MP3 at 128, 192, or 320 kbps or lossless 16-bit PCM WAV',
    'Before and after file size, format, and duration comparison',
    '100% browser-local processing with clear codec support feedback',
  ],
}

export default function EnAudioConvertLayout({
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
