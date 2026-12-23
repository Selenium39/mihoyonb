import type { Locale } from '@/lib/i18n'

export interface TeleprompterCopy {
  hero: {
    title: string
    intro: string
    privacyBadge: string
  }
  editor: {
    cardTitle: string
    placeholder: string
    ariaLabel: string
    importTxt: string
    loadSample: string
    clear: string
    startButton: string
    draftSaved: string
    importError: string
    emptyNotice: string
    stats: (chars: number, words: number, durationLabel: string) => string
    formatDuration: (seconds: number) => string
    sampleScript: string
  }
  settings: {
    cardTitle: string
    speedLabel: string
    speedLevelValue: (level: number, max: number) => string
    speedDescriptors: readonly string[]
    fontSizeLabel: string
    lineHeightLabel: string
    mirrorLabel: string
    mirrorHint: string
    mirrorOn: string
    mirrorOff: string
    themeLabel: string
    themeDark: string
    themeLight: string
    resetButton: string
    previewTitle: string
    previewEmpty: string
    previewMirroredBadge: string
  }
  prompter: {
    countdownHint: string
    skipCountdown: string
    play: string
    pause: string
    restart: string
    exit: string
    mirror: string
    themeDark: string
    themeLight: string
    speedShort: string
    fontShort: string
    hideControls: string
    showControls: string
    endOfScript: string
    fullscreenFallbackNote: string
    shortcutsHint: string
    slowerAria: string
    fasterAria: string
    smallerFontAria: string
    largerFontAria: string
  }
  sections: {
    features: string
    steps: string
    scenarios: string
    faqs: string
  }
  features: ReadonlyArray<{
    title: string
    description: string
  }>
  steps: ReadonlyArray<{
    step: string
    title: string
    description: string
  }>
  scenarios: ReadonlyArray<{
    title: string
    description: string
  }>
  faqs: ReadonlyArray<{
    question: string
    answer: string
  }>
}

