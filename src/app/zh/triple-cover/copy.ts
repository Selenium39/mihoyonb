/**
 * 三联封面制作工具的中英文文案（/triple-cover 与 /zh/triple-cover 共用）。
 *
 * 约定：
 * - 英文优先（默认根路径 /triple-cover），面向 TikTok / Instagram / Shorts / Reels 等创作者；
 * - 中文路径 /zh/triple-cover 面向抖音 / 小红书 / B站 / 视频号等三联封面场景；
 * - 所有界面文案统一从这里按 locale 读取，JSX 中不散落硬编码文案。
 */

import type { Locale } from '@/lib/i18n'
import type { TripleCoverPresetId } from '@/lib/triple-cover'

export interface TripleCoverCopy {
  hero: {
    title: string
    badge: string
    intro: string
  }
  settings: {
    cardTitle: string
    presetLabel: string
    presets: Record<
      TripleCoverPresetId,
      {
        label: string
        hint: string
      }
    >
    zoomLabel: string
    zoomHint: string
    resetView: string
    frameSizeLabel: (totalW: number, totalH: number, panelWidths: number[]) => string
    export: {
      formatLabel: string
      qualityLabel: string
      formatAutoHint: string
      zipBusy: string
      zipIdle: string
      filenameHint: (base: string) => string
    }
  }
  upload: {
    idle: string
    decoding: string
    supported: string
    reselectHint: string
    originalSize: (width: number, height: number, sizeLabel: string) => string
    reselect: string
    clear: string
  }
  canvas: {
    cardTitle: string
    dragHint: string
    panelBadge: (index: number) => string
    ariaLabel: string
  }
  preview: {
    cardTitle: string
    subtitle: string
    panelLabel: (index: number) => string
    downloadButton: (index: number) => string
  }
  crossLink: {
    title: string
    description: string
    cta: string
  }
  steps: {
    sectionTitle: string
    items: ReadonlyArray<{ title: string; description: string }>
  }
  features: {
    sectionTitle: string
    items: ReadonlyArray<{ title: string; description: string }>
  }
  faqs: {
    sectionTitle: string
    items: ReadonlyArray<{ question: string; answer: string }>
  }
  errors: {
    invalidType: string
    decodeFailed: string
    exportFailed: string
    zipFailed: string
    libErrors: Readonly<Record<string, string>>
  }
  fileNames: {
    zip: (base: string) => string
  }
}

