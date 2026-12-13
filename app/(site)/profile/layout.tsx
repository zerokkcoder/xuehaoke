import type { Metadata } from 'next'

// 个人中心：需要登录，对搜索引擎没有价值，直接 noindex
export const metadata: Metadata = {
  title: '个人中心 - 学好课',
  robots: { index: false, follow: false },
}

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return children
}
