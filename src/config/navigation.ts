import {
  AlignVerticalJustifyCenter,
  AudioWaveform,
  Columns,
  Crop,
  EyeOff,
  FileImage,
  FileText,
  Clapperboard,
  Film,
  Layers,
  LayoutGrid,
  Minimize2,
  Palette,
  QrCode,
  RefreshCw,
  Scaling,
  ScanLine,
  ScanSearch,
  Scissors,
  ScrollText,
  ShieldAlert,
  SplitSquareHorizontal,
  Stamp,
  StampIcon,
  Subtitles,
  type LucideIcon,
} from 'lucide-react'
import { localizedPath, type Locale } from '@/lib/i18n'

/**
 * 全站工具与分类的唯一数据源（Single Source of Truth）。
 * 顶栏（桌面分组下拉 + 移动端菜单）、页脚、首页分区/搜索、分类落地页均由此派生。
 * 新增工具时只需在此追加一项，并同步 src/config/site.ts（分类页 SEO 文案）；
 * sitemap.xml 由 src/lib/sitemap.ts 从本注册表派生，无需手改。
 */

export type ToolCategoryKey = 'image' | 'video' | 'audio' | 'text'

export const TOOL_CATEGORY_KEYS: readonly ToolCategoryKey[] = [
  'image',
  'video',
  'audio',
  'text',
] as const

export interface ToolDefinition {
  slug: string
  name: Record<Locale, string>
  description: Record<Locale, string>
  icon: LucideIcon
  chipClass: string
  iconClass: string
  /** 中英混合搜索关键词，供首页即时搜索匹配 */
  keywords: string
}

export interface ToolCategoryDefinition {
  key: ToolCategoryKey
  label: Record<Locale, string>
  tools: readonly ToolDefinition[]
}

export interface ResolvedNavTool {
  slug: string
  categoryKey: ToolCategoryKey
  name: string
  description: string
  href: string
  icon: LucideIcon
  chipClass: string
  iconClass: string
  keywords: string
}

export interface ResolvedNavGroup {
  key: ToolCategoryKey
  label: string
  href: string
  tools: ResolvedNavTool[]
}

