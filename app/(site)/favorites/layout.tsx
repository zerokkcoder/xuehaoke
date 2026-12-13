import type { Metadata } from 'next'

// 个人网盘资源：需要登录，对搜索引擎没有价值，直接 noindex
export const metadata: Metadata = {
  title: '我的网盘资源 - 学好课',
  robots: { index: false, follow: false },
}

export default function FavoritesLayout({ children }: { children: React.ReactNode }) {
  return children
}
