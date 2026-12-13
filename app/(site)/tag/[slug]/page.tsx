import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import TagDetailClient from './TagDetailClient'
import { getTagListing, getHeroImage } from '@/lib/listing'
import { generateTagDescription, MIN_INDEXABLE_TAG_RESOURCES } from '@/lib/tag-seo'
import { formatTagName } from '@/lib/seo'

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
  const tagSlug = decodeSlug(slug)

  const data = await getTagListing(tagSlug, 1)
  if (!data) {
    return { title: '标签未找到', robots: { index: false, follow: true } }
  }

  const { tag, total } = data
  const displayName = formatTagName(tag.name)
  const description = generateTagDescription(displayName, tagSlug)
  const title = `${displayName}视频教程合集 - 免费下载 | 学好课`

  // 资源太少的标签页属于薄页，收录价值低，直接 noindex（但仍允许跟随链接）
  const indexable = total >= MIN_INDEXABLE_TAG_RESOURCES

  return {
    title,
    description,
    keywords: [tag.name],
    alternates: { canonical: `/tag/${tagSlug}` },
    openGraph: { title, description, type: 'website', locale: 'zh_CN' },
    twitter: { card: 'summary', title, description },
    robots: { index: indexable, follow: true },
  }
}

export default async function TagPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const tagSlug = decodeSlug(slug)

  const data = await getTagListing(tagSlug, 1)
  if (!data) return notFound()

  const { tag, total, resources } = data
  const heroImage = await getHeroImage()
  const displayName = formatTagName(tag.name)
  const description = generateTagDescription(displayName, tagSlug)

  return (
    <TagDetailClient
      tagSlug={tagSlug}
      initialTagName={formatTagName(tag.name)}
      initialDescription={description}
      initialResources={resources}
      initialTotal={total}
      initialPage={1}
      initialSiteConfig={heroImage ? { heroImage } : null}
    />
  )
}
