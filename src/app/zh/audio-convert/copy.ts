import type { Locale } from '@/lib/i18n'

export interface AudioConvertCopy {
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
    decodeUnsupported: (format: string) => string
    exportFailed: string
  }
  fileBar: {
    mono: string
    stereo: string
    channels: (n: number) => string
    changeFile: string
    inputFormatLabel: string
    inputSizeLabel: string
    durationLabel: string
  }
  player: {
    play: string
    pause: string
    stop: string
    waveformHint: string
  }
  convertSection: {
    title: string
    targetFormatLabel: string
    mp3OptionTitle: string
    mp3OptionDesc: string
    wavOptionTitle: string
    wavOptionDesc: string
    bitrateLabel: string
    convertButton: (format: string) => string
    convertingMp3: (pct: number) => string
    convertingWav: string
    resultTitle: string
    beforeLabel: string
    afterLabel: string
    formatField: string
    sizeField: string
    durationField: string
    downloadAgainButton: (name: string) => string
    convertedMessage: (name: string) => string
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

export const AUDIO_CONVERT_COPY: Record<Locale, AudioConvertCopy> = {
  en: {
    badge: '100% Browser-Local · Nothing Uploaded',
    h1: 'Audio Converter — Convert MP3, WAV, OGG, M4A Online Free',
    intro:
      'Convert MP3, WAV, OGG, WEBM, M4A, or FLAC audio to MP3 (128 / 192 / 320 kbps) or lossless 16-bit WAV directly inside your browser. Inspect the waveform, compare file size and duration before and after conversion, and download instantly with zero uploads.',
    limitBadges: ['No server upload', 'MP3 & WAV output', 'Before/after size & duration', 'Up to 100 MB · 30 min'],
    dropzone: {
      title: 'Drop an audio file here to convert',
      subtitle: 'Or click to choose a file from your device',
      button: 'Choose Audio File',
      formatsNote: 'Accepts MP3, WAV, OGG, WEBM, M4A, AAC, FLAC (depends on your browser decoder support).',
      limitsNote: 'Processed locally on your device · Max 100 MB file size, max 30 minutes duration.',
      decoding: 'Decoding audio in your browser…',
    },
    errors: {
      fileTooLarge: (mb) =>
        `This file is ${mb} MB, which exceeds the 100 MB browser-local limit. Please use a file under 100 MB.`,
      durationTooLong: (mins) =>
        `This audio is ${mins} minutes long, which exceeds the 30-minute limit. Longer uncompressed audio can exhaust browser memory.`,
      decodeUnsupported: (format) =>
        `Your browser could not decode this ${format} file. Because conversion runs 100% locally via Web Audio API, codec support depends on your browser (for example, WMA, ALAC, or OGG on Safari may not be supported). Try Chrome/Edge/Firefox or a standard MP3/WAV/M4A file.`,
      exportFailed: 'Conversion failed. Please try again or switch output format.',
    },
    fileBar: {
      mono: 'Mono',
      stereo: 'Stereo',
      channels: (n) => `${n} ch`,
      changeFile: 'Change file',
      inputFormatLabel: 'Input format',
      inputSizeLabel: 'Original size',
      durationLabel: 'Duration',
    },
    player: {
      play: 'Play',
      pause: 'Pause',
      stop: 'Stop',
      waveformHint: 'Click anywhere on the waveform to seek and preview',
    },
    convertSection: {
      title: 'Output Format & Conversion',
      targetFormatLabel: 'Target Format',
      mp3OptionTitle: 'MP3 (Compressed)',
      mp3OptionDesc: 'Small file size, universal playback. Choose 128, 192, or 320 kbps.',
      wavOptionTitle: 'WAV (16-bit PCM)',
      wavOptionDesc: 'Uncompressed lossless audio, ideal for editing and archiving.',
      bitrateLabel: 'MP3 Bitrate',
      convertButton: (format) => `Convert & Download ${format}`,
      convertingMp3: (pct) => `Encoding MP3… ${pct}%`,
      convertingWav: 'Encoding WAV…',
      resultTitle: 'Conversion Summary',
      beforeLabel: 'Input',
      afterLabel: 'Output',
      formatField: 'Format',
      sizeField: 'File Size',
      durationField: 'Duration',
      downloadAgainButton: (name) => `Download ${name}`,
      convertedMessage: (name) => `Converted and downloaded ${name}.`,
    },
    seo: {
      stepsTitle: 'How to Convert Audio Formats in 3 Steps',
      steps: [
        {
          title: 'Open your audio file locally',
          description:
            'Drop an MP3, WAV, OGG, WEBM, or M4A file onto the page. It decodes right in your browser with no server upload.',
        },
        {
          title: 'Pick MP3 or WAV output',
          description:
            'Select MP3 with your preferred bitrate (128, 192, or 320 kbps) for compact sharing, or 16-bit WAV for lossless quality.',
        },
        {
          title: 'Convert, compare, and download',
          description:
            'Click Convert to encode locally, check the before/after size and duration comparison, and save your converted file.',
        },
      ],
      featuresTitle: 'Fast Local Transcoding Without Quality Surprises',
      featuresIntro:
        'See exact file size and duration before and after conversion, with clear browser codec feedback.',
      features: [
        {
          name: 'MP3 Bitrate Control',
          defaultVal: '128 / 192 / 320k',
          description:
            'Choose 128 kbps for voice, 192 kbps for balanced size and clarity, or 320 kbps for maximum MP3 fidelity.',
        },
        {
          name: 'Lossless 16-bit WAV',
          defaultVal: 'PCM RIFF/WAVE',
          description:
            'Instant pure-TypeScript WAV encoding that preserves exact sample count and duration.',
        },
        {
          name: 'Clear Codec Feedback',
          defaultVal: 'No silent errors',
          description:
            'If your browser cannot decode a niche codec, you get a clear explanation instead of a stalled spinner.',
        },
      ],
      privacyTitle: '100% Browser-Local & Private',
      privacyBody:
        'Decoding and MP3/WAV encoding run entirely inside your browser. Your audio files are never uploaded to any remote server.',
      limitsTitle: 'Supported Formats & Limits',
      limitsBody:
        'Input supports formats your browser can decode (typically MP3, WAV, OGG, WEBM, M4A, AAC, FLAC). Output supports MP3 and WAV. Limit: 100 MB and 30 minutes.',
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          question: 'Why did my file fail to decode in the browser?',
          answer:
            'This converter relies on your browser’s built-in Web Audio decoder so files never leave your device. Formats like WMA, RA, or OGG on older Safari versions may not be supported by the browser itself.',
        },
        {
          question: 'Does converting change the audio duration?',
          answer:
            'No. WAV output preserves the exact sample duration, and MP3 output matches the original duration within standard MPEG frame padding.',
        },
        {
          question: 'Which MP3 bitrate should I pick?',
          answer:
            '128 kbps works well for spoken voice and podcasts, 192 kbps is a great everyday default for music and video, and 320 kbps gives the highest MP3 quality.',
        },
        {
          question: 'Are my audio files uploaded to a server?',
          answer:
            'No. Everything runs 100% locally in your browser.',
        },
      ],
      relatedTitle: 'More Free Browser Audio Tools',
      relatedLinks: [
        {
          title: 'Audio Merger',
          description: 'Combine multiple audio clips with silence gaps or smooth crossfades.',
          href: '/audio-merge',
          cta: 'Open Audio Merger',
        },
        {
          title: 'Audio Splitter',
          description: 'Split audio by waveform markers, equal parts, or fixed duration and export ZIP.',
          href: '/audio-split',
          cta: 'Open Audio Splitter',
        },
        {
          title: 'Audio Trimmer',
          description: 'Trim, cut, mute sections, and add fade-in/fade-out directly on the waveform.',
          href: '/audio-trimmer',
          cta: 'Open Audio Trimmer',
        },
        {
          title: 'Remove Silence from Audio',
          description: 'Automatically detect and remove long pauses from podcasts and voiceovers.',
          href: '/remove-silence',
          cta: 'Open Silence Remover',
        },
      ],
    },
  },
  zh: {
    badge: '100% 浏览器本地处理 · 音频不上传',
    h1: '在线音频格式转换 — MP3 / WAV / OGG / M4A 本地互转',
    intro:
      '在浏览器本地将 MP3、WAV、OGG、WEBM、M4A、FLAC 等音频快速转换为 MP3（可选 128/192/320 kbps）或无损 16-bit WAV。支持波形预览试听，清晰展示转换前后的格式、体积与时长对比，全程不上传服务器。',
    limitBadges: ['不上传服务器', '输出 MP3 / WAV', '前后体积与时长对比', '单文件 ≤100MB · ≤30 分钟'],
    dropzone: {
      title: '拖入音频文件开始格式转换',
      subtitle: '或点击从本地选择音频文件',
      button: '选择音频文件',
      formatsNote: '支持浏览器可解码的 MP3、WAV、OGG、WEBM、M4A、AAC、FLAC 等格式。',
      limitsNote: '纯本地 WebAudio 处理 · 单文件不超过 100 MB，时长不超过 30 分钟。',
      decoding: '正在浏览器本地解码音频…',
    },
    errors: {
      fileTooLarge: (mb) =>
        `文件大小为 ${mb} MB，超过 100 MB 的浏览器本地处理上限，请换用更小的文件。`,
      durationTooLong: (mins) =>
        `音频时长为 ${mins} 分钟，超过 30 分钟上限。过长的未压缩音频容易占满浏览器内存。`,
      decodeUnsupported: (format) =>
        `当前浏览器无法解码此 ${format} 文件。由于转换完全在浏览器本地完成（不上传服务器），支持的输入格式受浏览器内置解码器限制（例如 WMA、ALAC 或 Safari 下的部分 OGG 可能不支持）。建议换用 Chrome/Edge/Firefox，或先转为常见的 MP3/WAV/M4A 文件。`,
      exportFailed: '格式转换失败，请重试或切换输出格式。',
    },
    fileBar: {
      mono: '单声道',
      stereo: '立体声',
      channels: (n) => `${n} 声道`,
      changeFile: '更换文件',
      inputFormatLabel: '输入格式',
      inputSizeLabel: '原始大小',
      durationLabel: '音频时长',
    },
    player: {
      play: '播放',
      pause: '暂停',
      stop: '停止',
      waveformHint: '点击波形任意位置跳转试听',
    },
    convertSection: {
      title: '输出格式与转换',
      targetFormatLabel: '目标格式',
      mp3OptionTitle: 'MP3（通用压缩）',
      mp3OptionDesc: '体积小、兼容性好，可选 128 / 192 / 320 kbps 码率。',
      wavOptionTitle: 'WAV（16-bit 无损）',
      wavOptionDesc: '未压缩 PCM 无损音频，适合后期剪辑与归档。',
      bitrateLabel: 'MP3 码率',
      convertButton: (format) => `转换为 ${format} 并下载`,
      convertingMp3: (pct) => `正在编码 MP3… ${pct}%`,
      convertingWav: '正在编码 WAV…',
      resultTitle: '转换结果对比',
      beforeLabel: '转换前',
      afterLabel: '转换后',
      formatField: '格式',
      sizeField: '文件大小',
      durationField: '时长',
      downloadAgainButton: (name) => `再次下载 ${name}`,
      convertedMessage: (name) => `已转换并下载 ${name}。`,
    },
    seo: {
      stepsTitle: '三步完成在线音频格式转换',
      steps: [
        {
          title: '本地打开待转换音频',
          description:
            '拖入或选择 MP3、WAV、OGG、WEBM、M4A 文件，浏览器本地瞬间解码，无需等待上传。',
        },
        {
          title: '选择输出 MP3 或 WAV',
          description:
            '按需选择 MP3（128 / 192 / 320 kbps）压缩体积，或选择 16-bit WAV 保留无损音质。',
        },
        {
          title: '一键转换并核对体积与时长',
          description:
            '点击转换即刻本地编码并下载，页面同步展示转换前后的格式、文件大小与时长对照。',
        },
      ],
      featuresTitle: '纯本地转码，清晰透明',
      featuresIntro:
        '无需排队、不限次数，转换结果前后体积与时长一目了然。',
      features: [
        {
          name: '多档 MP3 码率可选',
          defaultVal: '128 / 192 / 320k',
          description:
            '口播语音选 128 kbps 省空间，日常分享选 192 kbps，追求高音质选 320 kbps。',
        },
        {
          name: '标准 16-bit PCM WAV',
          defaultVal: '无损输出',
          description:
            '手写纯前端 WAV 编码器，瞬间导出，完整保留采样点与原始时长。',
        },
        {
          name: '明确的不支持格式提示',
          defaultVal: '拒绝静默失败',
          description:
            '遇到当前浏览器不支持解码的冷门编码时，会明确告知原因与建议，不卡死、不静默失败。',
        },
      ],
      privacyTitle: '纯浏览器本地运行，保护隐私',
      privacyBody:
        '解码与 MP3/WAV 编码全部在浏览器内存中完成，音频文件不会上传到任何服务器。',
      limitsTitle: '支持格式与大小限制',
      limitsBody:
        '输入支持当前浏览器可解码的音频（通常含 MP3、WAV、OGG、WEBM、M4A、AAC、FLAC），输出支持 MP3 与 WAV；单文件 ≤100 MB、≤30 分钟。',
      faqTitle: '常见问题',
      faqs: [
        {
          question: '为什么个别音频文件提示无法解码？',
          answer:
            '本工具完全依赖浏览器内置的 Web Audio 解码器（确保文件不上传服务器）。像 WMA、RM 等老旧格式，或部分浏览器不支持的编码会触发明确提示，建议换用 Chrome/Edge/Firefox 或常见格式。',
        },
        {
          question: '转换后音频时长会变化吗？',
          answer:
            '不会。WAV 输出与原采样长度完全一致；MP3 输出在标准帧对齐精度内保持时长不变。',
        },
        {
          question: 'MP3 码率怎么选合适？',
          answer:
            '人声/播客推荐 128 kbps；音乐与视频配乐推荐 192 kbps；需要最高 MP3 音质可选 320 kbps。',
        },
        {
          question: '文件会上传到服务器吗？',
          answer:
            '不会。全部处理都在你的设备浏览器中完成，断网后也能正常转换。',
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
          title: '在线音频分割',
          description: '按波形时间点、等分 N 段或固定时长切分音频并打包导出 ZIP。',
          href: '/zh/audio-split',
          cta: '打开音频分割',
        },
        {
          title: '在线音频剪切',
          description: '在波形上拖动选区保留或删除片段、局部静音或添加淡入淡出。',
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
