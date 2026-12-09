import type { Locale } from '@/lib/i18n'
import type { BatchDropzoneCopy } from '@/components/image-tools/BatchImageDropzone'
import type { BatchListCopy } from '@/components/image-tools/BatchImageList'
import type { ToolSeoCopy } from '@/components/image-tools/ToolSeoSections'
import { getFormatLabel, type OutputMime } from '@/lib/image-tools'

export interface ImageConvertCopy {
  hero: {
    title: string
    badge: string
    intro: string
  }
  settings: {
    cardTitle: string
    targetFormatLabel: string
    qualityLabel: string
    qualityHint: string
    bgColorLabel: string
    bgColorHint: string
    bgWhite: string
    bgBlack: string
    bgCustom: string
  }
  dropzone: BatchDropzoneCopy
  list: BatchListCopy
  errors: {
    decodeFailed: string
    convertFailed: string
    zipFailed: string
  }
  zipFilename: string
  seo: ToolSeoCopy
}

const EN: ImageConvertCopy = {
  hero: {
    title: 'Image Format Converter',
    badge: 'Local Processing · No Uploads',
    intro:
      'Batch convert images between JPEG, PNG, and WebP locally in your browser. Fill transparent PNGs with a custom background when converting to JPEG, adjust quality, and export as single files or ZIP.',
  },
  settings: {
    cardTitle: 'Conversion Settings',
    targetFormatLabel: 'Target Format',
    qualityLabel: 'Output Quality',
    qualityHint: 'Applies to JPEG and WebP outputs. Higher values preserve more detail.',
    bgColorLabel: 'Transparent Background Fill (JPEG)',
    bgColorHint:
      'JPEG does not support transparency. Transparent pixels are filled with this color cleanly without dark fringes.',
    bgWhite: 'White',
    bgBlack: 'Black',
    bgCustom: 'Custom',
  },
  dropzone: {
    idleTitle: 'Click to choose images, or drag & drop here',
    idleHint: 'Supports JPG, PNG, WebP, GIF (first frame), and BMP · Up to 30 MB per file · Batch supported',
    pasteHint: 'You can also paste images from your clipboard (Ctrl+V / Cmd+V)',
    gifNote: 'GIF files are converted using their first frame (static image output).',
    errorInvalidType: (name) => `Unsupported file type: ${name}. Please use JPG, PNG, WebP, GIF, or BMP.`,
    errorTooLarge: (name) => `File too large: ${name} exceeds the 30 MB per-file limit.`,
  },
  list: {
    listTitle: (count) => `Converted Images (${count})`,
    totalSummary: (orig, out) => `Total size: ${orig} → ${out}`,
    downloadZip: (count) => `Download All ZIP (${count})`,
    zipping: 'Creating ZIP…',
    clearAll: 'Clear All',
    processing: 'Converting…',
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
    convertFailed: 'Conversion failed in your browser.',
    zipFailed: 'Failed to create ZIP archive. Please try downloading files individually.',
  },
  zipFilename: 'converted-images.zip',
  seo: {
    stepsTitle: 'How to Convert Image Formats Online',
    steps: [
      {
        title: 'Choose Target Format',
        description:
          'Select JPEG, PNG, or WebP. For JPEG, pick a background color (white, black, or custom) for transparent images.',
      },
      {
        title: 'Drop or Paste Images',
        description:
          'Upload one or dozens of images at once via click, drag-and-drop, or clipboard paste.',
      },
      {
        title: 'Download Instantly',
        description:
          'Conversion runs immediately in your browser. Save individual files or download the entire batch as a ZIP.',
      },
    ],
    featuresTitle: 'Why Use Our Browser Image Converter',
    features: [
      {
        title: 'Zero Server Uploads',
        description:
          'Every image stays on your machine and is converted using local Canvas rendering. Works even offline.',
      },
      {
        title: 'Clean Transparency Handling',
        description:
          'Converting transparent PNG or WebP files to JPEG automatically fills the canvas with your chosen color—no ugly black artifacts.',
      },
      {
        title: 'Batch Convert & ZIP',
        description:
          'Convert multiple photos in different input formats simultaneously and pack all outputs into one ZIP file.',
      },
      {
        title: 'Quality Control for JPEG & WebP',
        description:
          'Fine-tune lossy output quality on the fly and immediately see the resulting file size.',
      },
    ],
    faqsTitle: 'Frequently Asked Questions',
    faqs: [
      {
        question: 'What happens to transparent areas when converting PNG to JPEG?',
        answer:
          'Because JPEG does not support an alpha channel, transparent pixels are composited onto a solid background color before encoding. White (#ffffff) is selected by default, and you can switch to black or any custom color.',
      },
      {
        question: 'When should I choose WebP vs PNG vs JPEG?',
        answer:
          'Choose WebP for web publishing (small size + transparency support), PNG for lossless graphics and crisp screenshots with transparency, and JPEG for maximum compatibility with legacy apps and photo sharing.',
      },
      {
        question: 'Why is there no quality slider when PNG is selected?',
        answer:
          'PNG uses lossless compression, so browsers always encode PNG at full pixel fidelity regardless of a quality slider.',
      },
      {
        question: 'Are my photos uploaded or stored anywhere?',
        answer:
          'Never. All conversion happens locally inside your browser memory and is cleared as soon as you close or refresh the tab.',
      },
    ],
  },
}

