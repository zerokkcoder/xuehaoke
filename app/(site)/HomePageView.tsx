import HomeClient from './HomeClient'
import { getCachedHomepageResources, getCachedSiteSettings } from '@/lib/cache'
import { getHomeListing, totalPagesOf } from '@/lib/listing'
import { LIST_PAGE_SIZE } from '@/lib/listing-shared'
import { getSiteUrl } from '@/lib/seo'

const HOMEPAGE_INTRO =
  '学好课是专业的视频教程资源下载平台，汇集了慕课网、极客时间、腾讯课堂等平台的优质课程，' +
  '涵盖 Java、Python、前端开发、后端架构、AI 人工智能、大模型等热门技术领域。' +
  '每个资源都提供完整的课程目录和下载入口，' +
  '我们致力于为学习者提供便捷、高效的资源获取服务，帮助你快速提升技术能力——' +
  '无论是初学者入门还是工程师进阶，都能在这里找到所需的学习资料。'

/** 首页 / 首页分页共用的服务端视图：首屏取当页 12 条资源，其余翻页交给分页链接 */
export default async function HomePageView({ page }: { page: number }) {
  // 1. 站点配置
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
  } catch (e) {
    console.error('Failed to fetch site settings:', e)
  }

  // 2. 资源列表：第 1 页走 Redis 缓存，其余页直接查库（页面本身有 ISR 缓存）
  let total = 0
  let resourcesRaw: any[] = []
  let totalPages = 1
  try {
    if (page === 1) {
      const cached = await getCachedHomepageResources()
      total = cached.total
      resourcesRaw = cached.resources
      totalPages = totalPagesOf(total)
    } else {
      const data = await getHomeListing(page)
      total = data.total
      resourcesRaw = data.resources
      totalPages = data.totalPages
    }
  } catch {}

  // 防御：Redis 里可能残留旧版本（每页 24 条）的缓存，这里再按当前页大小截断一次
  const initialResources = resourcesRaw.slice(0, LIST_PAGE_SIZE).map((r) => ({
    id: r.id,
    title: r.title,
    coverImage: r.cover || 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?w=800&h=600&fit=crop',
    category: r.subcategory?.name || r.category?.name || '其他',
    categorySlug: r.category?.slug || null,
    subcategorySlug: r.subcategory?.slug || null,
  }))

  const siteUrl = getSiteUrl()

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: '学好课',
    url: siteUrl,
    inLanguage: 'zh-CN',
    description: '专业的视频教程资源下载平台，汇集慕课网、极客时间等平台的优质课程',
    publisher: { '@id': `${siteUrl}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <HomeClient
        initialResources={initialResources}
        initialTotal={total}
        totalPages={totalPages}
        initialPage={page}
        initialSiteConfig={siteConfig}
      />

      {/* 首页正文：可见文案（原来放在 sr-only 里，属于隐藏文本，权重和风险都不理想） */}
      {/* 间距用外层 padding 实现：globals.css 里的 .container 是未分层样式（margin: 0 auto），
          会盖掉同一元素上的 mt 和 mb 工具类，所以上下留白不能直接写在 .container 上 */}
      <section className="py-12 md:py-16">
        <div className="container mx-auto">
          <div className="card p-6 md:p-8">
            <h2 className="text-xl md:text-2xl font-bold text-foreground mb-3">关于学好课</h2>
            <p className="text-sm md:text-base leading-relaxed text-muted-foreground">{HOMEPAGE_INTRO}</p>
          </div>
        </div>
      </section>
    </>
  )
}
