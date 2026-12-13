import Image from 'next/image'
import ResourceCard from '@/components/ResourceCard'
import Pagination from '@/components/Pagination'
import { totalPagesOf } from '@/lib/listing-shared'

interface SubcategoryDetailClientProps {
  categorySlug: string
  subcategorySlug: string
  initialSubcategoryName: string
  initialResources: { id: number; coverImage: string; title: string; category: string }[]
  initialTotal: number
  initialPage: number
  initialDescription: string
  initialSiteConfig: { heroImage?: string | null } | null
}

/** 子分类列表页：服务端分页（每页 12 条），分页链接指向 /category/…/page/N */
export default function SubcategoryDetailClient({
  categorySlug,
  subcategorySlug,
  initialSubcategoryName,
  initialResources,
  initialTotal,
  initialPage,
  initialDescription,
  initialSiteConfig
}: SubcategoryDetailClientProps) {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 pb-8">
        <section className="mb-6">
          <div className="relative w-full h-48 md:h-64 overflow-hidden card">
            <Image
              src={initialSiteConfig?.heroImage || "/haike_hero.svg"}
              alt={`${initialSubcategoryName} 子分类资源列表横幅`}
              fill
              sizes="(max-width: 768px) 100vw, 100vw"
              className="object-cover"
              priority
              unoptimized
            />
            <div className="absolute inset-0 bg-black/35" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center text-white">
                <h1 className="text-2xl md:text-3xl font-bold mb-2">{initialSubcategoryName}</h1>
                <p className="text-sm md:text-base opacity-90">共找到 {initialTotal} 个资源</p>
              </div>
            </div>
          </div>
        </section>

        {initialDescription && (
          <p className="mb-4 text-sm md:text-base leading-relaxed text-muted-foreground">{initialDescription}</p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-4">
          {initialResources.map((resource, index) => (
            <ResourceCard key={resource.id} resource={resource} index={index} />
          ))}
        </div>

        {initialResources.length === 0 && (
          <p className="py-10 text-center text-muted-foreground">该子分类下还没有资源，敬请期待。</p>
        )}

        <Pagination
          basePath={`/category/${categorySlug}/${subcategorySlug}`}
          currentPage={initialPage}
          totalPages={totalPagesOf(initialTotal)}
        />
      </div>
    </div>
  )
}
