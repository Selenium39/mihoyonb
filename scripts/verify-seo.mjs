#!/usr/bin/env node
/**
 * 构建产物 SEO 自检（默认检查 out/）：
 *  1. 每个页面的 <html lang>：英文 en、/zh 为 zh-CN
 *  2. canonical 自指 + hreflang 双向互指（en / zh-CN / x-default）
 *  3. out/sitemap.xml 覆盖全部页面，且每条都带 xhtml:link alternates
 *
 * 用法：node scripts/verify-seo.mjs [outDir=out]
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const OUT_DIR = process.argv[2] ?? 'out'
const DOMAIN = 'https://mihoyonb.com'
// /404-shell 是 404 外壳模板页：postbuild 复制成 out/404.html 后即删除，
// 即便残留（未跑 postbuild）也不参与 SEO 校验，避免误报缺页
const SKIP_ROUTES = new Set(['/404', '/500', '/404-shell'])

const failures = []
const fail = (message) => failures.push(message)

function listHtml(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) listHtml(full, acc)
    else if (entry.name.endsWith('.html')) acc.push(full)
  }
  return acc
}

function routeOf(file) {
  const rel = relative(OUT_DIR, file).split(sep).join('/')
  if (rel === 'index.html') return '/'
  if (!rel.endsWith('.html')) return null
  const route = '/' + rel.slice(0, -'.html'.length)
  return SKIP_ROUTES.has(route) ? null : route
}

const isZh = (route) => route === '/zh' || route.startsWith('/zh/')

function urlOf(route) {
  // 英文首页在页面 head 与 sitemap 里都是带尾斜杠的形态
  return route === '/' ? `${DOMAIN}/` : DOMAIN + route
}

function counterpart(route) {
  if (route === '/') return '/zh'
  if (route === '/zh') return '/'
  return isZh(route) ? route.slice('/zh'.length) : `/zh${route}`
}

function readLinks(html) {
  const links = []
  const re = /<link\b[^>]*>/gi
  let match
  while ((match = re.exec(html)) !== null) {
    const tag = match[0]
    links.push({
      rel: (tag.match(/\brel="([^"]*)"/i) ?? [])[1],
      href: (tag.match(/\bhref="([^"]*)"/i) ?? [])[1],
      hreflang: (tag.match(/\bhreflang="([^"]*)"/i) ?? [])[1],
    })
  }
  return links
}

function expectedAlternates(route) {
  const zh = isZh(route)
  const self = urlOf(route)
  const other = urlOf(counterpart(route))
  const enUrl = zh ? other : self
  const zhUrl = zh ? self : other
  return [
    { hreflang: 'en', href: enUrl },
    { hreflang: 'zh-CN', href: zhUrl },
    { hreflang: 'x-default', href: enUrl },
  ]
}

if (!existsSync(OUT_DIR)) {
  console.error(`找不到构建产物目录：${OUT_DIR}（先跑 next build）`)
  process.exit(1)
}

const pages = new Map()
for (const file of listHtml(OUT_DIR)) {
  const route = routeOf(file)
  if (route) pages.set(route, readFileSync(file, 'utf8'))
}

let enCount = 0
let zhCount = 0

for (const [route, html] of pages) {
  if (isZh(route)) zhCount += 1
  else enCount += 1

  const expectedLang = isZh(route) ? 'zh-CN' : 'en'
  const lang = (html.match(/<html\b[^>]*\blang="([^"]*)"/i) ?? [])[1]
  if (lang !== expectedLang) {
    fail(`${route}: <html lang> 期望 ${expectedLang}，实际 ${lang ?? '(缺失)'}`)
  }

  const links = readLinks(html)
  const canonical = links.find((link) => link.rel === 'canonical')
  if (canonical?.href !== urlOf(route)) {
    fail(`${route}: canonical 期望 ${urlOf(route)}，实际 ${canonical?.href ?? '(缺失)'}`)
  }

  const alternates = links.filter((link) => link.rel === 'alternate')
  const expected = expectedAlternates(route)
  if (alternates.length !== expected.length) {
    fail(`${route}: hreflang 数量期望 ${expected.length}，实际 ${alternates.length}`)
  }
  for (const want of expected) {
    const got = alternates.find((link) => link.hreflang === want.hreflang)
    if (got?.href !== want.href) {
      fail(`${route}: hreflang=${want.hreflang} 期望 ${want.href}，实际 ${got?.href ?? '(缺失)'}`)
    }
  }

  if (!pages.has(counterpart(route))) {
    fail(`${route}: 缺少对应语言页面 ${counterpart(route)}`)
  }
}

const sitemapPath = join(OUT_DIR, 'sitemap.xml')
let sitemapCount = 0
if (!existsSync(sitemapPath)) {
  fail('缺少 out/sitemap.xml')
} else {
  const xml = readFileSync(sitemapPath, 'utf8')
  if (!xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"')) {
    fail('sitemap.xml 缺少 xmlns:xhtml 声明')
  }

  const blocks = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => match[1])
  sitemapCount = blocks.length
  const locs = blocks.map((block) => (block.match(/<loc>([^<]*)<\/loc>/) ?? [])[1])
  const pageUrls = new Set([...pages.keys()].map(urlOf))

  for (const url of pageUrls) {
    if (!locs.includes(url)) fail(`sitemap.xml 缺少 ${url}`)
  }
  for (const loc of locs) {
    if (loc && !pageUrls.has(loc)) fail(`sitemap.xml 多出未构建的 ${loc}`)
  }

  for (const block of blocks) {
    const loc = (block.match(/<loc>([^<]*)<\/loc>/) ?? [])[1] ?? '(未知)'
    const linkTags = [...block.matchAll(/<xhtml:link\b[^>]*>/g)].map((match) => match[0])
    if (linkTags.length !== 3) {
      fail(`sitemap.xml ${loc}: xhtml:link 数量期望 3，实际 ${linkTags.length}`)
      continue
    }
    const route = loc === DOMAIN || loc === `${DOMAIN}/` ? '/' : loc.slice(DOMAIN.length)
    if (!pages.has(route)) continue
    for (const want of expectedAlternates(route)) {
      const hit = linkTags.some(
        (tag) => tag.includes(`hreflang="${want.hreflang}"`) && tag.includes(`href="${want.href}"`),
      )
      if (!hit) fail(`sitemap.xml ${loc}: 缺少 hreflang=${want.hreflang} -> ${want.href}`)
    }
  }
}

console.log(`页面：${pages.size}（英文 ${enCount} / 中文 ${zhCount}）`)
console.log(`sitemap.xml：${sitemapCount} 条 URL`)

if (failures.length > 0) {
  console.error(`\n✗ ${failures.length} 项不通过：`)
  for (const message of failures) console.error(`  - ${message}`)
  process.exit(1)
}

console.log('✓ lang / canonical / hreflang / sitemap alternates 全部通过')
