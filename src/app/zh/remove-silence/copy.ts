import type { LocalizedAudioCopy } from '@/components/audio/types'

export const REMOVE_SILENCE_COPY: LocalizedAudioCopy = {
  en: {
    badge: '100% Browser-Local · Nothing Uploaded',
    h1: 'Remove Silence from Audio Online',
    intro:
      'Automatically detect and strip long pauses, dead air, and awkward gaps from podcasts, voiceovers, interviews, and lecture recordings. Runs directly in your browser with instant preview before you apply.',
    limitBadges: ['No server upload', 'Preview before cutting', 'WAV & MP3 export', 'Up to 100 MB · 30 min'],
    dropzone: {
      title: 'Drop an audio file here to remove silence',
      subtitle: 'Or click to choose a file from your device',
      button: 'Choose Audio File',
      formatsNote: 'Supports MP3, WAV, M4A, OGG, AAC and other formats supported by your browser.',
      limitsNote: 'Processed locally on your device · Max 100 MB file size, max 30 minutes duration.',
      decoding: 'Decoding audio in your browser…',
    },
    errors: {
      fileTooLarge: (mb) =>
        `This file is ${mb} MB, which exceeds the 100 MB browser-local limit. Please trim or compress it below 100 MB first.`,
      durationTooLong: (mins) =>
        `This audio is ${mins} minutes long, which exceeds the 30-minute limit. Longer uncompressed audio can exhaust browser memory.`,
      decodeFailed:
        'Could not decode this audio file in your browser. Please try a standard MP3, WAV, or M4A file.',
      emptySelection: 'Drag across the waveform first to select a region.',
      cannotDeleteAll: 'Cannot delete the entire audio track. Leave at least a short segment.',
      allSilent:
        'The entire track falls below the current threshold. Lower the dB threshold (e.g. toward -55 dB) and try again.',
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
      waveformHint: 'Click to seek · Drag to select a region',
    },
    silence: {
      title: 'Silence Detector & Remover',
      description:
        'Adjust the three parameters below, inspect the highlighted silent gaps on the waveform, and confirm when the preview looks right.',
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
      noneDetected: 'No silence segments matched these settings. Try raising the threshold or lowering min duration.',
      allSilentWarning: 'Entire audio is below the threshold. Lower the dB threshold to detect speech.',
      applyButton: 'Remove Silence',
      appliedMessage: (count, sec) =>
        `Removed ${count} silent segment${count === 1 ? '' : 's'} and saved ${sec}s.`,
    },
    trim: {
      title: 'Fine-Tune: Trim, Mute & Fade',
      description:
        'Need to cut an intro, mute a cough, or smooth the start and end? Drag a selection on the waveform or enter exact times.',
      startLabel: 'Start (s)',
      endLabel: 'End (s)',
      selectAll: 'Select all',
      keepButton: 'Keep Selection',
      deleteButton: 'Delete Selection',
      muteButton: 'Mute Selection',
      trimmedMessage: (dur) => `Audio trimmed. New duration: ${dur}.`,
      mutedMessage: 'Selected region muted.',
    },
    fade: {
      title: 'Fade In / Fade Out',
      fadeInLabel: 'Fade in (s)',
      fadeOutLabel: 'Fade out (s)',
      applyButton: 'Apply Fade',
      appliedMessage: (inSec, outSec) =>
        `Applied ${inSec}s fade-in and ${outSec}s fade-out.`,
    },
    exportSection: {
      title: 'Export Cleaned Audio',
      wavButton: 'Download WAV',
      wavHint: 'Uncompressed 16-bit PCM. Instant export, lossless quality for editing in DAWs.',
      mp3Button: 'Download MP3',
      mp3BitrateLabel: 'Bitrate',
      mp3Encoding: (pct) => `Encoding MP3… ${pct}%`,
      mp3Hint: 'Compact file size for podcasts and sharing. Encoder loads only when you click.',
      exportedMessage: (name) => `Downloaded ${name}.`,
    },
    seo: {
      stepsTitle: 'How to Remove Silence from Audio in 3 Steps',
      steps: [
        {
          title: 'Load your recording locally',
          description:
            'Drop an MP3, WAV, M4A, or OGG file onto the page. Your browser decodes it directly into memory with zero upload time.',
        },
        {
          title: 'Dial in threshold, duration, and padding',
          description:
            'Watch the red silence bands update live on the waveform and check the exact segment count and seconds saved before making a single cut.',
        },
        {
          title: 'Apply and export as WAV or MP3',
          description:
            'Click Remove Silence, preview the tightened audio with the built-in player, undo anytime if needed, and download your finished WAV or MP3.',
        },
      ],
      paramsTitle: 'How to Tune Silence Remover Settings',
      paramsIntro:
        'Good silence removal tightens pacing without clipping breaths or word endings. Here is how each setting works for podcasts, voiceovers, interviews, and lectures.',
      params: [
        {
          name: 'Silence Threshold (dB)',
          defaultVal: 'Default -45 dB',
          description:
            'Any 10 ms window with RMS volume below this threshold counts as silence. Use -50 to -45 dB for quiet studio mics; raise toward -35 to -30 dB if your recording has light room tone or AC hum.',
        },
        {
          name: 'Min Silence Duration',
          defaultVal: 'Default 0.5 s',
          description:
            'Prevents natural word boundaries from being chopped. Keep 0.4–0.6 s for brisk YouTube voiceovers, or 0.8–1.2 s for conversational podcasts and interviews where short pauses sound natural.',
        },
        {
          name: 'Keep Padding (Margin)',
          defaultVal: 'Default 0.1 s',
          description:
            'Leaves a small cushion on both sides of every cut gap (and before/after the first and last spoken words) so consonants and breaths are never clipped abruptly. 0.08–0.15 s works well for most speech.',
        },
      ],
      privacyTitle: '100% Local Privacy — Zero Uploads',
      privacyBody:
        'This silence remover runs entirely inside your browser using the Web Audio API and JavaScript. Your audio file never leaves your device, no data is sent to any server, and the tool even works offline once the page is loaded.',
      limitsTitle: 'File Size & Duration Limits',
      limitsBody:
        'To keep browser memory stable without crashing your tab, files are capped at 100 MB and 30 minutes of decoded audio. For hour-long multi-track podcasts, split the track into 20–30 minute parts first.',
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          question: 'How does the silence detection algorithm work?',
          answer:
            'The engine scans your audio in 10 ms windows, computes the RMS loudness of each window, and marks consecutive windows below your dB threshold. Any quiet stretch meeting the minimum duration is trimmed while keeping your chosen padding on both ends—including leading and trailing silence.',
        },
        {
          question: 'Will removing silence make my voice sound choppy or unnatural?',
          answer:
            'Not if you keep a small padding margin (the default 0.1 s) and a reasonable minimum silence duration (0.5 s or higher). Padding preserves natural word tails and breaths, and you can preview the red cut markers and listen back before exporting—or hit Undo in one click.',
        },
        {
          question: 'What audio formats can I open and export?',
          answer:
            'You can open any audio format your browser can natively decode, typically MP3, WAV, M4A (AAC), OGG, and WebM. You can export the cleaned audio as lossless 16-bit WAV or MP3 at 128, 192, or 320 kbps.',
        },
        {
          question: 'Is my podcast or interview audio uploaded to a server?',
          answer:
            'No. Decoding, silence detection, waveform rendering, and WAV/MP3 encoding all happen strictly in your browser tab. You can disconnect from the internet after loading the page and everything will still work.',
        },
        {
          question: 'Why is there a 100 MB and 30-minute limit?',
          answer:
            'Web Audio decodes compressed files into raw 32-bit floating-point PCM in memory. A 30-minute stereo track at 48 kHz already uses ~690 MB of RAM. Capping input at 100 MB and 30 minutes prevents your browser tab from freezing or running out of memory.',
        },
      ],
      relatedTitle: 'More Audio & Creator Tools',
      relatedLinks: [
        {
          href: '/audio-trimmer',
          title: 'Online Audio Trimmer',
          description:
            'Cut intros and outros, delete mistakes from the middle, mute a section, or add smooth fade-in and fade-out ramps.',
          cta: 'Open Audio Trimmer',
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
    h1: '在线去除音频静音',
    intro:
      '自动识别并剪掉口播、播客、网课和访谈录音里的长停顿与冷场气口。全程在浏览器本地解码和剪辑，先看波形标红与预计省下时长，确认无误再一键执行。',
    limitBadges: ['文件不离开设备', '剪前先预览段数与时长', '支持导出 WAV / MP3', '上限 100MB · 30 分钟'],
    dropzone: {
      title: '拖入音频文件，一键检测并去除静音',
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
      emptySelection: '请先在波形上拖动框选一段音频区域。',
      cannotDeleteAll: '不能把整段音频全部删空，请至少保留一部分内容。',
      allSilent:
        '整段音频的音量都低于当前阈值，请把阈值滑杆往左调低（如 -55 dB）再试。',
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
      waveformHint: '单击波形定位播放头 · 拖动波形框选区间',
    },
    silence: {
      title: '静音检测与一键去除',
      description:
        '拖动下方三个参数，波形上会实时标红将被删掉的静音段；先确认删段数量与省下时长，满意后再应用。',
      thresholdLabel: '静音阈值（dB）',
      thresholdHint: '音量低于此值的片段会被判定为静音（范围 -60 到 -20 dB）。',
      minDurationLabel: '最短静音时长',
      minDurationHint: '连续安静达到该时长才会被剪掉，避免误切正常词间停顿。',
      paddingLabel: '前后保留边距',
      paddingHint: '每段静音两头各保留这么多气口，让衔接自然不突兀。',
      highlightToggle: '在波形上标红待删静音段',
      previewTitle: '执行前预览结果',
      segmentsCount: (n) => `将删除 ${n} 段静音`,
      timeSaved: (sec) => `预计省下 ${sec} 秒`,
      newDuration: (formatted) => `处理后约 ${formatted}`,
      noneDetected: '当前参数下未检测到符合条件的静音段，可适当调高阈值或调短最小时长。',
      allSilentWarning: '整段音频均低于当前阈值，请把阈值调低后再试。',
      applyButton: '确认去除静音',
      appliedMessage: (count, sec) => `已删除 ${count} 段静音，共缩短 ${sec} 秒。`,
    },
    trim: {
      title: '顺手精修：选区剪切、静音与淡入淡出',
      description:
        '如果还要切掉片头片尾、消掉某句咳嗽杂音，或给开头结尾加个淡入淡出，可直接拖动波形框选处理。',
      startLabel: '起点（秒）',
      endLabel: '终点（秒）',
      selectAll: '全选',
      keepButton: '保留选区',
      deleteButton: '删除选区',
      muteButton: '选区静音',
      trimmedMessage: (dur) => `剪切完成，当前时长 ${dur}。`,
      mutedMessage: '已将选中区域置为静音。',
    },
    fade: {
      title: '淡入 / 淡出',
      fadeInLabel: '淡入（秒）',
      fadeOutLabel: '淡出（秒）',
      applyButton: '应用淡入淡出',
      appliedMessage: (inSec, outSec) => `已应用 ${inSec} 秒淡入、${outSec} 秒淡出。`,
    },
    exportSection: {
      title: '导出处理后的音频',
      wavButton: '导出 WAV',
      wavHint: '16-bit 无损 PCM，瞬间生成，适合继续导入剪映、PR、Audition 二次剪辑。',
      mp3Button: '导出 MP3',
      mp3BitrateLabel: '码率',
      mp3Encoding: (pct) => `正在编码 MP3… ${pct}%`,
      mp3Hint: '体积小巧，适合直接发播客、网盘或微信分享；仅在点击时才加载编码器。',
      exportedMessage: (name) => `已导出 ${name}。`,
    },
    seo: {
      stepsTitle: '三步完成音频去静音',
      steps: [
        {
          title: '本地载入录音文件',
          description:
            '拖入或选择口播、播客、网课或访谈录音，浏览器直接本地解码并绘制波形，无需等待漫长上传。',
        },
        {
          title: '微调参数并预览标红区间',
          description:
            '调整阈值、最短静音时长和边距，实时查看波形上的红色待删区以及预计删掉几段、省下多少秒。',
        },
        {
          title: '确认应用并试听导出',
          description:
            '点击「确认去除静音」后即可直接试听效果；不满意随时撤销或一键重置回原文件，满意后导出 WAV 或 MP3。',
        },
      ],
      paramsTitle: '口播、网课、访谈录音怎么调参数？',
      paramsIntro:
        '不同录音环境的底噪和说话节奏差异很大。掌握下面三个参数，既能把冷场剪干净，又不会把尾音和呼吸切得生硬。',
      params: [
        {
          name: '静音阈值（dB）',
          defaultVal: '默认 -45 dB',
          description:
            '算法每 10ms 计算一次 RMS 响度，低于该值即视为静音。安静房间或领夹麦录音用 -48 到 -42 dB 即可；如果室内有空调声或轻微底噪，可往右调到 -35 到 -30 dB。',
        },
        {
          name: '最短静音时长',
          defaultVal: '默认 0.5 秒',
          description:
            '只有连续安静超过这个时长才会被剪掉。短视频口播追求紧凑节奏可设 0.35–0.5 秒；播客对谈、访谈或网课讲解建议保留 0.7–1.2 秒，听起来更从容自然。',
        },
        {
          name: '前后保留边距（Padding）',
          defaultVal: '默认 0.1 秒',
          description:
            '在每段静音的两头以及全片首尾各留一点缓冲气口，防止把字头爆破音或字尾拖音切掉。大多数人声录音设 0.08–0.15 秒衔接最顺耳。',
        },
      ],
      privacyTitle: '零上传隐私保护，断网也能用',
      privacyBody:
        '所有音频解码、静音检测、剪切和 MP3/WAV 编码均通过浏览器 Web Audio API 与纯前端脚本在你的设备上执行。录音文件不会上传到任何服务器，页面加载完成后哪怕断网也能跑完全流程。',
      limitsTitle: '文件体积与时长上限说明',
      limitsBody:
        '为避免长音频解码占满浏览器内存导致标签页卡死，单文件限制在 100 MB 以内、解码时长不超过 30 分钟。如果是 1 小时以上的长播客，建议先按章节切成 20–30 分钟一段再分别去静音。',
      faqTitle: '常见问题',
      faqs: [
        {
          question: '去静音之后人声会听起来很赶、像机器拼接吗？',
          answer:
            '只要保留合适的「前后边距」（默认 0.1 秒）且不要把「最短静音时长」设得过短，句间呼吸和字尾都能自然过渡。执行前可以先看波形标红，执行后也能立即试听、随时撤销重调。',
        },
        {
          question: '片头和片尾的空白也会一起去掉吗？',
          answer:
            '会的。首尾静音与中间停顿按同一套阈值与最短时长规则处理，同时会在开口前和收尾后各保留你设定的边距（默认 0.1 秒），不会生硬地贴着字头切。',
        },
        {
          question: '支持哪些音频格式？为什么有的文件打不开？',
          answer:
            '本工具使用浏览器内置的 Web Audio 解码器，常见 MP3、WAV、M4A、OGG 一般都能正常打开；不同浏览器对冷门封装或特殊编码支持略有差异，遇到无法解码的文件可先转为标准 MP3 或 WAV。',
        },
        {
          question: '导出选 WAV 还是 MP3 更好？',
          answer:
            '如果你还要把音频拖进剪映、Premiere 或 Audition 继续配画面、加字幕，建议导出 16-bit WAV，避免二次压缩损失音质；如果直接发给听众或上传播客平台，选 MP3（192 kbps 或 320 kbps）体积小且兼容性最好。',
        },
        {
          question: '我的会议或访谈录音会上传到云端吗？',
          answer:
            '绝对不会。整个站点为纯静态前端，没有任何后端上传接口。处理敏感访谈、内部会议或未发布课程录音时，完全不用担心内容外泄。',
        },
      ],
      relatedTitle: '相关创作工具',
      relatedLinks: [
        {
          href: '/zh/audio-trimmer',
          title: '在线音频剪切工具',
          description:
            '拖动波形精准截取片段、删掉中间口误、局部静音消音，以及一键添加开头淡入和结尾淡出。',
          cta: '打开音频剪切工具',
        },
        {
          href: '/zh/subtitle-tools',
          title: '字幕工具（SRT / VTT）',
          description:
            '剪完音频顺手整理字幕：支持 SRT 与 VTT 互转、时间轴整体平移、合并字幕与修复重叠。',
          cta: '打开字幕工具',
        },
      ],
    },
  },
}
