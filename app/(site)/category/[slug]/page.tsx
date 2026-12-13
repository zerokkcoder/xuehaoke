import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import prisma from '@/lib/prisma'
import CategoryDetailClient from './CategoryDetailClient'
import { getCategoryListing, getHeroImage, buildCategoryIntro } from '@/lib/listing'
import { MIN_INDEXABLE_LISTING_RESOURCES } from '@/lib/listing-shared'

export const revalidate = 3600 // ISR cache for 1 hour

// 声明为「按需生成 + ISR 缓存」：仅在首次访问时渲染并缓存，之后命中缓存
export function generateStaticParams() {
  return []
}

function decodeSlug(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const categorySlug = decodeSlug(slug)

  const category = await prisma.category.findFirst({
    where: { slug: categorySlug },
    select: { name: true, _count: { select: { resources: true } } },
  })

  if (!category) {
    return { title: '分类未找到', robots: { index: false, follow: true } }
  }

  const name = category.name || '分类'
  const total = category._count?.resources || 0
  const title = `${name}视频教程资源下载 | 学好课`
  const description = buildCategoryIntro(name, total)

  return {
    title,
    description,
    alternates: { canonical: `/category/${categorySlug}` },
    openGraph: { title, description, type: 'website', locale: 'zh_CN' },
    twitter: { card: 'summary', title, description },
    // 资源过少的分类页属于薄页（设计=1、测试=2 这类），先 noindex，等资源补齐后自动恢复收录
    robots: { index: total >= MIN_INDEXABLE_LISTING_RESOURCES, follow: true },
  }
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const categorySlug = decodeSlug(slug)

  const data = await getCategoryListing(categorySlug, 1)
  if (!data) return notFound()

  const { category, total, resources } = data
  const heroImage = await getHeroImage()

  const initialCategory = {
    id: category.id,
    name: category.name,
    slug: category.slug || '',
    subcategories: category.subcategories.map((s) => ({ ...s, slug: s.slug || '' })),
  }

  return (
    <CategoryDetailClient
      categorySlug={categorySlug}
      initialCategory={initialCategory}
      initialResources={resources}
      initialTotal={total}
      initialPage={1}
      initialDescription={buildCategoryIntro(category.name, total)}
      initialSiteConfig={heroImage ? { heroImage } : null}
    />
  )
}
