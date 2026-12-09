import type { Locale } from '@/lib/i18n'
import type { ToolSeoCopy } from '@/components/image-tools/ToolSeoSections'

export interface ImageCropCopy {
  hero: {
    title: string
    badge: string
    intro: string
  }
  upload: {
    idleTitle: string
    idleHint: string
    pasteHint: string
    reselect: string
    clear: string
    errorInvalidType: string
    errorTooLarge: string
    errorDecode: string
  }
  settings: {
    cardTitle: string
    ratioLabel: string
    freeLabel: string
    transformLabel: string
    rotateLeft: string
    rotateRight: string
    flipH: string
    resetCrop: string
    exportLabel: string
    formatLabel: string
    qualityLabel: string
    downloadBtn: string
    exporting: string
    exportError: string
  }
  canvas: {
    outputSizeLabel: string
    originalSizeLabel: string
    dragHint: string
  }
  seo: ToolSeoCopy
}

const EN: ImageCropCopy = {
  hero: {
    title: 'Image Cropper',
    badge: 'Local Processing · No Uploads',
    intro:
      'Crop, rotate, and flip images right in your browser with freeform or pixel-exact aspect ratio presets (1:1, 4:3, 3:2, 16:9, 9:16, 3:4). Full touch support, live pixel dimensions, and JPEG/PNG/WebP export.',
  },
  upload: {
    idleTitle: 'Click to select an image, or drag & drop here',
    idleHint: 'Supports JPG, PNG, WebP, GIF (first frame), and BMP · Up to 30 MB',
    pasteHint: 'You can also paste an image from your clipboard (Ctrl+V / Cmd+V)',
    reselect: 'Change Image',
    clear: 'Clear',
    errorInvalidType: 'Unsupported file type. Please choose a JPG, PNG, WebP, GIF, or BMP image.',
    errorTooLarge: 'File exceeds the 30 MB limit. Please choose a smaller image.',
    errorDecode: 'Could not decode this image. The file may be corrupted.',
  },
  settings: {
    cardTitle: 'Crop & Transform',
    ratioLabel: 'Aspect Ratio',
    freeLabel: 'Free',
    transformLabel: 'Rotate & Flip',
    rotateLeft: 'Rotate -90°',
    rotateRight: 'Rotate +90°',
    flipH: 'Flip Horizontal',
    resetCrop: 'Reset Crop',
    exportLabel: 'Export',
    formatLabel: 'Output Format',
    qualityLabel: 'Quality',
    downloadBtn: 'Download Cropped Image',
    exporting: 'Exporting…',
    exportError: 'Failed to export cropped image. Please try again.',
  },
  canvas: {
    outputSizeLabel: 'Output Size',
    originalSizeLabel: 'Original',
    dragHint: 'Drag corners or edges to resize · Drag inside the box to reposition',
  },
  seo: {
    stepsTitle: 'How to Crop an Image Online',
    steps: [
      {
        title: 'Load Your Image',
        description:
          'Click to browse, drag and drop an image file, or paste directly from your clipboard.',
      },
      {
        title: 'Pick Ratio & Adjust Frame',
        description:
          'Choose Free crop or an exact preset (1:1, 4:3, 3:2, 16:9, 9:16, 3:4), drag handles to resize, or rotate/flip as needed.',
      },
      {
        title: 'Export Locally',
        description:
          'Check the live output pixel dimensions, select PNG, JPEG, or WebP, and download instantly without uploading.',
      },
    ],
    featuresTitle: 'Why Use Our Browser Image Cropper',
    features: [
      {
        title: 'Pixel-Exact Aspect Presets',
        description:
          'Preset ratios snap to exact integer multiples so your exported 16:9, 1:1, or 4:3 image has zero pixel rounding error.',
      },
      {
        title: 'Touch & Desktop Ready',
        description:
          'Lightweight hand-written Canvas cropper with Pointer Events supports smooth dragging on phones, tablets, and desktops.',
      },
      {
        title: '90° Rotate & Horizontal Flip',
        description:
          'Fix sideways photos or mirror selfies before cropping, with the crop frame updating cleanly to match.',
      },
      {
        title: '100% Private Local Export',
        description:
          'All rendering and cropping happen inside your browser via Canvas. No image ever leaves your device.',
      },
    ],
    faqsTitle: 'Frequently Asked Questions',
    faqs: [
      {
        question: 'Are the exported dimensions exact for aspect ratio presets?',
        answer:
          'Yes. When a preset such as 16:9, 4:3, 3:2, 1:1, 9:16, or 3:4 is active, the crop width and height snap to exact integer multiples of the ratio so the exported image matches the displayed pixel dimensions with zero rounding error.',
      },
      {
        question: 'Does the cropper work on mobile touchscreens?',
        answer:
          'Yes. The interactive crop box and resize handles use the Pointer Events API with touch-action disabled inside the canvas area, so you can smoothly drag and resize on iOS and Android without accidentally scrolling the page.',
      },
      {
        question: 'Which output format should I pick?',
        answer:
          'Choose PNG for lossless quality and transparent backgrounds, WebP for smaller web-ready files, or JPEG for wide compatibility with photos (transparent areas are filled with white).',
      },
      {
        question: 'Is my photo uploaded to any server?',
        answer:
          'No. Cropping, rotating, flipping, and encoding all run 100% locally in your browser.',
      },
    ],
  },
}