const EN: TripleCoverCopy = {
  hero: {
    title: 'Triple Cover Maker',
    badge: 'Runs in your browser · Images never uploaded',
    intro:
      'Turn one wide image into three seamless vertical covers for your profile grid. Frame your photo with live 3-column guides, pan and zoom to perfection, and export pixel-exact panels individually or as a ZIP.',
  },
  settings: {
    cardTitle: 'Cover settings',
    presetLabel: 'Canvas aspect ratio',
    presets: {
      '16:9': {
        label: '16:9',
        hint: 'Widescreen banner (3 tall video covers)',
      },
      '4:3': {
        label: '4:3',
        hint: 'Classic horizontal cover triptych',
      },
      '3:4': {
        label: '3:4',
        hint: 'Portrait poster split into 3 strips',
      },
    },
    zoomLabel: 'Zoom',
    zoomHint: 'Drag image to pan · Scroll or pinch to zoom',
    resetView: 'Reset framing',
    frameSizeLabel: (totalW, totalH, panelWidths) =>
      `Output ${totalW} × ${totalH} px · Panels: ${panelWidths.join(' + ')} px wide`,
    export: {
      formatLabel: 'Export format',
      qualityLabel: 'JPEG quality',
      formatAutoHint: 'Defaults to your input format (PNG or JPEG).',
      zipBusy: 'Zipping…',
      zipIdle: 'Download all 3 covers (ZIP)',
      filenameHint: (base) =>
        `Files: ${base ? `${base}_01, ${base}_02, ${base}_03` : 'cover_01, cover_02, cover_03'}`,
    },
  },
  upload: {
    idle: 'Click to choose an image, or drag and drop it here',
    decoding: 'Decoding image…',
    supported: 'Supports PNG, JPG, WebP and other common formats',
    reselectHint: 'Click to choose another image',
    originalSize: (width, height, sizeLabel) =>
      `Original ${width} × ${height} px${sizeLabel ? ` · ${sizeLabel}` : ''}`,
    reselect: 'Choose another',
    clear: 'Clear',
  },
  canvas: {
    cardTitle: 'Framing canvas',
    dragHint: 'Drag to reposition · Wheel / pinch to zoom',
    panelBadge: (index) => `Cover ${index}`,
    ariaLabel: 'Interactive triple cover framing canvas with 3-column vertical guides',
  },
  preview: {
    cardTitle: 'Live 3-panel preview',
    subtitle: 'Matches exported framing pixel for pixel',
    panelLabel: (index) => `Panel ${index}`,
    downloadButton: (index) => `Download #${index}`,
  },
  crossLink: {
    title: 'Need a 3×3 grid or long screenshot splitter?',
    description:
      'Switch to our general Image Splitter for custom rows × columns (up to 10×10), 9-grid posts, or splitting long screenshots by fixed height.',
    cta: 'Open Image Splitter',
  },
  steps: {
    sectionTitle: 'How to make a triple cover in 3 steps',
    items: [
      {
        title: '1. Upload your banner image',
        description:
          'Drop in a wide photo, key visual, or 1920×1080 artwork. Everything stays local in your browser with zero server uploads.',
      },
      {
        title: '2. Pick a ratio & adjust framing',
        description:
          'Choose 16:9, 4:3, or 3:4 to reshape the 3-column crop frame. Drag to pan and scroll or pinch to zoom until every panel looks balanced.',
      },
      {
        title: '3. Export 3 covers or one ZIP',
        description:
          'Download panels #1, #2, and #3 individually or grab them all in one numbered ZIP archive, ready to publish in order.',
      },
    ],
  },
  features: {
    sectionTitle: 'Why use Triple Cover Maker',
    items: [
      {
        title: 'Live 3-column guides',
        description:
          'See exact vertical split lines directly over your image plus real-time previews of all three covers side by side.',
      },
      {
        title: 'Smooth pan & zoom framing',
        description:
          'Reposition and zoom with mouse drag, scroll wheel, touch pinch, or slider controls—what you see on canvas is exactly what exports.',
      },
      {
        title: 'Pixel-exact seamless split',
        description:
          'Widths are divided into exact integers summing to the full frame width with zero overlap and zero dropped pixel columns.',
      },
      {
        title: '100% browser-local & free',
        description:
          'All cropping and ZIP packaging run locally on your device via Canvas API. No sign-up, no watermarks, and full privacy.',
      },
    ],
  },
  faqs: {
    sectionTitle: 'Frequently asked questions',
    items: [
      {
        question: 'Which social platforms work best with triple covers?',
        answer:
          'Triple covers are designed for 3-column profile grids on short-video and visual platforms—including TikTok, Douyin, Instagram Reels/Profile, Xiaohongshu (RED), Bilibili, and WeChat Channels. Publish the three exported covers in sequence so they line up into one continuous banner across your profile.',
      },
      {
        question: 'In what order should I post the 3 exported covers?',
        answer:
          'Most 3-column profile grids display your newest post at the top-left. If your platform places new posts on the left (like Instagram, TikTok, or Douyin), upload cover #3 first, then #2, and finally #1 so they read left-to-right as 1-2-3 on your profile.',
      },
      {
        question: 'Will a 1920×1080 image lose quality or pixels when split?',
        answer:
          'No. With the 16:9 preset at 100% zoom, a 1920×1080 image exports as three exact 640×1080 panels. When stitched back horizontally, every pixel matches the original image with zero resampling blur or missing columns.',
      },
      {
        question: 'What happens when the width is not divisible by 3 (e.g. 1000px)?',
        answer:
          'We allocate integer pixel widths using cumulative rounding so the three widths always sum to the exact total width—for example, 1000px splits into 333 + 334 + 333 px (the extra 1px goes to the middle panel) with zero overlap and zero dropped columns.',
      },
      {
        question: 'Which export formats are supported, and are my images uploaded?',
        answer:
          'Export supports PNG (lossless) and JPEG (with adjustable quality), automatically matching your uploaded image format by default. All processing happens locally in your browser—your images are never uploaded to any server.',
      },
    ],
  },
  errors: {
    invalidType: 'Please choose an image file (PNG, JPG, WebP, etc.)',
    decodeFailed: 'Could not load this image — please try another file',
    exportFailed: 'Export failed — please try again',
    zipFailed: 'ZIP export failed — please try again',
    libErrors: {
      '图片加载失败，请检查文件格式': 'Could not load this image — please check the file format',
      '图片导出失败，请重试': 'Image export failed — please try again',
      '无法创建画布上下文，请更换浏览器重试':
        'Could not create a canvas context — please try another browser',
    },
  },
  fileNames: {
    zip: (base) => `${base}-triple-cover.zip`,
  },
}

