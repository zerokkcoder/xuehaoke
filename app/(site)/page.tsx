import HomePageView from './HomePageView'

/**
 * 首页（第 1 页）。
 *
 * 注意：这里不读取 searchParams，否则首页会被判定为动态页面（线上曾是 Cache-Control: no-store）。
 * 搜索走 /search，翻页走 /page/N，首页本身稳定命中 ISR 缓存。
 */
export const revalidate = 3600

export default async function Home() {
  return <HomePageView page={1} />
}
