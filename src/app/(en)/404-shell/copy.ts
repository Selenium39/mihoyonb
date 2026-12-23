/**
 * 404 外壳页文案（英文）。
 *
 * 该页面不是可索引的公开页面：构建期渲染成模板页，scripts/postbuild-404.mjs
 * 把它复制为 out/404.html 后删除模板页产物，Cloudflare Pages 对未匹配 URL 返回它。
 * 因此不进 sitemap、不声明 canonical / hreflang。
 */
export const NOT_FOUND_COPY = {
  eyebrow: 'Error 404',
  heading: 'Page not found',
  body: 'The page you are looking for does not exist, or the link that brought you here is out of date. Every tool on mihoyonb is free and runs in your browser — head back to the homepage or pick a tool below.',
  homeCta: 'Back to homepage',
  toolsCta: 'Browse all tools',
  categoriesHeading: 'Browse all tools by category',
  zhHint: 'Looking for the Chinese site?',
  zhCta: '中文首页',
} as const