export const TOOL_CATEGORIES: readonly ToolCategoryDefinition[] = [
  {
    key: 'image',
    label: { zh: '图片工具', en: 'Image Tools' },
    tools: [
      {
        slug: 'image-combine',
        name: { zh: '图片拼接', en: 'Photo Collage' },
        description: {
          zh: '多图自由拼贴与网格布局，轻松调间距圆角',
          en: 'Combine photos into one image with grid layouts',
        },
        icon: LayoutGrid,
        chipClass: 'bg-pink-100',
        iconClass: 'text-pink-600',
        keywords:
          'image combine collage grid stitch merge photo 图片拼接 拼图 照片拼接 多图合成 网格拼图',
      },
      {
        slug: 'screenshot-stitch',
        name: { zh: '截图拼接', en: 'Screenshot Stitcher' },
        description: {
          zh: '聊天、网页与字幕截图自动去重合成长图',
          en: 'Stitch chat, page, or subtitle screenshots into one tall PNG',
        },
        icon: AlignVerticalJustifyCenter,
        chipClass: 'bg-violet-100',
        iconClass: 'text-violet-700',
        keywords:
          'screenshot stitch long scrolling chat subtitle 截图拼接 长截图 聊天记录拼接 字幕拼接 滚动截图',
      },
      {
        slug: 'image-split',
        name: { zh: '长图切割', en: 'Image Splitter' },
        description: {
          zh: '等宽切片或一键切九宫格，适合社交发布',
          en: 'Split long images into equal slices or a 3×3 grid',
        },
        icon: Scissors,
        chipClass: 'bg-orange-100',
        iconClass: 'text-orange-600',
        keywords:
          'image split slice grid 3x3 instagram cut 长图切割 九宫格 切图 图片分割 切片',
      },
      {
        slug: 'triple-cover',
        name: { zh: '三联封面制作', en: 'Triple Cover Maker' },
        description: {
          zh: '宽图无缝三等分封面，支持预设取景与 ZIP 导出',
          en: 'Split one wide image into 3 seamless cover panels with ZIP export',
        },
        icon: Columns,
        chipClass: 'bg-rose-100',
        iconClass: 'text-rose-600',
        keywords:
          'triple cover three panel banner split xhs bilibili 三联封面 三格封面 宽图三等分 小红书封面 B站封面',
      },
      {
        slug: 'image-compress',
        name: { zh: '图片压缩', en: 'Image Compressor' },
        description: {
          zh: '批量压缩 JPG/PNG/WebP，调质量并打包 ZIP',
          en: 'Batch compress JPG, PNG, and WebP with quality control and ZIP export',
        },
        icon: Minimize2,
        chipClass: 'bg-emerald-100',
        iconClass: 'text-emerald-600',
        keywords:
          'image compress optimizer reduce size jpg png webp shrink 压缩 图片压缩 批量压缩 瘦身 减小体积',
      },
      {
        slug: 'image-convert',
        name: { zh: '图片格式转换', en: 'Image Converter' },
        description: {
          zh: 'JPG/PNG/WebP 批量互转，透明底自动填充',
          en: 'Batch convert between JPEG, PNG, and WebP locally',
        },
        icon: FileImage,
        chipClass: 'bg-sky-100',
        iconClass: 'text-sky-600',
        keywords:
          'image convert format jpg jpeg png webp transform 图片格式转换 格式互转 PNG转JPG WebP转JPG 批量转换',
      },
      {
        slug: 'image-crop',
        name: { zh: '图片裁剪', en: 'Image Cropper' },
        description: {
          zh: '自由裁剪与比例预设，支持旋转翻转与精确导出',
          en: 'Crop photos with aspect presets, 90° rotation, and flip',
        },
        icon: Crop,
        chipClass: 'bg-amber-100',
        iconClass: 'text-amber-600',
        keywords:
          'image crop rotate flip aspect ratio trim cut 图片裁剪 裁切 比例裁剪 旋转 翻转 照片裁剪',
      },
      {
        slug: 'image-watermark',
        name: { zh: '图片加水印', en: 'Image Watermark' },
        description: {
          zh: '批量添加文字或 Logo 水印，一键打包 ZIP',
          en: 'Batch add text or logo watermarks and download as ZIP',
        },
        icon: Stamp,
        chipClass: 'bg-teal-100',
        iconClass: 'text-teal-600',
        keywords:
          'image watermark text logo batch protect copyright 图片加水印 批量水印 文字水印 防盗图',
      },
      {
        slug: 'social-resize',
        name: { zh: '尺寸适配', en: 'Social Media Resizer' },
        description: {
          zh: '一键适配公众号、小红书、Instagram 等平台规格',
          en: 'Resize one image for Instagram, X, LinkedIn, and YouTube in a click',
        },
        icon: Scaling,
        chipClass: 'bg-rose-100',
        iconClass: 'text-rose-600',
        keywords:
          'social media resize instagram youtube linkedin twitter cover dimensions 尺寸适配 社交平台尺寸 封面尺寸 缩放',
      },
      {
        slug: 'pindou',
        name: { zh: '拼豆图纸', en: 'Perler Bead Pattern' },
        description: {
          zh: '照片转 96 色可打印拼豆图纸与用量清单',
          en: 'Turn photos into printable 96-color Perler bead patterns & CSV lists',
        },
        icon: Palette,
        chipClass: 'bg-amber-100',
        iconClass: 'text-amber-600',
        keywords:
          'perler hama artkal fuse bead pattern pixel grid blueprint 拼豆 拼豆图纸 照片转拼豆 色号 像素画',
      },
      {
        slug: 'qr-code',
        name: { zh: '二维码生成', en: 'QR Code Generator' },
        description: {
          zh: '自定义颜色、Logo 与透明底，导出高清 PNG',
          en: 'Generate custom QR codes with logo, colors, and transparent PNG',
        },
        icon: QrCode,
        chipClass: 'bg-emerald-100',
        iconClass: 'text-emerald-600',
        keywords:
          'qr qrcode generator create maker url link 二维码 二维码生成 制作二维码 链接转二维码',
      },
      {
        slug: 'qr-decode',
        name: { zh: '二维码识别', en: 'QR Code Decoder' },
        description: {
          zh: '上传、拖拽或粘贴截图本地解码二维码',
          en: 'Decode QR codes from uploaded images or clipboard screenshots',
        },
        icon: ScanLine,
        chipClass: 'bg-teal-100',
        iconClass: 'text-teal-600',
        keywords:
          'qr qrcode decode scan reader scanner screenshot 二维码 二维码识别 扫码 解析二维码 截图识别',
      },
      {
        slug: 'stamp-maker',
        name: { zh: '印章生成', en: 'Stamp Maker' },
        description: {
          zh: '圆/椭圆/矩形章，弧形文字与做旧效果导出 PNG/SVG/PDF',
          en: 'Design round, oval, or rectangular stamps with curved text & aging',
        },
        icon: StampIcon,
        chipClass: 'bg-red-100',
        iconClass: 'text-red-600',
        keywords:
          'stamp seal maker generator round oval curved text svg pdf 印章 印章生成 电子章 公章 图章',
      },
      {
        slug: 'photo-stamp',
        name: { zh: '照片盖章', en: 'Photo Stamp' },
        description: {
          zh: '印泥混合模式仿真盖章，原图分辨率导出',
          en: 'Place stamps on photos with realistic ink blend at full resolution',
        },
        icon: Stamp,
        chipClass: 'bg-orange-100',
        iconClass: 'text-orange-600',
        keywords:
          'photo stamp seal overlay ink blend image 照片盖章 图片盖章 电子章盖照片 加公章',
      },
    ],
  },
  {
    key: 'video',
    label: { zh: '视频工具', en: 'Video Tools' },
    tools: [
      {
        slug: 'video-frame',
        name: { zh: '视频截帧', en: 'Video Frame Extractor' },
        description: {
          zh: '浏览器逐帧截取视频画面，支持单张或批量导出',
          en: 'Capture still frames from any video, one by one or in bulk',
        },
        icon: Film,
        chipClass: 'bg-purple-100',
        iconClass: 'text-purple-600',
        keywords:
          'video frame extract capture screenshot still thumbnail mp4 视频截帧 视频截图 提取视频帧 抽帧 逐帧截图',
      },
      {
        slug: 'teleprompter',
        name: { zh: '在线提词器', en: 'Online Teleprompter' },
        description: {
          zh: '全屏匀速滚动与镜像提词，自动保存本地草稿',
          en: 'Fullscreen auto-scrolling teleprompter with mirror mode & local drafts',
        },
        icon: ScrollText,
        chipClass: 'bg-violet-100',
        iconClass: 'text-violet-600',
        keywords:
          'teleprompter prompter script scroll mirror speech video recording 提词器 在线提词器 口播提词 镜像提词 直播提词',
      },
      {
        slug: 'text-match-cut',
        name: { zh: '文字匹配剪辑', en: 'Text Match Cut' },
        description: {
          zh: '一句话生成锚点词锁定画面中心的匹配剪辑视频',
          en: 'Turn one sentence into a text match cut video with a pixel-locked anchor',
        },
        icon: Clapperboard,
        chipClass: 'bg-fuchsia-100',
        iconClass: 'text-fuchsia-700',
        keywords:
          'text match cut video generator newspaper highlight effect anchor word 文字匹配剪辑 报纸高亮效果 锚点词 匹配剪辑视频',
      },
    ],
  },
  {
    key: 'audio',
    label: { zh: '音频工具', en: 'Audio Tools' },
    tools: [
      {
        slug: 'remove-silence',
        name: { zh: '去除音频静音', en: 'Remove Silence' },
        description: {
          zh: '自动检测并剪掉播客与口播长停顿，导出 WAV/MP3',
          en: 'Detect and strip long pauses from podcasts & voiceovers locally',
        },
        icon: AudioWaveform,
        chipClass: 'bg-sky-100',
        iconClass: 'text-sky-600',
        keywords:
          'audio remove silence pause dead air podcast voiceover wav mp3 去除静音 音频去静音 去气口 播客剪辑',
      },
      {
        slug: 'audio-trimmer',
        name: { zh: '音频剪切', en: 'Audio Trimmer' },
        description: {
          zh: '波形选区剪切、局部静音与淡入淡出',
          en: 'Trim, cut, mute, and add fade-in/out on the waveform',
        },
        icon: Scissors,
        chipClass: 'bg-teal-100',
        iconClass: 'text-teal-600',
        keywords:
          'audio trim cut crop clip mute fade mp3 wav m4a 音频剪切 音频裁剪 剪辑音频 淡入淡出 消音',
      },
      {
        slug: 'audio-merge',
        name: { zh: '音频合并', en: 'Audio Merger' },
        description: {
          zh: '多段音频拖拽拼接，支持静音间隔与交叉淡化',
          en: 'Join multiple audio clips with silence gaps or smooth crossfades',
        },
        icon: Layers,
        chipClass: 'bg-cyan-100',
        iconClass: 'text-cyan-600',
        keywords:
          'audio merge join combine concat crossfade mp3 wav 音频合并 音频拼接 多段合并 交叉淡化',
      },
      {
        slug: 'audio-split',
        name: { zh: '音频分割', en: 'Audio Splitter' },
        description: {
          zh: '按波形打点、等分或固定时长切段并导出 ZIP',
          en: 'Split audio by markers, equal parts, or fixed chunks into ZIP',
        },
        icon: SplitSquareHorizontal,
        chipClass: 'bg-amber-100',
        iconClass: 'text-amber-600',
        keywords:
          'audio split slice chunk marker segment zip mp3 wav 音频分割 音频切分 等分切段 批量导出',
      },
      {
        slug: 'audio-convert',
        name: { zh: '音频格式转换', en: 'Audio Converter' },
        description: {
          zh: 'MP3/WAV/OGG/M4A 本地互转，对比前后体积',
          en: 'Convert MP3, WAV, OGG, WEBM, or M4A to MP3 or lossless WAV',
        },
        icon: RefreshCw,
        chipClass: 'bg-indigo-100',
        iconClass: 'text-indigo-600',
        keywords:
          'audio convert format mp3 wav ogg m4a webm bitrate 音频格式转换 MP3转WAV WAV转MP3 音频转换',
      },
    ],
  },
  {
    key: 'text',
    label: { zh: '文案工具', en: 'Text Tools' },
    tools: [
      {
        slug: 'markdown-to-image',
        name: { zh: 'Markdown转图片', en: 'Markdown to Image' },
        description: {
          zh: '排版一键出图，支持多套主题与高清 PNG 导出',
          en: 'Turn Markdown into shareable PNG cards with custom themes',
        },
        icon: FileText,
        chipClass: 'bg-indigo-100',
        iconClass: 'text-indigo-600',
        keywords:
          'markdown md image png card note code export Markdown转图片 MD转图片 笔记出图 排版出图',
      },
      {
        slug: 'subtitle-tools',
        name: { zh: '字幕工具', en: 'Subtitle Converter' },
        description: {
          zh: 'SRT/VTT 互转、时间轴平移、合并与清理',
          en: 'Convert SRT/VTT, shift timing, merge, and clean up subtitles',
        },
        icon: Subtitles,
        chipClass: 'bg-blue-100',
        iconClass: 'text-blue-600',
        keywords:
          'subtitle caption srt vtt shift merge sync convert 字幕 字幕工具 SRT转VTT 时间轴调整 字幕合并',
      },
      {
        slug: 'sensitive-words',
        name: { zh: '敏感词检测', en: 'Sensitive Word Checker' },
        description: {
          zh: '检测广告文案违禁词与极限词，高亮并一键遮罩',
          en: 'Scan ad copy and posts for risky claims with highlights & masking',
        },
        icon: ShieldAlert,
        chipClass: 'bg-amber-100',
        iconClass: 'text-amber-600',
        keywords:
          'sensitive words ad copy compliance banned filter mask 敏感词 违禁词检测 广告法 极限词 文案检测',
      },
      {
        slug: 'ai-watermark-checker',
        name: { zh: 'AI 水印检测', en: 'AI Watermark Checker' },
        description: {
          zh: '找出并清除零宽字符、窄空格与弯引号',
          en: 'Find and strip zero-width spaces, narrow spaces, and smart quotes',
        },
        icon: ScanSearch,
        chipClass: 'bg-cyan-100',
        iconClass: 'text-cyan-600',
        keywords:
          'ai watermark hidden invisible unicode zero-width space chatgpt clean AI水印检测 隐藏字符 零宽空格 窄空格',
      },
      {
        slug: 'text-redactor',
        name: { zh: '文本脱敏', en: 'Text Redactor' },
        description: {
          zh: '发给 AI 前替换姓名证件密钥为占位符，支持还原',
          en: 'Swap names, phones, IDs, and API keys for placeholders before AI',
        },
        icon: EyeOff,
        chipClass: 'bg-fuchsia-100',
        iconClass: 'text-fuchsia-600',
        keywords:
          'text redact pii privacy mask anonymize placeholder restore ai 文本脱敏 隐私脱敏 个人信息脱敏 数据脱敏 占位符',
      },
    ],
  },
]

