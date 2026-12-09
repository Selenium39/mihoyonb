# 简报 · mihoyonb 首页改版 + 分类落地页

日期：2026-12-09 · 站点：mihoyonb.com · 类型：信息架构改版（无新工具）
Alex 已定版范围：首页按分类重构 + 新增分类落地页，一起做。

## 背景与问题（已查实）

- 工具已达 26 个，首页 `src/components/HomePage.tsx` 用内部写死的平铺清单渲染，
  用户只能从头翻到尾找工具；
- `src/config/navigation.ts` 的 `NAV_GROUPS` 已有四组分类（图片 14 / 视频 2 / 音频 5 / 文案 5），
  但它**只有中文数据**（label、name、description、/zh href），仅 ZH 顶栏下拉在用；
  EN 顶栏是另一份写死的 `enLinks` 平铺列表，EN 首页清单又在 HomePage 里再写一份——
  同一份工具数据全站三处维护，加工具极易漏改、已实际对不齐；
- 参考站 96tools 的信息架构：首页按分类分区 + 每分类有独立落地页（/video、/audio…），
  分类页同时是 SEO 落地页。

## 一、数据层：工具注册表双语单源化（本简报的地基，先做）

重构 `src/config/navigation.ts`（可拆出 `src/config/tools.ts`，以交付说明为准）：

- 每个分类：`key`（image / video / audio / text）+ 双语 label；
- 每个工具：locale 无关的 `slug` + 双语 `name`、`description` + `icon` + 新增 `keywords`
  （中英混合的搜索关键词串，如二维码工具带 `qr qrcode 二维码 扫码 decode scan`）；
- 提供按 locale 取分组数据的 helper（如 `getNavGroups(locale)`，href 由 slug+locale 拼装）；
- 分类归属**维持现状**，不得借机调整：
  - image（14）：image-combine、screenshot-stitch、image-split、triple-cover、image-compress、
    image-convert、image-crop、image-watermark、social-resize、pindou、qr-code、qr-decode、
    stamp-maker、photo-stamp
  - video（2）：video-frame、teleprompter
  - audio（5）：remove-silence、audio-trimmer、audio-merge、audio-split、audio-convert
  - text（5）：markdown-to-image、subtitle-tools、sensitive-words、ai-watermark-checker、text-redactor
- 消费方全部切到新注册表：ZH/EN 顶栏（含 EN 改为与 ZH 一致的分组下拉，删 `enLinks`）、
  移动端菜单、页脚工具链接、首页、分类页。交付后全站工具清单只有一个数据源。

## 二、首页改版（EN `/` 与 ZH `/zh` 同步）

- Hero 区与现有文案结构保留；工具区改为：
  1. **搜索框**：置于工具区顶部，即时过滤——匹配当前语言 name/description + keywords（双语），
     过滤时以平铺结果网格展示并显示命中数，无结果给空状态文案与清除按钮；
  2. **sticky 分类导航条**：搜索框下方，四个分类锚点 chip，吸顶显示，点击滚动到对应分区
     （注意 scroll-margin-top 避开顶栏），滚动时高亮当前分区（scrollspy）；
  3. **四个分类分区**：标题（双语 label）+ 数量（如「图片工具 · 14」）+ 工具卡片网格；
     分区标题或「查看全部」链接指向对应分类落地页；卡片组件与样式沿用现有工具卡，
     首页内部写死的工具数组删除。
- 搜索与分区渲染均纯前端、静态导出兼容（output: export 不变）。

## 三、分类落地页（新增 8 条路由）

- 路由：`/tools/image`、`/tools/video`、`/tools/audio`、`/tools/text` 及
  `/zh/tools/image` 等 ZH 对应共 8 条；ZH 侧照现有工具页 copy.ts 模式；
- 每页结构：面包屑（首页 / 分类名）→ H1（分类名+「工具」后缀口径与导航 label 一致）→
  一段分类介绍文案（每分类每语言单独撰写、不得雷同，60–120 字，讲清这类工具解决什么问题、
  纯本地处理卖点）→ 本类工具卡片网格 → 其他分类互链区（其余三类各一卡或链接列表）→
  2–3 条 FAQ（内容深度与 SEO 需要，中英各一份）；
- SEO：按站内既有模式在 `src/config/site.ts` 补每分类的 title/description/keywords 配置，
  各页 title/description 互不相同；登记 `src/app/sitemap.ts`；
- 页脚与顶栏如有合适位置可加分类入口（至少顶栏分组下拉的分类标题可点击跳落地页——
  若与现有下拉交互冲突则不强求，在交付说明中注明取舍）。

## 验收标准

1. 注册表单源：抽查任一工具，其 name/description 在顶栏、首页、分类页三处一致；
   代码层面除注册表外无第二份写死的工具清单（HomePage、Header 的旧数组已删）；
2. 首页：四分区与数量正确（14/2/5/5）；搜索实测——「压缩」「compress」「qr」「字幕」
   四个查询在对应语言首页均能命中正确工具，无结果有空状态；sticky 条吸顶与高亮正常；
3. 分类页：8 条路由全 200，每页只列本类工具（image 页恰 14 个），面包屑、互链、FAQ 齐全，
   title/description 各不相同，sitemap 含 8 条新 URL；
4. 无回归：26 个工具页功能与样式不变，ZH 顶栏下拉视觉与行为不变，EN 顶栏变为分组下拉后
   链接全部可达；构建通过；
5. 移动端：sticky 条可横向滚动不遮挡，分类页网格单列正常。

## 非目标与已知旧账

- 不调整分类归属、不新增工具、不做视觉改版（沿用现有设计语言）；
- `/zh` 页面 html lang="en" 的已知问题不在本范围，不要顺手改；
- 不引入服务端搜索/索引服务，过滤全部在前端完成。