const ZH: ImageConvertCopy = {
  hero: {
    title: '图片格式转换',
    badge: '本地处理 · 图片不上传',
    intro:
      '在浏览器本地批量将图片转换为 JPEG、PNG 或 WebP。透明底转 JPEG 支持自定义填充背景色，杜绝黑边错色，支持单张下载或一键打包 ZIP。',
  },
  settings: {
    cardTitle: '转换参数',
    targetFormatLabel: '目标格式',
    qualityLabel: '输出质量',
    qualityHint: '仅对 JPEG 和 WebP 生效，数值越高细节保留越多。',
    bgColorLabel: '透明底填充背景色（转 JPEG）',
    bgColorHint:
      'JPEG 不支持透明通道，透明区域将使用所选背景色干净填充，不会出现黑底或毛边。',
    bgWhite: '白色',
    bgBlack: '黑色',
    bgCustom: '自定义',
  },
  dropzone: {
    idleTitle: '点击选择图片，或直接拖拽到此处',
    idleHint: '支持 JPG、PNG、WebP、GIF（取首帧）、BMP · 单文件上限 30MB · 支持批量上传',
    pasteHint: '也支持直接按 Ctrl+V / Cmd+V 粘贴剪贴板图片',
    gifNote: '提示：GIF 动图将提取首帧进行静态格式转换。',
    errorInvalidType: (name) => `不支持的文件格式：${name}（仅支持 JPG/PNG/WebP/GIF/BMP）`,
    errorTooLarge: (name) => `文件超限：${name} 超过单文件 30MB 上限，已跳过。`,
  },
  list: {
    listTitle: (count) => `转换结果列表（${count}）`,
    totalSummary: (orig, out) => `总体积：${orig} → ${out}`,
    downloadZip: (count) => `打包下载全部（${count} 张 ZIP）`,
    zipping: '正在打包 ZIP…',
    clearAll: '清空列表',
    processing: '转换中…',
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
    convertFailed: '浏览器转换失败，请重试。',
    zipFailed: '打包 ZIP 失败，请尝试逐张下载。',
  },
  zipFilename: 'converted-images.zip',
  seo: {
    stepsTitle: '三步完成批量图片格式转换',
    steps: [
      {
        title: '选择目标格式',
        description: '在 JPEG、PNG、WebP 之间切换；转为 JPEG 时可选择白色、黑色或任意自定义背景色。',
      },
      {
        title: '批量添加图片',
        description: '点击上传、拖拽多张图片或按 Ctrl+V / Cmd+V 粘贴剪贴板截图。',
      },
      {
        title: '单张或 ZIP 导出',
        description: '本地实时完成转换，支持逐张下载或一键打包为 ZIP 文件保存。',
      },
    ],
    featuresTitle: '工具特色',
    features: [
      {
        title: '纯浏览器本地转换',
        description: '全程基于 Canvas 本地解码与重编码，图片不经过服务器，断网也能正常使用。',
      },
      {
        title: '透明底转 JPEG 无黑边',
        description: '支持预设白/黑及任意自定义填充色，先把画布铺底再绘制原图，透明区域平滑过渡无黑边。',
      },
      {
        title: '多图批量打包导出',
        description: '支持混合格式批量导入，一次转换全部导出为 ZIP 压缩包，自动避免重名覆盖。',
      },
      {
        title: '质量参数灵活可控',
        description: '输出 JPEG 与 WebP 时可实时拖动质量滑杆，即时查看转换后的文件体积。',
      },
    ],
    faqsTitle: '常见问题',
    faqs: [
      {
        question: '带透明背景的 PNG 转成 JPEG 为什么不会变黑？',
        answer: 'JPEG 格式本身不支持透明通道。本工具在绘制原图前会先用你指定的背景色（默认纯白 #ffffff，也可选纯黑或自定义色）铺满画布，因此透明区域会被干净替换，不会出现黑底或锯齿黑边。',
      },
      {
        question: 'JPEG、PNG、WebP 三种格式怎么选？',
        answer: '网页配图优先选 WebP（体积小且支持透明）；需要无损清晰度或保留透明底选 PNG；需要最大兼容性（如老系统、文档插图、打印）选 JPEG。',
      },
      {
        question: '为什么选择 PNG 时没有质量滑杆？',
        answer: 'PNG 是无损格式，导出时固定按无损方式编码，不需要有损质量参数。',
      },
      {
        question: '图片会上传到云端吗？',
        answer: '完全不会。所有处理都在你的浏览器本地内存中完成，刷新或关闭页面后即释放，隐私安全有保障。',
      },
    ],
  },
}

export function getImageConvertCopy(locale: Locale): ImageConvertCopy {
  return locale === 'zh' ? ZH : EN
}
