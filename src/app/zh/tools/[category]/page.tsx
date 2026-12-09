import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CategoryLandingPage } from '@/components/CategoryLandingPage'
import { isToolCategoryKey, TOOL_CATEGORY_KEYS } from '@/config/navigation'
import { getPageTitle, getPageUrl, siteConfig } from '@/config/site'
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
  const seo = siteConfig.pages.categories[params.category].zh
  const title = getPageTitle(seo.title)
  const zhUrl = getPageUrl(`/zh/tools/${params.category}`)
  const enUrl = getPageUrl(`/tools/${params.category}`)

  return {
    title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: {
      canonical: zhUrl,
      languages: {
        [hreflang('zh')]: zhUrl,
        [hreflang('en')]: enUrl,
        'x-default': enUrl,
      },
    },
    openGraph: {
      title,
      description: seo.description,
      url: zhUrl,
      siteName: siteConfig.name,
      locale: 'zh_CN',
      type: 'website',
      images: [
        {
          url: siteConfig.logo.ogZh,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    robots: {
      index: true,
      follow: true,
    },
  }
}

export default function ZhCategoryPage({
  params,
}: {
  params: { category: string }
}) {
  if (!isToolCategoryKey(params.category)) {
    notFound()
  }
  return <CategoryLandingPage category={params.category} locale="zh" />
}
