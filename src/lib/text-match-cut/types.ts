/**
 * Text Match Cut 引擎的公共类型。
 *
 * 引擎分三层：
 * - 纯逻辑（anchor / timeline / params / corpus）：不碰 DOM，可在 node 里单测；
 * - 绘制（themes / render）：Canvas 2D 程序化版式，锚点词每帧 measureText 锁中心；
 * - 输出（audio / export）：WebAudio 合成音效 + WebCodecs/MP4，回退 MediaRecorder WebM。
 */

/** 导出与预览共用的画幅比例 */
export type AspectRatioId = '16:9' | '9:16' | '1:1' | '4:5'

/** 版式主题。5 套基础主题 + 日文/韩文各一套版式参数，全部免费开放 */
export type ThemeId =
  | 'newspaper-en'
  | 'magazine'
  | 'book'
  | 'terminal'
  | 'newspaper-zh'
  | 'newspaper-ja'
  | 'newspaper-ko'

/** mix = 每一切按种子轮换全部主题 */
export type ThemeSetting = ThemeId | 'mix'

/** 假文语言 */
export type FillerLang = 'en' | 'zh' | 'ja' | 'ko'

/** auto = 跟随锚点词的文字系统自动匹配假文语言 */
export type FillerLangSetting = 'auto' | FillerLang

/** 合成音效类型（零音频文件） */
export type SoundKind = 'page' | 'shutter' | 'typewriter'

/** 一次生成所需的全部参数；预览与导出共用同一份，保证所见即所得 */
export interface MatchCutParams {
  sentence: string
  /** 锚点在 sentence 里的字符区间 [anchorStart, anchorEnd) */
  anchorStart: number
  anchorEnd: number
  theme: ThemeSetting
  aspect: AspectRatioId
  /** 每一切的时长（毫秒），60–300 */
  cutMs: number
  /** 切数，8–30 */
  cutCount: number
  highlight: boolean
  tilt: boolean
  grain: boolean
  /** 背景虚化程度 0–100 */
  blur: number
  sound: boolean
  /** 音量 0–100 */
  volume: number
  soundKind: SoundKind
  fillerLang: FillerLangSetting
  /** 随机种子：决定每一切的版式、假文与主题轮换顺序 */
  seed: number
}

/** 导出降级原因代码：UI 负责本地化成一句话 */
export type ExportFallbackReason =
  | 'ok'
  | 'no-webcodecs'
  | 'no-h264'
  | 'no-recorder'
  | 'mp4-failed'
  | 'no-audio'

/** measureText 得到的锚点墨迹范围（相对文字原点、alphabetic 基线） */
export interface AnchorInk {
  /** 墨迹左缘到原点的距离（向右为正，glyph 不越过原点时为负） */
  inkLeft: number
  /** 墨迹右缘到原点的距离 */
  inkRight: number
  /** 基线以上的墨迹高度 */
  inkAscent: number
  /** 基线以下的墨迹深度 */
  inkDescent: number
  /** 前进宽度（advance width） */
  advance: number
}

/** 锚点在画面坐标中的锁定结果：墨迹框中心恒等于画面中心 */
export interface AnchorBox {
  /** 含高亮内边距的锚点框 */
  left: number
  top: number
  width: number
  height: number
  centerX: number
  centerY: number
  /** 文字绘制原点（textAlign=left）与 alphabetic 基线 */
  textX: number
  baselineY: number
}
