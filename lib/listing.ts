import prisma from './prisma'
import { LIST_PAGE_SIZE, totalPagesOf } from './listing-shared'

export { LIST_PAGE_SIZE, totalPagesOf, listingPageHref } from './listing-shared'

const FALLBACK_COVER =
  'https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?w=800&h=600&fit=crop'

export type ListCardResource = {
  id: number
  coverImage: string
  title: string
  category: string
  categorySlug: string | null
  subcategorySlug: string | null
}

type RawListResource = {
  id: number
  title: string
  cover: string | null
  category?: { name?: string | null; slug?: string | null } | null
  subcategory?: { name?: string | null; slug?: string | null } | null
}

export function toListCard(r: RawListResource): ListCardResource {
  return {
    id: r.id,
    title: r.title,
    coverImage: r.cover || FALLBACK_COVER,
    category: r.subcategory?.name || r.category?.name || '其他',
    categorySlug: r.category?.slug || null,
    subcategorySlug: r.subcategory?.slug || null,
  }
}

/** 读取站点横幅图（分类/标签页共用） */
export async function getHeroImage(): Promise<string | null> {
  try {
    const rows: any[] = await prisma.$queryRawUnsafe('SELECT hero_image FROM site_settings LIMIT 1')
    return rows?.[0]?.hero_image ?? null
  } catch {
    return null
  }
}

/**
 * 首页资源列表（page 为 1-based，第 1 页由首页路由缓存，其余页走 /page/N 静态路由）。
 *
 * 这里返回**原始行**（含 category/subcategory 对象），和首页第 1 页的 Redis 缓存保持一致，
 * 由 HomePageView 统一映射成卡片数据。之前这里提前用 toListCard 转成了 { coverImage, category: string }，
 * 首页视图再按 { cover, category.name } 取值，结果第 2 页起封面全变成默认图、分类也变成「其他」。
 */
export async function getHomeListing(page = 1) {
  const [total, rows] = await Promise.all([
    prisma.resource.count(),
    prisma.resource.findMany({
      orderBy: { id: 'desc' },
      skip: (page - 1) * LIST_PAGE_SIZE,
      take: LIST_PAGE_SIZE,
      include: { category: true, subcategory: true },
    }),
  ])

  return {
    total,
    resources: rows,
    totalPages: totalPagesOf(total),
  }
}

/** 分类列表页数据（page 为 1-based） */
export async function getCategoryListing(slug: string, page = 1) {
  const category = await prisma.category.findFirst({
    where: { slug },
    include: { subcategories: { select: { id: true, name: true, slug: true } } },
  })
  if (!category) return null

  const where = { category: { slug } }
  const [total, rows] = await Promise.all([
    prisma.resource.count({ where }),
    prisma.resource.findMany({
      where,
      orderBy: { id: 'desc' },
      skip: (page - 1) * LIST_PAGE_SIZE,
      take: LIST_PAGE_SIZE,
      include: { category: true, subcategory: true },
    }),
  ])

  return {
    category,
    total,
    resources: rows.map(toListCard),
    totalPages: totalPagesOf(total),
  }
}

/** 子分类列表页数据（page 为 1-based） */
export async function getSubcategoryListing(categorySlug: string, subcategorySlug: string, page = 1) {
  const subcategory = await prisma.subcategory.findFirst({
    where: { slug: subcategorySlug, category: { slug: categorySlug } },
    include: { category: { select: { name: true, slug: true } } },
  })
  if (!subcategory) return null

  const where = {
    subcategory: { slug: subcategorySlug },
    category: { slug: categorySlug },
  }
  const [total, rows] = await Promise.all([
    prisma.resource.count({ where }),
    prisma.resource.findMany({
      where,
      orderBy: { id: 'desc' },
      skip: (page - 1) * LIST_PAGE_SIZE,
      take: LIST_PAGE_SIZE,
      include: { category: true, subcategory: true },
    }),
  ])

  return {
    subcategory,
    total,
    resources: rows.map(toListCard),
    totalPages: totalPagesOf(total),
  }
}

/** 标签列表页数据（page 为 1-based） */
export async function getTagListing(slug: string, page = 1) {
  const tag = await prisma.tag.findFirst({
    where: { slug },
    include: { _count: { select: { resources: true } } },
  })
  if (!tag) return null

  const where = { tags: { some: { tag: { slug } } } }
  const [total, rows] = await Promise.all([
    prisma.resource.count({ where }),
    prisma.resource.findMany({
      where,
      orderBy: { id: 'desc' },
      skip: (page - 1) * LIST_PAGE_SIZE,
      take: LIST_PAGE_SIZE,
      include: { category: true, subcategory: true },
    }),
  ])

  return {
    tag,
    total,
    resources: rows.map(toListCard),
    totalPages: totalPagesOf(total),
  }
}

/** 分类页的可见介绍文案（模板 + 真实数量，避免列表页只有标题没有正文） */
export function buildCategoryIntro(name: string, total: number): string {
  return `学好课「${name}」分类目前收录 ${total} 个视频教程资源，覆盖从入门到进阶的完整课程体系，每个资源都提供课程目录和高速下载。我们会持续更新${name}方向的新内容，方便你系统地学习和查漏补缺。`
}

/** 子分类页的可见介绍文案 */
export function buildSubcategoryIntro(categoryName: string, name: string, total: number): string {
  return `学好课「${categoryName} / ${name}」子分类目前收录 ${total} 个视频教程资源，适合想系统学习${name}的同学。资源均提供完整课程目录与下载入口，分类内容会持续补充更新。`
}
