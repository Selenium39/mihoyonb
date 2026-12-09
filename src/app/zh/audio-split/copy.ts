import type { Locale } from '@/lib/i18n'

export interface AudioSplitCopy {
  badge: string
  h1: string
  intro: string
  limitBadges: string[]
  dropzone: {
    title: string
    subtitle: string
    button: string
    formatsNote: string
    limitsNote: string
    decoding: string
  }
  errors: {
    fileTooLarge: (mb: string) => string
    durationTooLong: (mins: string) => string
    decodeFailed: string
    invalidSplitPoint: string
    exportFailed: string
  }
  fileBar: {
    mono: string
    stereo: string
    channels: (n: number) => string
    changeFile: string
  }
  player: {
    play: string
    pause: string
    stop: string
    waveformHintPoints: string
    waveformHintAuto: string
  }
  modeSection: {
    title: string
    modePointsLabel: string
    modePointsDesc: string
    modeEqualLabel: string
    modeEqualDesc: string
    equalByCountLabel: string
    equalByDurationLabel: string
    partCountLabel: string
    chunkSecLabel: string
    addPointLabel: string
    addPointButton: string
    addAtPlayheadButton: string
    clearPointsButton: string
    pointsListLabel: (count: number) => string
    noPointsHint: string
  }
  segments: {
    title: (count: number) => string
    formatLabel: string
    bitrateLabel: string
    downloadAllZip: string
    zippingProgress: (done: number, total: number) => string
    playSegment: string
    stopSegment: string
    downloadSegment: string
    segmentLabel: (index: number) => string
    exportedSegmentMessage: (name: string) => string
    exportedZipMessage: (name: string, count: number) => string
  }
  seo: {
    stepsTitle: string
    steps: Array<{ title: string; description: string }>
    featuresTitle: string
    featuresIntro: string
    features: Array<{ name: string; defaultVal?: string; description: string }>
    privacyTitle: string
    privacyBody: string
    limitsTitle: string
    limitsBody: string
    faqTitle: string
    faqs: Array<{ question: string; answer: string }>
    relatedTitle: string
    relatedLinks: Array<{ title: string; description: string; href: string; cta: string }>
  }
}

