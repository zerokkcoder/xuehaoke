import { notFound } from 'next/navigation'
import prisma from '@/lib/prisma'
import ResourceDetailClient from './ResourceDetailClient'
import { getCachedLatestResources, getCachedHotTags, getCachedGuessResources } from '@/lib/cache'
import { getSiteUrl, absoluteUrl, buildMetaDescription, formatTagName } from '@/lib/seo'

// ISR：详情页正文对所有人一致，登录态与下载链接改由客户端调用鉴权接口获取，
// 这样页面可以缓存（原来 revalidate = 0 + 服务端读 Cookie，导致该路由无法缓存）。
export const revalidate = 3600

// 声明本路由为「按需生成 + 缓存」：不预先渲染任何 id（避免上千条资源在构建期全量渲染），
// 首次访问时生成并写入 ISR 缓存，之后直接命中缓存。
export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const idNum = Number(id)
  if (isNaN(idNum)) return {}

  const siteUrl = getSiteUrl()
  const resource = await prisma.resource.findUnique({
    where: { id: idNum },
    select: { title: true, content: true, cover: true, category: { select: { name: true, slug: true } }, subcategory: { select: { name: true, slug: true } }, tags: { include: { tag: true } } }
  })

  if (!resource) return {}

  const tagNames = resource.tags
    .map((t: any) => formatTagName(t.tag.name))
    .filter((n: any) => n)
  const mainTag = tagNames[0] || resource.category?.name || 'IT'
  const cleanTitle = resource.title
    .replace(/[「」『』【】]/g, '')
    .replace(/无秘|完结|高清|完整版/gi, '')
    .replace(/[-_|·\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  // 标题：课程名 + 教程类型，不再用「ai+agent」这种关键词拼接（易被判为堆砌）
  const displayTitle = cleanTitle || resource.title
  const optimizedTitle = `${displayTitle} - ${mainTag}视频教程下载 | 学好课`
  const fallbackDesc = `${displayTitle}，属于${resource.category?.name || 'IT'}分类${
    tagNames.length ? `，涵盖${tagNames.slice(0, 4).join('、')}等内容` : ''
  }，提供完整课程目录与高速下载。`
  const metaDescription = buildMetaDescription(resource.content, fallbackDesc)
  const canonical = `${siteUrl}/resource/${idNum}`
  const image = resource.cover ? absoluteUrl(resource.cover) : undefined

  return {
    title: optimizedTitle,
    description: metaDescription,
    keywords: [resource.title, ...tagNames.slice(0, 3), resource.category?.name, resource.subcategory?.name].filter(Boolean) as string[],
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      title: optimizedTitle,
      description: metaDescription,
      url: canonical,
      type: 'article',
      locale: 'zh_CN',
      images: image ? [image] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: optimizedTitle,
      description: metaDescription,
      images: image ? [image] : [],
    },
  }
}

