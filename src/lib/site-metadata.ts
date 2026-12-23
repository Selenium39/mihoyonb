import type { Metadata } from 'next'
import { siteConfig } from '@/config/site'

/**
 * 中英两个根布局共用的站点级 metadata 片段。
 *
 * 拆成两个根布局后，/zh 不再继承英文根布局的 icons / robots / formatDetection，
 * 需要显式共享同一份配置，保证两套页面输出的站点级标签一致。
 */
export const SHARED_SITE_METADATA = {
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    // 如果你有的话，可以添加搜索引擎验证码
    // google: 'your-google-verification-code',
    // baidu: 'your-baidu-verification-code'
  },
  icons: {
    icon: siteConfig.logo.ico,
    shortcut: siteConfig.logo.ico,
    apple: siteConfig.logo.apple,
    other: [
      {
        rel: 'icon',
        type: 'image/png',
        sizes: '512x512',
        url: siteConfig.logo.apple,
      },
      {
        rel: 'icon',
        type: 'image/png',
        url: siteConfig.logo.src,
      },
    ],
  },
} satisfies Metadata
