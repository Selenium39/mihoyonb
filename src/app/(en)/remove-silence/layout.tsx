import type { Metadata } from 'next'
import { siteConfig, getPageUrl } from '@/config/site'

const EN_URL = getPageUrl('/remove-silence')
const ZH_URL = getPageUrl('/zh/remove-silence')

const TITLE = 'Remove Silence from Audio Online – Free Browser Silence Remover, No Upload, No Signup'
const DESCRIPTION =
  'Automatically remove silence and long pauses from MP3, WAV, M4A, or OGG audio in your browser. Tune dB threshold, min silence duration, and padding with live preview. Free, zero uploads.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  publisher: 'mihoyonb',
  keywords: [
    'remove silence from audio',
    'silence remover',
    'remove silence from audio online',
    'cut silence from audio',
    'podcast silence remover',
    'remove pauses from audio',
    'strip silence mp3 wav',
    'browser silence remover',
    'free audio silence remover',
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
  name: 'Online Audio Silence Remover',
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
    'Detect silence using 10 ms RMS window analysis',
    'Adjustable dB threshold, minimum silence duration, and padding',
    'Preview segment count and time saved on the waveform before applying',
    'Trim, mute selection, and fade-in / fade-out support',
    'Export 16-bit WAV or MP3 (128 / 192 / 320 kbps) locally without uploads',
  ],
}

export default function EnRemoveSilenceLayout({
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
