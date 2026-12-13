import HomeClient from './HomeClient'
import { getCachedSiteSettings, getCachedHomepageResources } from '@/lib/cache'
import { getSiteUrl } from '@/lib/seo'

/**
 * 页面重新验证时间 (ISR): 1小时
 *
 * 注意：这里不再读取 searchParams。之前首页因为读取 ?q/?sort 被 Next 判定为动态页面，
 * 线上响应头是 Cache-Control: no-store，首页（全站最重要的页面）每次请求都要现渲染。
 * 现在搜索独立到 /search，排序交给客户端，首页可以稳定命中 ISR 缓存。
 */
export const revalidate = 3600

const HOMEPAGE_INTRO =
  '学好课是专业的视频教程资源下载平台，汇集了慕课网、极客时间、腾讯课堂等平台的优质课程，' +
  '涵盖 Java、Python、前端开发、后端架构、AI 人工智能、大模型等热门技术领域。' +
  '每个资源都提供完整的课程目录和下载入口，' +
  '我们致力于为学习者提供便捷、高效的资源获取服务，帮助你快速提升技术能力——' +
  '无论是初学者入门还是工程师进阶，都能在这里找到所需的学习资料。'

/**
 * 首页服务端组件
 * 负责获取初始数据 (站点配置、资源列表) 并传递给客户端组件
 */
export default async function Home() {
  // 1. 获取站点配置
  let siteConfig = null
  try {
    const s = await getCachedSiteSettings()
    if (s) {
      siteConfig = {
        heroImage: s.heroImage || null,
        siteSlogan: s.siteSlogan || null,
        siteSubtitle: s.siteSubtitle || null,
        siteName: s.siteName || null
      }
    }
  } catch (e) {
    console.error('Failed to fetch site settings:', e)
  }

  // 2. 获取首页资源列表（缓存，首屏 24 条，其余由客户端继续加载）
  let total = 0
  let resourcesRaw: any[] = []
  try {
    const cached = await getCachedHomepageResources()
    total = cached.total
    resourcesRaw = cached.resources
  } catch {}

  const initialResources = resourcesRaw.map((r) => ({
    id: r.id,
    title: r.title,
    coverImage: r.cover || 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?w=800&h=600&fit=crop',
    category: r.subcategory?.name || r.category?.name || '其他',
    categorySlug: r.category?.slug || null,
    subcategorySlug: r.subcategory?.slug || null,
  }))

  const siteUrl = getSiteUrl()

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    "name": "学好课",
    "url": siteUrl,
    "inLanguage": "zh-CN",
    "description": "专业的视频教程资源下载平台，汇集慕课网、极客时间等平台的优质课程",
    "publisher": { "@id": `${siteUrl}/#organization` },
    "potentialAction": {
      "@type": "SearchAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": `${siteUrl}/search?q={search_term_string}`
      },
      "query-input": "required name=search_term_string"
    }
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
        initialSiteConfig={siteConfig}
      />

      {/* 首页正文：可见文案（原来放在 sr-only 里，属于隐藏文本，权重和风险都不理想） */}
      <section className="container mx-auto px-4 mt-10 mb-16">
        <div className="card p-6 md:p-8">
          <h2 className="text-xl md:text-2xl font-bold text-foreground mb-3">关于学好课</h2>
          <p className="text-sm md:text-base leading-relaxed text-muted-foreground">{HOMEPAGE_INTRO}</p>
        </div>
      </section>
    </>
  )
}
