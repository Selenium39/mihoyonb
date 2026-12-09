'use client'

import { Mail, Twitter, Heart } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { siteConfig } from '@/config/site'
import { getNavGroups } from '@/config/navigation'
import { getLocaleFromPathname, type Locale } from '@/lib/i18n'
import { OPEN_CONSENT_EVENT } from '@/lib/consent'
import { PromoBar } from '@/components/PromoBar'

type FooterLink = { href: string; label: string }

const FOOTER_TOOLS_LIMIT = 6

/** 站点外壳文案：中英各一份；工具与分类链接由 src/config/navigation.ts 单源派生 */
const FOOTER_COPY = {
  zh: {
    brand: siteConfig.name,
    tagline: `${siteConfig.slogan}，`,
    taglineSuffix: '助力您的内容创作',
    privacy: '所有工具均在浏览器本地运行，文件不上传服务器，隐私安全，完全免费。',
    viewAllCount: (count: number) => `查看全部 ${count} 个 →`,
    contactHeading: '联系我们',
    legalHeading: '法律条款',
    cookieSettings: 'Cookie 设置',
    legalLinks: [
      { href: '/zh/terms', label: '服务条款' },
      { href: '/zh/privacy', label: '隐私政策' },
    ] as FooterLink[],
  },
  en: {
    brand: 'mihoyonb',
    tagline: 'Browser-based creative tools,',
    taglineSuffix: 'made for creators',
    privacy:
      'Every tool runs entirely in your browser. Your files are never uploaded, and nothing is sent to a server. Free to use.',
    viewAllCount: (count: number) => `View all ${count} →`,
    contactHeading: 'Contact',
    legalHeading: 'Legal',
    cookieSettings: 'Cookie settings',
    legalLinks: [
      { href: '/terms', label: 'Terms of Use' },
      { href: '/privacy', label: 'Privacy Policy' },
    ] as FooterLink[],
  },
} as const

export function Footer() {
  const currentPathname = usePathname()
  const locale: Locale = getLocaleFromPathname(currentPathname || '/')
  const copy = FOOTER_COPY[locale]
  const currentYear = new Date().getFullYear()

  const navGroups = getNavGroups(locale)

  return (
    <footer className="w-full border-t bg-gradient-to-br from-background to-muted/20">
      <div className="container mx-auto px-4 py-8 md:py-12">
        {/* 腾讯云 CPS 推广横条（中英文案/链接不同，见 config/promo.ts） */}
        <PromoBar />

        {/* 工具区：四栏分组布局（单源派生，每栏按注册表顺序取前 6 个） */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 lg:gap-8 pb-8 border-b">
          {navGroups.map((group) => {
            const visibleTools = group.tools.slice(0, FOOTER_TOOLS_LIMIT)
            const hasMore = group.tools.length > FOOTER_TOOLS_LIMIT
            return (
              <div key={group.key} className="flex flex-col space-y-2.5">
                <h4 className="text-sm font-semibold text-foreground">
                  <Link href={group.href} className="hover:text-primary transition-colors">
                    {group.label}
                  </Link>
                </h4>
                <div className="flex flex-col space-y-1.5">
                  {visibleTools.map((tool) => (
                    <Link
                      key={tool.href}
                      href={tool.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {tool.name}
                    </Link>
                  ))}
                  {hasMore && (
                    <Link
                      href={group.href}
                      className="text-sm font-medium text-primary hover:underline pt-0.5"
                    >
                      {copy.viewAllCount(group.tools.length)}
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* 品牌、联系方式与法律条款 */}
        <div className="pt-8 flex flex-col space-y-8 md:grid md:grid-cols-3 md:gap-8 lg:gap-12 md:space-y-0">
          {/* 品牌和版权信息 */}
          <div className="text-center md:text-left">
            <div className="flex flex-col space-y-3">
              <h3 className="text-lg font-semibold text-foreground flex items-center justify-center md:justify-start space-x-2">
                <span>{copy.brand}</span>
                <Heart size={16} className="text-red-500" />
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {copy.tagline}
                <br className="hidden sm:inline" />
                {copy.taglineSuffix}
              </p>
              <p className="text-xs text-muted-foreground/80 leading-relaxed">{copy.privacy}</p>
              <p className="text-xs text-muted-foreground/80">
                © {currentYear} {copy.brand}. All rights reserved.
              </p>
            </div>
          </div>

          {/* 联系方式 */}
          <div className="flex flex-col space-y-4">
            <h4 className="text-sm font-semibold text-foreground text-center md:text-left">
              {copy.contactHeading}
            </h4>
            <div className="flex flex-col space-y-3">
              <a
                href={`mailto:${siteConfig.author.email}`}
                className="group text-muted-foreground hover:text-foreground transition-all duration-200 flex items-center justify-center md:justify-start space-x-3 p-2 rounded-lg hover:bg-muted/50"
              >
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 group-hover:bg-blue-200 dark:group-hover:bg-blue-900/50 transition-colors">
                  <Mail size={16} className="text-blue-600 dark:text-blue-400" />
                </div>
                <span className="text-sm">{siteConfig.author.email}</span>
              </a>
              <a
                href={siteConfig.author.twitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group text-muted-foreground hover:text-foreground transition-all duration-200 flex items-center justify-center md:justify-start space-x-3 p-2 rounded-lg hover:bg-muted/50"
              >
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-sky-100 dark:bg-sky-900/30 group-hover:bg-sky-200 dark:group-hover:bg-sky-900/50 transition-colors">
                  <Twitter size={16} className="text-sky-600 dark:text-sky-400" />
                </div>
                <span className="text-sm">{siteConfig.author.twitter}</span>
              </a>
            </div>
          </div>

          {/* 法律链接 */}
          <div className="flex flex-col space-y-4">
            <h4 className="text-sm font-semibold text-foreground text-center md:text-left">
              {copy.legalHeading}
            </h4>
            <div className="flex flex-col space-y-3">
              {copy.legalLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors p-2 rounded-lg hover:bg-muted/50 text-center md:text-left"
                >
                  {link.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors p-2 rounded-lg hover:bg-muted/50 text-center md:text-left"
              >
                {copy.cookieSettings}
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
