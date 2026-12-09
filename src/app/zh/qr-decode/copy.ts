/**
 * 二维码识别工具的中英文案（/qr-decode 与 /zh/qr-decode 共用）。
 *
 * 约定：英文优先，按英文市场习惯编写，再配自然中文；JSX 中不硬编码文案。
 */

import type { Locale } from '@/lib/i18n'

export interface QrDecodeCopy {
  hero: {
    title: string
    intro: string
  }
  upload: {
    cardTitle: string
    dropTitle: string
    dropSubtitle: string
    selectFile: string
    pasteButton: string
    replaceImage: string
    clearImage: string
    pasteShortcutHint: string
    privacyBadge: string
    previewAlt: string
    clipboardSource: string
    dimensions: (w: number, h: number) => string
  }
  result: {
    cardTitle: string
    emptyTitle: string
    emptyHint: string
    decoding: string
    detectedBadge: string
    copy: string
    copied: string
    openLink: string
    charCount: (count: number) => string
    multiQrNote: string
    errorTitle: string
  }
  crossLink: {
    title: string
    description: string
    cta: string
  }
  history: {
    cardTitle: string
    count: (n: number) => string
    clearAll: string
    copy: string
    copied: string
    openLink: string
    sessionNote: string
  }
  sections: {
    steps: string
    features: string
    faqs: string
  }
  steps: ReadonlyArray<{ title: string; description: string }>
  features: ReadonlyArray<{ title: string; description: string }>
  faqs: ReadonlyArray<{ question: string; answer: string }>
  errors: {
    notImage: string
    loadFailed: string
    noQrFound: string
    clipboardUnsupported: string
    clipboardNoImage: string
    clipboardDenied: string
  }
}

const EN: QrDecodeCopy = {
  hero: {
    title: 'QR Code Decoder',
    intro:
      'Scan and decode any QR code from an image file, screenshot, or clipboard paste. Works with tilted photos and inverted colors — 100% locally in your browser with zero uploads.',
  },
  upload: {
    cardTitle: 'Image Input',
    dropTitle: 'Drop a QR code image here, or click to upload',
    dropSubtitle: 'Supports PNG, JPG, WebP, GIF — or press Ctrl+V / ⌘V anywhere on the page to paste a screenshot',
    selectFile: 'Choose Image',
    pasteButton: 'Paste from Clipboard',
    replaceImage: 'Change Image',
    clearImage: 'Clear',
    pasteShortcutHint: 'Tip: Take a screenshot and press Ctrl+V (⌘V on Mac) to decode immediately.',
    privacyBadge: '100% local decoding · Images never leave your device',
    previewAlt: 'Uploaded QR code preview',
    clipboardSource: 'Clipboard screenshot',
    dimensions: (w, h) => `${w} × ${h} px`,
  },
  result: {
    cardTitle: 'Decoded Result',
    emptyTitle: 'Waiting for a QR code image',
    emptyHint: 'Upload, drag & drop, or paste a screenshot on the left to see its decoded text here.',
    decoding: 'Decoding QR code locally…',
    detectedBadge: 'QR Code Detected',
    copy: 'Copy Text',
    copied: 'Copied!',
    openLink: 'Open Link',
    charCount: (count) => `${count} ${count === 1 ? 'character' : 'characters'}`,
    multiQrNote:
      'Note: If an image contains multiple QR codes, only the first detected code is returned. Crop around a specific code to read another one.',
    errorTitle: 'No QR code found',
  },
  crossLink: {
    title: 'Need to create a QR code instead?',
    description: 'Turn any link or text into a custom high-res PNG QR code with colors and a center logo.',
    cta: 'Generate QR Code',
  },
  history: {
    cardTitle: 'Session History',
    count: (n) => `${n} ${n === 1 ? 'item' : 'items'}`,
    clearAll: 'Clear History',
    copy: 'Copy',
    copied: 'Copied',
    openLink: 'Open',
    sessionNote: 'Stored in memory for this session only — cleared automatically when you close or refresh the tab.',
  },
  sections: {
    steps: 'How to Decode a QR Code',
    features: 'Why Use This QR Code Decoder',
    faqs: 'Frequently Asked Questions',
  },
  steps: [
    {
      title: '1. Upload, drop, or paste',
      description:
        'Pick an image from your device, drag it into the box, or press Ctrl+V / ⌘V to paste a screenshot straight from your clipboard.',
    },
    {
      title: '2. Instant local decoding',
      description:
        'The browser reads the image pixels via Canvas and automatically tries inverted colors, multiple scales, and contrast enhancement.',
    },
    {
      title: '3. Copy or open the link',
      description:
        'Review the full decoded text, copy it in one click, or open detected URLs safely in a new tab. Scan multiple images and copy any item from session history.',
    },
  ],
  features: [
    {
      title: 'Clipboard Paste Ready',
      description:
        'Built for screenshot workflows: capture a QR code on screen and press Ctrl+V / ⌘V directly without saving a temporary file.',
    },
    {
      title: 'Handles Real-World Photos',
      description:
        'Supports standard and inverted (white-on-dark) QR codes, transparent PNGs, and uses multi-scale & contrast fallbacks for phone photos.',
    },
    {
      title: 'Session Scan History',
      description:
        'Decode several QR codes in a row and copy any previous result from the in-memory history list.',
    },
    {
      title: 'Zero Uploads, Private by Design',
      description:
        'All pixel analysis runs inside your browser tab. No images or decoded contents are ever sent to a server.',
    },
  ],
  faqs: [
    {
      question: 'Are my QR code images uploaded to a server?',
      answer:
        'No. Everything runs locally in your browser using Canvas and jsQR. Your images and decoded text never leave your device, and session history is kept only in memory until you close or reload the page.',
    },
    {
      question: 'How do I paste a QR code screenshot directly?',
      answer:
        'Copy any image or take a screenshot to your clipboard, then click anywhere on this page and press Ctrl+V (Windows/Linux) or ⌘V (macOS) — or click the "Paste from Clipboard" button.',
    },
    {
      question: 'Why did my QR code fail to decode?',
      answer:
        'Common causes include heavy blur, glare, extreme perspective tilt, or a tiny QR code surrounded by lots of background clutter. Try zooming in, cropping closer to the QR code with a small margin around it, or taking a sharper photo.',
    },
    {
      question: 'What if my image has more than one QR code?',
      answer:
        'In the current version, the decoder returns the first QR code it detects. If you need to read another QR code in the same image, crop the image around that specific code and upload or paste it again.',
    },
    {
      question: 'Can it decode inverted or transparent-background QR codes?',
      answer:
        'Yes. Both standard dark-on-light and inverted light-on-dark QR codes are automatically attempted, and transparent PNGs are composited cleanly before decoding.',
    },
  ],
  errors: {
    notImage: 'Please select or paste a valid image file (PNG, JPG, WebP, GIF, etc.).',
    loadFailed: 'Could not read this image file. It may be corrupted or in an unsupported format.',
    noQrFound:
      'No readable QR code was detected in this image. Please check that the code is sharp and unobstructed, or crop closer to the QR code and try again.',
    clipboardUnsupported:
      'Your browser does not support reading images via the clipboard button. Press Ctrl+V (⌘V on Mac) directly on the page instead.',
    clipboardNoImage:
      'No image was found in your clipboard. Copy an image or take a screenshot first, then try again.',
    clipboardDenied:
      'Clipboard permission was blocked. You can still press Ctrl+V (⌘V on Mac) directly on the page to paste.',
  },
}

