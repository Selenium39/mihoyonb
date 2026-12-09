import type { Locale } from '@/lib/i18n'
import type { BatchDropzoneCopy } from '@/components/image-tools/BatchImageDropzone'
import type { BatchListCopy } from '@/components/image-tools/BatchImageList'
import type { ToolSeoCopy } from '@/components/image-tools/ToolSeoSections'
import { getFormatLabel, type OutputMime } from '@/lib/image-tools'

export interface ImageCompressCopy {
  hero: {
    title: string
    badge: string
    intro: string
  }
  settings: {
    cardTitle: string
    qualityLabel: string
    qualityHint: string
    maxWidthLabel: string
    maxHeightLabel: string
    maxPlaceholder: string
    resizeHint: string
    formatLabel: string
    formatOriginal: string
    formatWebp: string
    formatJpeg: string
    pngTip: string
  }
  dropzone: BatchDropzoneCopy
  list: BatchListCopy
  errors: {
    decodeFailed: string
    compressFailed: string
    zipFailed: string
  }
  zipFilename: string
  seo: ToolSeoCopy
}

const EN: ImageCompressCopy = {
  hero: {
    title: 'Image Compressor',
    badge: 'Local Processing · No Uploads',
    intro:
      'Compress JPG, PNG, WebP, GIF, and BMP images in bulk right in your browser. Adjust quality, set optional max dimensions, and download individually or as a ZIP.',
  },
  settings: {
    cardTitle: 'Compression Settings',
    qualityLabel: 'Quality',
    qualityHint: 'Default 80% gives a strong balance between file size and visual clarity.',
    maxWidthLabel: 'Max Width (px)',
    maxHeightLabel: 'Max Height (px)',
    maxPlaceholder: 'No limit',
    resizeHint: 'Optional. Images larger than the limit are scaled down proportionally without upscaling.',
    formatLabel: 'Output Format',
    formatOriginal: 'Keep Original',
    formatWebp: 'WebP (Smallest)',
    formatJpeg: 'JPEG',
    pngTip:
      'Tip: Lossless PNG ignores the quality slider. Switch output to WebP or JPEG for much smaller PNG files.',
  },
  dropzone: {
    idleTitle: 'Click to choose images, or drag & drop here',
    idleHint: 'Supports JPG, PNG, WebP, GIF (first frame), and BMP · Up to 30 MB per file · Batch supported',
    pasteHint: 'You can also paste images from your clipboard (Ctrl+V / Cmd+V)',
    gifNote: 'GIF files are compressed using their first frame (static image output).',
    errorInvalidType: (name) => `Unsupported file type: ${name}. Please use JPG, PNG, WebP, GIF, or BMP.`,
    errorTooLarge: (name) => `File too large: ${name} exceeds the 30 MB per-file limit.`,
  },
  list: {
    listTitle: (count) => `Compressed Images (${count})`,
    totalSummary: (orig, out, savings) =>
      savings ? `Total: ${orig} → ${out} (${savings})` : `Total: ${orig} → ${out}`,
    downloadZip: (count) => `Download All ZIP (${count})`,
    zipping: 'Creating ZIP…',
    clearAll: 'Clear All',
    processing: 'Compressing…',
    downloadSingle: 'Download',
    removeItem: 'Remove image',
    gifBadge: 'GIF 1st frame',
    savedLabel: (pct) => `-${pct}%`,
    largerLabel: (pct) => `+${pct}%`,
    unchangedLabel: '0%',
    outputFormatBadge: (mime: OutputMime) => getFormatLabel(mime),
  },
  errors: {
    decodeFailed: 'Could not decode this image. The file may be corrupted.',
    compressFailed: 'Compression failed in your browser.',
    zipFailed: 'Failed to create ZIP archive. Please try downloading files individually.',
  },
  zipFilename: 'compressed-images.zip',
  seo: {
    stepsTitle: 'How to Compress Images Online',
    steps: [
      {
        title: 'Add Your Images',
        description:
          'Click the upload area, drag and drop multiple photos, or press Ctrl+V / Cmd+V to paste screenshots directly.',
      },
      {
        title: 'Tune Quality & Max Size',
        description:
          'Use the quality slider (default 80%), optionally cap max width or height, and pick Keep Original, WebP, or JPEG.',
      },
      {
        title: 'Compare & Download',
        description:
          'Review before/after sizes and savings percentages for each image, then download single files or all at once in a ZIP.',
      },
    ],
    featuresTitle: 'Why Use Our Browser Image Compressor',
    features: [
      {
        title: '100% Local & Private',
        description:
          'All encoding runs in your browser via HTML5 Canvas. Your images never leave your device or touch any server.',
      },
      {
        title: 'Batch & ZIP Export',
        description:
          'Compress dozens of mixed-format images in one go and grab them all in a single ZIP archive.',
      },
      {
        title: 'Smart Proportional Resize',
        description:
          'Optionally cap max width or height to shrink oversized photos while preserving the exact aspect ratio.',
      },
      {
        title: 'WebP & JPEG Optimization',
        description:
          'Convert heavy PNGs or JPEGs into modern WebP on the fly for dramatic file size savings.',
      },
    ],
    faqsTitle: 'Frequently Asked Questions',
    faqs: [
      {
        question: 'Are my images uploaded to a server?',
        answer:
          'No. Every step happens locally inside your browser using the Canvas API. You can even disconnect from the internet after loading the page and it will keep working.',
      },
      {
        question: 'Why did my PNG file not shrink much with "Keep Original"?',
        answer:
          'PNG is a lossless format, so browsers ignore the quality slider when encoding PNG. To compress PNG images significantly, set Output Format to WebP (preserves transparency) or JPEG, or set a Max Width / Max Height.',
      },
      {
        question: 'What happens when I upload an animated GIF?',
        answer:
          'Browsers cannot natively re-encode animated GIFs via Canvas, so this tool extracts and compresses the first frame as a static image (PNG, WebP, or JPEG).',
      },
      {
        question: 'What is the file size limit?',
        answer:
          'Each image can be up to 30 MB. Larger files are rejected with an error message to keep your browser tab responsive and prevent memory crashes.',
      },
    ],
  },
}

