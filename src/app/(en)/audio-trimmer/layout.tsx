import type { Metadata } from 'next'
import { siteConfig, getPageUrl } from '@/config/site'

const EN_URL = getPageUrl('/audio-trimmer')
const ZH_URL = getPageUrl('/zh/audio-trimmer')

const TITLE = 'Audio Trimmer – Trim & Cut Audio Online Free in Your Browser, No Upload, No Signup'
const DESCRIPTION =
  'Trim audio online for free without uploading. Cut intros and outros, delete mistakes, mute sections, add fade-in/fade-out, and export WAV or MP3 directly in your browser.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  publisher: 'mihoyonb',
  keywords: [
    'audio trimmer',
    'trim audio online',
    'audio cutter online',
    'cut mp3 online',
    'trim wav online',
    'mute audio section',
    'audio fade in fade out',
    'browser audio trimmer',
    'free online audio trimmer',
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
  name: 'Online Audio Trimmer',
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
    'Interactive waveform selection with drag handles',
    'Keep selection or delete selection with sample-level precision',
    'Mute selected segments without changing track length',
    'Linear fade-in and fade-out ramps',
    'Export 16-bit WAV or MP3 (128 / 192 / 320 kbps) locally with zero uploads',
  ],
}

export default function EnAudioTrimmerLayout({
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
