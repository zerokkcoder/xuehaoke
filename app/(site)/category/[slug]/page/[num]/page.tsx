import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import CategoryDetailClient from '../../CategoryDetailClient'
import { getCategoryListing, getHeroImage, buildCategoryIntro } from '@/lib/listing'
import { MIN_INDEXABLE_LISTING_RESOURCES } from '@/lib/listing-shared'

export const revalidate = 3600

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

function parsePage(value: string): number {
  const n = Number(value)
  return Number.isInteger(n) && n >= 1 ? n : 0
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; num: string }>
}): Promise<Metadata> {
  const { slug, num } = await params
  const categorySlug = decodeSlug(slug)
  const page = parsePage(num)
  if (page < 1) return { title: '分类未找到', robots: { index: false, follow: true } }
  const data = await getCategoryListing(categorySlug, page)

  if (!data || page > data.totalPages) {
    return { title: '分类未找到', robots: { index: false, follow: true } }
  }

  const name = data.category.name || '分类'
  const title = `${name}视频教程资源下载 - 第 ${page} 页 | 学好课`
  const description = buildCategoryIntro(name, data.total)

  return {
    title,
    description,
    alternates: { canonical: `/category/${categorySlug}/page/${page}` },
    openGraph: { title, description, type: 'website', locale: 'zh_CN' },
    twitter: { card: 'summary', title, description },
    robots: { index: data.total >= MIN_INDEXABLE_LISTING_RESOURCES, follow: true },
  }
}

export default async function CategoryPageN({
  params,
}: {
  params: Promise<{ slug: string; num: string }>
}) {
  const { slug, num } = await params
  const categorySlug = decodeSlug(slug)
  const page = parsePage(num)

  const data = await getCategoryListing(categorySlug, page)
  if (!data || page === 0 || page > data.totalPages) return notFound()
  // /page/1 与列表首页重复，统一 308 回首页
  if (page === 1) permanentRedirect(`/category/${categorySlug}`)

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
      initialPage={page}
      initialDescription={buildCategoryIntro(category.name, total)}
      initialSiteConfig={heroImage ? { heroImage } : null}
    />
  )
}