export function isToolCategoryKey(value: string): value is ToolCategoryKey {
  return (TOOL_CATEGORY_KEYS as readonly string[]).includes(value)
}

export function getCategoryHref(key: ToolCategoryKey, locale: Locale): string {
  return localizedPath(locale, `/tools/${key}`)
}

function resolveTool(
  tool: ToolDefinition,
  categoryKey: ToolCategoryKey,
  locale: Locale,
): ResolvedNavTool {
  return {
    slug: tool.slug,
    categoryKey,
    name: tool.name[locale],
    description: tool.description[locale],
    href: localizedPath(locale, `/${tool.slug}`),
    icon: tool.icon,
    chipClass: tool.chipClass,
    iconClass: tool.iconClass,
    keywords: tool.keywords,
  }
}

export function getNavGroups(locale: Locale): ResolvedNavGroup[] {
  return TOOL_CATEGORIES.map((category) => ({
    key: category.key,
    label: category.label[locale],
    href: getCategoryHref(category.key, locale),
    tools: category.tools.map((tool) => resolveTool(tool, category.key, locale)),
  }))
}

export function getNavGroup(key: ToolCategoryKey, locale: Locale): ResolvedNavGroup {
  const category = TOOL_CATEGORIES.find((item) => item.key === key)
  if (!category) {
    throw new Error(`Unknown tool category: ${key}`)
  }
  return {
    key: category.key,
    label: category.label[locale],
    href: getCategoryHref(category.key, locale),
    tools: category.tools.map((tool) => resolveTool(tool, category.key, locale)),
  }
}

export function getAllTools(locale: Locale): ResolvedNavTool[] {
  return getNavGroups(locale).flatMap((group) => group.tools)
}

/** 判断某分组是否包含当前路由（分类落地页或该分类下任一工具页） */
export function isGroupActive(group: ResolvedNavGroup, pathname: string): boolean {
  if (pathname === group.href || pathname.startsWith(`${group.href}/`)) {
    return true
  }
  return group.tools.some((tool) =>
    tool.href === '/' ? pathname === '/' : pathname.startsWith(tool.href),
  )
}

/** 前端即时过滤：匹配当前语言名称、简介、slug 与双语关键词（支持空格分词） */
export function filterTools(tools: readonly ResolvedNavTool[], rawQuery: string): ResolvedNavTool[] {
  const tokens = rawQuery
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
  if (tokens.length === 0) return [...tools]

  return tools.filter((tool) => {
    const haystack = `${tool.name} ${tool.description} ${tool.slug} ${tool.keywords}`.toLowerCase()
    return tokens.every((token) => haystack.includes(token))
  })
}
