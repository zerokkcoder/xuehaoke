import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import HomePageView from '../../HomePageView'
import { getHomeListing } from '@/lib/listing'

/** 首页第 2 页起的静态分页路由：/page/2、/page/3 …（可被爬虫直接抓取） */
export const revalidate = 3600

// 声明为「按需生成 + 缓存」：不预渲染任何页码，首次访问时生成并缓存
export function generateStaticParams() {
  return []
}

function parsePage(value: string): number {
  const n = Number(value)
  return Number.isInteger(n) && n >= 1 ? n : 0
}

export async function generateMetadata({ params }: { params: Promise<{ num: string }> }): Promise<Metadata> {
  const { num } = await params
  const page = parsePage(num)
  if (page < 1) return { title: '页面未找到', robots: { index: false, follow: true } }

  const data = await getHomeListing(page)
  if (page > data.totalPages) {
    return { title: '页面未找到', robots: { index: false, follow: true } }
  }

  return {
    title: `视频教程资源下载 - 第 ${page} 页 | 学好课`,
    description: `学好课视频教程资源列表第 ${page} 页，共 ${data.total} 个资源，包含前端、后端、AI 大模型等方向的完整课程。`,
    alternates: { canonical: `/page/${page}` },
  }
}

export default async function HomePageN({ params }: { params: Promise<{ num: string }> }) {
  const { num } = await params
  const page = parsePage(num)
  if (page === 0) return notFound()
  // /page/1 与首页内容相同，统一 308 回首页
  if (page === 1) permanentRedirect('/')

  const data = await getHomeListing(page)
  if (page > data.totalPages) return notFound()

  return <HomePageView page={page} />
}
