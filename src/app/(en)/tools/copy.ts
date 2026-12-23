import type { ToolCategoryKey } from '@/config/navigation'
import type { Locale } from '@/lib/i18n'

export interface CategoryFaq {
  question: string
  answer: string
}

export interface CategoryPageCopy {
  /** 分类介绍文案（60–120 字，独立撰写，突出场景与纯本地处理） */
  intro: string
  /** 其他分类互链区用的简短摘要 */
  teaser: string
  faqs: readonly CategoryFaq[]
}

export const CATEGORY_UI_COPY = {
  zh: {
    homeLabel: '首页',
    toolCount: (n: number) => `共 ${n} 款工具`,
    openTool: '打开工具',
    otherCategoriesHeading: '浏览其他工具分类',
    otherCategoryCount: (n: number) => `${n} 款工具`,
    faqHeading: '常见问题',
    breadcrumbAria: '面包屑导航',
  },
  en: {
    homeLabel: 'Home',
    toolCount: (n: number) => `${n} ${n === 1 ? 'tool' : 'tools'}`,
    openTool: 'Open tool',
    otherCategoriesHeading: 'Explore other categories',
    otherCategoryCount: (n: number) => `${n} ${n === 1 ? 'tool' : 'tools'}`,
    faqHeading: 'Frequently asked questions',
    breadcrumbAria: 'Breadcrumb',
  },
} as const