export default async function ResourceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const idNum = Number(id)

  if (isNaN(idNum)) return notFound()

  // 1. Fetch main resource data
  const resourceRaw = await prisma.resource.findUnique({
    where: { id: idNum },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      subcategory: { select: { id: true, name: true, slug: true } },
      tags: { include: { tag: true } },
    }
  })

  if (!resourceRaw) return notFound()

  // 2. Fetch related data (parallel)
  const [prev, next, tags, latestRaw, randomRaw] = await Promise.all([
    prisma.resource.findFirst({
      where: { id: { lt: idNum } },
      orderBy: { id: 'desc' },
      select: { id: true, title: true }
    }),
    prisma.resource.findFirst({
      where: { id: { gt: idNum } },
      orderBy: { id: 'asc' },
      select: { id: true, title: true }
    }),
    getCachedHotTags(),
    getCachedLatestResources(),
    getCachedGuessResources()
  ])

  // 3. Process tags (handled by cache)
  // const tagIds = hotTagsRaw.map(t => t.tagId)
  // const tags = ...

  // 4. Process random/guess list
  const guessList = randomRaw.map((r: any) => ({
    id: r.id,
    title: r.title,
    coverImage: r.cover || 'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?w=800&h=600&fit=crop',
    category: '推荐资源', // Simplified
  }))

  // 4.5 鉴权与下载链接：改由客户端调用 /api/resources/access 获取，
  // 服务端不再读 Cookie，从而让本页可以走 ISR 缓存。
  const downloadUrl = ''
  const downloadCode = ''
  const authorized = false

  // 5. Transform resource data for client
  const resource = {
    id: String(resourceRaw.id),
    title: resourceRaw.title,
    description: resourceRaw.content, // mapped to description in client
    content: resourceRaw.content,
    cover: resourceRaw.cover,
    price: Number(resourceRaw.price),
    downloadCount: resourceRaw.downloadCount,
    viewCount: resourceRaw.viewCount,
    createdAt: resourceRaw.createdAt.toISOString(),
    category: resourceRaw.category.name,
    categorySlug: resourceRaw.category.slug,
    subcategory: resourceRaw.subcategory?.name,
    subcategorySlug: resourceRaw.subcategory?.slug,
    tags: resourceRaw.tags.map((t: any) => ({ id: t.tag.id, name: t.tag.name, slug: t.tag.slug })),
    isVipOnly: false, // Simplified
    isNew: (Date.now() - resourceRaw.createdAt.getTime()) < 7 * 24 * 3600 * 1000,
    isPopular: resourceRaw.downloadCount > 100 || resourceRaw.viewCount > 500,
    downloadUrl, 
    downloadCode,
    authorized,
  }

  // 6. 生成结构化数据：只保留 Course + Breadcrumb。
  //    已删除原来伪造的 AggregateRating（用 downloadCount 冒充评分/评价数），
  //    也删除了页面上并不存在的 FAQPage（结构化数据必须与可见内容一致）。
  const siteUrl = getSiteUrl()
  const resourceUrl = `${siteUrl}/resource/${resourceRaw.id}`
  const priceValue = Number(resourceRaw.price) > 0 ? Number(resourceRaw.price).toFixed(2) : "0"
  const schemaTags = resourceRaw.tags
    .map((t: any) => formatTagName(t.tag.name))
    .filter(Boolean)
  const schemaDescription = buildMetaDescription(
    resourceRaw.content,
    `${resourceRaw.title}，${resourceRaw.category?.name || 'IT'}方向视频教程${
      schemaTags.length ? `，涵盖${schemaTags.slice(0, 4).join('、')}等内容` : ''
    }，提供完整课程目录与下载。`,
    300
  )
  const courseSchema = {
    "@context": "https://schema.org",
    "@type": "Course",
    "name": resourceRaw.title,
    "description": schemaDescription,
    "url": resourceUrl,
    "inLanguage": "zh-CN",
    "image": resourceRaw.cover ? absoluteUrl(resourceRaw.cover) : undefined,
    "isAccessibleForFree": Number(resourceRaw.price) <= 0,
    "provider": {
      "@id": `${siteUrl}/#organization`,
      "@type": "Organization",
      "name": "学好课",
      "url": siteUrl
    },
    "offers": {
      "@type": "Offer",
      "price": priceValue,
      "priceCurrency": "CNY",
      "url": resourceUrl,
      "availability": Number(resourceRaw.price) > 0
        ? "https://schema.org/PreOrder"
        : "https://schema.org/InStock"
    },
    "about": {
      "@type": "Thing",
      "name": resourceRaw.category?.name || "编程课程",
      "description": resourceRaw.subcategory?.name || `${schemaTags.join('、')}相关课程`
    }
  }

  // 7. 面包屑结构化数据，与页面顶部的 HTML 面包屑保持一致
  const breadcrumbItems: { name: string; url: string }[] = [{ name: '首页', url: `${siteUrl}/` }]
  if (resourceRaw.category?.slug) {
    breadcrumbItems.push({ name: resourceRaw.category.name, url: `${siteUrl}/category/${resourceRaw.category.slug}` })
    if (resourceRaw.subcategory?.slug) {
      breadcrumbItems.push({ name: resourceRaw.subcategory.name, url: `${siteUrl}/category/${resourceRaw.category.slug}/${resourceRaw.subcategory.slug}` })
    }
  }
  breadcrumbItems.push({ name: resourceRaw.title, url: resourceUrl })
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbItems.map((it, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "name": it.name,
      "item": it.url,
    })),
  }


  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <ResourceDetailClient
        resource={resource}
        prevNext={{ prev, next }}
        hotTags={tags}
        latestArticles={latestRaw}
        guessList={guessList}
      />
    </>
  )
}
