import type { Metadata } from 'next'
import { siteConfig, getPageUrl } from '@/config/site'

const EN_URL = getPageUrl('/image-crop')
const ZH_URL = getPageUrl('/zh/image-crop')

const TITLE = 'Free Online Image Cropper – Pixel-Exact Aspect Ratio Crop, Rotate & Flip, No Upload, No Signup'
const DESCRIPTION =
  'Crop, rotate 90°, and flip images locally in your browser with freeform or pixel-exact aspect ratio presets (1:1, 4:3, 3:2, 16:9, 9:16, 3:4). Mobile touch-ready, live pixel dimensions, JPEG/PNG/WebP export, zero uploads.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  publisher: 'mihoyonb',
  keywords: [
    'image cropper',
    'crop image online',
    'photo cropper',
    'crop image 16:9',
    'crop image 1:1',
    'rotate and flip image online',
    'browser image cropper',
    'free image crop tool',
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
  name: 'Online Image Cropper',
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
    'Freeform crop and pixel-exact presets (1:1, 4:3, 3:2, 16:9, 9:16, 3:4)',
    'Interactive crop box and handles with desktop mouse and mobile touch support',
    '90-degree step rotation and horizontal flip',
    'Live output pixel dimensions and local JPEG/PNG/WebP export without uploads',
  ],
}

export default function EnImageCropLayout({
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
