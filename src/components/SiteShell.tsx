import { Inter } from 'next/font/google'
import Script from 'next/script'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ConsentBanner } from '@/components/ConsentBanner'
import { AdsScript } from '@/components/AdsScript'
import { siteConfig } from '@/config/site'
import { ADSENSE_CLIENT } from '@/config/ads'

/**
 * 站点外壳：英文根布局 src/app/(en)/layout.tsx 与中文根布局 src/app/zh/layout.tsx 共用。
 *
 * 静态导出没有 middleware，`<html lang>` 只能由路由结构决定，所以全站拆成两个根布局：
 * 英文输出 lang="en"，/zh 输出 lang="zh-CN"。`<html>` / `<body>` 仍由各自根布局输出，
 * 这里只放与语言无关的 head 脚本与页面骨架，避免两份外壳逻辑漂移。
 */

/** 全站字体（中英共用同一实例） */
export const inter = Inter({ subsets: ['latin'] })

/** 根布局 <head> 内的全站脚本与 meta */
export function SiteHead() {
  return (
    <head>
      {/* pages.dev 跳转守卫（head 顶最早执行）：CF Pages 无法禁用自动分配的
          *.pages.dev 子域，命中时注入 noindex 并立即跳回主域——统计归位
          （Umami 按 hostname 记账）、收录归并。早于所有 defer/异步脚本。 */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            'if(location.hostname.endsWith(".pages.dev")){var m=document.createElement("meta");m.name="robots";m.content="noindex";document.head.appendChild(m);location.replace("https://mihoyonb.com"+location.pathname+location.search+location.hash)}',
        }}
      />
      {/* 额外的SEO标签 */}
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="theme-color" content="#ffffff" />
      {/* Google Consent Mode v2 默认值：广告与统计全部先拒绝，用户选择后再 update */}
      <script
        id="consent-default"
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});gtag('set','ads_data_redaction',true);gtag('set','url_passthrough',true);`,
        }}
      />
    </head>
  )
}

/** 根布局 <body> 内的全站骨架：同意横幅 + Header/main/Footer + 统计与广告脚本 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ConsentBanner />
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>

      {/* Umami Analytics（无 Cookie，不记录工具内容） */}
      <Script
        defer
        src={siteConfig.analytics.umami.src}
        data-website-id={siteConfig.analytics.umami.websiteId}
        strategy="afterInteractive"
      />

      {/* Google AdSense：仅在用户同意后加载 */}
      <AdsScript clientId={ADSENSE_CLIENT} />
    </>
  )
}
