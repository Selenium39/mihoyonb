import type { Metadata } from 'next'
import '../globals.css'
import { SiteChrome, SiteHead, inter } from '@/components/SiteShell'
import { siteConfig } from '@/config/site'
import { SHARED_SITE_METADATA } from '@/lib/site-metadata'

const SITE_TITLE = 'mihoyonb — Free Browser-Based Tools for Creators'
const SITE_DESCRIPTION =
  'Free, privacy-first browser tools: Perler bead patterns, screenshot stitcher, photo collage, image splitter, watermark, social media image resizer, sensitive word checker, Markdown to image, QR codes, subtitles and video frames. No uploads, no signup.'
const SITE_KEYWORDS =
  'browser-based tools, free online tools, perler bead pattern generator, photo to bead pattern, screenshot stitcher, stitch screenshots, photo collage maker, image splitter, image watermark, social media image resizer, instagram image resizer, sensitive word checker, ad copy checker, markdown to image, qr code generator, subtitle converter, video frame extractor, privacy-first tools, no upload tools, no signup tools, client-side image tools'

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: siteConfig.domain,
    languages: {
      en: siteConfig.domain,
      'zh-CN': `${siteConfig.domain}/zh`,
      'x-default': siteConfig.domain,
    },
  },
  keywords: SITE_KEYWORDS,
  authors: [{ name: siteConfig.author.name, url: siteConfig.author.twitterUrl }],
  creator: siteConfig.author.name,
  publisher: 'mihoyonb',
  metadataBase: new URL(siteConfig.domain),
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: siteConfig.domain,
    siteName: 'mihoyonb',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: siteConfig.logo.og,
        width: 1200,
        height: 630,
        alt: SITE_TITLE,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    creator: siteConfig.author.twitter,
    images: [siteConfig.logo.og],
  },
  ...SHARED_SITE_METADATA,
}

/**
 * 英文根布局：默认语言，静态输出 `<html lang="en">`。
 * 中文页面走 src/app/zh/layout.tsx 这个独立根布局，不再靠客户端脚本改 lang。
 */
export default function EnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <SiteHead />
      <body className={inter.className}>
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  )
}
