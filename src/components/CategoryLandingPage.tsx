import Link from 'next/link'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ToolCard } from '@/components/ToolCard'
import { getNavGroup, getNavGroups, type ToolCategoryKey } from '@/config/navigation'
import { getPageUrl } from '@/config/site'
import { localizedPath, type Locale } from '@/lib/i18n'
import { CATEGORY_COPY, CATEGORY_UI_COPY } from '@/app/(en)/tools/copy'

interface CategoryLandingPageProps {
  category: ToolCategoryKey
  locale: Locale
}

/**
 * 分类落地页共用组件（覆盖 EN `/tools/<category>` 与 ZH `/zh/tools/<category>` 共 8 条路由）。
 * 结构：面包屑 → H1 + 数量 → 分类介绍文案 → 本类工具卡片网格 → 其他分类互链 → FAQ。
 */
export function CategoryLandingPage({ category, locale }: CategoryLandingPageProps) {
  const ui = CATEGORY_UI_COPY[locale]
  const pageCopy = CATEGORY_COPY[category][locale]
  const group = getNavGroup(category, locale)
  const otherGroups = getNavGroups(locale).filter((item) => item.key !== category)
  const homeHref = localizedPath(locale, '/')

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: ui.homeLabel,
        item: getPageUrl(homeHref),
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: group.label,
        item: getPageUrl(group.href),
      },
    ],
  }

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: pageCopy.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }

  return (
    <div className="bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          {/* 面包屑：首页 / 分类名 */}
          <nav aria-label={ui.breadcrumbAria} className="mb-6">
            <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <li>
                <Link href={homeHref} className="hover:text-foreground transition-colors">
                  {ui.homeLabel}
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="w-4 h-4" />
              </li>
              <li aria-current="page" className="font-medium text-foreground">
                {group.label}
              </li>
            </ol>
          </nav>

          {/* H1 + 分类介绍 */}
          <header className="mb-10">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
                {group.label}
              </h1>
              <span className="inline-flex items-center rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                {ui.toolCount(group.tools.length)}
              </span>
            </div>
            <p className="mt-4 text-base md:text-lg text-muted-foreground leading-relaxed">
              {pageCopy.intro}
            </p>
          </header>

          {/* 本类工具卡片网格（移动端单列、sm 及以上两列） */}
          <section aria-label={group.label} className="mb-14">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {group.tools.map((tool) => (
                <ToolCard key={tool.slug} tool={tool} ctaLabel={ui.openTool} />
              ))}
            </div>
          </section>

          {/* 其他分类互链区 */}
          <section className="mb-14">
            <div className="flex items-center gap-4 mb-6">
              <h2 className="text-lg font-semibold text-foreground flex-shrink-0">
                {ui.otherCategoriesHeading}
              </h2>
              <div className="h-px flex-1 bg-border" aria-hidden="true" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {otherGroups.map((other) => (
                <Link
                  key={other.key}
                  href={other.href}
                  className="block h-full rounded-xl group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <Card className="h-full hover:shadow-md transition-shadow">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center justify-between text-base">
                        <span className="group-hover:text-primary transition-colors">
                          {other.label}
                        </span>
                        <span className="text-xs font-normal text-muted-foreground">
                          {ui.otherCategoryCount(other.tools.length)}
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {CATEGORY_COPY[other.key][locale].teaser}
                      </p>
                      <span className="inline-flex items-center gap-1 mt-3 text-xs font-medium text-primary group-hover:underline">
                        {other.label}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>

          {/* FAQ */}
          <section className="pb-6">
            <div className="flex items-center gap-4 mb-6">
              <h2 className="text-lg font-semibold text-foreground flex-shrink-0">
                {ui.faqHeading}
              </h2>
              <div className="h-px flex-1 bg-border" aria-hidden="true" />
            </div>
            <div className="space-y-5">
              {pageCopy.faqs.map((faq) => (
                <div key={faq.question}>
                  <h3 className="text-base font-semibold text-foreground">{faq.question}</h3>
                  <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
