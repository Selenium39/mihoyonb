/**
 * Text Match Cut 工具的中英文案（/zh/text-match-cut 与 /text-match-cut 共用）。
 *
 * 约定：
 * - 英文优先：英文文案按英文市场习惯撰写（非直译），围绕 text match cut /
 *   newspaper highlight effect / text match cut video generator 等搜索词；
 * - 中文围绕「文字匹配剪辑」「报纸高亮效果」等长尾词；
 * - 动态句式用函数表达（时长、文件名、进度），两种语言各自决定字面量；
 * - 组件 JSX 里不出现硬编码文案，一律从这里按 locale 取。
 */

import type { Locale } from '@/lib/i18n'
import type {
  AspectRatioId,
  ExportFallbackReason,
  FillerLangSetting,
  SoundKind,
  ThemeSetting,
} from '@/lib/text-match-cut/types'

export interface TextMatchCutCopy {
  hero: {
    title: string
    description: string
    privacyBadge: string
  }
  sentence: {
    cardTitle: string
    placeholder: string
    ariaLabel: string
    sampleButtons: { en: string; zh: string }
    samples: {
      en: { sentence: string; anchor: string }
      zh: { sentence: string; anchor: string }
    }
    charCount: (used: number, max: number) => string
  }
  anchor: {
    cardTitle: string
    hint: string
    modeLabel: string
    modeWord: string
    modeChar: string
    selectedLabel: string
    none: string
    ariaLabel: string
  }
  settings: {
    cardTitle: string
    themeLabel: string
    themes: Record<ThemeSetting, string>
    aspectLabel: string
    aspects: Record<AspectRatioId, string>
    cutMsLabel: string
    cutMsValue: (ms: number) => string
    cutCountLabel: string
    cutCountValue: (count: number, totalMs: number) => string
    blurLabel: string
    blurValue: (value: number) => string
    highlightLabel: string
    tiltLabel: string
    grainLabel: string
    on: string
    off: string
    fillerLangLabel: string
    fillerLangs: Record<FillerLangSetting, string>
    reshuffle: string
  }
  sound: {
    cardTitle: string
    enableLabel: string
    volumeLabel: string
    volumeValue: (value: number) => string
    kindLabel: string
    kinds: Record<SoundKind, string>
    hint: string
  }
  preview: {
    cardTitle: string
    play: string
    pause: string
    restart: string
    guideLabel: string
    cutIndicator: (index: number, total: number) => string
    meta: (width: number, height: number, durationMs: number) => string
    waitingFonts: string
    emptyAnchor: string
  }
  exportCard: {
    cardTitle: string
    button: (format: 'mp4' | 'webm') => string
    exporting: string
    cancel: string
    formatMp4: string
    formatWebm: string
    formatNotes: Record<ExportFallbackReason, string>
    progress: Record<'render' | 'audio' | 'mux' | 'record', string>
    resultTitle: string
    download: string
    fileInfo: (size: string, duration: string, resolution: string, audio: string) => string
    audioIncluded: string
    audioMissing: string
    failed: string
    retry: string
  }
  sections: {
    features: string
    steps: string
    faqs: string
  }
  features: ReadonlyArray<{ title: string; description: string }>
  steps: ReadonlyArray<{ step: string; title: string; description: string }>
  faqs: ReadonlyArray<{ question: string; answer: string }>
  footerNote: string
}

