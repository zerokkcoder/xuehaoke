import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import TagDetailClient from '../../TagDetailClient'
import { getTagListing, getHeroImage } from '@/lib/listing'
import { generateTagDescription, MIN_INDEXABLE_TAG_RESOURCES } from '@/lib/tag-seo'
import { formatTagName } from '@/lib/seo'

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
  const tagSlug = decodeSlug(slug)
  const page = parsePage(num)

  if (page < 1) return { title: '标签未找到', robots: { index: false, follow: true } }
  const data = await getTagListing(tagSlug, page)
  if (!data || page > data.totalPages) {
    return { title: '标签未找到', robots: { index: false, follow: true } }
  }

  const { tag, total } = data
  const displayName = formatTagName(tag.name)
  const title = `${displayName}视频教程合集 - 第 ${page} 页 | 学好课`
  const description = generateTagDescription(displayName, tagSlug)
  const indexable = total >= MIN_INDEXABLE_TAG_RESOURCES

  return {
    title,
    description,
    alternates: { canonical: `/tag/${tagSlug}/page/${page}` },
    openGraph: { title, description, type: 'website', locale: 'zh_CN' },
    twitter: { card: 'summary', title, description },
    robots: { index: indexable, follow: true },
  }
}

export default async function TagPageN({ params }: { params: Promise<{ slug: string; num: string }> }) {
  const { slug, num } = await params
  const tagSlug = decodeSlug(slug)
  const page = parsePage(num)

  const data = await getTagListing(tagSlug, page)
  if (!data || page === 0 || page > data.totalPages) return notFound()
  if (page === 1) permanentRedirect(`/tag/${tagSlug}`)

  const { tag, total, resources } = data
  const heroImage = await getHeroImage()

  return (
    <TagDetailClient
      tagSlug={tagSlug}
      initialTagName={formatTagName(tag.name)}
      initialDescription={generateTagDescription(formatTagName(tag.name), tagSlug)}
      initialResources={resources}
      initialTotal={total}
      initialPage={page}
      initialSiteConfig={heroImage ? { heroImage } : null}
    />
  )
}
