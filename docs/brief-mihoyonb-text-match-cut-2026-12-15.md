# mihoyonb Text Match Cut 工具简报（2026-12-15）

Alex 拍板：做，**全免费不收费**（无水印、无登录、无次数限制），上线后 X 宣传（带 MiniMax M4——本工具由 mcode/M4 开发，属实）。定位：工具集补全 + 社交分发素材，不指望英文大词 SEO；差异化打 CJK/中文版式。

参考竞品（只看功能形态，不抄文案/素材）：text-match-cut.org、inkswipe.app、textmatchcut.tools。

## 工具规格
- 路由：`src/app/text-match-cut/`（page.tsx + layout.tsx 照现有工具如 markdown-to-image 的形态）；在 `src/config/navigation.ts` 注册（video 分类，Film 图标或同类），同步 `src/config/site.ts` 与 `src/app/sitemap.ts`（navigation.ts 注释已说明）。i18n 照站点现有口径（en/zh 等，/zh hreflang 既有问题不在本任务范围，不顺手改）。
- **核心体验**：输入一句话 → 点选锚点词（CJK 按字/词组选区，支持手动拖选任意子串为锚点）→ 选主题/比例/速度/帧数 → 预览播放 → 导出 MP4 下载。全程本地，零上传，页面明示。
- **画面引擎**：Canvas 2D 程序化绘制。锚点词每帧用 measureText 精确量宽锁死画面中心（像素级不漂移是核心卖点，验收要测）；周围版式每帧随机生成：标题、栏线、正文假文（虚构文案，不冒充真实新闻/报刊名）、高亮标记（黄色荧光笔效果）、倾斜、纸纹、背景虚化程度可调。
- **主题（至少 5 套，免费全开）**：英文报纸、杂志跨页、书籍页、终端/打字机、**中文报纸**（中文标题+竖排元素+中文假文，差异化卖点）、日文/韩文假文至少各一套版式参数（锚点语言自动匹配假文语言）。主题质量是成败关键，宁可 5 套精的不要 12 套糙的。
- **参数**：比例 16:9 / 9:16 / 1:1 / 4:5；切速 60–300ms/切可调；帧数 8–30；高亮开关、倾斜开关、颗粒开关；音效开关+音量。
- **导出**：WebCodecs VideoEncoder H.264 + mp4 muxer（mediabunny 或 mp4-muxer，选维护活跃、体积小的），1080p 30fps；不支持 WebCodecs 时回退 MediaRecorder（WebM），并在 UI 明示格式。音效 WebAudio 合成（翻页/快门/打字机三选一，零音频文件），与切点同步混入音轨；无音轨回退路径要能出纯视频。
- **字体**：用系统字体栈 + 站点已有字体，不引入大体积 webfont；绘制前等 document.fonts.ready；CJK 字体走系统（PingFang/微软雅黑/Noto Sans CJK 栈）。
- 预览：canvas 实时播放预览（requestAnimationFrame 按切速推进），参数变化即时反映；提供示例句一键填充（英文一句+中文一句）。

## 验收标准
- tsc 零错误、构建通过、现有工具页不受影响。
- Playwright/实机验证：英文句+中文句各导出一条 1080p MP4，文件可播放（ffprobe 或浏览器验证时长/分辨率/有音轨）；锚点词逐帧中心坐标偏差 ≤1px（脚本抽帧验证或引擎层单测）；9:16 与 16:9 各一条。
- 部署 Cloudflare Pages 后生产页 200，OPC 实测导出一条闭环。
- SEO 基础：title/description/FAQ 段（照现有工具页口径，含 text match cut / newspaper highlight effect / 文字匹配剪辑 长尾词），sitemap 收录。

## 不做
- 不收费、无 Pro、无水印、无登录、无广告位预留。
- 不做多词脚本链、截图对齐、4K、透明通道（竞品 Pro 功能，本期不做，数据好再说）。
- 不抄竞品文案、主题名、假文语料；报刊名全部虚构。
