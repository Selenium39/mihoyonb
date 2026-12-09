import {
  AudioWaveform,
  Columns,
  Crop,
  EyeOff,
  FileImage,
  FileText,
  Film,
  Layers,
  AlignVerticalJustifyCenter,
  LayoutGrid,
  Minimize2,
  Palette,
  QrCode,
  RefreshCw,
  ScanLine,
  ScanSearch,
  Scissors,
  ScrollText,
  SplitSquareHorizontal,
  ShieldAlert,
  Stamp,
  StampIcon,
  Subtitles,
  type LucideIcon,
} from 'lucide-react'

/**
 * 全站导航的唯一数据源
 * 新增工具时在此追加一项（并同步 site.ts 的 SEO 配置与 sitemap.ts），
 * 桌面端「全部工具」下拉与移动端菜单均由该数据渲染。
 */
export interface NavTool {
  name: string
  href: string
  description: string
  icon: LucideIcon
}

export interface NavGroup {
  label: string
  tools: NavTool[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: '图片工具',
    tools: [
      { name: '图片拼接', href: '/zh/image-combine', description: '多图自由拼贴', icon: LayoutGrid },
      { name: '截图拼接', href: '/zh/screenshot-stitch', description: '去掉重复的那一条', icon: AlignVerticalJustifyCenter },
      { name: '长图切割', href: '/zh/image-split', description: '切片与九宫格', icon: Scissors },
      { name: '三联封面制作', href: '/zh/triple-cover', description: '宽图无缝三等分封面', icon: Columns },
      { name: '图片压缩', href: '/zh/image-compress', description: '批量压缩与调质量', icon: Minimize2 },
      { name: '图片格式转换', href: '/zh/image-convert', description: 'JPG/PNG/WebP 批量互转', icon: FileImage },
      { name: '图片裁剪', href: '/zh/image-crop', description: '比例预设与旋转翻转', icon: Crop },
      { name: '图片加水印', href: '/zh/image-watermark', description: '批量文字/图片水印', icon: Stamp },
      { name: '尺寸适配', href: '/zh/social-resize', description: '一键适配平台规格', icon: Crop },
      { name: '拼豆图纸', href: '/zh/pindou', description: '照片转可打印图纸', icon: Palette },
      { name: '二维码生成', href: '/zh/qr-code', description: '自定义样式导出', icon: QrCode },
      { name: '二维码识别', href: '/zh/qr-decode', description: '上传或粘贴识别二维码', icon: ScanLine },
      { name: '印章生成', href: '/zh/stamp-maker', description: '弧形文字做旧导出', icon: StampIcon },
      { name: '照片盖章', href: '/zh/photo-stamp', description: '印章盖到照片上', icon: Stamp },
    ],
  },
  {
    label: '视频工具',
    tools: [
      { name: '视频截帧', href: '/zh/video-frame', description: '逐帧截取保存', icon: Film },
      { name: '在线提词器', href: '/zh/teleprompter', description: '全屏滚动与镜像提词', icon: ScrollText },
    ],
  },
  {
    label: '音频工具',
    tools: [
      { name: '去除音频静音', href: '/zh/remove-silence', description: '自动检测并剪掉长停顿', icon: AudioWaveform },
      { name: '音频剪切', href: '/zh/audio-trimmer', description: '波形选区剪切、静音与淡入淡出', icon: Scissors },
      { name: '音频合并', href: '/zh/audio-merge', description: '多段音频拼接与交叉淡化', icon: Layers },
      { name: '音频分割', href: '/zh/audio-split', description: '时间点/等分切段并导出 ZIP', icon: SplitSquareHorizontal },
      { name: '音频格式转换', href: '/zh/audio-convert', description: 'MP3 / WAV / OGG 本地互转', icon: RefreshCw },
    ],
  },
  {
    label: '文案工具',
    tools: [
      { name: 'Markdown转图片', href: '/zh/markdown-to-image', description: '排版一键出图', icon: FileText },
      { name: '字幕工具', href: '/zh/subtitle-tools', description: 'SRT/VTT 处理', icon: Subtitles },
      { name: '敏感词检测', href: '/zh/sensitive-words', description: '违禁词高亮', icon: ShieldAlert },
      { name: 'AI 水印检测', href: '/zh/ai-watermark-checker', description: '隐藏字符与窄空格', icon: ScanSearch },
      { name: '文本脱敏', href: '/zh/text-redactor', description: '姓名证件一键替换', icon: EyeOff },
    ],
  },
]

/** 判断某分组是否包含当前路由对应的工具 */
export const isGroupActive = (group: NavGroup, pathname: string) =>
  group.tools.some((tool) =>
    tool.href === '/' ? pathname === '/' : pathname.startsWith(tool.href),
  )
