import type { Metadata } from 'next'

// 登录 / 注册 / 找回密码等账户页：不应被搜索引擎收录
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1">{children}</main>
    </div>
  )
}
