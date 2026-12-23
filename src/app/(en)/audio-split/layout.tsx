import type { Metadata } from 'next'
import { siteConfig, getPageUrl } from '@/config/site'

const EN_URL = getPageUrl('/audio-split')
const ZH_URL = getPageUrl('/zh/audio-split')

const TITLE = 'Audio Splitter – Split Audio into Parts Online Free, No Upload, No Signup'
const DESCRIPTION =
  'Split MP3, WAV, M4A, or OGG files online for free in your browser. Click the waveform to add split markers, divide into N equal parts or fixed chunks, preview each clip, and export all segments as a ZIP archive. Runs locally in your browser — no upload.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  publisher: 'mihoyonb',
  keywords: [
    'audio splitter',
    'split audio online',
    'split mp3 into parts',
    'cut audio into segments',
    'divide audio equally',
    'split audio zip',
    'browser audio splitter',
    'free audio splitter',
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
  name: 'Online Audio Splitter',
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
    'Click waveform or type timestamps to add custom split markers',
    'Split equally into N parts or by fixed duration in seconds',
    'Per-segment audio preview and individual WAV/MP3 download',
    'One-click batch ZIP export with numbered timestamps',
  ],
}

export default function EnAudioSplitLayout({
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
