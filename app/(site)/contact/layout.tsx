import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '联系我们 - 学好课',
  description: '通过闲鱼店铺「阿呆的资料铺」联系学好课，获取资源下载、支付与售后支持。',
  alternates: { canonical: '/contact' },
}

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children
}