const ZH: QrDecodeCopy = {
  hero: {
    title: '二维码识别',
    intro:
      '上传图片、拖拽文件或直接 Ctrl+V / ⌘V 粘贴截图，即时识别二维码内容。支持反色二维码与手机拍摄照片，全程浏览器本地解码，图片不上传服务器。',
  },
  upload: {
    cardTitle: '导入图片',
    dropTitle: '拖拽二维码图片到这里，或点击选择文件',
    dropSubtitle: '支持 PNG、JPG、WebP、GIF 等格式，也支持页面任意位置直接 Ctrl+V / ⌘V 粘贴截图',
    selectFile: '选择图片',
    pasteButton: '从剪贴板粘贴',
    replaceImage: '更换图片',
    clearImage: '清空',
    pasteShortcutHint: '小技巧：截图后直接按 Ctrl+V（Mac 按 ⌘V）即可立即识别，无需先保存文件。',
    privacyBadge: '纯本地解码 · 图片绝不上传服务器',
    previewAlt: '待识别二维码图片预览',
    clipboardSource: '剪贴板截图',
    dimensions: (w, h) => `${w} × ${h} px`,
  },
  result: {
    cardTitle: '识别结果',
    emptyTitle: '等待导入二维码图片',
    emptyHint: '在左侧点击上传、拖拽图片或直接粘贴截图，即可在此查看识别文本。',
    decoding: '正在本地识别二维码…',
    detectedBadge: '识别成功',
    copy: '一键复制',
    copied: '已复制',
    openLink: '打开链接',
    charCount: (count) => `共 ${count} 个字符`,
    multiQrNote: '说明：若一张图中包含多个二维码，当前版本仅返回识别到的第一个；如需识别其他码，建议裁剪后重试。',
    errorTitle: '未识别到二维码',
  },
  crossLink: {
    title: '需要制作自己的二维码？',
    description: '输入链接或文本即时生成高清 PNG 二维码，支持自定义颜色、透明底与中央 Logo。',
    cta: '生成二维码',
  },
  history: {
    cardTitle: '本次会话历史',
    count: (n) => `共 ${n} 条`,
    clearAll: '清空历史',
    copy: '复制',
    copied: '已复制',
    openLink: '打开链接',
    sessionNote: '历史记录仅保存在当前页面内存中，刷新或关闭标签页后自动清除。',
  },
  sections: {
    steps: '使用步骤',
    features: '功能特性',
    faqs: '常见问题',
  },
  steps: [
    {
      title: '1. 上传、拖拽或粘贴截图',
      description:
        '点击选择本地图片、拖拽到上传区，或截图后直接在页面按 Ctrl+V / ⌘V 粘贴，无需保存临时文件。',
    },
    {
      title: '2. 本地自动解码',
      description:
        '浏览器通过 Canvas 读取像素并在本地解码，自动尝试反色、多尺度缩放与对比度增强，兼顾清晰截图与实拍照片。',
    },
    {
      title: '3. 一键复制或打开链接',
      description:
        '查看完整文本内容并一键复制；若识别结果为网址，可直接在新标签页打开。连续识别多张会自动归入会话历史。',
    },
  ],
  features: [
    {
      title: '支持剪贴板直接粘贴',
      description:
        '针对日常截图场景优化，截完图直接 Ctrl+V / ⌘V 即可出结果，省去保存再选文件的麻烦。',
    },
    {
      title: '兼容实拍与反色码',
      description:
        '自动尝试深底浅码（反色）、透明背景 PNG，并对手机拍摄的轻微倾斜或低对比度照片做增强重试。',
    },
    {
      title: '会话历史逐条复制',
      description:
        '连续识别多张二维码时保留本次会话记录，随时回看并逐条复制结果，刷新页面即清空。',
    },
    {
      title: '全程本地不上传',
      description:
        '所有像素解析均在浏览器本地完成，无任何网络上传请求，隐私安全、免费无次数限制。',
    },
  ],
  faqs: [
    {
      question: '我上传或粘贴的二维码图片会被上传到服务器吗？',
      answer:
        '不会。本工具完全基于浏览器本地 Canvas 与 jsQR 库解码，图片和识别结果全程不会离开你的设备，历史记录也仅保存在内存中，关闭或刷新页面后自动消失。',
    },
    {
      question: '怎么直接粘贴截图识别？',
      answer:
        '使用系统截图工具（如微信截图、QQ 截图、Win+Shift+S 或 macOS 截图）将二维码复制到剪贴板后，回到本页面直接按 Ctrl+V（Mac 按 ⌘V），或点击「从剪贴板粘贴」按钮即可。',
    },
    {
      question: '为什么有些二维码识别不出来？',
      answer:
        '常见原因包括图片模糊、反光、倾斜角度过大，或二维码在整张海报中占比过小。建议检查图片清晰度，尽量裁剪只保留二维码及周围少量白边后重试。',
    },
    {
      question: '一张图里有多个二维码怎么办？',
      answer:
        '当前版本会返回最先识别到的一个二维码并在结果区提示。如需读取图中的其他二维码，请先截图或裁剪出单个二维码后再识别。',
    },
    {
      question: '支持透明背景或黑底白字的二维码吗？',
      answer:
        '支持。解码器会自动开启反色尝试，并对透明背景 PNG 进行底色合成，站内二维码生成工具导出的透明底二维码也能直接识别。',
    },
  ],
  errors: {
    notImage: '请选择或粘贴有效的图片文件（支持 PNG、JPG、WebP、GIF 等）。',
    loadFailed: '图片加载失败，文件可能已损坏或格式不受支持。',
    noQrFound:
      '未能在这张图片中识别到二维码。请检查图片是否清晰、无遮挡，或尝试裁剪保留二维码区域后重新识别。',
    clipboardUnsupported:
      '当前浏览器不支持通过按钮读取剪贴板图片，请直接在页面按 Ctrl+V（Mac 按 ⌘V）粘贴。',
    clipboardNoImage: '剪贴板中未检测到图片，请先截图或复制图片后再试。',
    clipboardDenied: '未获得剪贴板读取权限，你仍可直接在页面按 Ctrl+V（Mac 按 ⌘V）粘贴图片。',
  },
}

export const QR_DECODE_COPY: Record<Locale, QrDecodeCopy> = {
  zh: ZH,
  en: EN,
}

export function getQrDecodeCopy(locale: Locale): QrDecodeCopy {
  return QR_DECODE_COPY[locale] ?? EN
}
