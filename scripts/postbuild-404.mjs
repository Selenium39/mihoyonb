#!/usr/bin/env node
/**
 * 404 外壳安装器（构建后步骤，由 package.json 的 build 脚本自动执行）。
 *
 * 背景：静态导出 + 双根布局（(en) 与 /zh）下，Next 自己导出的 out/404.html 是无外壳的
 * 默认页（无 Header/Footer、无 <html lang>），而未匹配 URL 由 Cloudflare Pages 直接返回它。
 *
 * 做法：src/app/(en)/404-shell/page.tsx 在构建期渲染出带完整站点外壳的模板页，
 * 本脚本把它复制成 out/404.html，再删除模板页产物（.html / .txt / 目录），
 * 保证线上不多出可访问页面，sitemap 与 verify-seo 的页面口径不变。
 *
 * 用法：node scripts/postbuild-404.mjs [outDir=out]
 */
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const OUT_DIR = process.argv[2] ?? 'out'
const ROUTE = '404-shell'
const MARKER = 'data-404-shell="mihoyonb"'
const TARGET = join(OUT_DIR, '404.html')
/** 模板页可能的导出形态：默认扁平（route.html），trailingSlash 开启时为目录 */
const DONOR_CANDIDATES = [join(OUT_DIR, `${ROUTE}.html`), join(OUT_DIR, ROUTE, 'index.html')]
/** 复制完成后一并删除的模板页产物 */
const DONOR_ARTIFACTS = [
  join(OUT_DIR, `${ROUTE}.html`),
  join(OUT_DIR, `${ROUTE}.txt`),
  join(OUT_DIR, ROUTE),
]

const failures = []
const warnings = []
const fail = (message) => failures.push(message)
const warn = (message) => warnings.push(message)

/** 404 页必须满足的硬性条件；不满足直接让构建失败，避免静默上线无外壳 404 */
function checkHtml(html, label) {
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ?? [])[1] ?? ''

  if (!/<html[^>]*\blang="en"/i.test(html)) fail(`${label}: 缺少 <html lang="en">`)
  if (!title.includes('404')) fail(`${label}: <title> 不含 404（实际：${title || '(缺失)'}）`)
  if (!/<header[\s>]/i.test(html) || !/<footer[\s>]/i.test(html)) {
    fail(`${label}: 缺少站点 Header/Footer`)
  }
  if (!html.includes(MARKER)) fail(`${label}: 缺少 404 外壳标记 ${MARKER}`)
  if (!/href="\/"/.test(html)) fail(`${label}: 缺少回首页链接 href="/"`)
  if (!/href="\/tools\//.test(html)) fail(`${label}: 缺少工具列表链接 href="/tools/..."`)
  if (!/noindex/.test(html)) fail(`${label}: 缺少 noindex`)
  if (html.includes('<h1 class="next-error-h1"')) fail(`${label}: 仍是 Next 默认 404 页`)
  // 未匹配 URL 可能带任意层级，相对路径资源会失效
  if (/(?:src|href)="\.{1,2}\//.test(html)) fail(`${label}: 存在相对路径资源，嵌套 URL 下会失效`)

  // 以下只提示、不阻断构建
  if (/<link[^>]*rel="canonical"/i.test(html)) warn(`${label}: 404 页不应声明 canonical`)
  if (/hreflang=/i.test(html)) warn(`${label}: 404 页不应声明 hreflang`)
}

function report() {
  console.error(`\n✗ 404 外壳安装失败（${failures.length} 项）：`)
  for (const message of failures) console.error(`  - ${message}`)
}

function main() {
  if (!existsSync(OUT_DIR)) {
    console.error(`✗ 找不到构建产物目录：${OUT_DIR}（先跑 next build）`)
    process.exit(1)
  }

  const donor = DONOR_CANDIDATES.find((path) => existsSync(path))

  if (donor) {
    // 先校验再覆盖：模板页不合格时保留 Next 默认 404.html，并让构建失败
    checkHtml(readFileSync(donor, 'utf8'), donor)
    if (failures.length > 0) {
      report()
      process.exit(1)
    }
    writeFileSync(TARGET, readFileSync(donor, 'utf8'))
    for (const artifact of DONOR_ARTIFACTS) rmSync(artifact, { recursive: true, force: true })
    failures.length = 0
    warnings.length = 0
    console.log(`✓ 已安装带外壳 404：${donor} → ${TARGET}`)
  } else if (existsSync(TARGET) && readFileSync(TARGET, 'utf8').includes(MARKER)) {
    console.log(`✓ ${TARGET} 已是带外壳 404（重复执行，跳过复制）`)
  } else {
    fail(`找不到模板页 ${DONOR_CANDIDATES[0]}（next build 未产出 /${ROUTE} 路由）`)
  }

  if (!existsSync(TARGET)) {
    fail(`缺少 ${TARGET}`)
  } else {
    checkHtml(readFileSync(TARGET, 'utf8'), TARGET)
  }

  if (failures.length > 0) {
    report()
    process.exit(1)
  }

  for (const message of warnings) console.warn(`  ! ${message}`)
  const size = (statSync(TARGET).size / 1024).toFixed(1)
  console.log(
    `✓ ${TARGET} 校验通过（${size} KB；lang=en / Header+Footer / 标题含 404 / 回首页与工具列表链接）`,
  )
}

main()
