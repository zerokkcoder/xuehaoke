/**
 * 列表页分页相关的纯函数/常量。
 * 注意：这里不能引入 prisma 等只能在服务端运行的模块，
 * 因为 Pagination、各列表客户端组件也会引用本文件。
 */

/** 列表页每页展示的资源数（前端统一分页，不再无限滚动） */
export const LIST_PAGE_SIZE = 12

/** 列表页可被收录的最少资源数：低于该值的分类/标签页视为薄页，页面侧 noindex */
export const MIN_INDEXABLE_LISTING_RESOURCES = 3

export function totalPagesOf(total: number, pageSize = LIST_PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize))
}

/** 列表页分页地址：第 1 页保持原路径，其余用 /page/N（可被爬虫抓取的静态路径） */
export function listingPageHref(basePath: string, page: number): string {
  const base = basePath.replace(/\/+$/, '')
  if (page <= 1) return base || '/'
  return `${base}/page/${page}`
}
