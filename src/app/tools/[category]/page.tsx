import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CategoryLandingPage } from '@/components/CategoryLandingPage'
import { isToolCategoryKey, TOOL_CATEGORY_KEYS } from '@/config/navigation'
import { getPageUrl, siteConfig } from '@/config/site'
import { hreflang } from '@/lib/i18n'

export const dynamicParams = false

export function generateStaticParams() {
  return TOOL_CATEGORY_KEYS.map((category) => ({ category }))
}

export function generateMetadata({
  params,
}: {
  params: { category: string }
}): Metadata {
  if (!isToolCategoryKey(params.category)) {
    return {}
  }
  const seo = siteConfig.pages.categories[params.category].en
  const enUrl = getPageUrl(`/tools/${params.category}`)
  const zhUrl = getPageUrl(`/zh/tools/${params.category}`)

  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    publisher: 'mihoyonb',
    alternates: {
      canonical: enUrl,
      languages: {
        [hreflang('en')]: enUrl,
        [hreflang('zh')]: zhUrl,
        'x-default': enUrl,
      },
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: enUrl,
      siteName: 'mihoyonb',
      locale: 'en_US',
      type: 'website',
      images: [
        {
          url: siteConfig.logo.og,
          width: 1200,
          height: 630,
          alt: seo.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.title,
      description: seo.description,
      creator: siteConfig.author.twitter,
      images: [siteConfig.logo.og],
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

export default function EnCategoryPage({
  params,
}: {
  params: { category: string }
}) {
  if (!isToolCategoryKey(params.category)) {
    notFound()
  }
  return <CategoryLandingPage category={params.category} locale="en" />
}
