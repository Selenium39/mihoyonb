import { sitemapXml } from '@/lib/sitemap'

/**
 * /sitemap.xml：静态导出下构建期预渲染成 out/sitemap.xml。
 *
 * 不用 app/sitemap.ts 的原因：Next 14.0.3 的序列化器不支持条目级 alternates，
 * 中英互指（xhtml:link）必须自己输出，详见 src/lib/sitemap.ts。
 */
export const dynamic = 'force-static'

export function GET() {
  return new Response(sitemapXml(), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  })
}
