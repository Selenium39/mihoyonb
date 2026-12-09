import type { Locale } from '@/lib/i18n'

export interface AudioMergeCopy {
  badge: string
  h1: string
  intro: string
  limitBadges: string[]
  dropzone: {
    title: string
    subtitle: string
    button: string
    addMoreButton: string
    formatsNote: string
    limitsNote: string
    decoding: string
  }
  errors: {
    fileTooLarge: (name: string, mb: string) => string
    durationTooLong: (name: string, mins: string) => string
    mergedTooLong: string
    decodeFailed: (name: string) => string
    needTwoTracks: string
    exportFailed: string
  }
  trackList: {
    title: (count: number) => string
    clearAll: string
    moveUp: string
    moveDown: string
    remove: string
    mono: string
    stereo: string
    channels: (n: number) => string
    reorderHint: string
  }
  settings: {
    title: string
    modeLabel: string
    concatLabel: string
    concatDesc: string
    crossfadeLabel: string
    crossfadeDesc: string
    crossfadeDurationLabel: string
    crossfadeHint: string
    gapDurationLabel: string
    gapHint: string
    totalDurationLabel: string
    trackCountLabel: (n: number) => string
  }
  preview: {
    title: string
    play: string
    pause: string
    stop: string
    waveformHint: string
  }
  exportSection: {
    title: string
    wavButton: string
    wavHint: string
    mp3Button: string
    mp3BitrateLabel: string
    mp3Encoding: (pct: number) => string
    mp3Hint: string
    exportedMessage: (name: string) => string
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

export const AUDIO_MERGE_COPY: Record<Locale, AudioMergeCopy> = {
  en: {
    badge: '100% Browser-Local · Nothing Uploaded',
    h1: 'Audio Merger — Combine & Join Audio Files Online Free',
    intro:
      'Join multiple MP3, WAV, M4A, or OGG files into one seamless track right in your browser. Reorder clips, add optional silence gaps or smooth equal-power crossfades, preview the combined waveform, and export WAV or MP3 with zero uploads.',
    limitBadges: ['No server upload', 'Crossfade or gap', 'WAV & MP3 export', 'Up to 100 MB · 30 min'],
    dropzone: {
      title: 'Drop audio files here to merge',
      subtitle: 'Or click to select multiple files from your device',
      button: 'Choose Audio Files',
      addMoreButton: 'Add More Files',
      formatsNote: 'Supports MP3, WAV, M4A, OGG, AAC, WEBM and other browser-decodable audio formats.',
      limitsNote: 'Processed locally on your device · Max 100 MB per file, max 30 minutes total duration.',
      decoding: 'Decoding audio files in your browser…',
    },
    errors: {
      fileTooLarge: (name, mb) =>
        `"${name}" is ${mb} MB, which exceeds the 100 MB browser-local limit. Please use files under 100 MB.`,
      durationTooLong: (name, mins) =>
        `"${name}" is ${mins} minutes long, which exceeds the 30-minute limit.`,
      mergedTooLong:
        'Combined audio exceeds the 30-minute browser-local limit. Remove some clips or shorten gaps.',
      decodeFailed: (name) =>
        `Could not decode "${name}" in your browser. Please try a standard MP3, WAV, OGG, or M4A file.`,
      needTwoTracks: 'Add at least 2 audio files to merge.',
      exportFailed: 'Export failed. Please try again or export as WAV.',
    },
    trackList: {
      title: (count) => `Audio Tracks (${count})`,
      clearAll: 'Clear all',
      moveUp: 'Move up',
      moveDown: 'Move down',
      remove: 'Remove',
      mono: 'Mono',
      stereo: 'Stereo',
      channels: (n) => `${n} ch`,
      reorderHint: 'Drag rows or use arrows to change merge order.',
    },
    settings: {
      title: 'Transition & Spacing',
      modeLabel: 'Transition Mode',
      concatLabel: 'Direct Concat',
      concatDesc: 'Join clips end-to-end with an optional uniform silence gap.',
      crossfadeLabel: 'Crossfade',
      crossfadeDesc: 'Overlap adjacent clips with a smooth equal-power fade.',
      crossfadeDurationLabel: 'Crossfade Duration',
      crossfadeHint: '0 to 5 seconds. Automatically clamped to half of the shorter adjacent clip.',
      gapDurationLabel: 'Silence Gap Between Clips',
      gapHint: '0 to 3 seconds of silence inserted between each track.',
      totalDurationLabel: 'Total Merged Duration',
      trackCountLabel: (n) => `${n} track${n === 1 ? '' : 's'}`,
    },
    preview: {
      title: 'Merged Audio Preview',
      play: 'Play Preview',
      pause: 'Pause',
      stop: 'Stop',
      waveformHint: 'Click anywhere on the waveform to jump and inspect transitions',
    },
    exportSection: {
      title: 'Export Merged Audio',
      wavButton: 'Download WAV',
      wavHint: 'Uncompressed 16-bit PCM (audio-merged.wav). Instant lossless export.',
      mp3Button: 'Download MP3',
      mp3BitrateLabel: 'Bitrate',
      mp3Encoding: (pct) => `Encoding MP3… ${pct}%`,
      mp3Hint: 'Choose 128, 192, or 320 kbps (audio-merged.mp3). Encoder loads on demand.',
      exportedMessage: (name) => `Downloaded ${name}.`,
    },
    seo: {
      stepsTitle: 'How to Merge Audio Files Online in 3 Steps',
      steps: [
        {
          title: 'Add and order your audio clips',
          description:
            'Drop multiple MP3, WAV, M4A, or OGG files onto the page. Drag or click the arrows to arrange the exact playback sequence.',
        },
        {
          title: 'Choose direct join or smooth crossfade',
          description:
            'Use Direct Concat with an optional 0–3 second silence gap, or switch to Equal-Power Crossfade (0–5 seconds) for seamless transitions.',
        },
        {
          title: 'Preview and export locally',
          description:
            'Play the merged waveform to check every transition, then download as lossless 16-bit WAV or MP3 (128 / 192 / 320 kbps).',
        },
      ],
      featuresTitle: 'Built for Clean, Pop-Free Audio Joining',
      featuresIntro:
        'Clips from different recorders often have mismatched sample rates or mono/stereo channels. Our browser engine normalizes them automatically.',
      features: [
        {
          name: 'Auto Sample-Rate & Channel Alignment',
          defaultVal: 'Automatic',
          description:
            'Mix mono voice memos with stereo music tracks effortlessly—tracks are resampled and channel-matched before joining.',
        },
        {
          name: 'Equal-Power Crossfade',
          defaultVal: '0 – 5 s',
          description:
            'Uses a cosine/sine gain curve so loudness stays constant across overlapping segments without clicks or volume dips.',
        },
        {
          name: 'Uniform Silence Gap',
          defaultVal: '0 – 3 s',
          description:
            'Insert consistent pauses between podcast chapters, audiobook sections, or language learning phrases.',
        },
      ],
      privacyTitle: '100% Private — Zero Server Uploads',
      privacyBody:
        'All decoding, resampling, crossfading, and MP3/WAV encoding run locally inside your browser using Web Audio API. Your recordings never leave your device.',
      limitsTitle: 'Supported Formats & Limits',
      limitsBody:
        'Supports any audio format your browser can decode (MP3, WAV, M4A, OGG, AAC, WEBM). Single files up to 100 MB and combined duration up to 30 minutes are supported.',
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          question: 'Can I merge audio files with different formats or sample rates?',
          answer:
            'Yes. You can combine an MP3, a WAV, and an OGG file in one merge. The engine automatically resamples all tracks to the highest sample rate and aligns mono/stereo channels.',
        },
        {
          question: 'Why does crossfade reduce the total duration?',
          answer:
            'Crossfading overlaps the end of one track with the beginning of the next so they blend smoothly. Each overlap reduces the total duration by the crossfade length.',
        },
        {
          question: 'Will there be clicks or pops where two clips meet?',
          answer:
            'No. Crossfade mode uses a smooth equal-power cosine/sine curve, and direct concatenation applies a subtle 1 ms micro-fade at splice points when gap is 0.',
        },
        {
          question: 'Are my audio files uploaded to a server?',
          answer:
            'Never. Everything happens locally in your browser memory, and the tool keeps working even after you disconnect from the internet.',
        },
      ],
      relatedTitle: 'More Free Browser Audio Tools',
      relatedLinks: [
        {
          title: 'Audio Splitter',
          description: 'Split a long audio file by custom markers, equal parts, or fixed duration and export as ZIP.',
          href: '/audio-split',
          cta: 'Open Audio Splitter',
        },
        {
          title: 'Audio Converter',
          description: 'Convert MP3, WAV, OGG, M4A, or WEBM to MP3 or WAV locally in your browser.',
          href: '/audio-convert',
          cta: 'Open Audio Converter',
        },
        {
          title: 'Audio Trimmer',
          description: 'Trim, cut, mute sections, and add fade-in/fade-out on an interactive waveform.',
          href: '/audio-trimmer',
          cta: 'Open Audio Trimmer',
        },
        {
          title: 'Remove Silence from Audio',
          description: 'Automatically detect and remove long pauses from podcasts and voice recordings.',
          href: '/remove-silence',
          cta: 'Open Silence Remover',
        },
      ],
    },
  },
  zh: {
    badge: '100% 浏览器本地处理 · 音频不上传',
    h1: '在线音频合并 — 多段音频拼接与交叉淡化',
    intro:
      '在浏览器本地将多段 MP3、WAV、M4A、OGG 音频合并为一条完整音轨。支持自由调整顺序、设置统一静音间隔或等功率交叉淡化、试听合并波形预览，直接导出无损 WAV 或 MP3，全程不上传服务器。',
    limitBadges: ['不上传服务器', '交叉淡化 / 静音间隔', '导出 WAV & MP3', '单文件 ≤100MB · 总长 ≤30 分钟'],
    dropzone: {
      title: '拖入多个音频文件开始合并',
      subtitle: '或点击从本地一次选择多段音频',
      button: '选择音频文件',
      addMoreButton: '继续添加音频',
      formatsNote: '支持 MP3、WAV、M4A、OGG、AAC、WEBM 等浏览器可解码的常见音频格式。',
      limitsNote: '纯本地 WebAudio 处理 · 单文件不超过 100 MB，合并总时长不超过 30 分钟。',
      decoding: '正在浏览器本地解码音频…',
    },
    errors: {
      fileTooLarge: (name, mb) =>
        `“${name}” 大小为 ${mb} MB，超过 100 MB 的本地处理上限，请换用更小的文件。`,
      durationTooLong: (name, mins) =>
        `“${name}” 时长为 ${mins} 分钟，超过 30 分钟上限。`,
      mergedTooLong:
        '合并后的总时长超过 30 分钟上限，请移除部分片段或缩短静音间隔。',
      decodeFailed: (name) =>
        `浏览器无法解码 “${name}”，请尝试常见的 MP3、WAV、OGG 或 M4A 文件。`,
      needTwoTracks: '请至少添加 2 段音频后再合并。',
      exportFailed: '导出失败，请重试或改用 WAV 格式导出。',
    },
    trackList: {
      title: (count) => `待合并音轨（${count} 段）`,
      clearAll: '清空列表',
      moveUp: '上移',
      moveDown: '下移',
      remove: '删除',
      mono: '单声道',
      stereo: '立体声',
      channels: (n) => `${n} 声道`,
      reorderHint: '支持拖拽排序或点击上下箭头调整先后顺序。',
    },
    settings: {
      title: '衔接方式与间隔设置',
      modeLabel: '衔接方式',
      concatLabel: '直接拼接',
      concatDesc: '首尾依次拼接，可选在相邻片段间插入统一静音间隔。',
      crossfadeLabel: '交叉淡化',
      crossfadeDesc: '相邻片段重叠并做等功率淡出淡入，过渡平滑无断崖。',
      crossfadeDurationLabel: '交叉淡化时长',
      crossfadeHint: '0–5 秒可选；若相邻片段较短，会自动限制在较短片段时长的一半以内。',
      gapDurationLabel: '统一静音间隔',
      gapHint: '在每两段音频之间插入 0–3 秒的静音停顿。',
      totalDurationLabel: '合并后总时长',
      trackCountLabel: (n) => `共 ${n} 段音频`,
    },
    preview: {
      title: '合并预览波形',
      play: '试听合并预览',
      pause: '暂停',
      stop: '停止',
      waveformHint: '点击波形任意位置跳转，快速检查每处衔接效果',
    },
    exportSection: {
      title: '导出合并音频',
      wavButton: '导出 WAV',
      wavHint: '无损 16-bit PCM（audio-merged.wav），即刻生成。',
      mp3Button: '导出 MP3',
      mp3BitrateLabel: '码率',
      mp3Encoding: (pct) => `正在编码 MP3… ${pct}%`,
      mp3Hint: '可选 128 / 192 / 320 kbps（audio-merged.mp3），点击时按需加载编码器。',
      exportedMessage: (name) => `已下载 ${name}。`,
    },
    seo: {
      stepsTitle: '三步完成在线音频合并',
      steps: [
        {
          title: '添加多段音频并排序',
          description:
            '拖入或选择多段 MP3、WAV、M4A、OGG 文件，通过拖拽或上下按钮排好播放顺序。',
        },
        {
          title: '选择直接拼接或交叉淡化',
          description:
            '直接拼接支持 0–3 秒统一静音间隔；交叉淡化支持 0–5 秒重叠平滑过渡。',
        },
        {
          title: '试听预览并本地导出',
          description:
            '在合并波形上直接试听衔接处，确认无误后导出无损 WAV 或自选码率 MP3。',
        },
      ],
      featuresTitle: '不同来源音频也能顺滑衔接',
      featuresIntro:
        '来自手机录音、剪辑软件和网课下载的音频往往采样率与声道不一致，本地引擎会自动对齐。',
      features: [
        {
          name: '自动对齐采样率与声道',
          defaultVal: '自动处理',
          description:
            '单声道人声与立体声背景乐可直接合并，引擎会自动重采样并统一声道。',
        },
        {
          name: '等功率交叉淡化',
          defaultVal: '0 – 5 秒',
          description:
            '采用余弦/正弦等功率曲线衔接，过渡自然、无音量塌陷、无爆音。',
        },
        {
          name: '统一静音间隔',
          defaultVal: '0 – 3 秒',
          description:
            '适合播客分节、听力素材或口播合集，自动在段落之间留出一致的呼吸停顿。',
        },
      ],
      privacyTitle: '纯浏览器本地运行，保护隐私',
      privacyBody:
        '解码、重采样、淡化混音与 MP3/WAV 编码全部在浏览器内存中完成，音频文件不会上传到任何服务器。',
      limitsTitle: '支持格式与大小限制',
      limitsBody:
        '支持浏览器可解码的 MP3、WAV、M4A、OGG、AAC、WEBM 等格式；单文件不超过 100 MB，合并总时长不超过 30 分钟。',
      faqTitle: '常见问题',
      faqs: [
        {
          question: '不同格式、不同采样率的音频可以一起合并吗？',
          answer:
            '可以。例如将 MP3、WAV 和 OGG 混在一起合并，引擎会自动统一到最高采样率并对齐单/双声道。',
        },
        {
          question: '为什么选择交叉淡化后总时长会变短？',
          answer:
            '交叉淡化会将上一段的结尾与下一段的开头重叠融合，每处衔接都会按重叠时长扣减总时长。',
        },
        {
          question: '衔接处会出现“咔哒”爆音或断崖吗？',
          answer:
            '不会。交叉淡化使用等功率余弦/正弦过渡曲线；直接拼接且间隔为 0 时也会在接缝处施加 1 毫秒微淡入淡出消除爆音。',
        },
        {
          question: '音频文件会上传到服务器吗？',
          answer:
            '不会。所有处理都在你的设备浏览器中完成，断网后也能继续使用。',
        },
      ],
      relatedTitle: '更多免费浏览器音频工具',
      relatedLinks: [
        {
          title: '在线音频分割',
          description: '按波形时间点、等分 N 段或固定时长切分音频，支持单段下载与一键 ZIP 打包。',
          href: '/zh/audio-split',
          cta: '打开音频分割',
        },
        {
          title: '音频格式转换',
          description: '将 MP3、WAV、OGG、M4A、WEBM 等音频本地转为 MP3 或 WAV。',
          href: '/zh/audio-convert',
          cta: '打开格式转换',
        },
        {
          title: '在线音频剪切',
          description: '在波形上拖动选区，精准保留、删除片段、局部静音或添加淡入淡出。',
          href: '/zh/audio-trimmer',
          cta: '打开音频剪切',
        },
        {
          title: '去除音频静音',
          description: '自动检测并剪掉播客与口播录音中的长空白停顿。',
          href: '/zh/remove-silence',
          cta: '打开去除静音',
        },
      ],
    },
  },
}
