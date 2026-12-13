import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import prisma from '@/lib/prisma'
import HomeClient from '../HomeClient'
import { getCachedSiteSettings } from '@/lib/cache'

// 搜索结果不缓存（查询组合无限）
export const dynamic = 'force-dynamic'

type SearchParams = Promise<{ q?: string | string[]; sort?: string | string[] }>

function resolveQuery(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw
  return (value || '').trim()
}

function resolveSort(raw: string | string[] | undefined): 'latest' | 'downloads' | 'views' {
  const value = Array.isArray(raw) ? raw[0] : raw
  return value === 'downloads' || value === 'views' ? value : 'latest'
}

/**
 * 站内搜索结果页。
 * 搜索结果本身没有检索价值，统一 noindex，避免无限查询参数被 Google 收录，
 * 同时把 canonical 收敛到首页（首页本身是静态可缓存的）。
 */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const sp = await searchParams
  const query = resolveQuery(sp.q)
  return {
    title: query ? `「${query}」搜索结果 | 学好课` : '搜索资源 | 学好课',
    description: '学好课站内资源搜索，支持按课程名称检索视频教程资源。',
    robots: { index: false, follow: true },
    alternates: { canonical: '/' },
  }
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams
  const q = resolveQuery(sp.q)
  // 空关键词的 /search 等同于首页，直接回到首页，避免出现一份重复内容
  if (!q) redirect('/')
  const sort = resolveSort(sp.sort)

  let siteConfig = null
  try {
    const s = await getCachedSiteSettings()
    if (s) {
      siteConfig = {
        heroImage: s.heroImage || null,
        siteSlogan: s.siteSlogan || null,
        siteSubtitle: s.siteSubtitle || null,
        siteName: s.siteName || null,
      }
    }
  } catch {}

  const size = 24
  const where: any = {}
  if (q) {
    where.OR = [{ title: { contains: q } }, { content: { contains: q } }]
  }
  const orderBy: any =
    sort === 'downloads' ? { downloadCount: 'desc' } : sort === 'views' ? { viewCount: 'desc' } : { id: 'desc' }

  let total = 0
  let resourcesRaw: any[] = []
  try {
    const [t, rows] = await Promise.all([
      prisma.resource.count({ where }),
      prisma.resource.findMany({
        where,
        orderBy,
        take: size,
        include: { category: true, subcategory: true },
      }),
    ])
    total = t
    resourcesRaw = rows
  } catch {}

  const initialResources = resourcesRaw.map((r) => ({
    id: r.id,
    title: r.title,
    coverImage: r.cover || 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?w=800&h=600&fit=crop',
    category: r.subcategory?.name || r.category?.name || '其他',
    categorySlug: r.category?.slug || null,
    subcategorySlug: r.subcategory?.slug || null,
  }))

  return (
    <HomeClient
      initialResources={initialResources}
      initialTotal={total}
      initialSiteConfig={siteConfig}
      initialQ={q}
      initialSort={sort}
    />
  )
}
