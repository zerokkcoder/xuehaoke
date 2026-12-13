import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import SubcategoryDetailClient from './SubcategoryDetailClient'
import { getSubcategoryListing, getHeroImage, buildSubcategoryIntro } from '@/lib/listing'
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

export async function generateMetadata({ params }: { params: Promise<{ slug: string; subSlug: string }> }): Promise<Metadata> {
  const { slug, subSlug } = await params
  const categorySlug = decodeSlug(slug)
  const subcategorySlug = decodeSlug(subSlug)

  const data = await getSubcategoryListing(categorySlug, subcategorySlug, 1)
  if (!data) {
    return { title: '子分类未找到', robots: { index: false, follow: true } }
  }

  const name = data.subcategory.name || '子分类'
  const categoryName = data.subcategory.category?.name || '资源'
  const title = `${name}视频教程资源下载 | 学好课`
  const description = buildSubcategoryIntro(categoryName, name, data.total)

  return {
    title,
    description,
    alternates: { canonical: `/category/${categorySlug}/${subcategorySlug}` },
    openGraph: { title, description, type: 'website', locale: 'zh_CN' },
    twitter: { card: 'summary', title, description },
    robots: { index: data.total >= MIN_INDEXABLE_LISTING_RESOURCES, follow: true },
  }
}

export default async function SubcategoryPage({ params }: { params: Promise<{ slug: string; subSlug: string }> }) {
  const { slug, subSlug } = await params
  const categorySlug = decodeSlug(slug)
  const subcategorySlug = decodeSlug(subSlug)

  const data = await getSubcategoryListing(categorySlug, subcategorySlug, 1)
  if (!data) return notFound()

  const { subcategory, total, resources } = data
  const heroImage = await getHeroImage()
  const categoryName = subcategory.category?.name || '资源'

  return (
    <SubcategoryDetailClient
      categorySlug={categorySlug}
      subcategorySlug={subcategorySlug}
      initialSubcategoryName={subcategory.name}
      initialResources={resources}
      initialTotal={total}
      initialPage={1}
      initialDescription={buildSubcategoryIntro(categoryName, subcategory.name, total)}
      initialSiteConfig={heroImage ? { heroImage } : null}
    />
  )
}
