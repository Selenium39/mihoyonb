import type { Metadata } from 'next'
import { siteConfig, getPageUrl } from '@/config/site'
import { hreflang } from '@/lib/i18n'
import { getTextMatchCutCopy } from '@/app/zh/text-match-cut/copy'

const EN_URL = getPageUrl('/text-match-cut')
const ZH_URL = getPageUrl('/zh/text-match-cut')

const TITLE = 'Text Match Cut Generator – Free Newspaper Highlight Effect Video, No Upload, No Signup'
const DESCRIPTION =
  'Free text match cut video generator: type a sentence, pick an anchor word, and export a 1080p MP4 with the word locked to the exact center of every cut. No watermark, no signup, no upload.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  publisher: 'mihoyonb',
  keywords: [
    'text match cut',
    'text match cut video generator',
    'newspaper highlight effect',
    'text match cut maker',
    'anchor word video',
    'match cut text effect',
    'free text match cut',
    'text match cut online',
    'no watermark video generator',
    'local video generator',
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

const copy = getTextMatchCutCopy('en')

/** 结构化数据：SoftwareApplication（免费在线工具）+ FAQPage（与页面 FAQ 段一致） */
const SOFTWARE_LD = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Text Match Cut Generator',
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
    'Anchor word measured per cut and locked to the exact frame center (≤1 px)',
    '7 procedural layouts: newspaper, magazine, book, terminal, Chinese, Japanese, Korean',
    'Newspaper highlight effect with tilt, film grain and background blur',
    '16:9, 9:16, 1:1 and 4:5 at 1080p, 30 fps',
    'WebCodecs H.264 MP4 export with synthesized cut sounds, WebM fallback',
    'Free, no watermark, no signup, runs locally with no upload',
  ],
}

const FAQ_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: copy.faqs.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer,
    },
  })),
}

export default function EnTextMatchCutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SOFTWARE_LD) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_LD) }}
      />
      {children}
    </>
  )
}
