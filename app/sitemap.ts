import { MetadataRoute } from 'next'
import prisma from '@/lib/prisma'
import { getSiteUrl } from '@/lib/seo'
import { MIN_INDEXABLE_LISTING_RESOURCES } from '@/lib/listing-shared'

// 缓存 sitemap 1 小时，避免每次爬取都全量查询分类/标签/资源
export const revalidate = 3600

// 只有 3 条以上资源的标签页才允许收录（页面里同阈值 noindex），sitemap 同步过滤
const MIN_TAG_RESOURCES = MIN_INDEXABLE_LISTING_RESOURCES

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // 统一域名（线上只解析非 www，https 由 getSiteUrl 保证）
  const baseUrl = getSiteUrl()

  // 静态页面。这里不再输出 lastModified（new Date() 属于「假更新」，会降低 lastmod 可信度），
  // 也不再输出 changeFrequency/priority（Google 已明确忽略这两个字段）。
  const routes = ['', '/vip', '/about', '/contact', '/privacy-policy'].map((route) => ({
    url: `${baseUrl}${route}`,
  }))

  // Categories
  const categories = await prisma.category.findMany({
    select: { slug: true, createdAt: true, _count: { select: { resources: true } } },
  })
  const categoryMap = new Map<string, { slug: string; createdAt: Date }>()
  categories.forEach((category: any) => {
    if (!category.slug) return
    // 资源过少的分类页页面侧 noindex，这里同步不收录
    if ((category._count?.resources || 0) < MIN_INDEXABLE_LISTING_RESOURCES) return
    if (!categoryMap.has(category.slug)) {
      categoryMap.set(category.slug, category)
    }
  })
  const categoryUrls = Array.from(categoryMap.values()).map((category) => ({
    url: `${baseUrl}/category/${category.slug}`,
    lastModified: category.createdAt,
  }))

  // Subcategories（这些是「React.js 教程」这类真实长尾词的落地页，之前完全没进 sitemap）
  const subcategories = await prisma.subcategory.findMany({
    select: {
      slug: true,
      createdAt: true,
      category: { select: { slug: true } },
      _count: { select: { resources: true } },
    },
  })
  const subcategoryMap = new Map<string, { url: string; createdAt: Date }>()
  subcategories.forEach((sub: any) => {
    if (!sub.slug || !sub.category?.slug) return
    // 资源过少的子分类页属于薄页（页面侧 noindex），不放进 sitemap
    if ((sub._count?.resources || 0) < MIN_INDEXABLE_LISTING_RESOURCES) return
    const url = `${baseUrl}/category/${sub.category.slug}/${sub.slug}`
    if (!subcategoryMap.has(url)) subcategoryMap.set(url, { url, createdAt: sub.createdAt })
  })
  const subcategoryUrls = Array.from(subcategoryMap.values()).map((sub) => ({
    url: sub.url,
    lastModified: sub.createdAt,
  }))

  // Tags：只收录有内容的标签页，避免大量空/薄标签页稀释站点质量
  const tags = await prisma.tag.findMany({
    select: { slug: true, createdAt: true, _count: { select: { resources: true } } },
  })
  const tagMap = new Map<string, { slug: string; createdAt: Date }>()
  tags.forEach((tag: any) => {
    if (!tag.slug) return
    if ((tag._count?.resources || 0) < MIN_TAG_RESOURCES) return
    if (!tagMap.has(tag.slug)) tagMap.set(tag.slug, tag)
  })
  const tagUrls = Array.from(tagMap.values()).map((tag) => ({
    url: `${baseUrl}/tag/${tag.slug}`,
    lastModified: tag.createdAt,
  }))

  // Resources (Limit to recent 1000 to avoid performance issues)
  const resources = await prisma.resource.findMany({
    select: { id: true, updatedAt: true },
    orderBy: { updatedAt: 'desc' },
    take: 1000,
  })
  const resourceMap = new Map<number, { id: number; updatedAt: Date }>()
  resources.forEach((resource: any) => {
    if (!resourceMap.has(resource.id)) {
      resourceMap.set(resource.id, resource)
    }
  })
  const resourceUrls = Array.from(resourceMap.values()).map((resource) => ({
    url: `${baseUrl}/resource/${resource.id}`,
    lastModified: resource.updatedAt,
  }))

  return [...routes, ...categoryUrls, ...subcategoryUrls, ...tagUrls, ...resourceUrls]
}
