import type { Metadata } from 'next'

// 个人下载记录：需要登录，对搜索引擎没有价值，直接 noindex
export const metadata: Metadata = {
  title: '下载记录 - 学好课',
  robots: { index: false, follow: false },
}

export default function DownloadsLayout({ children }: { children: React.ReactNode }) {
  return children
}
