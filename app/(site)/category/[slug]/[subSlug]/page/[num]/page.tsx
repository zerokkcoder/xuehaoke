import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import SubcategoryDetailClient from '../../SubcategoryDetailClient'
import { getSubcategoryListing, getHeroImage, buildSubcategoryIntro } from '@/lib/listing'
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
  params: Promise<{ slug: string; subSlug: string; num: string }>
}): Promise<Metadata> {
  const { slug, subSlug, num } = await params
  const categorySlug = decodeSlug(slug)
  const subcategorySlug = decodeSlug(subSlug)
  const page = parsePage(num)

  if (page < 1) return { title: '子分类未找到', robots: { index: false, follow: true } }
  const data = await getSubcategoryListing(categorySlug, subcategorySlug, page)
  if (!data || page > data.totalPages) {
    return { title: '子分类未找到', robots: { index: false, follow: true } }
  }

  const name = data.subcategory.name || '子分类'
  const title = `${name}视频教程资源下载 - 第 ${page} 页 | 学好课`
  const description = buildSubcategoryIntro(
    data.subcategory.category?.name || '资源',
    name,
    data.total
  )

  return {
    title,
    description,
    alternates: { canonical: `/category/${categorySlug}/${subcategorySlug}/page/${page}` },
    openGraph: { title, description, type: 'website', locale: 'zh_CN' },
    twitter: { card: 'summary', title, description },
    robots: { index: data.total >= MIN_INDEXABLE_LISTING_RESOURCES, follow: true },
  }
}

export default async function SubcategoryPageN({
  params,
}: {
  params: Promise<{ slug: string; subSlug: string; num: string }>
}) {
  const { slug, subSlug, num } = await params
  const categorySlug = decodeSlug(slug)
  const subcategorySlug = decodeSlug(subSlug)
  const page = parsePage(num)

  const data = await getSubcategoryListing(categorySlug, subcategorySlug, page)
  if (!data || page === 0 || page > data.totalPages) return notFound()
  if (page === 1) permanentRedirect(`/category/${categorySlug}/${subcategorySlug}`)

  const { subcategory, total, resources } = data
  const heroImage = await getHeroImage()

  return (
    <SubcategoryDetailClient
      categorySlug={categorySlug}
      subcategorySlug={subcategorySlug}
      initialSubcategoryName={subcategory.name}
      initialResources={resources}
      initialTotal={total}
      initialPage={page}
      initialDescription={buildSubcategoryIntro(
        subcategory.category?.name || '资源',
        subcategory.name,
        total
      )}
      initialSiteConfig={heroImage ? { heroImage } : null}
    />
  )
}
