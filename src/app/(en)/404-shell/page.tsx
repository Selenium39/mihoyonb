import type { Metadata } from 'next'
import Link from 'next/link'
import { getNavGroups } from '@/config/navigation'
import { NOT_FOUND_COPY } from './copy'

const TITLE = '404 – Page Not Found | mihoyonb'
const DESCRIPTION =
  'The page you are looking for does not exist. Browse all free browser-based image, video, audio, and text tools on mihoyonb — no uploads, no signup.'

/**
 * 404 外壳模板页（英文，默认语言）。
 *
 * 静态导出 + 双根布局下，未匹配 URL 由托管方直接返回 out/404.html，而 Next 自己导出的
 * 404.html 是无外壳的默认页（无 Header/Footer、无 <html lang>）。这里先在构建期渲染一个
 * 带完整站点外壳的模板页，scripts/postbuild-404.mjs 再复制成 out/404.html 并删除模板页
 * 产物，所以该路由不会出现在线上，也不进 sitemap。
 */
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // 404 不参与收录与语言互指：整体替换根布局继承来的 canonical / hreflang
  alternates: { canonical: null },
  robots: { index: false, follow: true },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: 'mihoyonb',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: TITLE,
    description: DESCRIPTION,
  },
}

export default function NotFoundShellPage() {
  const copy = NOT_FOUND_COPY
  const groups = getNavGroups('en')

  return (
    <div data-404-shell="mihoyonb" className="bg-background">
      <div className="container mx-auto px-4 py-12 md:py-16">
        <div className="max-w-4xl mx-auto">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">
            {copy.eyebrow}
          </p>
          <h1 className="mt-2 text-3xl md:text-4xl font-bold tracking-tight text-foreground">
            {copy.heading}
          </h1>
          <p className="mt-4 text-base md:text-lg text-muted-foreground leading-relaxed">
            {copy.body}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              {copy.homeCta}
            </Link>
            <a
              href="#tools"
              className="inline-flex items-center justify-center rounded-md border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              {copy.toolsCta}
            </a>
          </div>

          {/* 工具列表：分类页 + 每个工具页，均由 src/config/navigation.ts 单源派生 */}
          <section id="tools" className="mt-12">
            <h2 className="text-lg font-semibold text-foreground">{copy.categoriesHeading}</h2>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
              {groups.map((group) => (
                <div key={group.key} className="rounded-lg border p-4">
                  <h3 className="text-sm font-semibold text-foreground">
                    <Link href={group.href} className="transition-colors hover:text-primary">
                      {group.label}
                    </Link>
                  </h3>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {group.tools.map((tool) => (
                      <li key={tool.slug}>
                        <Link
                          href={tool.href}
                          className="inline-flex rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {tool.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <p className="mt-10 text-sm text-muted-foreground">
            {copy.zhHint}{' '}
            <Link href="/zh" className="font-medium text-primary hover:underline">
              {copy.zhCta}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
