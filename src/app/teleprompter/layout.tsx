import type { Metadata } from 'next'
import { siteConfig, getPageUrl } from '@/config/site'
import { hreflang } from '@/lib/i18n'

const EN_URL = getPageUrl('/teleprompter')
const ZH_URL = getPageUrl('/zh/teleprompter')

const TITLE = 'Online Teleprompter – Free Browser Autocue with Mirror Mode, No Upload, No Signup'
const DESCRIPTION =
  'Free fullscreen online teleprompter with smooth frame-rate-independent auto-scroll and horizontal mirror mode for beam-splitter glass rigs. Paste script or import .txt, auto-saved locally with zero uploads.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  publisher: 'mihoyonb',
  keywords: [
    'online teleprompter',
    'free teleprompter',
    'browser teleprompter',
    'teleprompter with mirror mode',
    'beam splitter teleprompter',
    'fullscreen autocue online',
    'video script prompter',
    'webcam teleprompter',
    'mobile teleprompter web',
  ],
  alternates: {
    canonical: EN_URL,
    languages: {
      [hreflang('en')]: EN_URL,
      [hreflang('zh')]: ZH_URL,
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
  name: 'Online Teleprompter',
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
    'Frame-rate-independent smooth auto-scroll via requestAnimationFrame',
    'Horizontal mirror mode (scaleX -1) for beam-splitter glass teleprompters',
    '10 distinct speed levels, adjustable font size, line height, and Dark/Light themes',
    'Fullscreen API with automatic full-viewport fallback on mobile browsers',
    '3-second countdown, slim top progress bar, and Space/Esc keyboard shortcuts',
    'Local .txt import and automatic localStorage draft persistence with zero uploads',
  ],
}

export default function EnTeleprompterLayout({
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
