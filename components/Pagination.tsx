import Link from 'next/link'
import { listingPageHref } from '@/lib/listing-shared'

interface PaginationProps {
  /** 列表根路径，例如 /category/qie-duan；首页传空字符串 */
  basePath: string
  /** 当前页（1-based），应与 URL 保持一致 */
  currentPage: number
  totalPages: number
  /**
   * 需要带查询参数的分页（例如搜索结果 /search?q=java&sort=downloads）：
   * 传「不含 page 的 query string」，分页会输出 ?q=...&page=N。
   * 不传则使用 /page/N 这种静态路径。
   */
  query?: string
}

function buildHref(basePath: string, page: number, query?: string): string {
  if (!query) return listingPageHref(basePath, page)

  const params = new URLSearchParams(query)
  if (page > 1) params.set('page', String(page))
  else params.delete('page')
  const qs = params.toString()
  const base = basePath.replace(/\/+$/, '') || '/'
  return qs ? `${base}?${qs}` : base
}

/**
 * 服务端可渲染的分页导航：输出真实的 <a href>，让爬虫能顺着链接抓取第 2、3… 页，
 * 而不是只能靠无限滚动（无限滚动对 Google 基本不可见）。
 */
export default function Pagination({ basePath, currentPage, totalPages, query }: PaginationProps) {
  if (totalPages <= 1) return null

  const pages = new Set<number>([1, totalPages, currentPage])
  if (currentPage > 1) pages.add(currentPage - 1)
  if (currentPage < totalPages) pages.add(currentPage + 1)
  if (currentPage <= 3) {
    pages.add(2)
    pages.add(3)
  }
  if (currentPage >= totalPages - 2) {
    pages.add(totalPages - 1)
    pages.add(totalPages - 2)
  }

  const list = Array.from(pages)
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b)

  const baseClass =
    'inline-flex items-center justify-center min-w-9 h-9 px-3 rounded-full border border-border text-sm transition-colors'

  return (
    <nav aria-label="分页导航" className="mt-8 flex flex-wrap items-center justify-center gap-2">
      {currentPage > 1 && (
        <Link
          href={buildHref(basePath, currentPage - 1, query)}
          rel="prev"
          className={`${baseClass} hover:bg-muted`}
        >
          上一页
        </Link>
      )}

      {list.map((page, index) => {
        const prev = list[index - 1]
        return (
          <span key={page} className="inline-flex items-center gap-2">
            {prev && page - prev > 1 && <span className="text-muted-foreground">…</span>}
            {page === currentPage ? (
              <span aria-current="page" className={`${baseClass} bg-violet-500 text-white border-violet-500`}>
                {page}
              </span>
            ) : (
              <Link href={buildHref(basePath, page, query)} className={`${baseClass} hover:bg-muted`}>
                {page}
              </Link>
            )}
          </span>
        )
      })}

      {currentPage < totalPages && (
        <Link
          href={buildHref(basePath, currentPage + 1, query)}
          rel="next"
          className={`${baseClass} hover:bg-muted`}
        >
          下一页
        </Link>
      )}
    </nav>
  )
}