const ZH: TripleCoverCopy = {
  hero: {
    title: '三联封面制作',
    badge: '本地处理 · 图片不上传',
    intro:
      '一张宽图精准均分三格，轻松制作短视频与图文主页三联封面。画布实时叠加三等分引导线，支持拖动平移与缩放取景，单张下载或一键打包 ZIP。',
  },
  settings: {
    cardTitle: '封面设置',
    presetLabel: '画幅比例预设',
    presets: {
      '16:9': {
        label: '16:9',
        hint: '横屏宽图三联（如 1920×1080 → 三格 640×1080）',
      },
      '4:3': {
        label: '4:3',
        hint: '经典横图三联封面比例',
      },
      '3:4': {
        label: '3:4',
        hint: '竖版海报三等分长条封面',
      },
    },
    zoomLabel: '缩放倍率',
    zoomHint: '拖动图片平移 · 滚轮或双指缩放取景',
    resetView: '重置取景',
    frameSizeLabel: (totalW, totalH, panelWidths) =>
      `输出总尺寸 ${totalW} × ${totalH} px · 三格宽 ${panelWidths.join(' + ')} px`,
    export: {
      formatLabel: '导出格式',
      qualityLabel: 'JPEG 质量',
      formatAutoHint: '默认跟随原图格式（PNG / JPEG 可手动切换）。',
      zipBusy: '打包中…',
      zipIdle: '打包下载全部 3 张（ZIP）',
      filenameHint: (base) =>
        `文件命名：${base ? `${base}_01、${base}_02、${base}_03` : '原文件名_01、_02、_03'}`,
    },
  },
  upload: {
    idle: '点击选择或拖拽图片到此处',
    decoding: '图片解码中…',
    supported: '支持 PNG、JPG、WebP 等常见图片格式',
    reselectHint: '点击重新选择图片',
    originalSize: (width, height, sizeLabel) =>
      `原图 ${width} × ${height} 像素${sizeLabel ? ` · ${sizeLabel}` : ''}`,
    reselect: '重新选择',
    clear: '清除',
  },
  canvas: {
    cardTitle: '取景画布',
    dragHint: '拖拽平移 · 滚轮 / 双指缩放',
    panelBadge: (index) => `第 ${index} 格`,
    ariaLabel: '带三等分竖线引导的三联封面交互取景画布',
  },
  preview: {
    cardTitle: '三格成图实时预览',
    subtitle: '与实际导出取景逐像素一致',
    panelLabel: (index) => `封面 ${index}`,
    downloadButton: (index) => `下载第 ${index} 张`,
  },
  crossLink: {
    title: '需要九宫格或长图自由分段切割？',
    description:
      '如果不想限制三列，可以前往「长图切割」工具，支持 1×1 至 10×10 任意网格、朋友圈九宫格以及按高度分段切图。',
    cta: '前往长图切割',
  },
  steps: {
    sectionTitle: '三步制作三联封面',
    items: [
      {
        title: '1. 上传一张宽图或海报',
        description:
          '点击或拖拽上传横屏海报、剧照或 1920×1080 封面图，全程在浏览器本地解码处理，图片不上传服务器。',
      },
      {
        title: '2. 选择比例并平移缩放取景',
        description:
          '在 16:9、4:3、3:4 预设间切换裁切框，拖动画面并配合滚轮或双指缩放，实时观察三等分竖线和三格成图效果。',
      },
      {
        title: '3. 单张导出或一键打包 ZIP',
        description:
          '确认构图后，可分别下载第 1/2/3 张封面，或一键打包成带序号命名的 ZIP 压缩包，按顺序发布即可拼接成三联横幅。',
      },
    ],
  },
  features: {
    sectionTitle: '核心特性',
    items: [
      {
        title: '三等分引导与实时预览',
        description:
          '画布叠加清晰的三等分竖线，下方同步展示三张独立封面的最终构图，人物与文字是否被切线压到一目了然。',
      },
      {
        title: '自由平移缩放，所见即所得',
        description:
          '支持桌面端鼠标拖拽与滚轮缩放、手机端单指拖动与双指缩放，导出结果与画布取景完全一致。',
      },
      {
        title: '像素级无缝切分',
        description:
          '按整数像素分配三格宽度，总宽严格等于输出画幅宽度，无重叠、无丢列，拼回原图严丝合缝。',
      },
      {
        title: '纯本地处理，隐私安全免费',
        description:
          '所有切图与 ZIP 打包均由本地 Canvas API 完成，不上传图片、无水印、手机电脑打开即用。',
      },
    ],
  },
  faqs: {
    sectionTitle: '常见问题',
    items: [
      {
        question: '三联封面适用于哪些平台和场景？',
        answer:
          '适合所有主页采用三列网格展示的短视频与图文平台，包括抖音、小红书、快手、微信视频号、B站专栏/动态，以及 Instagram / TikTok 主页。把一张横图切成三张连续封面依次发布后，访客点进主页即可看到一整幅贯通三列的视觉横幅，常用于系列合集、活动官宣、作品置顶和主页装修。',
      },
      {
        question: '导出的 1、2、3 三张封面应该按什么顺序发布？',
        answer:
          '抖音、小红书、Instagram 等平台的主页通常按发布时间从左到右、新内容排在最左侧展示。因此建议先发第 3 张（_03），再发第 2 张（_02），最后发第 1 张（_01），主页上就会从左到右完整拼成 1-2-3 的顺序。',
      },
      {
        question: '1920×1080 原图导出会压缩画质或变形吗？',
        answer:
          '不会。选择 16:9 预设并保持 100% 缩放时，1920×1080 原图会精确导出三张 640×1080 封面，无缩放重采样；导出 PNG 为无损格式，逐像素拼回与原图完全一致。',
      },
      {
        question: '图片宽度不能被 3 整除（例如 1000px）怎么切分？',
        answer:
          '本工具按像素边界累积取整分配宽度，确保三格宽度之和严格等于总宽且无缝衔接：余数为 1 时多出的 1px 分配给中间格（如 1000px → 333 / 334 / 333），余数为 2 时分配给左右两格（如 1001px → 334 / 333 / 334），绝不丢列也不重叠。',
      },
      {
        question: '支持哪些导出格式？图片会上传服务器吗？',
        answer:
          '支持 PNG 和 JPEG 两种导出格式，上传后会自动跟随原图格式（JPEG 遵循 JPEG、其余默认 PNG），也可以手动切换并调节 JPEG 质量。所有处理均在浏览器本地完成，图片绝不上传服务器。',
      },
    ],
  },
  errors: {
    invalidType: '请选择图片文件（PNG、JPG、WebP 等）',
    decodeFailed: '图片加载失败，请更换图片重试',
    exportFailed: '导出失败，请重试',
    zipFailed: '打包导出失败，请重试',
    libErrors: {},
  },
  fileNames: {
    zip: (base) => `${base}_三联封面.zip`,
  },
}

export const TRIPLE_COVER_COPY: Record<Locale, TripleCoverCopy> = {
  zh: ZH,
  en: EN,
}

export function getTripleCoverCopy(locale: Locale): TripleCoverCopy {
  return TRIPLE_COVER_COPY[locale] ?? EN
}
