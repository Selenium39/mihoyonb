import type { Metadata } from 'next'
import { siteConfig, getPageUrl } from '@/config/site'

const EN_URL = getPageUrl('/audio-merge')
const ZH_URL = getPageUrl('/zh/audio-merge')

const TITLE = 'Audio Merger – Combine & Join Audio Files Online Free, No Upload, No Signup'
const DESCRIPTION =
  'Merge multiple MP3, WAV, M4A, or OGG files online for free in your browser. Reorder tracks, add silence gaps or smooth equal-power crossfades, preview the waveform, and export WAV or MP3 with zero uploads.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  publisher: 'mihoyonb',
  keywords: [
    'audio merger',
    'merge audio online',
    'combine mp3 files',
    'join audio files online',
    'audio joiner free',
    'crossfade audio online',
    'merge wav files',
    'browser audio merger',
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
  name: 'Online Audio Merger',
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
    'Combine multiple MP3, WAV, M4A, OGG, or WEBM tracks locally',
    'Drag-and-drop or arrow reordering',
    'Direct concatenation with 0–3s uniform silence gap',
    'Equal-power crossfade transitions (0–5s)',
    'Merged waveform preview and WAV/MP3 (128/192/320 kbps) export',
  ],
}

export default function EnAudioMergeLayout({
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