export const AUDIO_SPLIT_COPY: Record<Locale, AudioSplitCopy> = {
  en: {
    badge: '100% Browser-Local · Nothing Uploaded',
    h1: 'Audio Splitter — Split Audio into Parts Online Free',
    intro:
      'Cut a long MP3, WAV, M4A, or OGG file into multiple segments right in your browser. Click the waveform to drop custom split markers, divide into N equal parts, or slice by fixed duration—then preview each clip and download individually or all at once in a ZIP archive.',
    limitBadges: ['No server upload', 'Custom markers or equal split', 'Batch ZIP export', 'Up to 100 MB · 30 min'],
    dropzone: {
      title: 'Drop an audio file here to split',
      subtitle: 'Or click to choose a file from your device',
      button: 'Choose Audio File',
      formatsNote: 'Supports MP3, WAV, M4A, OGG, AAC, WEBM and other browser-decodable audio formats.',
      limitsNote: 'Processed locally on your device · Max 100 MB file size, max 30 minutes duration.',
      decoding: 'Decoding audio in your browser…',
    },
    errors: {
      fileTooLarge: (mb) =>
        `This file is ${mb} MB, which exceeds the 100 MB browser-local limit. Please use a file under 100 MB.`,
      durationTooLong: (mins) =>
        `This audio is ${mins} minutes long, which exceeds the 30-minute limit. Longer uncompressed audio can exhaust browser memory.`,
      decodeFailed:
        'Could not decode this audio file in your browser. Please try a standard MP3, WAV, OGG, or M4A file.',
      invalidSplitPoint: 'Enter a time strictly between 0 and the total audio duration.',
      exportFailed: 'Export failed. Please try again or switch to WAV format.',
    },
    fileBar: {
      mono: 'Mono',
      stereo: 'Stereo',
      channels: (n) => `${n} ch`,
      changeFile: 'Change file',
    },
    player: {
      play: 'Play',
      pause: 'Pause',
      stop: 'Stop',
      waveformHintPoints: 'Click anywhere on the waveform to add a split marker',
      waveformHintAuto: 'Click anywhere on the waveform to seek and preview',
    },
    modeSection: {
      title: 'Split Mode',
      modePointsLabel: 'By Time Points',
      modePointsDesc: 'Click the waveform or type exact timestamps to place custom cut markers.',
      modeEqualLabel: 'Equal Split',
      modeEqualDesc: 'Divide automatically into N equal parts or fixed-length chunks.',
      equalByCountLabel: 'By number of parts (N)',
      equalByDurationLabel: 'By fixed duration (seconds)',
      partCountLabel: 'Number of parts',
      chunkSecLabel: 'Seconds per part',
      addPointLabel: 'Add split point (s)',
      addPointButton: 'Add Marker',
      addAtPlayheadButton: 'Split at Playhead',
      clearPointsButton: 'Clear Markers',
      pointsListLabel: (count) => `Split markers (${count})`,
      noPointsHint: 'No split markers yet. Click the waveform or enter a timestamp above to split into multiple parts.',
    },
    segments: {
      title: (count) => `Generated Segments (${count})`,
      formatLabel: 'Export Format',
      bitrateLabel: 'MP3 Bitrate',
      downloadAllZip: 'Download All (ZIP)',
      zippingProgress: (done, total) => `Packaging ZIP… (${done}/${total})`,
      playSegment: 'Play',
      stopSegment: 'Stop',
      downloadSegment: 'Download',
      segmentLabel: (index) => `Part ${index}`,
      exportedSegmentMessage: (name) => `Downloaded ${name}.`,
      exportedZipMessage: (name, count) => `Downloaded ${name} with ${count} audio files.`,
    },
    seo: {
      stepsTitle: 'How to Split Audio Online in 3 Steps',
      steps: [
        {
          title: 'Load your audio file locally',
          description:
            'Drop an MP3, WAV, M4A, or OGG file onto the page. It decodes in seconds inside your browser without uploading.',
        },
        {
          title: 'Place markers or choose equal split',
          description:
            'Click the waveform to drop exact split points, or switch to Equal Split to divide into N equal tracks or fixed X-second clips.',
        },
        {
          title: 'Preview and export segments or ZIP',
          description:
            'Listen to any segment to verify cut accuracy, download individual clips, or export every part together in a single ZIP archive.',
        },
      ],
      featuresTitle: 'Flexible Audio Slicing with Sample-Level Accuracy',
      featuresIntro:
        'Whether you are splitting a long podcast into chapters, slicing voice samples, or breaking up a recording for social clips, every cut is sample-accurate.',
      features: [
        {
          name: 'Interactive Waveform Markers',
          defaultVal: 'Click to split',
          description:
            'Click directly on the waveform or enter exact timestamps down to hundredths of a second.',
        },
        {
          name: 'Equal Parts & Fixed Chunks',
          defaultVal: 'N parts / X sec',
          description:
            'Automatically slice a recording into equal halves, thirds, quarters, or fixed 30s / 60s chunks.',
        },
        {
          name: 'Numbered ZIP Export',
          defaultVal: 'WAV / MP3',
          description:
            'All exported files are automatically named with padded part numbers and start/end time ranges.',
        },
      ],
      privacyTitle: '100% Private — Processed on Your Device',
      privacyBody:
        'Splitting, waveform rendering, MP3/WAV encoding, and ZIP archiving all happen locally inside your browser. Your files are never sent to any server.',
      limitsTitle: 'Supported Formats & Limits',
      limitsBody:
        'Works with MP3, WAV, M4A, OGG, AAC, and WEBM files up to 100 MB and 30 minutes long.',
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          question: 'How accurate are the split points?',
          answer:
            'Splits are computed directly on decoded PCM sample indices, giving sub-millisecond accuracy on WAV exports and standard frame-level accuracy on MP3 exports.',
        },
        {
          question: 'How are files named inside the exported ZIP?',
          answer:
            'Each segment is named with your original filename, a zero-padded part number, and its start/end timestamp (for example: lecture-part01-00m00s000_05m00s000.mp3).',
        },
        {
          question: 'Can I preview each segment before downloading?',
          answer:
            'Yes. Every row in the segment list has its own Play/Stop button so you can audition each clip before downloading or zipping.',
        },
        {
          question: 'Are my files uploaded anywhere?',
          answer:
            'No. All decoding, splitting, and ZIP packaging run 100% locally in your browser.',
        },
      ],
      relatedTitle: 'More Free Browser Audio Tools',
      relatedLinks: [
        {
          title: 'Audio Merger',
          description: 'Join multiple audio files with optional silence gaps or equal-power crossfades.',
          href: '/audio-merge',
          cta: 'Open Audio Merger',
        },
        {
          title: 'Audio Converter',
          description: 'Convert MP3, WAV, OGG, M4A, or WEBM to MP3 or WAV locally in your browser.',
          href: '/audio-convert',
          cta: 'Open Audio Converter',
        },
        {
          title: 'Audio Trimmer',
          description: 'Keep or delete a selected region, mute sections, and add fade-in/fade-out.',
          href: '/audio-trimmer',
          cta: 'Open Audio Trimmer',
        },
        {
          title: 'Remove Silence from Audio',
          description: 'Automatically detect and strip long pauses from podcasts and voiceovers.',
          href: '/remove-silence',
          cta: 'Open Silence Remover',
        },
      ],
    },
  },
  zh: {
    badge: '100% 浏览器本地处理 · 音频不上传',
    h1: '在线音频分割 — 按时间点或等分切分并打包 ZIP',
    intro:
      '在浏览器本地将长音频精准切分为多段。支持在波形上点击添加多个分割点，或按段数 N 等分 / 每段固定时长 X 秒自动切分；可逐段试听、单段下载，或一键打包全部导出 ZIP，文件不上传服务器。',
    limitBadges: ['不上传服务器', '时间点 / 等分切分', '一键导出 ZIP', '单文件 ≤100MB · ≤30 分钟'],
    dropzone: {
      title: '拖入音频文件开始分割',
      subtitle: '或点击从本地选择音频文件',
      button: '选择音频文件',
      formatsNote: '支持 MP3、WAV、M4A、OGG、AAC、WEBM 等浏览器可解码的常见音频格式。',
      limitsNote: '纯本地 WebAudio 处理 · 单文件不超过 100 MB，时长不超过 30 分钟。',
      decoding: '正在浏览器本地解码音频…',
    },
    errors: {
      fileTooLarge: (mb) =>
        `文件大小为 ${mb} MB，超过 100 MB 的浏览器本地处理上限，请换用更小的文件。`,
      durationTooLong: (mins) =>
        `音频时长为 ${mins} 分钟，超过 30 分钟上限。过长的未压缩音频容易占满浏览器内存。`,
      decodeFailed:
        '浏览器无法解码该音频文件，请尝试常见的 MP3、WAV、OGG 或 M4A 格式。',
      invalidSplitPoint: '请输入大于 0 且小于音频总时长的时间点（秒）。',
      exportFailed: '导出失败，请重试或切换为 WAV 格式导出。',
    },
    fileBar: {
      mono: '单声道',
      stereo: '立体声',
      channels: (n) => `${n} 声道`,
      changeFile: '更换文件',
    },
    player: {
      play: '播放',
      pause: '暂停',
      stop: '停止',
      waveformHintPoints: '点击波形任意位置即可添加分割点',
      waveformHintAuto: '点击波形任意位置跳转试听',
    },
    modeSection: {
      title: '分割方式',
      modePointsLabel: '按时间点分割',
      modePointsDesc: '在波形上点击或输入秒数添加多个分割点，自由切分任意段落。',
      modeEqualLabel: '等分切分',
      modeEqualDesc: '按指定段数 N 等分，或按每段固定时长 X 秒自动切分。',
      equalByCountLabel: '按段数等分（N 段）',
      equalByDurationLabel: '按每段时长切分（X 秒）',
      partCountLabel: '切分段数',
      chunkSecLabel: '每段时长（秒）',
      addPointLabel: '手动添加分割点（秒）',
      addPointButton: '添加分割点',
      addAtPlayheadButton: '在当前播放位置添加',
      clearPointsButton: '清空分割点',
      pointsListLabel: (count) => `已添加分割点（${count} 个）`,
      noPointsHint: '还没有分割点，点击上方波形或输入秒数添加分割点即可切分多段。',
    },
    segments: {
      title: (count) => `分段列表（共 ${count} 段）`,
      formatLabel: '导出格式',
      bitrateLabel: 'MP3 码率',
      downloadAllZip: '全部导出 ZIP',
      zippingProgress: (done, total) => `正在打包 ZIP…（${done}/${total}）`,
      playSegment: '试听',
      stopSegment: '停止',
      downloadSegment: '下载',
      segmentLabel: (index) => `第 ${index} 段`,
      exportedSegmentMessage: (name) => `已下载 ${name}。`,
      exportedZipMessage: (name, count) => `已打包下载 ${name}（包含 ${count} 段音频）。`,
    },
    seo: {
      stepsTitle: '三步完成在线音频分割',
      steps: [
        {
          title: '本地打开音频文件',
          description:
            '拖入或选择 MP3、WAV、M4A、OGG 等音频文件，直接在浏览器解码，无需等待上传。',
        },
        {
          title: '设置时间点或等分规则',
          description:
            '在波形上点击添加多个分割点，或切换到“等分切分”按段数 N 或每段 X 秒自动切片。',
        },
        {
          title: '逐段试听并导出 ZIP',
          description:
            '核对每段起止时间并试听，支持单段下载或一键打包全部导出 ZIP。',
        },
      ],
      featuresTitle: '采样级精准切分，批量导出省心',
      featuresIntro:
        '无论是将播客/网课按章节拆段，还是把长录音切成固定时长素材，都能在本地快速完成。',
      features: [
        {
          name: '波形点击打点',
          defaultVal: '精准到 0.01s',
          description:
            '直接在可视化波形上点击添加分割点，也可输入精确秒数或在播放头位置一键打点。',
        },
        {
          name: '等分 N 段 / 固定时长',
          defaultVal: '自动计算',
          description:
            '一键均分为指定段数，或按每段 30 秒、60 秒等固定时长批量切片。',
        },
        {
          name: '序号 + 时间区间命名 ZIP',
          defaultVal: 'WAV / MP3',
          description:
            '打包导出时自动为每段加上补零序号与起止时间区间，整理文件一目了然。',
        },
      ],
      privacyTitle: '纯浏览器本地处理，隐私安全',
      privacyBody:
        '音频解码、切分、WAV/MP3 编码与 ZIP 打包全部在本地浏览器完成，音频不会离开你的设备。',
      limitsTitle: '支持格式与大小限制',
      limitsBody:
        '支持 MP3、WAV、M4A、OGG、AAC、WEBM 等常见音频格式，单文件不超过 100 MB、时长不超过 30 分钟。',
      faqTitle: '常见问题',
      faqs: [
        {
          question: '分割点的时间精度有多高？',
          answer:
            '切分直接在解码后的 PCM 采样点上进行，WAV 导出误差小于 1 毫秒，MP3 导出在标准帧精度内（远小于 50ms）。',
        },
        {
          question: '导出的 ZIP 里的文件是怎么命名的？',
          answer:
            '每段文件都会自动带上原文件名、补零序号以及起止时间区间，例如 lecture-part01-00m00s000_05m00s000.mp3。',
        },
        {
          question: '导出前可以单独试听某一段吗？',
          answer:
            '可以。分段列表中每一行都有独立的试听与单段下载按钮，方便确认切点是否合适。',
        },
        {
          question: '文件会上传到服务器吗？',
          answer:
            '不会。全部处理都在你的浏览器本地运行，不上传服务器，断网后也能正常使用。',
        },
      ],
      relatedTitle: '更多免费浏览器音频工具',
      relatedLinks: [
        {
          title: '在线音频合并',
          description: '将多段音频按顺序拼接或交叉淡化合并为一条音轨。',
          href: '/zh/audio-merge',
          cta: '打开音频合并',
        },
        {
          title: '音频格式转换',
          description: '在浏览器本地将 MP3、WAV、OGG、M4A、WEBM 互转为 MP3 或 WAV。',
          href: '/zh/audio-convert',
          cta: '打开格式转换',
        },
        {
          title: '在线音频剪切',
          description: '拖动波形选区保留或删除片段、局部静音、添加淡入淡出。',
          href: '/zh/audio-trimmer',
          cta: '打开音频剪切',
        },
        {
          title: '去除音频静音',
          description: '自动检测并剪掉播客与口播录音中的长停顿。',
          href: '/zh/remove-silence',
          cta: '打开去除静音',
        },
      ],
    },
  },
}
