import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSiteUrl } from '@/lib/seo'

export const revalidate = 3600 // Cache for 1 hour

export async function GET() {
  // 域名统一走 getSiteUrl：线上只使用非 www，避免 llms.txt 里出现会 301 的地址
  const base = getSiteUrl()

  // 2. Fetch Data
  const [siteSettingsRaw, cats, tags, latestResources] = await Promise.all([
    prisma.$queryRawUnsafe('SELECT site_name, site_description FROM site_settings LIMIT 1'),
    prisma.category.findMany({ 
      select: { name: true, slug: true, subcategories: { select: { name: true, slug: true } } },
      orderBy: { id: 'asc' }
    }),
    prisma.tag.findMany({ 
      select: { name: true, slug: true },
      take: 50,
      orderBy: { resources: { _count: 'desc' } } // Top 50 popular tags
    }),
    prisma.resource.findMany({
      select: { id: true, title: true, content: true, updatedAt: true },
      orderBy: { id: 'desc' },
      take: 50 // Latest 50 resources
    })
  ])

  const siteSettings = (siteSettingsRaw as any[])?.[0] || {}
  const siteName = siteSettings.site_name || '学好课'
  const siteDesc = siteSettings.site_description || '提供高质量的学习资料、开发工具、设计素材等资源下载服务。'

  // 3. Generate Markdown
  let md = `# ${siteName}\n\n`
  md += `> ${siteDesc}\n\n`

  md += `## 核心分类 (Categories)\n\n`
  for (const c of cats) {
    const cUrl = `${base}/category/${c.slug || ''}`
    md += `- [${c.name}](${cUrl})\n`
    if (c.subcategories.length > 0) {
      for (const s of c.subcategories) {
        const sUrl = `${base}/category/${c.slug || ''}/${s.slug || ''}`
        md += `  - [${s.name}](${sUrl})\n`
      }
    }
  }
  md += `\n`

  md += `## 热门标签 (Popular Tags)\n\n`
  const tagLinks = tags.map(t => `[${t.name}](${base}/tag/${t.slug})`).join(' · ')
  md += `${tagLinks}\n\n`

  md += `## 最新资源 (Latest Resources)\n\n`
  for (const r of latestResources) {
    const rUrl = `${base}/resource/${r.id}`
    const summary = (r.content || '').replace(/\s+/g, ' ').slice(0, 100).replace(/[#*`\[\]]/g, '')
    md += `- [${r.title}](${rUrl}): ${summary}...\n`
  }

  return new NextResponse(md, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600'
    }
  })
}
