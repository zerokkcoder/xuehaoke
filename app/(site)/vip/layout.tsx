import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '会员计划 - 学好课',
  description: '开通学好课会员，畅享站内视频教程资源免费下载，了解会员价格与权益。',
  alternates: { canonical: '/vip' },
}

export default function VipLayout({ children }: { children: React.ReactNode }) {
  return children
}