export const CATEGORY_COPY: Record<ToolCategoryKey, Record<Locale, CategoryPageCopy>> = {
  image: {
    zh: {
      intro:
        '无论你是准备社交媒体配图、压缩网页素材，还是制作可打印的拼豆图纸与电子印章，这 14 款图片工具都能在浏览器里直接搞定。批量压缩、格式转换、裁剪、去重长图拼接、九宫格切图与二维码编解码全部基于本地 Canvas 与 Web API 运行，照片始终留在你的设备上，不上传服务器、无水印、打开即用。',
      teaser: '批量压缩、裁剪、拼接、去重长图、水印、二维码与拼豆图纸。',
      faqs: [
        {
          question: '图片工具支持批量处理和一键打包下载吗？',
          answer:
            '支持。图片压缩、格式转换、批量加水印、长图切割与三联封面制作均支持多张处理，并可直接打包为 ZIP 压缩包导出，省去逐张保存的麻烦。',
        },
        {
          question: '上传原图进行压缩、加水印或盖章会泄露隐私吗？',
          answer:
            '不会。所有图片读取、像素计算与导出都在你当前浏览器标签页内完成，文件不会发往任何远程服务器，即使断网也能正常使用大多数功能。',
        },
        {
          question: '支持哪些常见图片格式？',
          answer:
            '主流工具均支持 JPG/JPEG、PNG 与 WebP，部分工具还兼容 GIF 首帧、BMP 或 SVG/PDF 导出；透明背景 PNG 转 JPEG 时可自定义填充底色。',
        },
      ],
    },
    en: {
      intro:
        'From prepping social media visuals and shrinking heavy web assets to turning photos into printable Perler bead patterns or custom stamps, these 14 image tools handle everyday graphics work right inside your browser. Batch compression, format conversion, cropping, screenshot stitching, watermarks, and QR utilities run 100% locally via Canvas APIs — your photos never leave your device, with no watermarks or file limits.',
      teaser: 'Compress, crop, convert, stitch screenshots, watermark, QR codes & bead patterns.',
      faqs: [
        {
          question: 'Can I process multiple images and export them as a ZIP?',
          answer:
            'Yes. Batch tools including Image Compressor, Image Converter, Image Watermark, Image Splitter, and Triple Cover Maker let you process multiple files at once and download everything in a single ZIP archive.',
        },
        {
          question: 'Are my photos uploaded to a server during processing?',
          answer:
            'Never. Every pixel operation happens locally in your browser memory using standard Web APIs. Your images stay on your computer or phone, and most tools keep working even if you go offline.',
        },
        {
          question: 'Which image formats are supported?',
          answer:
            'JPG/JPEG, PNG, and WebP are supported across the suite, with transparent-to-JPEG background fill in the converter and SVG/PDF export options in Stamp Maker.',
        },
      ],
    },
  },
  video: {
    zh: {
      intro:
        '围绕短视频拍摄与后期取图两个高频环节，这两款视频工具帮你省去安装大型剪辑软件的麻烦。你可以直接载入本地视频逐帧定位、批量导出高清封面帧，也可以在录制口播或直播时打开全屏匀速滚动提词器，支持反射玻璃水平镜像与本地草稿自动保存。所有视频画面与脚本都只在浏览器本地处理，绝不上传。',
      teaser: '本地视频逐帧截取高清画面，以及支持镜像滚动的全屏在线提词器。',
      faqs: [
        {
          question: '视频截帧支持多大的本地视频文件？需要等待上传吗？',
          answer:
            '完全不需要上传。浏览器直接通过本地文件引用读取视频流，即便是几百 MB 甚至数 GB 的 MP4/WebM 文件也能秒开并逐帧定位截取。',
        },
        {
          question: '在线提词器的镜像模式适合什么场景？',
          answer:
            '如果你使用分光镜（反射玻璃）物理提词器架在相机镜头前，开启水平镜像后文字经玻璃反射会恢复正向阅读，配合全屏滚动与速度字号调节，录口播更自然。',
        },
        {
          question: '提词器里的文稿草稿会保存到云端吗？',
          answer:
            '不会。草稿仅保存在你当前浏览器的 localStorage 中，刷新页面不会丢失，但不会同步到任何服务器。',
        },
      ],
    },
    en: {
      intro:
        'Built for two everyday video creator workflows without heavyweight desktop installs: pull crisp still frames from local recordings for thumbnails and references, or read scripts smoothly on camera with a fullscreen auto-scrolling teleprompter. Mirror mode works seamlessly with beam-splitter glass rigs, drafts auto-save locally, and neither your video files nor your scripts are ever uploaded.',
      teaser: 'Extract frame-accurate stills from local videos and read scripts with a mirror teleprompter.',
      faqs: [
        {
          question: 'Do large video files need to upload before I can extract frames?',
          answer:
            'No. The Video Frame Extractor reads local MP4, WebM, or MOV files directly in your browser without uploading a single byte, so even multi-hundred-MB clips open almost instantly.',
        },
        {
          question: 'How does mirror mode work in the Online Teleprompter?',
          answer:
            'Mirror mode flips text horizontally so it reads normally when reflected off a beam-splitter glass teleprompter rig mounted in front of your camera lens.',
        },
        {
          question: 'Where are my teleprompter scripts stored?',
          answer:
            'Your drafts are auto-saved solely in your browser localStorage so you do not lose text on refresh, and nothing is ever transmitted to a server.',
        },
      ],
    },
  },
  audio: {
    zh: {
      intro:
        '剪辑播客、清理口播气口停顿或转换录音格式，不必再下载庞大的音频工作站。这 5 款音频工具覆盖去静音、波形选区剪切、多段合并与交叉淡化、按点或等分切段以及格式互转，全部基于浏览器 Web Audio API 与本地编码完成。剪辑前可实时试听预览，支持导出无损 WAV 或多码率 MP3，音频文件全程留在本地。',
      teaser: '播客口播去静音、波形剪切、多段合并、等分切段与 MP3/WAV 本地转换。',
      faqs: [
        {
          question: '音频工具支持输入和导出哪些格式？',
          answer:
            '输入兼容浏览器可解码的常见格式（MP3、WAV、M4A、OGG、WEBM 等）；导出支持无损 16-bit WAV 与 128/192/320 kbps 的 MP3，音频分割还支持一键打包 ZIP。',
        },
        {
          question: '去除音频静音会不会误剪正常说话声音？',
          answer:
            '你可以自由调节静音阈值（dB）、最短静音时长与前后保留边距，并在导出前直接看到预计节省的时长且试听剪后效果，确保语流自然不生硬。',
        },
        {
          question: '处理播客或会议录音时，音频会上传到服务器吗？',
          answer:
            '完全不会。解码、波形渲染、剪辑拼接与 MP3/WAV 编码全部在浏览器本地完成，适合处理包含敏感信息的会议纪要与未公开播客素材。',
        },
      ],
    },
    en: {
      intro:
        'Clean up podcasts, trim voiceovers, and convert recordings without installing a full DAW. These 5 browser-based audio tools cover automatic silence removal, waveform trimming with fades, multi-track merging with crossfades, marker or equal-part splitting into ZIP, and MP3/WAV conversion. Everything runs locally via Web Audio API and client-side encoding — preview edits live and export lossless WAV or MP3 with zero uploads.',
      teaser: 'Strip pauses, trim on waveform, merge with crossfades, split to ZIP & convert MP3/WAV.',
      faqs: [
        {
          question: 'Which audio formats can I import and export?',
          answer:
            'You can load MP3, WAV, M4A, OGG, and WEBM files supported by your browser, and export lossless 16-bit WAV or MP3 at 128, 192, or 320 kbps. Audio Splitter also bundles segments into a ZIP.',
        },
        {
          question: 'Will Remove Silence accidentally cut off soft speech?',
          answer:
            'You control the silence threshold (dB), minimum pause duration, and padding kept around speech, plus you can preview the trimmed result and time saved before exporting.',
        },
        {
          question: 'Are private interviews or meeting recordings uploaded anywhere?',
          answer:
            'No. Audio decoding, waveform editing, and WAV/MP3 encoding all run inside your browser tab, keeping unreleased podcasts and confidential recordings strictly on your device.',
        },
      ],
    },
  },
  text: {
    zh: {
      intro:
        '写稿、发帖、和 AI 协作以及整理视频字幕时，细节处理往往最耗时也最容易泄露隐私。这 5 款文案工具帮你一站式解决隐藏字符清洗、发给 AI 前的敏感信息脱敏与还原、广告法违禁词筛查、SRT/VTT 字幕轴调整，以及把 Markdown 一键排版成精美长图。所有文本仅在当前浏览器内存中运算，不记录、不上传。',
      teaser: 'AI 隐藏水印清洗、发给 AI 前文本脱敏、敏感词检测、字幕工具与 Markdown 转图片。',
      faqs: [
        {
          question: '把合同或客户信息放进「文本脱敏」安全吗？',
          answer:
            '安全。文本脱敏的规则匹配、校验和与本地小模型均在你的浏览器内运行，原文与占位符映射表都不会发送到任何服务器，AI 回复粘回来即可本地一键还原。',
        },
        {
          question: 'AI 水印检测能找出哪些隐藏字符？',
          answer:
            '可检测零宽空格（ZWSP）、窄不换行空格（U+202F）、零宽连接符、双向控制符以及常见弯引号等不可见或易暴露来源的 Unicode 字符，并一键复制干净纯文本。',
        },
        {
          question: '字幕工具和 Markdown 转图片支持离线使用吗？',
          answer:
            '页面加载完成后即可断网使用。字幕格式互转、时间轴平移合并与 Markdown 多主题渲染出图均不依赖后端接口。',
        },
      ],
    },
    en: {
      intro:
        'Polishing copy, scrubbing hidden characters, redacting sensitive details before prompting AI, or fixing subtitle timing should never require pasting private text into a third-party server. These 5 browser-based text tools detect invisible AI Unicode watermarks, swap PII for reversible placeholders, flag risky ad copy, convert SRT/VTT subtitles, and render Markdown into shareable PNG cards — 100% locally in your browser.',
      teaser: 'Clean AI watermarks, redact PII before AI, scan ad copy, edit subtitles & Markdown to PNG.',
      faqs: [
        {
          question: 'Is it safe to paste confidential text into Text Redactor?',
          answer:
            'Yes. Pattern rules, checksums, and local detection run entirely inside your browser. Neither your original text nor the placeholder mapping table is ever sent over the network, and you can restore AI replies locally in one click.',
        },
        {
          question: 'What hidden characters does AI Watermark Checker catch?',
          answer:
            'It highlights zero-width spaces, narrow no-break spaces (U+202F), soft hyphens, directional marks, and smart quotes, letting you inspect every match and copy clean plain text.',
        },
        {
          question: 'Can I convert SRT/VTT subtitles or render Markdown offline?',
          answer:
            'Yes. Once loaded, subtitle conversion, time-shifting, merging, and Markdown-to-PNG rendering run completely client-side without any server requests.',
        },
      ],
    },
  },
}
