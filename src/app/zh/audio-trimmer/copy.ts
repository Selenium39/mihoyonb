import type { LocalizedAudioCopy } from '@/components/audio/types'

export const AUDIO_TRIMMER_COPY: LocalizedAudioCopy = {
  en: {
    badge: '100% Browser-Local · Nothing Uploaded',
    h1: 'Audio Trimmer — Trim Audio Online Free',
    intro:
      'Cut intros and outros, delete mistakes from the middle of a recording, mute sensitive segments, and add smooth fade-in or fade-out ramps—directly in your browser with instant waveform selection.',
    limitBadges: ['No server upload', 'Keep or delete selection', 'WAV & MP3 export', 'Up to 100 MB · 30 min'],
    dropzone: {
      title: 'Drop an audio file here to trim',
      subtitle: 'Or click to choose a file from your device',
      button: 'Choose Audio File',
      formatsNote: 'Supports MP3, WAV, M4A, OGG, AAC and other formats supported by your browser.',
      limitsNote: 'Processed locally on your device · Max 100 MB file size, max 30 minutes duration.',
      decoding: 'Decoding audio in your browser…',
    },
    errors: {
      fileTooLarge: (mb) =>
        `This file is ${mb} MB, which exceeds the 100 MB browser-local limit. Please use a file under 100 MB.`,
      durationTooLong: (mins) =>
        `This audio is ${mins} minutes long, which exceeds the 30-minute limit. Longer uncompressed audio can exhaust browser memory.`,
      decodeFailed:
        'Could not decode this audio file in your browser. Please try a standard MP3, WAV, or M4A file.',
      emptySelection: 'Drag across the waveform or enter start and end times first.',
      cannotDeleteAll: 'Cannot delete the entire audio track. Leave at least a short segment.',
      allSilent:
        'The entire track falls below the current threshold. Lower the dB threshold and try again.',
      exportFailed: 'Export failed. Please try again or export as WAV.',
    },
    fileBar: {
      mono: 'Mono',
      stereo: 'Stereo',
      channels: (n) => `${n} ch`,
      undo: (count) => (count > 0 ? `Undo (${count})` : 'Undo'),
      reset: 'Reset',
      changeFile: 'Change file',
    },
    player: {
      play: 'Play',
      pause: 'Pause',
      stop: 'Stop',
      playSelection: 'Play selection',
      selectionLabel: 'Selection',
      noSelection: 'No selection',
      clearSelection: 'Clear',
      waveformHint: 'Click to seek · Drag to select the region to keep, delete, or mute',
    },
    trim: {
      title: 'Trim, Cut & Mute Selection',
      description:
        'Drag on the waveform (or drag the blue handles) to select a range, then keep only that clip, delete it out, or mute it.',
      startLabel: 'Start (s)',
      endLabel: 'End (s)',
      selectAll: 'Select all',
      keepButton: 'Keep Selection',
      deleteButton: 'Delete Selection',
      muteButton: 'Mute Selection',
      trimmedMessage: (dur) => `Audio trimmed. New duration: ${dur}.`,
      mutedMessage: 'Selected region muted to silence.',
    },
    fade: {
      title: 'Fade In / Fade Out',
      fadeInLabel: 'Fade in (s)',
      fadeOutLabel: 'Fade out (s)',
      applyButton: 'Apply Fade',
      appliedMessage: (inSec, outSec) =>
        `Applied ${inSec}s fade-in and ${outSec}s fade-out.`,
    },
    silence: {
      title: 'Quick Silence Removal',
      description:
        'Also want to strip long pauses automatically? Tune the parameters below, check the preview, and apply.',
      thresholdLabel: 'Silence Threshold',
      thresholdHint: 'Audio quieter than this level is treated as silence (-60 to -20 dB).',
      minDurationLabel: 'Min Silence Duration',
      minDurationHint: 'Only pauses at least this long will be cut.',
      paddingLabel: 'Keep Padding',
      paddingHint: 'Breathing room kept on both ends of each cut pause.',
      highlightToggle: 'Highlight silence on waveform',
      previewTitle: 'Preview before applying',
      segmentsCount: (n) => `${n} silent segment${n === 1 ? '' : 's'} to remove`,
      timeSaved: (sec) => `Saves ${sec}s`,
      newDuration: (formatted) => `New length: ${formatted}`,
      noneDetected: 'No silence segments matched these settings.',
      allSilentWarning: 'Entire audio is below the threshold. Lower the dB threshold.',
      applyButton: 'Remove Silence',
      appliedMessage: (count, sec) =>
        `Removed ${count} silent segment${count === 1 ? '' : 's'} and saved ${sec}s.`,
    },
    exportSection: {
      title: 'Export Trimmed Audio',
      wavButton: 'Download WAV',
      wavHint: 'Uncompressed 16-bit PCM. Instant export, lossless quality.',
      mp3Button: 'Download MP3',
      mp3BitrateLabel: 'Bitrate',
      mp3Encoding: (pct) => `Encoding MP3… ${pct}%`,
      mp3Hint: 'Choose 128, 192, or 320 kbps. Encoder loads only when you click.',
      exportedMessage: (name) => `Downloaded ${name}.`,
    },
    seo: {
      stepsTitle: 'How to Trim Audio Online in 3 Steps',
      steps: [
        {
          title: 'Open your audio file locally',
          description:
            'Drop an MP3, WAV, M4A, or OGG file onto the page. It decodes right in your browser with no upload wait.',
        },
        {
          title: 'Select the exact region on the waveform',
          description:
            'Drag to highlight a section, fine-tune the blue handles or time boxes, and hit Play Selection to verify the cut points.',
        },
        {
          title: 'Trim, mute, fade, and export',
          description:
            'Keep only the selection, cut it out, mute a word, or add fade-in/fade-out—then download as 16-bit WAV or MP3.',
        },
      ],
      paramsTitle: 'Built-In Audio Trimming Tools',
      paramsIntro:
        'Every edit creates a new working buffer with full undo history and one-click reset back to your original file.',
      params: [
        {
          name: 'Keep vs. Delete Selection',
          description:
            'Use Keep Selection to extract a clean clip, ringtone, or intro/outro trim. Use Delete Selection to splice out a stumble, cough, or off-topic tangent from the middle of a recording.',
        },
        {
          name: 'Mute Selection',
          description:
            'Zeroes out the audio inside your selection while keeping the exact timeline length intact—ideal for bleeping out a name, phone number, or background noise without shifting sync.',
        },
        {
          name: 'Linear Fade-In & Fade-Out',
          defaultVal: 'Default 1 s',
          description:
            'Applies a smooth linear gain ramp to the start and end of your track so trimmed clips never start or end with an abrupt click.',
        },
      ],
      privacyTitle: 'Private by Design — Zero Server Uploads',
      privacyBody:
        'This online audio trimmer runs 100% locally in your browser using Web Audio API and pure JavaScript. Your recordings are never uploaded to any server, and once loaded the tool works even with your internet turned off.',
      limitsTitle: 'File Size & Duration Limits',
      limitsBody:
        'To keep editing smooth and prevent browser memory crashes, input files are capped at 100 MB and 30 minutes of decoded audio.',
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          question: 'What is the difference between Keep Selection and Delete Selection?',
          answer:
            'Keep Selection discards everything outside your highlighted region—perfect for cropping a clip or trimming the beginning and end. Delete Selection removes only what is inside your highlight and joins the before and after parts together.',
        },
        {
          question: 'Can I undo a cut or go back to the original file?',
          answer:
            'Yes. Every trim, mute, fade, or silence-removal step is pushed onto an undo history, and the Reset button restores your original unmodified audio in one click.',
        },
        {
          question: 'Which audio formats are supported?',
          answer:
            'You can load MP3, WAV, M4A, OGG, and any other audio format your browser natively decodes. Export supports lossless 16-bit PCM WAV as well as MP3 at 128, 192, or 320 kbps.',
        },
        {
          question: 'Does trimming audio here reduce quality?',
          answer:
            'Editing happens on uncompressed 32-bit floating-point PCM in browser memory. Exporting to WAV preserves lossless 16-bit PCM quality; exporting to MP3 lets you pick up to 320 kbps.',
        },
        {
          question: 'Is my audio uploaded anywhere?',
          answer:
            'Never. There is no backend server or upload step—decoding, waveform display, cutting, and WAV/MP3 export all happen directly inside your browser.',
        },
      ],
      relatedTitle: 'More Audio & Creator Tools',
      relatedLinks: [
        {
          href: '/remove-silence',
          title: 'Remove Silence from Audio',
          description:
            'Automatically detect and cut long pauses from podcasts, voiceovers, and lectures with live waveform preview.',
          cta: 'Open Silence Remover',
        },
        {
          href: '/subtitle-tools',
          title: 'Subtitle Converter (SRT / VTT)',
          description:
            'Convert SRT and VTT subtitles, shift timecodes, merge tracks, and fix overlapping cues locally in your browser.',
          cta: 'Open Subtitle Tools',
        },
      ],
    },
  },
  zh: {
    badge: '纯浏览器本地处理 · 音频不上传服务器',
    h1: '在线音频剪切工具',
    intro:
      '拖动波形即可精准截取片段、删掉中间的口误或杂音、局部消音，还能一键加片头淡入与片尾淡出。全程在浏览器本地完成，支持导出无损 WAV 或 MP3，无需安装剪辑软件。',
    limitBadges: ['文件不离开设备', '保留/删除选区均可', '支持导出 WAV / MP3', '上限 100MB · 30 分钟'],
    dropzone: {
      title: '拖入音频文件，开始在线剪切',
      subtitle: '或点击下方按钮从本地选择文件',
      button: '选择音频文件',
      formatsNote: '支持 MP3、WAV、M4A、OGG 等浏览器原生可解码格式（以当前浏览器实际支持为准）。',
      limitsNote: '全程在本地内存完成，不经过任何服务器 · 单文件 ≤100MB，时长 ≤30 分钟。',
      decoding: '正在浏览器本地解码音频…',
    },
    errors: {
      fileTooLarge: (mb) =>
        `当前文件为 ${mb} MB，超过了 100 MB 的本地处理上限，请先分段或压缩后再试。`,
      durationTooLong: (mins) =>
        `当前音频时长约 ${mins} 分钟，超过了 30 分钟的上限。浏览器解码超长音频会占用大量内存，建议分段处理。`,
      decodeFailed:
        '当前浏览器无法解码该音频文件，请确认文件未损坏，或尝试常见编码的 MP3 / WAV / M4A 文件。',
      emptySelection: '请先在波形上拖动框选区域，或手动输入起止秒数。',
      cannotDeleteAll: '不能把整段音频全部删空，请至少保留一部分内容。',
      allSilent:
        '整段音频的音量都低于当前阈值，请把阈值滑杆往左调低再试。',
      exportFailed: '导出失败，请重试或改用 WAV 格式导出。',
    },
    fileBar: {
      mono: '单声道',
      stereo: '立体声',
      channels: (n) => `${n} 声道`,
      undo: (count) => (count > 0 ? `撤销 (${count})` : '撤销'),
      reset: '重置回原文件',
      changeFile: '更换文件',
    },
    player: {
      play: '播放',
      pause: '暂停',
      stop: '停止',
      playSelection: '试听选区',
      selectionLabel: '当前选区',
      noSelection: '未框选',
      clearSelection: '清除选区',
      waveformHint: '单击波形定位播放头 · 拖动波形框选要保留、删除或静音的区间',
    },
    trim: {
      title: '选区剪切与局部静音',
      description:
        '在波形上拖动框选区间（或拖动蓝色边线微调），再点击保留选区、删除选区或选区静音。',
      startLabel: '起点（秒）',
      endLabel: '终点（秒）',
      selectAll: '全选',
      keepButton: '保留选区',
      deleteButton: '删除选区',
      muteButton: '选区静音',
      trimmedMessage: (dur) => `剪切完成，当前时长 ${dur}。`,
      mutedMessage: '已将选中区域静音。',
    },
    fade: {
      title: '片头淡入 / 片尾淡出',
      fadeInLabel: '淡入（秒）',
      fadeOutLabel: '淡出（秒）',
      applyButton: '应用淡入淡出',
      appliedMessage: (inSec, outSec) => `已应用 ${inSec} 秒淡入、${outSec} 秒淡出。`,
    },
    silence: {
      title: '顺手清理：自动去除静音',
      description:
        '如果整段录音停顿太多，也可以直接用下方静音检测批量剪掉冷场空白，先看预览再决定是否应用。',
      thresholdLabel: '静音阈值（dB）',
      thresholdHint: '音量低于此值的片段会被判定为静音（范围 -60 到 -20 dB）。',
      minDurationLabel: '最短静音时长',
      minDurationHint: '连续安静达到该时长才会被剪掉。',
      paddingLabel: '前后保留边距',
      paddingHint: '每段静音两头各保留这么多气口，让衔接自然。',
      highlightToggle: '在波形上标红待删静音段',
      previewTitle: '执行前预览结果',
      segmentsCount: (n) => `将删除 ${n} 段静音`,
      timeSaved: (sec) => `预计省下 ${sec} 秒`,
      newDuration: (formatted) => `处理后约 ${formatted}`,
      noneDetected: '当前参数下未检测到符合条件的静音段。',
      allSilentWarning: '整段音频均低于当前阈值，请把阈值调低。',
      applyButton: '确认去除静音',
      appliedMessage: (count, sec) => `已删除 ${count} 段静音，共缩短 ${sec} 秒。`,
    },
    exportSection: {
      title: '导出剪好的音频',
      wavButton: '导出 WAV',
      wavHint: '16-bit 无损 PCM，瞬间导出，适合继续导入视频剪辑或专业音频软件。',
      mp3Button: '导出 MP3',
      mp3BitrateLabel: '码率',
      mp3Encoding: (pct) => `正在编码 MP3… ${pct}%`,
      mp3Hint: '可选 128 / 192 / 320 kbps；编码器仅在点击导出时按需加载。',
      exportedMessage: (name) => `已导出 ${name}。`,
    },
    seo: {
      stepsTitle: '三步完成在线音频剪切',
      steps: [
        {
          title: '载入本地音频文件',
          description:
            '拖入或选择 MP3、WAV、M4A、OGG 录音文件，浏览器本地秒级解码并展开完整波形，不用等上传。',
        },
        {
          title: '拖动波形框选并试听',
          description:
            '在波形上直接拖出选区，或通过起点/终点输入框微调到 0.01 秒，点「试听选区」确认切点无误。',
        },
        {
          title: '剪切、消音、淡入淡出并导出',
          description:
            '按需保留片段、删掉口误、静音杂音或加淡入淡出，支持多步撤销，最后一键下载 WAV 或 MP3。',
        },
      ],
      paramsTitle: '常用剪辑功能说明',
      paramsIntro:
        '围绕配音截取、口播去口误、网课片段整理等高频需求设计，每一步都会保留撤销栈，随时可以回退或重置。',
      params: [
        {
          name: '保留选区 vs 删除选区',
          description:
            '「保留选区」只留下蓝色框内片段，适合裁掉片头片尾或截取背景音乐高潮；「删除选区」把中间说错的一句、咳嗽声或翻纸声直接剪掉并自动拼接前后两段。',
        },
        {
          name: '选区静音（不改时长）',
          description:
            '把选中区间的音量直接置零，总时长保持不变。很适合给口播里的隐私信息、口头禅或杂音消音，同时不破坏原本对齐好的视频或字幕时间轴。',
        },
        {
          name: '片头淡入与片尾淡出',
          defaultVal: '默认各 1 秒',
          description:
            '对音频开头和结尾做线性音量渐变，避免剪完的片段一上来就「啪」地炸声或结尾生硬截断。',
        },
      ],
      privacyTitle: '纯本地运行，零上传更安心',
      privacyBody:
        '本工具完全基于浏览器 Web Audio API 与纯前端代码运行，不经过任何服务器，也不上传你的录音文件。加载完页面后即使断开网络，剪切与导出依然可以正常使用。',
      limitsTitle: '文件体积与时长限制',
      limitsBody:
        '为保证普通电脑和手机浏览器流畅不卡死，单个音频上限为 100 MB、解码时长不超过 30 分钟。超长录音请先分段后再导入处理。',
      faqTitle: '常见问题',
      faqs: [
        {
          question: '「保留选区」和「删除选区」有什么区别？',
          answer:
            '「保留选区」会裁掉选区以外的部分，只留下你框出来的那一段；「删除选区」则是把框出来的部分删掉，并把前后两段无缝拼在一起。',
        },
        {
          question: '剪错了可以撤销吗？会破坏我电脑里的原文件吗？',
          answer:
            '不会修改原文件。每次操作都在浏览器内存生成新的工作副本，随时可以点「撤销」回到上一步，或点「重置回原文件」一键恢复最初状态。',
        },
        {
          question: '导出 MP3 选 128、192 还是 320 kbps？',
          answer:
            '纯人声口播或网课录音选 128 kbps 就足够清晰且体积小；播客节目或含背景音乐的音频推荐 192 kbps；音乐片段或追求高音质选 320 kbps，或者直接导出无损 WAV。',
        },
        {
          question: '如果录音里有很多长停顿，要一段一段手动删吗？',
          answer:
            '不需要。页面下方自带静音检测功能，或者直接前往「在线去除音频静音」专页，设定阈值与边距后就能一次性批量剪掉所有长停顿。',
        },
        {
          question: '支持手机浏览器吗？文件会上传吗？',
          answer:
            '支持现代桌面及移动端浏览器（Chrome、Safari、Edge 等），波形支持触控拖动选区；全程零上传，文件始终留在你的设备上。',
        },
      ],
      relatedTitle: '相关创作工具',
      relatedLinks: [
        {
          href: '/zh/remove-silence',
          title: '在线去除音频静音',
          description:
            '自动检测并批量剪掉口播、播客、网课录音里的长停顿与冷场，支持剪前预览删段数与省下时长。',
          cta: '打开去静音工具',
        },
        {
          href: '/zh/subtitle-tools',
          title: '字幕工具（SRT / VTT）',
          description:
            '支持 SRT 与 VTT 互转、时间轴整体平移、合并双语字幕与修复时间轴重叠，纯浏览器本地处理。',
          cta: '打开字幕工具',
        },
      ],
    },
  },
}