const EN: TextMatchCutCopy = {
  hero: {
    title: 'Text Match Cut Generator',
    description:
      'Type one sentence, pick an anchor word, and export a 1080p text match cut video where that word stays locked to the exact center of every cut. Newspaper, magazine, book, terminal and Chinese / Japanese / Korean layouts with a newspaper highlight effect — free, no watermark, no signup, nothing uploaded.',
    privacyBadge: '100% local in your browser · Free · No watermark · No signup · No uploads',
  },
  sentence: {
    cardTitle: 'Your sentence',
    placeholder: 'Type one sentence (up to 120 characters)…',
    ariaLabel: 'Sentence',
    sampleButtons: { en: 'English sample', zh: 'Chinese sample' },
    samples: {
      en: {
        sentence: 'Every page changes, but the anchor word stays in the center.',
        anchor: 'anchor word',
      },
      zh: {
        sentence: '每一页都在变，只有锚点词稳稳停在画面中央。',
        anchor: '锚点词',
      },
    },
    charCount: (used, max) => used + ' / ' + max,
  },
  anchor: {
    cardTitle: 'Anchor word',
    hint: 'Click a word to anchor it, or drag across the sentence to select any substring. For Chinese, Japanese and Korean text you can switch between word groups and single characters.',
    modeLabel: 'CJK selection',
    modeWord: 'Word group',
    modeChar: 'Single character',
    selectedLabel: 'Anchor',
    none: 'No anchor selected yet',
    ariaLabel: 'Select the anchor word',
  },
  settings: {
    cardTitle: 'Look & timing',
    themeLabel: 'Theme',
    themes: {
      mix: 'Mix all themes',
      'newspaper-en': 'English newspaper',
      magazine: 'Magazine spread',
      book: 'Book page',
      terminal: 'Terminal / typewriter',
      'newspaper-zh': 'Chinese newspaper',
      'newspaper-ja': 'Japanese newspaper',
      'newspaper-ko': 'Korean newspaper',
    },
    aspectLabel: 'Aspect ratio',
    aspects: {
      '16:9': '16:9 landscape',
      '9:16': '9:16 vertical',
      '1:1': '1:1 square',
      '4:5': '4:5 portrait',
    },
    cutMsLabel: 'Cut speed',
    cutMsValue: (ms) => ms + ' ms / cut',
    cutCountLabel: 'Cuts',
    cutCountValue: (count, totalMs) => count + ' cuts · ' + (totalMs / 1000).toFixed(2) + ' s',
    blurLabel: 'Background blur',
    blurValue: (value) => value + '%',
    highlightLabel: 'Highlighter',
    tiltLabel: 'Tilt',
    grainLabel: 'Film grain',
    on: 'On',
    off: 'Off',
    fillerLangLabel: 'Filler text language',
    fillerLangs: {
      auto: 'Auto (follow anchor)',
      en: 'English',
      zh: '中文',
      ja: '日本語',
      ko: '한국어',
    },
    reshuffle: 'Reshuffle layouts',
  },
  sound: {
    cardTitle: 'Sound',
    enableLabel: 'Cut sound',
    volumeLabel: 'Volume',
    volumeValue: (value) => value + '%',
    kindLabel: 'Sound type',
    kinds: {
      page: 'Page flip',
      shutter: 'Shutter',
      typewriter: 'Typewriter',
    },
    hint: 'Synthesized with WebAudio on every cut — no audio files, no downloads.',
  },
  preview: {
    cardTitle: 'Live preview',
    play: 'Play',
    pause: 'Pause',
    restart: 'Restart',
    guideLabel: 'Center guide',
    cutIndicator: (index, total) => 'Cut ' + (index + 1) + ' / ' + total,
    meta: (width, height, durationMs) =>
      width + '×' + height + ' preview · export 1080p · ' + (durationMs / 1000).toFixed(2) + ' s',
    waitingFonts: 'Waiting for fonts…',
    emptyAnchor: 'Type a sentence and pick an anchor word to see the preview.',
  },
  exportCard: {
    cardTitle: 'Export',
    button: (format) => (format === 'mp4' ? 'Export MP4' : 'Export WebM'),
    exporting: 'Exporting…',
    cancel: 'Cancel',
    formatMp4: 'MP4 · H.264 · 1080p · 30 fps',
    formatWebm: 'WebM · 1080p · 30 fps (fallback)',
    formatNotes: {
      ok: '',
      'no-webcodecs':
        'This browser has no WebCodecs support, so the export falls back to WebM (VP8/VP9 + Opus).',
      'no-h264':
        'This browser cannot encode H.264 with WebCodecs, so the export falls back to WebM.',
      'no-recorder':
        'This browser supports neither WebCodecs H.264 nor MediaRecorder, so export is unavailable.',
      'mp4-failed': 'The MP4 export failed, so it fell back to WebM automatically.',
      'no-audio':
        'The audio track could not be encoded in this browser, so a silent video was exported.',
    },
    progress: {
      render: 'Rendering and encoding frames…',
      audio: 'Mixing the audio track…',
      mux: 'Muxing MP4…',
      record: 'Recording WebM in real time…',
    },
    resultTitle: 'Your video',
    download: 'Download',
    fileInfo: (size, duration, resolution, audio) =>
      size + ' · ' + duration + ' · ' + resolution + ' · ' + audio,
    audioIncluded: 'audio track included',
    audioMissing: 'no audio track',
    failed: 'Export failed',
    retry: 'Try again',
  },
  sections: {
    features: 'Why use this text match cut generator',
    steps: 'How to make a text match cut video',
    faqs: 'Frequently asked questions',
  },
  features: [
    {
      title: 'Pixel-locked anchor',
      description:
        'The anchor word is measured with measureText on every cut and placed so its ink box sits exactly on the frame center — no drift, even with tilt turned on.',
    },
    {
      title: '7 procedural layouts',
      description:
        'English newspaper, magazine spread, book page, terminal, plus Chinese, Japanese and Korean newspaper layouts. Every cut generates a fresh page.',
    },
    {
      title: 'Newspaper highlight effect',
      description:
        'A marker-style highlighter, paper grain, tilt and adjustable background blur — all drawn on Canvas, no stock footage or templates.',
    },
    {
      title: 'CJK aware',
      description:
        'Pick an anchor by word group or single character, drag to select any substring, and the filler text language follows your anchor automatically.',
    },
    {
      title: '1080p MP4, no watermark',
      description:
        'WebCodecs H.264 at 30 fps with synthesized cut sounds mixed in. Free, no signup, no export limits, nothing stamped on your video.',
    },
    {
      title: '100% local',
      description:
        'Your sentence and your video never leave the browser. No uploads, no servers, no accounts.',
    },
  ],
  steps: [
    {
      step: 'Step 1',
      title: 'Type a sentence',
      description:
        'Paste one line of up to 120 characters, or load the English or Chinese sample.',
    },
    {
      step: 'Step 2',
      title: 'Pick the anchor',
      description:
        'Click a word — or a CJK word group or single character — or drag to select any substring.',
    },
    {
      step: 'Step 3',
      title: 'Tune the look',
      description:
        'Choose a theme, aspect ratio, cut speed and cut count, then dial in highlighter, tilt, grain, blur and sound.',
    },
    {
      step: 'Step 4',
      title: 'Export',
      description: 'Watch the real-time preview, then export a 1080p MP4 and download it.',
    },
  ],
  faqs: [
    {
      question: 'What is a text match cut?',
      answer:
        'A text match cut is a video edit where a word stays in the same position while everything around it changes on every cut. The eye follows the word, so the cuts feel like one continuous shot even though the page, font and layout are different each time.',
    },
    {
      question: 'How does the anchor word stay in the exact center?',
      answer:
        'On every cut the engine measures the anchor with measureText using that cut’s real font, then places the text so its ink box is centered on the frame — in floating point, with no rounding. Tilt rotates around the frame center, so the center is a fixed point and the word never drifts. The engine exposes a pixel probe that scans the rendered ink box, so the lock can be verified frame by frame (≤1 px).',
    },
    {
      question: 'Is this the newspaper highlight effect?',
      answer:
        'Yes. The newspaper highlight effect puts a marker-style highlighter behind a word on a newspaper page. This tool draws that effect procedurally on Canvas — highlighter, newsprint, columns, halftone photo blocks — and adds magazine, book, terminal and CJK layouts on top.',
    },
    {
      question: 'Is it really free? Is there a watermark or a login?',
      answer:
        'It is free, with no watermark, no login, no Pro tier and no export limit. Every theme and every option is unlocked.',
    },
    {
      question: 'What video format and resolution do I get?',
      answer:
        'The export is a 1080p MP4 (H.264, 30 fps) encoded with WebCodecs, with the cut sound mixed into an audio track. If your browser cannot encode H.264 with WebCodecs, the tool falls back to a WebM recording and says so before you export.',
    },
    {
      question: 'Does my text get uploaded anywhere?',
      answer:
        'No. Typing, rendering, encoding and muxing all happen in your browser. The sentence and the exported video never leave your device.',
    },
    {
      question: 'Can I use Chinese, Japanese or Korean text?',
      answer:
        'Yes. Chinese, Japanese and Korean each have their own layout (vertical headlines, vertical Japanese body text, Korean masthead rules), the anchor can be picked by word group or single character, and the filler text language follows the anchor automatically.',
    },
    {
      question: 'Can I post the video on social media?',
      answer:
        'Yes. The video has no watermark and no attribution requirement. All filler text is fictional sample copy, and every page carries a small “fictional sample layout” colophon, so the layouts never impersonate a real publication.',
    },
  ],
  footerNote:
    'Every layout is a procedurally generated fictional sample: mastheads, headlines and body text do not refer to any real publication, person or organisation.',
}

