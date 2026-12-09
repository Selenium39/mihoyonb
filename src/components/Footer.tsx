'use client'

import { Mail, Twitter, Heart } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { siteConfig } from '@/config/site'
import { getLocaleFromPathname, type Locale } from '@/lib/i18n'
import { OPEN_CONSENT_EVENT } from '@/lib/consent'
import { PromoBar } from '@/components/PromoBar'

type FooterLink = { href: string; label: string }

/** 站点外壳文案：中英各一份；英文页脚不展示中文工具链接 */
const FOOTER_COPY = {
  zh: {
    brand: siteConfig.name,
    tagline: `${siteConfig.slogan}，`,
    taglineSuffix: '助力您的内容创作',
    privacy: '所有工具均在浏览器本地运行，文件不上传服务器，隐私安全，完全免费。',
    quickNavHeading: '快捷导航',
    contactHeading: '联系我们',
    legalHeading: '法律条款',
    cookieSettings: 'Cookie 设置',
    links: [
      { href: '/zh', label: '首页' },
      { href: '/zh/ai-watermark-checker', label: 'AI 水印检测' },
      { href: '/zh/image-combine', label: '图片拼接' },
      { href: '/zh/screenshot-stitch', label: '截图拼接' },
      { href: '/zh/image-split', label: '长图切割' },
      { href: '/zh/triple-cover', label: '三联封面制作' },
      { href: '/zh/image-compress', label: '图片压缩' },
      { href: '/zh/image-convert', label: '图片格式转换' },
      { href: '/zh/image-crop', label: '图片裁剪' },
      { href: '/zh/image-watermark', label: '图片加水印' },
      { href: '/zh/social-resize', label: '尺寸适配' },
      { href: '/zh/pindou', label: '拼豆图纸' },
      { href: '/zh/qr-code', label: '二维码生成' },
      { href: '/zh/qr-decode', label: '二维码识别' },
      { href: '/zh/video-frame', label: '视频截帧' },
      { href: '/zh/teleprompter', label: '在线提词器' },
      { href: '/zh/remove-silence', label: '去除音频静音' },
      { href: '/zh/audio-trimmer', label: '音频剪切' },
      { href: '/zh/audio-merge', label: '音频合并' },
      { href: '/zh/audio-split', label: '音频分割' },
      { href: '/zh/audio-convert', label: '音频格式转换' },
      { href: '/zh/markdown-to-image', label: 'Markdown转图片' },
      { href: '/zh/subtitle-tools', label: '字幕工具' },
      { href: '/zh/sensitive-words', label: '敏感词检测' },
      { href: '/zh/text-redactor', label: '文本脱敏' },
    ] as FooterLink[],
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
    quickNavHeading: 'Tools',
    contactHeading: 'Contact',
    legalHeading: 'Legal',
    cookieSettings: 'Cookie settings',
    links: [
      { href: '/', label: 'Home' },
      { href: '/ai-watermark-checker', label: 'AI Watermark Checker' },
      { href: '/pindou', label: 'Perler Bead Pattern Generator' },
      { href: '/image-combine', label: 'Photo Collage' },
      { href: '/screenshot-stitch', label: 'Screenshot Stitcher' },
      { href: '/image-split', label: 'Image Splitter' },
      { href: '/triple-cover', label: 'Triple Cover Maker' },
      { href: '/image-compress', label: 'Image Compressor' },
      { href: '/image-convert', label: 'Image Converter' },
      { href: '/image-crop', label: 'Image Cropper' },
      { href: '/image-watermark', label: 'Image Watermark' },
      { href: '/social-resize', label: 'Social Media Image Resizer' },
      { href: '/sensitive-words', label: 'Sensitive Word Checker' },
      { href: '/text-redactor', label: 'Text Redactor' },
      { href: '/markdown-to-image', label: 'Markdown to Image' },
      { href: '/qr-code', label: 'QR Code Generator' },
      { href: '/qr-decode', label: 'QR Code Decoder' },
      { href: '/subtitle-tools', label: 'Subtitle Converter' },
      { href: '/video-frame', label: 'Video Frame Extractor' },
      { href: '/teleprompter', label: 'Online Teleprompter' },
      { href: '/remove-silence', label: 'Remove Silence from Audio' },
      { href: '/audio-trimmer', label: 'Audio Trimmer' },
      { href: '/audio-merge', label: 'Audio Merger' },
      { href: '/audio-split', label: 'Audio Splitter' },
      { href: '/audio-convert', label: 'Audio Converter' },
    ] as FooterLink[],
    legalLinks: [
      { href: '/terms', label: 'Terms of Use' },
      { href: '/privacy', label: 'Privacy Policy' },
    ] as FooterLink[],
  },
} as const

export function Footer() {
  const currentPathname = usePathname()
  // 以当前路由推导语言（静态导出下无请求头可读，无 props 兜底）。
  const locale: Locale = getLocaleFromPathname(currentPathname || '/')
  const copy = FOOTER_COPY[locale]
  const currentYear = new Date().getFullYear()

  return (
    <footer className="w-full border-t bg-gradient-to-br from-background to-muted/20">
      <div className="container mx-auto px-4 py-8 md:py-12">
        {/* 腾讯云 CPS 推广横条（中英文案/链接不同，见 config/promo.ts） */}
        <PromoBar />
        {/* 移动端：垂直布局，桌面端：网格布局 */}
        <div className="flex flex-col space-y-8 md:grid md:grid-cols-3 lg:grid-cols-4 md:gap-8 lg:gap-12 md:space-y-0">

          {/* 品牌和版权信息 - 移动端置顶 */}
          <div className="text-center md:text-left md:col-span-3 lg:col-span-1">
            <div className="flex flex-col space-y-3">
              <h3 className="text-lg font-semibold text-foreground flex items-center justify-center md:justify-start space-x-2">
                <span>{copy.brand}</span>
                <Heart size={16} className="text-red-500" />
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {copy.tagline}<br className="hidden sm:inline" />
                {copy.taglineSuffix}
              </p>
              <p className="text-xs text-muted-foreground/80 leading-relaxed">
                {copy.privacy}
              </p>
              <p className="text-xs text-muted-foreground/80">
                © {currentYear} {copy.brand}. All rights reserved.
              </p>
            </div>
          </div>

          {/* 快捷导航 */}
          <div className="flex flex-col space-y-4">
            <h4 className="text-sm font-semibold text-foreground text-center md:text-left">
              {copy.quickNavHeading}
            </h4>
            {/* 桌面端两列网格，避免链接过多导致该栏过长 */}
            <div className="flex flex-col space-y-3 md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-3 md:space-y-0">
              {copy.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors p-2 rounded-lg hover:bg-muted/50 text-center md:text-left"
                >
                  {link.label}
                </Link>
              ))}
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
