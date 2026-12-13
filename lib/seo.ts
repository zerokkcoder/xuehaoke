/**
 * SEO 共用工具。
 * 站点域名统一走 getSiteUrl()，避免各页面各写一份、出现 www/非 www 或 http/https 不一致。
 *
 * 当前线上只解析非 www 域名（https://xuehaoke.top），www 已不再使用。
 * 因此这里统一输出「https + 非 www」形式，任何页面都不要再自行拼域名。
 */

/** 返回规范化的站点根地址（无 www、HTTPS、不带结尾斜杠） */
export function getSiteUrl(): string {
  let siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://xuehaoke.top').trim()

  // 补协议，避免环境变量只写了域名
  if (!/^https?:\/\//i.test(siteUrl)) {
    siteUrl = `https://${siteUrl}`
  }
  // 去掉 www. 前缀（线上不再使用 www，避免 canonical/sitemap 指向重定向地址）
  siteUrl = siteUrl.replace(/^(https?:\/\/)www\./i, '$1')
  // 生产环境强制 HTTPS
  if (process.env.NODE_ENV === 'production') {
    siteUrl = siteUrl.replace(/^http:\/\//i, 'https://')
  }

  return siteUrl.replace(/\/+$/, '')
}

/** 把站内相对路径拼成绝对地址 */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  return `${getSiteUrl()}${path.startsWith('/') ? path : `/${path}`}`
}

/**
 * 生成 meta description：先剥离 Markdown 标记，再按句子/分句边界截断。
 *
 * 资源详情页的正文大多是「课程目录」类内容（标题行、章节编号、「第1周」等），
 * 直接把开头当作描述会得到「课程目录」这种四个字的废描述（线上已实测出现），
 * 所以这里会先丢掉标题行/编号行，提取不到足够正文时回退到调用方给的兜底文案。
 */
export function buildMetaDescription(raw: string | null | undefined, fallback: string, max = 155): string {
  const text = (raw || '')
    .replace(/```[\s\S]*?```/g, ' ') // 代码块
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // 图片
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // 链接只保留文字
    .split(/\r?\n/)
    .filter((line) => {
      const l = line.trim()
      if (!l) return false
      if (/^#{1,6}\s/.test(l)) return false // Markdown 标题行
      if (/^[-*+]\s*$/.test(l)) return false // 空列表项
      if (/^\d+[.、)）]/.test(l)) return false // 「01.Java基础」这类目录行
      if (/^第[一二三四五六七八九十百\d]+[章节周天]/.test(l)) return false
      if (/^阶段\s*\d+/.test(l)) return false
      if (/^第\s*\d+\s*(周|章|节|部分|阶段)/.test(l)) return false
      return true
    })
    .join(' ')
    .replace(/[#*_>`~]+/g, ' ') // 其余 Markdown 标记
    .replace(/\s+/g, ' ')
    .trim()

  if (text.length < 20) return fallback
  if (text.length <= max) return text

  const clipped = text.slice(0, max)
  const boundary = Math.max(
    clipped.lastIndexOf('。'),
    clipped.lastIndexOf('！'),
    clipped.lastIndexOf('？'),
    clipped.lastIndexOf('；'),
    clipped.lastIndexOf('，'),
    clipped.lastIndexOf(' ')
  )
  // 边界太靠前就不回退，否则描述会过短
  const head = boundary > max * 0.6 ? clipped.slice(0, boundary) : clipped
  return `${head.replace(/[，、；：,;:\s]+$/, '')}…`
}

/**
 * 站点官方账号链接，用于 Organization 结构化数据的 sameAs（增强 E-E-A-T）。
 * 配置方式：环境变量 NEXT_PUBLIC_SOCIAL_LINKS，逗号分隔。
 * 例：NEXT_PUBLIC_SOCIAL_LINKS=https://github.com/xxx,https://weibo.com/xxx
 */
export function getOrganizationSameAs(): string[] {
  return (process.env.NEXT_PUBLIC_SOCIAL_LINKS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

/**
 * 标签名展示用的大小写修正。
 * 数据库里的技术标签大多是小写（java、vue3、grpc），直接拼进标题会显得不规范，
 * 这里对常见技术名词做一次映射，其余保持原样。
 */
const TAG_DISPLAY_NAMES: Record<string, string> = {
  agent: 'Agent',
  ai: 'AI',
  agi: 'AGI',
  aigc: 'AIGC',
  api: 'API',
  'c++': 'C++',
  css: 'CSS',
  chatgpt: 'ChatGPT',
  deepseek: 'DeepSeek',
  docker: 'Docker',
  go: 'Go',
  golang: 'Go',
  grpc: 'gRPC',
  html: 'HTML',
  java: 'Java',
  javascript: 'JavaScript',
  jdk: 'JDK',
  js: 'JS',
  k8s: 'K8s',
  kubernetes: 'Kubernetes',
  linux: 'Linux',
  llm: 'LLM',
  mcp: 'MCP',
  mqtt: 'MQTT',
  mysql: 'MySQL',
  nestjs: 'Nest.js',
  netty: 'Netty',
  nextjs: 'Next.js',
  node: 'Node.js',
  nodejs: 'Node.js',
  nuxt: 'Nuxt',
  php: 'PHP',
  python: 'Python',
  rag: 'RAG',
  react: 'React',
  reactnative: 'React Native',
  redis: 'Redis',
  rust: 'Rust',
  seo: 'SEO',
  springai: 'Spring AI',
  springboot: 'Spring Boot',
  springcloud: 'Spring Cloud',
  sql: 'SQL',
  ssr: 'SSR',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  ui: 'UI',
  vue: 'Vue',
  vue3: 'Vue3',
  web3: 'Web3',
  webrtc: 'WebRTC',
}

export function formatTagName(name: string | null | undefined): string {
  const raw = (name || '').trim()
  if (!raw) return ''
  const hit = TAG_DISPLAY_NAMES[raw.toLowerCase()]
  return hit || raw
}