const ZH: TextMatchCutCopy = {
  hero: {
    title: '文字匹配剪辑',
    description:
      '输入一句话，点选锚点词，导出 1080p 文字匹配剪辑视频：锚点词在每一切里都精确锁定画面中心。报纸、杂志、书籍、终端与中日韩版式，自带报纸高亮效果，免费、无水印、无需登录、全程本地不上传。',
    privacyBadge: '全程浏览器本地运行 · 免费 · 无水印 · 无需登录 · 零上传',
  },
  sentence: {
    cardTitle: '输入一句话',
    placeholder: '输入一句话（最多 120 字）…',
    ariaLabel: '句子',
    sampleButtons: { en: '英文示例', zh: '中文示例' },
    samples: {
      en: {
        sentence: 'Every page changes, but the anchor word stays in the center.',
        anchor: 'anchor word',
      },
      zh: {
        sentence: '每一页都在变，只有锚点词稳稳停在画面中央。',
        anchor: '锚点词',
      },
    },
    charCount: (used, max) => used + ' / ' + max,
  },
  anchor: {
    cardTitle: '锚点词',
    hint: '点一个词作为锚点，或在句子上拖选任意子串。中文、日文、韩文可以切换「按词组」与「按字」选区。',
    modeLabel: 'CJK 选区',
    modeWord: '按词组',
    modeChar: '按字',
    selectedLabel: '当前锚点',
    none: '还没有选中锚点',
    ariaLabel: '选择锚点词',
  },
  settings: {
    cardTitle: '版式与节奏',
    themeLabel: '主题',
    themes: {
      mix: '轮换全部主题',
      'newspaper-en': '英文报纸',
      magazine: '杂志跨页',
      book: '书籍页',
      terminal: '终端 / 打字机',
      'newspaper-zh': '中文报纸',
      'newspaper-ja': '日文报纸',
      'newspaper-ko': '韩文报纸',
    },
    aspectLabel: '画幅比例',
    aspects: {
      '16:9': '16:9 横屏',
      '9:16': '9:16 竖屏',
      '1:1': '1:1 方形',
      '4:5': '4:5 竖版',
    },
    cutMsLabel: '切速',
    cutMsValue: (ms) => '每切 ' + ms + ' 毫秒',
    cutCountLabel: '切数',
    cutCountValue: (count, totalMs) => count + ' 切 · ' + (totalMs / 1000).toFixed(2) + ' 秒',
    blurLabel: '背景虚化',
    blurValue: (value) => value + '%',
    highlightLabel: '荧光笔高亮',
    tiltLabel: '倾斜',
    grainLabel: '胶片颗粒',
    on: '开',
    off: '关',
    fillerLangLabel: '假文语言',
    fillerLangs: {
      auto: '自动（跟随锚点）',
      en: 'English',
      zh: '中文',
      ja: '日本語',
      ko: '한국어',
    },
    reshuffle: '重新洗牌版式',
  },
  sound: {
    cardTitle: '音效',
    enableLabel: '切点音效',
    volumeLabel: '音量',
    volumeValue: (value) => value + '%',
    kindLabel: '音效类型',
    kinds: {
      page: '翻页',
      shutter: '快门',
      typewriter: '打字机',
    },
    hint: '每一刀用 WebAudio 实时合成，不下载任何音频文件。',
  },
  preview: {
    cardTitle: '实时预览',
    play: '播放',
    pause: '暂停',
    restart: '重播',
    guideLabel: '中心参考线',
    cutIndicator: (index, total) => '第 ' + (index + 1) + ' / ' + total + ' 切',
    meta: (width, height, durationMs) =>
      '预览 ' + width + '×' + height + ' · 导出 1080p · ' + (durationMs / 1000).toFixed(2) + ' 秒',
    waitingFonts: '正在等待字体就绪…',
    emptyAnchor: '先输入一句话并选中锚点词，即可看到预览。',
  },
  exportCard: {
    cardTitle: '导出',
    button: (format) => (format === 'mp4' ? '导出 MP4' : '导出 WebM'),
    exporting: '导出中…',
    cancel: '取消',
    formatMp4: 'MP4 · H.264 · 1080p · 30fps',
    formatWebm: 'WebM · 1080p · 30fps（回退）',
    formatNotes: {
      ok: '',
      'no-webcodecs': '当前浏览器不支持 WebCodecs，已回退为 WebM（VP8/VP9 + Opus）导出。',
      'no-h264': '当前浏览器无法用 WebCodecs 编码 H.264，已回退为 WebM 导出。',
      'no-recorder': '当前浏览器既不支持 WebCodecs H.264 也不支持 MediaRecorder，无法导出。',
      'mp4-failed': 'MP4 导出失败，已自动回退为 WebM。',
      'no-audio': '当前浏览器无法编码音轨，已导出纯视频。',
    },
    progress: {
      render: '正在渲染并编码画面…',
      audio: '正在混入音轨…',
      mux: '正在封装 MP4…',
      record: '正在实时录制 WebM…',
    },
    resultTitle: '导出结果',
    download: '下载',
    fileInfo: (size, duration, resolution, audio) =>
      size + ' · ' + duration + ' · ' + resolution + ' · ' + audio,
    audioIncluded: '含音轨',
    audioMissing: '无音轨',
    failed: '导出失败',
    retry: '重试',
  },
  sections: {
    features: '为什么用这个文字匹配剪辑工具',
    steps: '四步做出文字匹配剪辑视频',
    faqs: '常见问题',
  },
  features: [
    {
      title: '像素级锁定锚点',
      description:
        '每一刀都用当帧真实字体 measureText 量出锚点，再把墨迹框中心放到画面正中央，浮点不取整；倾斜围绕画面中心旋转，中心是不动点，所以怎么歪都不漂移。',
    },
    {
      title: '7 套程序化版式',
      description:
        '英文报纸、杂志跨页、书籍页、终端，外加中文、日文、韩文报纸版式；每一刀都重新生成一页新的版面。',
    },
    {
      title: '报纸高亮效果',
      description:
        '马克笔式荧光笔高亮、纸纹颗粒、倾斜与可调背景虚化，全部用 Canvas 现画，不用任何素材库。',
    },
    {
      title: '中文 / 日文 / 韩文友好',
      description:
        '锚点可按词组或按字选区，也可拖选任意子串；假文语言自动跟随锚点语言。',
    },
    {
      title: '1080p MP4，无水印',
      description:
        'WebCodecs H.264 30fps 编码，切点音效合成后混入音轨；免费、无需登录、不限次数，片子上不盖任何水印。',
    },
    {
      title: '全程本地',
      description: '句子和视频都不离开浏览器，不上传服务器、不需要账号。',
    },
  ],
  steps: [
    {
      step: '第 1 步',
      title: '输入一句话',
      description: '粘贴一句不超过 120 字的话，或一键填入英文 / 中文示例句。',
    },
    {
      step: '第 2 步',
      title: '选中锚点',
      description: '点一个词（CJK 可按词组或按字），或直接拖选任意子串。',
    },
    {
      step: '第 3 步',
      title: '调版式与节奏',
      description: '选主题、比例、切速与切数，再调高亮、倾斜、颗粒、虚化与音效。',
    },
    {
      step: '第 4 步',
      title: '导出',
      description: '实时预览满意后导出 1080p MP4 并下载。',
    },
  ],
  faqs: [
    {
      question: '什么是文字匹配剪辑（text match cut）？',
      answer:
        '文字匹配剪辑是一种剪辑手法：同一个词在每一刀里都停在同一位置，而它周围的页面、字体、版式每一刀都换。视线始终跟着这个词，所以画面看起来像一镜到底。',
    },
    {
      question: '锚点词是怎么锁定在画面中心的？',
      answer:
        '每一刀引擎都用当帧真实字体 measureText 量出锚点的墨迹范围，再反推文字原点与基线，让墨迹框中心等于画面中心，全程浮点不取整。倾斜围绕画面中心旋转，中心是不动点，所以开启倾斜也不会漂移。引擎还留了像素探针，可以逐帧扫描真实墨迹包围盒验证偏差（≤1px）。',
    },
    {
      question: '这就是报纸高亮效果吗？',
      answer:
        '是。报纸高亮效果指的是在报纸版面上用荧光笔标出一个词。本工具用 Canvas 程序化绘制这一效果（荧光笔、新闻纸、分栏、半调网点图片），并额外提供杂志、书籍、终端与中日韩版式。',
    },
    {
      question: '真的免费吗？有水印、要登录或限次数吗？',
      answer:
        '完全免费：没有水印、不需要登录、没有 Pro 版、导出不限次数，7 套主题与全部参数都开放。',
    },
    {
      question: '导出的是什么格式和分辨率？',
      answer:
        '导出为 1080p MP4（H.264、30fps），用 WebCodecs 编码，并把切点音效混入音轨。如果浏览器无法用 WebCodecs 编码 H.264，会自动回退为 WebM 录制，并在导出前明示格式。',
    },
    {
      question: '我的文字会被上传吗？',
      answer:
        '不会。输入、绘制、编码、封装全部在浏览器本地完成，句子和导出的视频都不会离开你的设备。',
    },
    {
      question: '可以用中文、日文或韩文吗？',
      answer:
        '可以。中文、日文、韩文各有一套版式（竖排大标题、日文竖排正文、韩文粗黑报头），锚点可按词组或按字选区，假文语言会自动跟随锚点语言。',
    },
    {
      question: '导出后可以发到社交平台吗？',
      answer:
        '可以。视频没有水印，也不需要署名。所有假文都是虚构示例文案，每个版面底部都有一行「虚构示例版面」声明，不会冒充任何真实报刊。',
    },
  ],
  footerNote:
    '所有版面均为程序化生成的虚构示例：刊名、标题与正文不对应任何真实报刊、人物或机构。',
}

export function getTextMatchCutCopy(locale: Locale): TextMatchCutCopy {
  return locale === 'zh' ? ZH : EN
}
