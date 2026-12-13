'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import ResourceCard from '@/components/ResourceCard'
import TypewriterText from '@/components/TypewriterText'
import Pagination from '@/components/Pagination'
import { MagnifyingGlassIcon } from '@heroicons/react/24/solid'

interface HomeClientProps {
  initialResources: { id: number; coverImage: string; title: string; category: string }[]
  initialTotal: number
  totalPages: number
  initialPage: number
  initialSiteConfig: { heroImage?: string | null; siteSlogan?: string | null; siteSubtitle?: string | null; siteName?: string | null } | null
  initialQ?: string
  initialSort?: 'latest' | 'downloads' | 'views'
}

/**
 * 首页 / 搜索结果页的列表视图。
 * 列表已从「无限滚动」改为「12 条一页的服务端分页」：
 * 分页链接指向 /page/N（首页）或 /search?q=...&page=N（搜索），都由服务端渲染。
 */
export default function HomeClient({
  initialResources,
  initialTotal,
  totalPages,
  initialPage,
  initialSiteConfig,
  initialQ = '',
  initialSort = 'latest',
}: HomeClientProps) {
  const [query, setQuery] = useState(initialQ)
  const router = useRouter()

  const showSearchView = !!initialQ
  const sort = initialSort

  const performSearch = (q: string, sort: 'latest' | 'downloads' | 'views') => {
    if (!q) {
      router.push('/')
      return
    }
    const params = new URLSearchParams({ q })
    if (sort !== 'latest') params.set('sort', sort)
    router.push(`/search?${params.toString()}`)
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    // 搜索独立到 /search（首页保持静态可缓存），搜索页本身 noindex
    performSearch(q, showSearchView ? initialSort : 'latest')
  }

  // 排序也走服务端（搜索结果页是动态页，可以直接用查询参数），保证翻页后顺序一致
  const handleSortChange = (next: 'latest' | 'downloads' | 'views') => {
    if (sort === next) return
    const params = new URLSearchParams({ q: initialQ })
    if (next !== 'latest') params.set('sort', next)
    router.push(`/search?${params.toString()}`)
  }

  // 搜索页带查询参数分页；首页走 /page/N 路径分页
  const searchQuery = showSearchView
    ? new URLSearchParams({
        q: initialQ,
        ...(sort !== 'latest' ? { sort } : {}),
      }).toString()
    : undefined

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section with Static Image, Title, Description, and Search */}
      {!showSearchView && (
        <section>
          <div className="relative w-full h-64 md:h-72 overflow-hidden card">
            <Image
              src={initialSiteConfig?.heroImage || "/haike_hero.svg"}
              alt={`${initialSiteConfig?.siteName || '学好课'} ${initialSiteConfig?.siteSlogan || '专业资源下载平台'} 首页横幅`}
              fill
              sizes="(max-width: 768px) 100vw, 100vw"
              className="object-cover"
              priority
              unoptimized
            />
            <div className="absolute inset-0 bg-black/35" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-full text-white">
                <div className="w-full animate-fadeIn flex flex-col items-center justify-center text-center">
                  <h1 className="text-3xl md:text-4xl font-bold mb-4">
                    {initialSiteConfig?.siteSubtitle || '学好课，卷王必备的资源平台'}
                  </h1>
                  <TypewriterText
                    text={initialSiteConfig?.siteSlogan || '海量优质资源，快速检索，一键下载'}
                    className="text-base md:text-lg mb-4 opacity-90"
                  />
                  <form onSubmit={handleSearchSubmit} className="flex items-center justify-center w-11/12 md:w-full md:max-w-md mx-auto bg-white rounded-full shadow">
                    <input
                      type="text"
                      placeholder="搜一下"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className="flex-1 outline-none bg-transparent text-sm md:text-base text-foreground pl-4 md:pl-6"
                    />
                    <button type="submit" className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-violet-500 text-white flex items-center justify-center hover:opacity-90" aria-label="搜索">
                      <MagnifyingGlassIcon className="w-5 h-5" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {showSearchView && (
        <section>
          <div className="relative w-full h-40 md:h-48 overflow-hidden card">
            <Image
              src={initialSiteConfig?.heroImage || "/haike_hero.svg"}
              alt="学好课资源搜索页横幅"
              fill
              sizes="(max-width: 768px) 100vw, 100vw"
              className="object-cover"
              priority
              unoptimized
            />
            <div className="absolute inset-0 bg-black/25" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-full">
                <form onSubmit={handleSearchSubmit} className="flex items-center justify-center w-11/12 md:w-full md:max-w-md mx-auto bg-white rounded-full shadow">
                  <input
                    type="text"
                    placeholder="搜一下"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="flex-1 outline-none bg-transparent text-sm md:text-base text-foreground pl-4 md:pl-6"
                  />
                  <button type="submit" className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-violet-500 text-white flex items-center justify-center hover:opacity-90" aria-label="搜索">
                    <MagnifyingGlassIcon className="w-5 h-5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
          <div className="container mx-auto mt-6!">
            <div className="card p-3 text-sm">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-muted-foreground">分类</span>
                <span className="px-2 py-0.5 rounded-full bg-violet-500 text-white">全部</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-muted-foreground">排序</span>
                <button onClick={() => handleSortChange('latest')} className={`px-2 py-0.5 rounded-full ${sort === 'latest' ? 'bg-violet-500 text-white' : 'text-foreground hover:bg-muted'}`}>最新发布</button>
                <button onClick={() => handleSortChange('downloads')} className={`px-2 py-0.5 rounded-full ${sort === 'downloads' ? 'bg-violet-500 text-white' : 'text-foreground hover:bg-muted'}`}>下载最多</button>
                <button onClick={() => handleSortChange('views')} className={`px-2 py-0.5 rounded-full ${sort === 'views' ? 'bg-violet-500 text-white' : 'text-foreground hover:bg-muted'}`}>浏览最多</button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Featured Resources Section */}
      <section className="mt-6">
        <div className="container mx-auto">
          {/* 搜索结果标题：/search 页面的可见 H1（首页不显示） */}
          {showSearchView && (
            <div className="px-4 mb-4">
              <h1 className="text-xl md:text-2xl font-bold text-foreground">「{initialQ}」的搜索结果</h1>
              <p className="mt-1 text-sm text-muted-foreground">共 {initialTotal} 个资源</p>
            </div>
          )}
          {/* Resources Grid - Waterfall Layout */}
          <div className="grid grid-auto-fit items-stretch gap-4 md:gap-5 justify-center md:justify-start">
            {initialResources.map((resource, index) => (
              <ResourceCard key={resource.id} resource={resource} index={index} />
            ))}
          </div>

          {initialResources.length === 0 && (
            <p className="py-10 text-center text-muted-foreground">
              {showSearchView ? `没有找到与「${initialQ}」相关的资源，换个关键词试试。` : '暂无资源。'}
            </p>
          )}

          <Pagination
            basePath={showSearchView ? '/search' : ''}
            currentPage={initialPage}
            totalPages={totalPages}
            query={searchQuery}
          />
        </div>
      </section>

      {/* Categories Overview removed per request */}

      {/* VIP Floating Button moved to site layout */}
    </div>
  )
}