const ZH: ImageCropCopy = {
  hero: {
    title: '图片裁剪',
    badge: '本地处理 · 图片不上传',
    intro:
      '纯浏览器本地在线裁剪图片，支持自由裁剪与 1:1、4:3、3:2、16:9、9:16、3:4 精确比例预设，附带 90° 旋转、水平翻转、触屏拖拽与实时像素尺寸显示，导出 JPEG/PNG/WebP。',
  },
  upload: {
    idleTitle: '点击选择图片，或直接拖拽到此处',
    idleHint: '支持 JPG、PNG、WebP、GIF（取首帧）、BMP · 单文件上限 30MB',
    pasteHint: '也支持直接按 Ctrl+V / Cmd+V 粘贴剪贴板图片',
    reselect: '更换图片',
    clear: '清除',
    errorInvalidType: '不支持的文件格式，请选择 JPG、PNG、WebP、GIF 或 BMP 图片。',
    errorTooLarge: '文件超过单张 30MB 上限，请选择更小的图片。',
    errorDecode: '图片解码失败，文件可能已损坏。',
  },
  settings: {
    cardTitle: '裁剪与变换',
    ratioLabel: '裁剪比例',
    freeLabel: '自由',
    transformLabel: '旋转与翻转',
    rotateLeft: '左旋 90°',
    rotateRight: '右旋 90°',
    flipH: '水平翻转',
    resetCrop: '重置选区',
    exportLabel: '导出设置',
    formatLabel: '导出格式',
    qualityLabel: '导出质量',
    downloadBtn: '下载裁剪后的图片',
    exporting: '正在导出…',
    exportError: '导出失败，请重试。',
  },
  canvas: {
    outputSizeLabel: '输出尺寸',
    originalSizeLabel: '原图尺寸',
    dragHint: '拖拽四角或四边手柄缩放选区 · 拖拽框内移动裁剪位置',
  },
  seo: {
    stepsTitle: '三步完成在线图片裁剪',
    steps: [
      {
        title: '载入图片',
        description: '点击上传区选择图片、拖拽图片文件进入，或按 Ctrl+V / Cmd+V 直接粘贴截图。',
      },
      {
        title: '选择比例并调整选区',
        description: '支持自由裁剪或 1:1、4:3、3:2、16:9、9:16、3:4 预设比例，拖动裁剪框与手柄，按需旋转或水平翻转。',
      },
      {
        title: '本地无损导出',
        description: '实时确认输出像素尺寸，选择 PNG、JPEG 或 WebP 格式即可一键保存到本地。',
      },
    ],
    featuresTitle: '工具特色',
    features: [
      {
        title: '预设比例 0 像素误差',
        description: '所有预设比例均对齐到严格整数像素倍，确保导出尺寸与比例精确一致、不出现 1px 误差。',
      },
      {
        title: '电脑与手机触屏顺滑拖拽',
        description: '轻量手写 Canvas 裁剪交互，基于 Pointer Events 与触控防误滑处理，手机端拖动手柄同样跟手。',
      },
      {
        title: '90° 旋转与水平翻转',
        description: '内置左旋、右旋与镜像翻转功能，裁剪前轻松矫正横竖图与自拍镜像。',
      },
      {
        title: '100% 浏览器本地完成',
        description: '所有像素裁剪与编码均在本地完成，不发起任何图片上传请求，断网也可用。',
      },
    ],
    faqsTitle: '常见问题',
    faqs: [
      {
        question: '选择预设比例（如 16:9 或 1:1）导出的尺寸精确吗？',
        answer: '精确无误差。工具会将裁剪框宽高约束为比例的严格整数倍，实时显示的像素尺寸与最终导出图片的实际像素尺寸完全一致（误差 0）。',
      },
      {
        question: '手机端可以用手指拖动裁剪框吗？',
        answer: '可以。裁剪画布与手柄基于 Pointer Events 实现并禁用了画布内的页面滚动干扰，在 iOS / Android 手机浏览器上可直接触拖缩放和移动选区。',
      },
      {
        question: '导出时应该选 PNG、JPEG 还是 WebP？',
        answer: '需要无损画质或保留透明背景选 PNG；追求更小体积用于网页发布选 WebP；普通照片且追求最广兼容性选 JPEG（透明区域自动填充白底）。',
      },
      {
        question: '图片会被上传到服务器吗？',
        answer: '不会。所有裁剪、旋转、翻转和格式导出都在你的浏览器本地内存中完成，零网络上传。',
      },
    ],
  },
}

export function getImageCropCopy(locale: Locale): ImageCropCopy {
  return locale === 'zh' ? ZH : EN
}
