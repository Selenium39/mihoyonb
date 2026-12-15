/**
 * 网站配置文件
 * 集中管理网站品牌、域名、SEO等信息
 * 修改此文件即可更换品牌和域名
 */

export const siteConfig = {
  // 基本信息
  name: '原牛',
  domain: 'https://mihoyonb.com',
  
  // SEO 信息
  title: '原牛 - 自媒体纯浏览器工具',
  description: '原牛 - 纯浏览器自媒体工具站，提供图片拼接、截图拼接、拼豆图纸、Markdown转图片等实用工具。所有处理均在浏览器本地完成，文件不上传服务器，隐私安全，完全免费。',
  keywords: '自媒体工具,图片拼接,截图拼接,长图拼接,照片拼接,拼豆图纸,图片转拼豆,Markdown转图片,纯浏览器工具,本地处理,隐私安全,免费工具',
  slogan: '一站式自媒体工具',
  
  // 作者信息
  author: {
    name: 'selenium39',
    twitter: '@yuxing39',
    twitterUrl: 'https://x.com/yuxing39',
    email: 'openminimax@gmail.com',
  },

  // 外部链接
  links: {
    github: 'https://github.com/Selenium39/mihoyonb',
  },
  
  // Logo 和图片
  logo: {
    src: '/logo.png',
    ico: '/logo.ico',
    apple: '/logo-512x512.png',
    og: '/og.png',
    ogZh: '/og-zh.png',
  },
  
  // 分析工具
  analytics: {
    umami: {
      src: 'https://umami.selenium39.me/script.js',
      websiteId: '27bf8427-c410-46a2-ad3f-404560e9ce6a',
    },
  },
  
  // 页面配置
  pages: {
    home: {
      title: '原牛 - 自媒体纯浏览器工具',
      description: '提供图片拼接、拼豆图纸、Markdown转图片等纯浏览器工具，所有文件本地处理不上传，隐私安全，免费使用',
    },
    imageCombine: {
      title: '图片拼接',
      description: '支持多种网格布局和自定义图片拼接，纯浏览器本地处理，轻松调整间距、圆角和背景，创作出个性化的照片拼接作品',
      keywords: '图片拼接,照片拼接,图片合成,网格布局,长图拼接,拼图工具',
    },
    screenshotStitch: {
      title: '截图拼接：多张截图合成一张长图',
      description:
        '把聊天、网页和字幕截图拼成一张长图。变化的那一条从画面里量出来，也可以直接放入视频抽帧。免费，在浏览器本地完成，不上传。',
      keywords: '截图拼接,长截图拼接,截图合成长图,聊天记录拼接,字幕截图拼接,滚动截图拼接,长图拼接',
    },
    markdownToImage: {
      title: 'Markdown转图片',
      description: '将Markdown文本转换为精美图片，纯浏览器本地渲染，支持多种样式主题，适合社交媒体分享、技术文档截图、笔记导出等场景',
      keywords: 'Markdown转图片,MD转图片,文档转图片,笔记转图片,代码截图,Markdown工具',
    },
    imageSplit: {
      title: '长图切割',
      description: '将长图切割为多张图片或一键切成九宫格，适合微博、朋友圈分享，纯浏览器本地处理，图片不上传，免费好用',
      keywords: '长图切割,九宫格切图,图片切割,切图工具,长图分割,九宫格,图片切片',
    },
    tripleCover: {
      title: '三联封面制作：宽图无缝均分三格封面',
      description: '免费在线三联封面制作工具：上传一张宽图，支持 16:9、4:3、3:4 每格比例预设、拖动平移缩放取景，无缝像素级三等分并打包 ZIP 导出，纯浏览器本地处理不上传。',
      keywords: '三联封面,三联封面制作,三格封面,小红书三联封面,B站三联封面,抖音三联封面,图片三等分,宽图切三张',
    },
    imageCompress: {
      title: '在线图片压缩：批量压缩 JPG / PNG / WebP',
      description: '免费在线图片压缩工具：浏览器本地批量压缩 JPG、PNG、WebP 图片，支持质量调节、最大宽高限制与打包 ZIP 导出，图片不上传服务器。',
      keywords: '图片压缩,在线图片压缩,批量图片压缩,JPG压缩,PNG压缩,WebP压缩,免费图片压缩工具',
    },
    imageConvert: {
      title: '在线图片格式转换：JPEG / PNG / WebP 批量互转',
      description: '免费在线图片格式转换工具：浏览器本地批量将图片转换为 JPEG、PNG 或 WebP，透明底转 JPEG 支持自定义背景填充色，支持单张或 ZIP 导出。',
      keywords: '图片格式转换,在线图片转换,PNG转JPG,WebP转JPG,JPG转PNG,批量图片格式转换',
    },
    imageCrop: {
      title: '在线图片裁剪：自由裁剪、比例预设与旋转翻转',
      description: '免费在线图片裁剪工具：支持自由裁剪与 1:1、4:3、3:2、16:9、9:16、3:4 预设比例，支持 90° 旋转、水平翻转与精确像素导出，纯浏览器本地处理不上传。',
      keywords: '图片裁剪,在线图片裁剪,照片裁剪,图片剪裁,比例裁剪,图片旋转翻转,免费裁剪工具',
    },
    qrDecode: {
      title: '在线二维码识别：上传或粘贴截图解码二维码',
      description: '免费在线二维码识别工具：支持点击上传、拖拽图片或直接粘贴截图，在浏览器本地解析二维码内容，一键复制文本或打开链接，图片不上传。',
      keywords: '二维码识别,在线二维码识别,二维码解码,扫一扫二维码,截图识别二维码,QR码识别,免费二维码解析',
    },
    teleprompter: {
      title: '在线提词器：全屏匀速滚动与镜像提词',
      description: '免费在线提词器：支持全屏匀速滚动、多档速度与字号行距调节、反射玻璃水平镜像模式与本地草稿自动保存，适合口播、直播与短视频录制。',
      keywords: '在线提词器,网页提词器,免费提词器,镜像提词器,口播提词器,全屏提词器,视频录制提词',
    },
    textMatchCut: {
      title: '文字匹配剪辑：锚点词锁定画面中心的报纸高亮视频',
      description:
        '免费在线文字匹配剪辑工具：输入一句话、点选锚点词，导出 1080p MP4，锚点词在每一刀都精确锁定画面中心。7 套程序化版式（英文报纸、杂志、书籍、终端、中日韩报纸），荧光笔高亮，无水印，无需登录，全程本地不上传。',
      keywords:
        '文字匹配剪辑,text match cut,报纸高亮效果,锚点词视频,文字匹配剪辑视频,免费视频生成,无水印,本地处理',
    },
    videoFrame: {
      title: '视频截帧',
      description: '在线从视频中截取帧保存为图片，支持逐帧查看与批量导出，纯浏览器本地处理，视频不上传服务器，免费使用',
      keywords: '视频截帧,视频截图,视频转图片,提取视频帧,逐帧截图,视频帧提取,免费截帧',
    },
    imageWatermark: {
      title: '图片加水印',
      description: '批量给图片添加文字或图片水印，支持位置、透明度、大小自定义，纯浏览器本地处理，图片不上传，永久免费',
      keywords: '图片加水印,批量加水印,文字水印,图片水印,水印工具,照片加水印,防盗图水印',
    },
    socialResize: {
      title: '尺寸适配',
      description: '一键将图片适配各社交平台尺寸，涵盖公众号、小红书、抖音封面等常用规格，纯浏览器本地处理，免费在线调整',
      keywords: '图片尺寸,尺寸适配,社交平台图片,一键裁剪,图片缩放,封面尺寸,小红书尺寸,公众号封面',
    },
    pindou: {
      title: '拼豆图纸生成器',
      description: '免费拼豆图纸生成器：上传照片即可在浏览器本地转换成可打印拼豆图纸，自动对照色号并统计用量，支持导出高清 PNG 与采购清单。图片不上传，隐私安全。',
      keywords: '拼豆图纸生成器,图片转拼豆,照片转拼豆图纸,拼豆色号,拼豆用量统计,可打印拼豆图纸,拼豆图纸,免费拼豆工具',
    },
    qrCode: {
      title: '二维码生成',
      description: '免费在线生成二维码，支持自定义颜色、尺寸与容错率，可导出高清图片，纯浏览器本地生成，内容不上传，安全可靠',
      keywords: '二维码生成,在线二维码,二维码制作,QR码生成,链接转二维码,二维码工具,免费二维码',
    },
    stampMaker: {
      title: '在线印章生成器',
      description: '免费在线制作印章：圆形、椭圆、矩形公章与签名章，弧形文字、多种边框、做旧磨损效果，导出 PNG/JPG/SVG/PDF，纯浏览器本地生成，不上传',
      keywords: '印章生成器,在线印章,电子章制作,公章生成,印章设计,图章制作,电子签名章,stamp maker,印章模板',
    },
    photoStamp: {
      title: '照片盖章',
      description: '把印章盖到照片上：一键带入印章生成器的设计或上传透明底印章图，点击放置拖动调整，印泥混合模式仿真盖章，原图分辨率导出，照片不上传',
      keywords: '照片盖章,图片盖章,照片加印章,图片加公章,电子章盖照片,photo stamp,照片水印章',
    },
    subtitleTools: {
      title: '字幕工具',
      description: '在线处理SRT/VTT字幕文件，支持格式互转、时间轴调整、字幕合并与分割，纯浏览器本地处理，文件不上传，完全免费',
      keywords: '字幕工具,SRT转换,VTT转换,字幕格式转换,时间轴调整,字幕编辑,SRT转VTT,免费字幕工具',
    },
    removeSilence: {
      title: '在线去除音频静音：自动剪掉播客与口播长停顿',
      description:
        '在浏览器本地自动检测并去除 MP3、WAV、M4A、OGG 音频中的静音与长停顿，可调阈值、最短静音时长与保留边距，剪前预览省下时长，导出 WAV 或 MP3，文件不上传。',
      keywords:
        '去除音频静音,音频去静音,在线去静音,去除空白停顿,口播去气口,播客剪辑,静音检测,音频剪辑在线,免费音频工具',
    },
    audioTrimmer: {
      title: '在线音频剪切：波形精准裁剪、静音与淡入淡出',
      description:
        '免费在线音频剪切工具：拖动波形保留或删除选区、局部静音、添加片头淡入与片尾淡出，支持导出无损 WAV 或 MP3（128/192/320 kbps）。纯浏览器本地处理，音频不上传。',
      keywords:
        '音频剪切在线,在线剪辑音频,MP3剪切,WAV裁剪,音频截取,音频消音,音频淡入淡出,纯浏览器音频工具,免费音频剪切',
    },
    audioMerge: {
      title: '在线音频合并：多段音频拼接与交叉淡化',
      description:
        '免费在线音频合并工具：在浏览器本地合并多段 MP3、WAV、M4A、OGG 音频，支持拖拽排序、统一静音间隔或 0–5 秒等功率交叉淡化，试听预览并导出 WAV/MP3，音频不上传。',
      keywords:
        '音频合并,在线音频合并,MP3合并,多段音频拼接,音频交叉淡化,WAV合并,免费音频合并工具,纯浏览器音频工具',
    },
    audioSplit: {
      title: '在线音频分割：按时间点或等分切分并导出 ZIP',
      description:
        '免费在线音频分割工具：在波形上点击添加多个分割点，或按段数 N 等分 / 每段固定时长切分音频，支持单段试听、单段下载与一键导出 ZIP，纯浏览器本地处理不上传。',
      keywords:
        '音频分割,在线音频分割,音频切分,MP3分割,音频等分,按时间点分割音频,批量导出ZIP,免费音频工具',
    },
    audioConvert: {
      title: '在线音频格式转换：MP3 / WAV / OGG / M4A 本地互转',
      description:
        '免费在线音频格式转换工具：在浏览器本地将 MP3、WAV、OGG、WEBM、M4A 等音频转为 MP3（128/192/320 kbps）或无损 16-bit WAV，展示转换前后体积与时长对比，不上传服务器。',
      keywords:
        '音频格式转换,在线音频转换,MP3转WAV,WAV转MP3,OGG转MP3,M4A转MP3,免费音频转换器,纯浏览器音频转换',
    },
    sensitiveWords: {
      title: '敏感词检测',
      description: '快速检测文本中的敏感词并高亮标记，支持一键替换与自定义词库，纯浏览器本地检测，文本不上传，免费又安全',
      keywords: '敏感词检测,违禁词检测,文字过滤,敏感词过滤,广告法违禁词,文案检测,敏感词替换',
    },
    aiWatermarkChecker: {
      title: 'AI 水印检测：找出并清除隐藏字符',
      description:
        '在浏览器本地检查文本中的隐藏字符：零宽空格、U+202F 窄空格、弯引号和不可见 Unicode，一键复制干净纯文本。不上传，不改写原文。',
      keywords:
        'AI水印检测,ChatGPT水印,隐藏字符检测,零宽空格,零宽字符,不可见字符,窄空格,清除隐藏字符,弯引号,文本清洗',
    },
    textRedactor: {
      title: '文本脱敏：发给 AI 前隐去个人信息',
      description:
        '把文本发给 AI 前先脱敏：规则、校验和与小型模型三层检测姓名、电话、身份证、银行卡、邮箱、地址与密钥，替换为占位符并生成映射表，AI 回复粘回来可一键还原。纯浏览器本地运行，文本不上传。',
      keywords:
        '文本脱敏,个人信息脱敏,脱敏工具,数据脱敏,隐私脱敏,AI 脱敏,敏感信息识别,文本去标识化,PII redaction,占位符还原',
    },
    terms: {
      title: '服务条款',
      description: '服务条款，使用本网站服务前请仔细阅读相关条款和条件',
    },
    privacy: {
      title: '隐私政策',
      description: '隐私政策，了解我们如何收集、使用和保护您的个人信息',
    },
    categories: {
      image: {
        en: {
          title: 'Free Online Image Tools – Compress, Crop, Stitch & Convert in Browser',
          description:
            '14 free browser-based image tools: batch compress, convert JPG/PNG/WebP, crop, stitch screenshots, split grids, add watermarks, generate QR codes, Perler bead patterns, and stamps. Zero uploads.',
          keywords:
            'online image tools,browser image editor,batch image compressor,image converter,screenshot stitcher,image splitter,perler bead pattern,qr code generator,no upload image tools',
        },
        zh: {
          title: '免费在线图片工具合集：压缩、裁剪、拼接、去重长图与二维码',
          description:
            '14 款纯浏览器本地图片工具：批量压缩、JPG/PNG/WebP 互转、裁剪、截图拼接、九宫格切图、三联封面、批量加水印、尺寸适配、拼豆图纸、二维码生成识别与印章制作，图片不上传服务器。',
          keywords:
            '在线图片工具,图片处理工具合集,图片压缩,图片裁剪,截图拼接,长图切割,图片格式转换,拼豆图纸,二维码生成,纯浏览器图片工具',
        },
      },
      video: {
        en: {
          title: 'Free Online Video Tools – Frame Extractor, Teleprompter & Text Match Cut',
          description:
            'Privacy-first browser video tools for creators: extract crisp still frames from MP4/WebM videos frame by frame, record smoother takes with a fullscreen mirror teleprompter, or turn one sentence into a text match cut video with a pixel-locked anchor word. Runs 100% locally.',
          keywords:
            'online video tools,video frame extractor,capture video frames,online teleprompter,mirror teleprompter,text match cut video generator,newspaper highlight effect,browser video tools,no upload video tools',
        },
        zh: {
          title: '免费在线视频工具合集：视频截帧、镜像提词器与文字匹配剪辑',
          description:
            '专为自媒体与口播创作者打造的纯浏览器视频工具：支持本地视频逐帧截取高清画面并批量导出，全屏匀速滚动、支持反射玻璃水平镜像的在线提词器，以及一句话生成锚点词锁定画面中心的文字匹配剪辑视频，视频与文稿均不上传。',
          keywords:
            '在线视频工具,视频截帧,逐帧截图,视频提取图片,在线提词器,镜像提词器,口播提词器,文字匹配剪辑,text match cut,纯浏览器视频工具',
        },
      },
      audio: {
        en: {
          title: 'Free Online Audio Tools – Trim, Merge, Split, Convert & Remove Silence',
          description:
            '5 browser-based audio editing tools for podcasts and voiceovers: strip long pauses automatically, trim on the waveform, merge clips with crossfades, split into ZIP chunks, and convert to MP3 or WAV locally.',
          keywords:
            'online audio tools,remove silence from audio,audio trimmer,audio merger,audio splitter,audio converter,mp3 wav converter,browser audio editor,no upload audio tools',
        },
        zh: {
          title: '免费在线音频工具合集：去静音、剪切、合并、分割与格式转换',
          description:
            '5 款纯浏览器本地音频剪辑工具：自动检测并剪掉播客口播长停顿、波形精准剪切与淡入淡出、多段拼接与交叉淡化、按点或等分切段打包 ZIP，以及 MP3/WAV/OGG/M4A 本地互转。',
          keywords:
            '在线音频工具,音频剪辑在线,去除音频静音,音频剪切,音频合并,音频分割,音频格式转换,MP3转WAV,纯浏览器音频工具',
        },
      },
      text: {
        en: {
          title: 'Free Online Text Tools – AI Watermark Checker, Redactor & Subtitles',
          description:
            '5 privacy-first text and copywriting tools in your browser: detect hidden AI Unicode watermarks, redact PII before prompting AI, scan ad copy for risky words, convert SRT/VTT subtitles, and render Markdown to PNG.',
          keywords:
            'online text tools,ai watermark checker,text redactor,pii redaction,subtitle converter,srt to vtt,markdown to image,sensitive word checker,browser text tools',
        },
        zh: {
          title: '免费在线文案工具合集：AI 水印检测、文本脱敏、字幕与 Markdown 出图',
          description:
            '5 款纯浏览器本地文案与文本工具：检测清除零宽字符与隐藏水印、发给 AI 前一键脱敏并支持还原、广告法违禁词高亮检测、SRT/VTT 字幕处理与 Markdown 排版转高清图片，文本绝不上传。',
          keywords:
            '在线文案工具,文本处理工具,AI水印检测,文本脱敏,敏感词检测,字幕工具,SRT转VTT,Markdown转图片,纯浏览器文案工具',
        },
      },
    },
  },
}

// 工具函数：获取完整页面标题
export function getPageTitle(pageTitle?: string): string {
  if (!pageTitle) return siteConfig.title
  return `${pageTitle} - ${siteConfig.name}`
}

// 工具函数：获取页面URL
export function getPageUrl(path: string = ''): string {
  return `${siteConfig.domain}${path}`
}