const ZH: ImageCompressCopy = {
  hero: {
    title: '图片压缩',
    badge: '本地处理 · 图片不上传',
    intro:
      '在浏览器本地批量压缩 JPG、PNG、WebP、GIF 和 BMP 图片。自由调节压缩质量与最大宽高，实时对比压缩前后体积与节省比例，支持单张下载或一键打包 ZIP。',
  },
  settings: {
    cardTitle: '压缩参数',
    qualityLabel: '压缩质量',
    qualityHint: '默认 80%，在画质清晰度与体积缩减之间取得良好平衡。',
    maxWidthLabel: '最大宽度（px）',
    maxHeightLabel: '最大高度（px）',
    maxPlaceholder: '不限制',
    resizeHint: '选填。超过限制的图片会等比缩小，不会放大原本较小的图片。',
    formatLabel: '输出格式',
    formatOriginal: '保持原格式',
    formatWebp: 'WebP（体积最小）',
    formatJpeg: 'JPEG',
    pngTip:
      '提示：PNG 为无损格式，浏览器编码时会忽略质量滑杆；如需大幅压缩 PNG 体积，建议输出格式切换为 WebP 或 JPEG。',
  },
  dropzone: {
    idleTitle: '点击选择图片，或直接拖拽到此处',
    idleHint: '支持 JPG、PNG、WebP、GIF（取首帧）、BMP · 单文件上限 30MB · 支持批量上传',
    pasteHint: '也支持直接按 Ctrl+V / Cmd+V 粘贴剪贴板图片',
    gifNote: '提示：GIF 动图将提取首帧进行静态压缩输出。',
    errorInvalidType: (name) => `不支持的文件格式：${name}（仅支持 JPG/PNG/WebP/GIF/BMP）`,
    errorTooLarge: (name) => `文件超限：${name} 超过单文件 30MB 上限，已跳过。`,
  },
  list: {
    listTitle: (count) => `压缩结果列表（${count}）`,
    totalSummary: (orig, out, savings) =>
      savings ? `总计：${orig} → ${out}（${savings}）` : `总计：${orig} → ${out}`,
    downloadZip: (count) => `打包下载全部（${count} 张 ZIP）`,
    zipping: '正在打包 ZIP…',
    clearAll: '清空列表',
    processing: '压缩中…',
    downloadSingle: '下载',
    removeItem: '移除图片',
    gifBadge: 'GIF 首帧',
    savedLabel: (pct) => `节省 ${pct}%`,
    largerLabel: (pct) => `增大 ${pct}%`,
    unchangedLabel: '无变化',
    outputFormatBadge: (mime: OutputMime) => getFormatLabel(mime),
  },
  errors: {
    decodeFailed: '图片解码失败，文件可能已损坏。',
    compressFailed: '浏览器压缩失败，请重试。',
    zipFailed: '打包 ZIP 失败，请尝试逐张下载。',
  },
  zipFilename: 'compressed-images.zip',
  seo: {
    stepsTitle: '三步完成在线图片压缩',
    steps: [
      {
        title: '添加图片',
        description: '点击上传区选择多张图片，或直接拖入文件夹中的图片，也可使用 Ctrl+V / Cmd+V 粘贴截图。',
      },
      {
        title: '调节质量与尺寸',
        description: '拖动质量滑杆（默认 0.8），按需填写最大宽度或高度，并选择保持原格式、WebP 或 JPEG。',
      },
      {
        title: '对比体积并下载',
        description: '实时查看每张图的原体积、压缩后体积和节省百分比，支持单张下载或一键打包 ZIP。',
      },
    ],
    featuresTitle: '工具特色',
    features: [
      {
        title: '纯浏览器本地处理',
        description: '基于 HTML5 Canvas 在本地完成压缩，图片不上传任何服务器，断网环境下依然可用。',
      },
      {
        title: '多图批量打包 ZIP',
        description: '一次拖入多张不同格式的图片同时压缩，完成后一键打包成 ZIP 下载。',
      },
      {
        title: '等比缩放限宽高',
        description: '支持单独或同时设置最大宽度和最大高度，自动保持原图比例不拉伸变形。',
      },
      {
        title: '支持转 WebP 极限瘦身',
        description: '可将体积较大的 PNG/JPG 一键输出为现代 WebP 格式，在保留透明度的同时显著减小体积。',
      },
    ],
    faqsTitle: '常见问题',
    faqs: [
      {
        question: '压缩图片会上传到服务器吗？',
        answer: '不会。所有解码、缩放和重编码均在你的浏览器本地完成，不会向服务器发送任何图片数据，保护个人与工作素材隐私。',
      },
      {
        question: '为什么 PNG 选择“保持原格式”时体积变化不大？',
        answer: 'PNG 是无损格式，浏览器原生导出 PNG 时不使用有损质量参数。如果希望大幅减小 PNG 文件大小，推荐将输出格式切换为 WebP（保留透明通道）或 JPEG，或设置最大宽/高。',
      },
      {
        question: '上传 GIF 动图会怎样处理？',
        answer: '浏览器 Canvas 无法直接重编码动态 GIF，因此工具会自动提取 GIF 的第一帧作为静态图进行压缩输出。',
      },
      {
        question: '单张图片大小有限制吗？',
        answer: '单文件上限为 30MB。超过限制的文件会给出明确错误提示并跳过，避免浏览器内存溢出导致页面卡顿。',
      },
    ],
  },
}

export function getImageCompressCopy(locale: Locale): ImageCompressCopy {
  return locale === 'zh' ? ZH : EN
}