const EN_COPY: TeleprompterCopy = {
  hero: {
    title: 'Online Teleprompter',
    intro:
      'Smooth, frame-rate-independent fullscreen teleprompter with horizontal mirror mode for beam-splitter glass rigs. Paste your script or import a .txt file — runs 100% locally in your browser.',
    privacyBadge: '100% local in browser · Draft auto-saved · No uploads or sign-up',
  },
  editor: {
    cardTitle: 'Your Script',
    placeholder:
      'Paste or type your script here...\n\nTip: Use blank lines between paragraphs to create natural breathing pauses while reading.',
    ariaLabel: 'Teleprompter script input',
    importTxt: 'Import .txt',
    loadSample: 'Load Sample',
    clear: 'Clear',
    startButton: 'Start Teleprompter',
    draftSaved: 'Draft auto-saved locally',
    importError: 'Could not read that file. Please select a plain text (.txt) file.',
    emptyNotice: 'Enter a script or load the sample to start prompting.',
    stats: (chars, words, durationLabel) =>
      `${chars.toLocaleString()} chars · ${words.toLocaleString()} words · ~${durationLabel}`,
    formatDuration: (seconds) => {
      if (seconds <= 0) return '0s'
      const mins = Math.floor(seconds / 60)
      const secs = seconds % 60
      if (mins === 0) return `${secs}s`
      return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`
    },
    sampleScript: `Welcome back, everyone! Today we're testing a smooth, distraction-free browser teleprompter.

Look right at the camera lens, relax your shoulders, and speak at your natural pace.

Notice how the text glides steadily across the screen without jitter or speed drift — whether your monitor runs at 60Hz, 120Hz, or 144Hz.

Need to pause for a breath or improvise a point? Hit the Spacebar (or tap the screen on mobile) to pause instantly, then press Space again to resume from the exact same pixel.

Using a physical teleprompter with beam-splitter glass? Toggle Mirror Mode to flip the text horizontally so it reflects right-side-up in front of your lens.

You can also adjust speed, font size, line height, and Dark or Light contrast on the fly — and press Esc anytime to return to your script with everything saved.`,
  },
  settings: {
    cardTitle: 'Display & Scroll Settings',
    speedLabel: 'Scroll Speed',
    speedLevelValue: (level, max) => `${level} / ${max}`,
    speedDescriptors: [
      'Very Slow',
      'Slow',
      'Relaxed',
      'Steady',
      'Natural',
      'Brisk',
      'Fast',
      'Very Fast',
      'Rapid',
      'Max',
    ],
    fontSizeLabel: 'Font Size',
    lineHeightLabel: 'Line Height',
    mirrorLabel: 'Mirror Mode (Horizontal Flip)',
    mirrorHint: 'Flips text horizontally for beam-splitter glass teleprompters.',
    mirrorOn: 'Mirrored',
    mirrorOff: 'Normal',
    themeLabel: 'Contrast Theme',
    themeDark: 'Dark (White on Black)',
    themeLight: 'Light (Black on White)',
    resetButton: 'Reset Defaults',
    previewTitle: 'Live Preview',
    previewEmpty: 'Your script preview will appear here as you type.',
    previewMirroredBadge: 'Mirrored (scaleX -1)',
  },
  prompter: {
    countdownHint: 'Get ready — scrolling starts automatically',
    skipCountdown: 'Start Now',
    play: 'Play',
    pause: 'Pause',
    restart: 'Restart',
    exit: 'Exit',
    mirror: 'Mirror',
    themeDark: 'Dark',
    themeLight: 'Light',
    speedShort: 'Speed',
    fontShort: 'Size',
    hideControls: 'Hide bar',
    showControls: 'Controls',
    endOfScript: 'End of script',
    fullscreenFallbackNote: 'Full-viewport mode',
    shortcutsHint: 'Space: Play/Pause · ↑/↓: Speed · M: Mirror · R: Restart · Esc: Exit',
    slowerAria: 'Decrease speed',
    fasterAria: 'Increase speed',
    smallerFontAria: 'Decrease font size',
    largerFontAria: 'Increase font size',
  },
  sections: {
    features: 'Key Features',
    steps: 'How to Use',
    scenarios: 'Ideal For',
    faqs: 'Frequently Asked Questions',
  },
  features: [
    {
      title: 'Frame-Rate Independent Smooth Scroll',
      description:
        'Powered by requestAnimationFrame with delta-time sub-pixel accumulation. Long 5,000+ character scripts stay silky smooth with zero drift or jump on pause/resume.',
    },
    {
      title: 'Beam-Splitter Mirror Mode',
      description:
        'One-click horizontal flip (scaleX -1) designed for glass teleprompter rigs, tablets, and dual-monitor setups. Speed, font size, and theme controls work identically.',
    },
    {
      title: 'Auto-Saved Local Drafts',
      description:
        'Your script and display preferences are automatically saved in localStorage and restored when you reload. Nothing is ever uploaded to any server.',
    },
    {
      title: 'Desktop & Mobile Ready',
      description:
        'Supports Fullscreen API with automatic full-viewport fallback on iOS/mobile browsers, large touch controls, tap-to-pause, and full keyboard shortcuts.',
    },
  ],
  steps: [
    {
      step: '01',
      title: 'Paste or Import Your Script',
      description:
        'Type directly into the editor, paste from your notes, or import a local .txt file. Your draft saves automatically in your browser.',
    },
    {
      step: '02',
      title: 'Dial In Speed, Font & Mirror Mode',
      description:
        'Choose from 10 distinct scroll speeds, adjust font size and line height, pick Dark or Light contrast, and enable Mirror Mode if you use a glass rig.',
    },
    {
      step: '03',
      title: 'Enter Fullscreen & Read Naturally',
      description:
        'Click Start Teleprompter. After a 3-second countdown, text scrolls smoothly while a slim top bar tracks progress. Press Space to pause or Esc to return anytime.',
    },
  ],
  scenarios: [
    {
      title: 'YouTube, TikTok & Short-Form Creators',
      description:
        'Keep steady eye contact with the camera lens and cut down on retakes. Adjust scroll speed mid-recording with arrow keys or touch controls.',
    },
    {
      title: 'Beam-Splitter Glass Teleprompter Rigs',
      description:
        'Place your phone, iPad, or laptop beneath a 45° reflective glass teleprompter and toggle Mirror Mode so text reads naturally in the reflection.',
    },
    {
      title: 'Live Streams, Webinars & Online Courses',
      description:
        'Deliver structured talking points, sponsor reads, and lesson outlines cleanly without looking away at notes.',
    },
    {
      title: 'Keynotes, Pitches & Remote Interviews',
      description:
        'Position the browser window directly below your webcam in Light or Dark mode for crisp, glare-free readability.',
    },
  ],
  faqs: [
    {
      question: 'What is Mirror Mode and when should I use it?',
      answer:
        'Mirror Mode flips the scrolling text horizontally (left-to-right). Turn it on when placing your screen flat under a beam-splitter glass teleprompter rig — the glass reflects the mirrored text back so it appears right-side-up in front of your camera lens. The control bar remains un-mirrored so you can still operate settings easily.',
    },
    {
      question: 'Are my scripts uploaded to a server?',
      answer:
        'No. Everything runs 100% locally in your browser. Your script draft and settings are stored only in your browser’s localStorage so they survive page refreshes, and you can clear them with one click.',
    },
    {
      question: 'Does the scroll speed stay consistent on high-refresh-rate monitors?',
      answer:
        'Yes. Scrolling is driven by requestAnimationFrame using elapsed delta time and a floating-point position accumulator, so the actual pixels-per-second speed is identical on 60Hz, 120Hz, and 144Hz displays, with no drift or position jump when pausing and resuming.',
    },
    {
      question: 'Can I use this teleprompter on an iPhone, iPad, or Android phone?',
      answer:
        'Yes. On browsers where the native Fullscreen API is restricted (such as iOS Safari), the teleprompter automatically falls back to a full-viewport mode with no ads or clutter. All buttons and speed controls are sized for touch, and you can tap the script area to pause or resume.',
    },
    {
      question: 'What keyboard shortcuts are supported in prompter mode?',
      answer:
        'Press Space to play or pause, Up/Down (or Right/Left) arrows to adjust scroll speed, M to toggle Mirror Mode, R to restart from the top, and Esc to exit fullscreen while keeping your script and settings intact.',
    },
    {
      question: 'Can it handle long scripts like 5,000+ words or characters?',
      answer:
        'Yes. The scroll engine updates scroll position directly via DOM refs without triggering 60fps React re-renders, keeping long scripts smooth and responsive from start to finish.',
    },
  ],
}

const ZH_COPY: TeleprompterCopy = {
  hero: {
    title: '在线提词器',
    intro:
      '支持全屏匀速滚动与镜像翻转（适配反射玻璃提词器）的纯浏览器提词工具。粘贴口播文稿或导入 .txt 文件即可开录，草稿自动保存在本地，不上传服务器。',
    privacyBadge: '纯浏览器本地运行 · 草稿自动保存 · 无需登录不上传',
  },
  editor: {
    cardTitle: '口播文稿',
    placeholder:
      '在此输入或粘贴你的口播文稿……\n\n小提示：段落之间留空行，录制时更容易把握停顿与换气节奏。',
    ariaLabel: '提词器文稿输入框',
    importTxt: '导入 .txt',
    loadSample: '载入示例文稿',
    clear: '清空',
    startButton: '进入提词模式',
    draftSaved: '草稿已自动保存在本地',
    importError: '无法读取该文件，请选择纯文本（.txt）文件。',
    emptyNotice: '请先输入文稿或载入示例文稿后再进入提词模式。',
    stats: (chars, words, durationLabel) =>
      `共 ${chars.toLocaleString()} 字符 · ${words.toLocaleString()} 字/词 · 预计朗读 ${durationLabel}`,
    formatDuration: (seconds) => {
      if (seconds <= 0) return '0 秒'
      const mins = Math.floor(seconds / 60)
      const secs = seconds % 60
      if (mins === 0) return `${secs} 秒`
      return secs > 0 ? `${mins} 分 ${secs} 秒` : `${mins} 分钟`
    },
    sampleScript: `大家好，欢迎回到今天的节目！现在你看到的是一款零干扰、纯浏览器运行的在线提词器。

放松肩膀，眼睛自然看向前方镜头，按照平时的语速娓娓道来就可以。

不管你的屏幕是 60Hz 还是 120Hz 高刷，滚动速度都基于时间增量精准控制，5000 字长文稿全程匀速顺滑、不漂移。

录制中途如果想停下来换气或即兴发挥，按一下空格键（手机端轻触屏幕）即可立刻暂停，再按一次从同一位置无缝继续。

如果你正在使用分光反射玻璃提词器，打开「镜像模式」即可水平翻转文字，透过玻璃看到的正是清晰正向的台词。

字号、行距、滚速以及黑底白字 / 白底黑字都可以随时调节，按 Esc 退出全屏后，你的文稿和所有设置都会完整保留。`,
  },
  settings: {
    cardTitle: '提词参数设置',
    speedLabel: '滚动速度',
    speedLevelValue: (level, max) => `${level} / ${max} 档`,
    speedDescriptors: [
      '极慢',
      '较慢',
      '舒缓',
      '稳健',
      '自然',
      '稍快',
      '较快',
      '快速',
      '极快',
      '最高速',
    ],
    fontSizeLabel: '字号大小',
    lineHeightLabel: '行距倍数',
    mirrorLabel: '镜像模式（水平翻转）',
    mirrorHint: '开启后文字水平翻转，供分光反射玻璃提词器使用。',
    mirrorOn: '已开启镜像',
    mirrorOff: '正常方向',
    themeLabel: '配色模式',
    themeDark: '黑底白字',
    themeLight: '白底黑字',
    resetButton: '恢复默认',
    previewTitle: '实时预览',
    previewEmpty: '输入文稿后，这里会实时预览字号、配色与镜像效果。',
    previewMirroredBadge: '镜像翻转中 (scaleX -1)',
  },
  prompter: {
    countdownHint: '准备就绪，倒计时结束后自动开始滚动',
    skipCountdown: '立即开始',
    play: '继续',
    pause: '暂停',
    restart: '重头开始',
    exit: '退出',
    mirror: '镜像',
    themeDark: '黑底',
    themeLight: '白底',
    speedShort: '速度',
    fontShort: '字号',
    hideControls: '收起栏',
    showControls: '控制栏',
    endOfScript: '已滚动至文稿末尾',
    fullscreenFallbackNote: '整页提词模式',
    shortcutsHint: '空格：播放/暂停 · ↑/↓：调速 · M：镜像 · R：重头 · Esc：退出',
    slowerAria: '减慢滚动速度',
    fasterAria: '加快滚动速度',
    smallerFontAria: '减小字号',
    largerFontAria: '增大字号',
  },
  sections: {
    features: '核心特性',
    steps: '使用步骤',
    scenarios: '适用场景',
    faqs: '常见问题',
  },
  features: [
    {
      title: '帧率无关匀速滚动',
      description:
        '基于 requestAnimationFrame 与时间增量浮点累计驱动，5000 字以上长稿全程丝滑流畅，暂停/继续位置精确不跳动。',
    },
    {
      title: '反射玻璃镜像模式',
      description:
        '一键水平翻转文字（scaleX -1），直接适配单反/手机分光玻璃提词器支架；镜像状态下速度、字号与配色设置同样实时生效。',
    },
    {
      title: '本地自动存草稿',
      description:
        '文稿与提词设置自动保存在浏览器 localStorage，刷新页面或 Esc 退出后自动恢复，内容绝不上传任何服务器。',
    },
    {
      title: '电脑与手机全端适配',
      description:
        '优先调用原生 Fullscreen API，在不支持全屏的移动端浏览器自动降级为整页无干扰模式，触屏大按钮与键盘快捷键兼备。',
    },
  ],
  steps: [
    {
      step: '01',
      title: '输入文稿或导入 .txt',
      description:
        '在文本框内粘贴或编写口播稿，也可以直接导入本地 .txt 文本文件，输入内容会自动保存为本地草稿。',
    },
    {
      step: '02',
      title: '调整语速、字号与镜像',
      description:
        '10 档手感速度滑杆自由调节，设置舒适的字号、行距与黑白配色；使用反射玻璃提词器时一键开启镜像模式。',
    },
    {
      step: '03',
      title: '全屏倒计时开录',
      description:
        '点击「进入提词模式」，3 秒倒计时后自动匀速滚动，顶部细进度条实时显示进度。按空格随时暂停，按 Esc 返回编辑。',
    },
  ],
  scenarios: [
    {
      title: '短视频与口播博主',
      description:
        'B站、抖音、小红书、YouTube 口播录制时视线紧贴镜头，减少忘词卡顿与重拍次数。',
    },
    {
      title: '分光反射玻璃提词器',
      description:
        '将手机或平板平放在 45° 反射玻璃下方，开启镜像模式即可在镜头前看到清晰正向的台词。',
    },
    {
      title: '直播带货与线上课程',
      description:
        '直播脚本、产品卖点与课程大纲一目了然，黑底白字低反光，长时间观看不刺眼。',
    },
    {
      title: '线上汇报与演讲排练',
      description:
        '把提词窗口贴近电脑摄像头，支持随时调速与一键重头，排练演讲节奏更从容。',
    },
  ],
  faqs: [
    {
      question: '什么是镜像模式？什么时候需要打开？',
      answer:
        '镜像模式会将提词文字进行水平左右翻转。当你使用物理分光玻璃提词器（将手机或平板屏幕朝上放置，通过 45° 玻璃反射到镜头前）时，开启镜像模式后透过玻璃看到的文字才是正向可读的。底部控制栏保持正向显示，方便你正常点击操作。',
    },
    {
      question: '我的口播文稿会上传到服务器吗？',
      answer:
        '不会。本工具完全在你的浏览器本地运行，文稿和速度/字号等参数仅保存在浏览器本地 localStorage 中以便刷新恢复，不经过任何服务器传输，也可随时一键清空。',
    },
    {
      question: '高刷屏幕（120Hz/144Hz）上滚动会变快吗？长文稿会卡顿或漂移吗？',
      answer:
        '不会。滚动引擎使用 requestAnimationFrame 结合帧间隔时间（deltaTime）和浮点位置累计器，无论 60Hz 还是 144Hz 屏幕每秒滚动的像素距离完全一致；同时直接操作 DOM 滚动而不触发高频 React 重渲染，5000 字以上长稿也能稳定流畅、暂停再继续不跳位。',
    },
    {
      question: '手机或 iPad 上可以使用吗？',
      answer:
        '可以。如果移动端浏览器（如 iOS Safari）限制原生 Fullscreen API，工具会自动无缝降级为覆盖全视口的整页提词模式，且提词界面内绝不显示广告。按钮与调速滑杆均针对触屏尺寸优化，轻触文稿区即可暂停/继续。',
    },
    {
      question: '提词模式下支持哪些键盘快捷键？',
      answer:
        '空格键（Space）：播放 / 暂停；方向键上/下（或右/左）：加减滚动速度；M 键：切换镜像模式；R 键：重头开始；Esc 键：退出提词模式并完整保留文稿与设置。',
    },
    {
      question: '为什么进入提词模式后会有 3 秒倒计时？',
      answer:
        '3 秒倒计时方便你在点击开始后有充足时间把视线移回摄像头、调整坐姿或按下相机录制键；如果你想立刻开始滚动，也可以直接点击倒计时界面上的「立即开始」或按空格键跳过。',
    },
  ],
}

export function getTeleprompterCopy(locale: Locale): TeleprompterCopy {
  return locale === 'zh' ? ZH_COPY : EN_COPY
}
