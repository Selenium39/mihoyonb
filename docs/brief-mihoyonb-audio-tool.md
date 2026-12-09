# 简报：mihoyonb 新增音频工具（去静音主打 + 剪切）

仓库：Selenium39/mihoyonb（Next 14 静态导出 + Cloudflare Pages）。**在功能分支开发，不要直接推 main**；验收由 OPC 侧做，合并等 Alex 点头。
背景：SEO 调研结论——通用音频剪切是巨头红海（Clideo 月访问 17M、mp3cut 5.6M），唯一小站能进首页的口子是「去静音」（英文 SERP 前 8 无大平台工具页）；且必须拆分任务落地页，单一应用页没有 SEO 价值（反面教材 arayofsunshine.dev/audio-studio：功能全但零自然流量）。本单按此楔子设计，不要做成大而全的「音频工作站」。

## 1. 交付形态：一个引擎，两个落地页（中英共 4 个路由）

同一套编辑器组件，挂两个入口，默认模式与文案不同：

| 路由 (EN) | 路由 (ZH) | 主打 | 默认状态 | ToolId |
|---|---|---|---|---|
| `/remove-silence` | `/zh/remove-silence` | 去静音 | 载入文件后突出静音检测面板 | `remove_silence` |
| `/audio-trimmer` | `/zh/audio-trimmer` | 剪切 | 载入文件后突出选区剪切 | `audio_trimmer` |

结构照现有工具抄：`src/app/<tool>/{layout.tsx,page.tsx}` + `src/app/zh/<tool>/`（ZH 侧照 subtitle-tools 的 `Tool.tsx + copy.ts` 模式）。注册三件套与现有工具一致：`src/config/navigation.ts` 加条目、`src/app/sitemap.ts` 加路径（priority 0.7）、`src/lib/analytics.ts` 的 ToolId 联合类型加 `remove_silence` / `audio_trimmer`。工具页底部广告位照现有工具页的 AdSlot + `src/config/ads.ts` 模式。

## 2. 功能范围（v1，只做这些）

文件载入：点击选择 + 拖放；`AudioContext.decodeAudioData` 解码（MP3/WAV/M4A/OGG 等以浏览器实际支持为准，解码失败给友好报错，不承诺全格式）。

编辑模型（务必按这个做，别发明复杂的无损管线）：**工作缓冲链**——原缓冲不可变；每次操作（剪切/静音/去静音/淡入淡出）把当前工作缓冲渲染成新缓冲；保留撤销栈（步数上限受总采样量约束，防内存爆）；一键重置回原文件。试听 = 播放当前工作缓冲（AudioBufferSourceNode），带播放头。

操作清单：
- **波形显示**：由工作缓冲算 peaks 画 canvas（处理 devicePixelRatio）；拖动选区；选区时长显示。
- **剪切**：保留选区 / 删除选区，两按钮。
- **选区静音**：选区增益置 0。
- **淡入/淡出**：秒数输入（默认各 1s），渲染时对首/尾做线性增益斜坡。
- **去静音**（头牌功能，要做扎实）：参数三件套——阈值 dB（滑杆 -60…-20，默认 -45）、最短静音时长（默认 0.5s）、保留边距 padding（默认 0.1s，静音段两头各留这么多）。算法：10ms 窗 RMS 低于阈值且连续时长达标 → 静音段；首尾静音同样处理。执行前先**预览结果**：将删段数、将省时长（秒）——用户确认才应用。
- **导出**：WAV（16-bit PCM，自写编码器，无依赖）+ MP3（lamejs 系编码器，动态 import 懒加载，只在点 MP3 导出时才拉；码率可选 128/192/320）。导出即下载，文件名带原名 + 后缀（如 `xxx-trimmed.mp3`）。

硬上限（页面文案里明说）：文件 ≤100MB、解码后时长 ≤30 分钟，超限明确报错不硬扛（decodeAudioData 长音频内存爆炸是物理事实）。

埋点（用现成 helper）：核心操作成功 → `trackToolUse(toolId, action)`（action 用 trim/mute/fade/remove_silence 等）；导出成功 → `trackToolExport(toolId, 'mp3' | 'wav')`。语义与现有工具对齐，不要自创事件。

## 3. 技术红线

- **零 ffmpeg、零服务端**：全部 Web Audio API + 纯 JS；处理过程不得发出任何上传请求（这既是产品定位也是 SEO 文案的卖点，必须属实）。
- 不用 SharedArrayBuffer / COOP-COEP（站点 `_headers` 没有、也不许为这个工具改全局头）。
- MP3 编码器只许懒加载，不许进首屏 bundle；波形与解码在文件载入后才发生，落地页首屏保持轻（SEO 页速度）。
- 不碰录音功能（全局 Permissions-Policy 本来就禁麦克风）、不做 EQ/变速/多轨/批量。

## 4. SEO 文案（每个落地页都要有真实可索引内容，禁止只有一个应用壳）

每页包含：独立 title/description、H1、一段「这是什么」说明、操作步骤（编号列表）、参数解释（去静音页要讲清阈值/最短静音/边距怎么调，面向播客口播/访谈/课程录音场景）、≥4 条 FAQ、隐私说明（文件不离开设备）、上限说明。
- EN `/remove-silence` 目标词：remove silence from audio / silence remover；`/audio-trimmer` 目标词：audio trimmer / trim audio online。文案自然融入，不要堆砌。
- ZH 两页目标：去除音频静音、音频剪切在线；文案按中文用户场景原创写（口播、网课、访谈录音），不要机翻英文版。
- 两页之间互相内链（去静音页链到剪切页，反之亦然），并从站内相关工具（subtitle-tools / voice 相关页若有内链位）择一处互链。

## 5. 非目标

视频抽音轨（二期，另行评估 ffmpeg.wasm 后再立项，本单**不要预埋**）；AI 降噪；自动字幕联动；账号/云端保存。

## 6. 验收标准（OPC 侧逐条验）

1. 合成固件测试：用脚本生成已知结构的 WAV（音调+静音+音调，静音段时长已知）→ 去静音后总时长误差 ≤±0.15s，报告的「省下时长」与实际一致；首尾静音按 padding 保留。
2. 剪切后时长与选区误差 ≤±0.05s；静音选区 RMS≈0；淡入前 10% 段 RMS 呈上升斜坡。
3. 导出 WAV 可被 decodeAudioData 正常解码、时长/声道正确；MP3 可解码、时长误差 ≤1%、码率与所选一致。
4. 超限文件（>100MB 或 >30 分钟）→ 明确错误提示，页面不卡死。
5. 断网环境下全流程可用（证明零上传）。
6. 埋点：tool_use / tool_export 在 Umami 事件口径内正确触发，两个 ToolId 都注册。
7. 构建：静态导出成功，4 个路由都产出；**检查渲染后 HTML**（不只看代码）含各自 H1 与 FAQ 文案。
8. Chrome + Safari 各实测一遍 MP3/WAV/M4A 样本的解码与导出。

## 7. 交付

功能分支提交 + 自测记录（固件测试结果、双浏览器实测样本）。不要推 main，等 OPC 验收 + Alex 点头。
