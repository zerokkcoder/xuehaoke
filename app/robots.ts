import { MetadataRoute } from 'next'
import { getSiteUrl } from '@/lib/seo'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl()

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // 后台与接口不参与收录；搜索结果页（查询组合无限）由页面 noindex + 这里禁止抓取
        disallow: ['/admin/', '/api/', '/search'],
      },
      {
        userAgent: [
          'GPTBot',
          'ChatGPT-User',
          'PerplexityBot',
          'ClaudeBot',
          'anthropic-ai',
          'Google-Extended',
          'Bingbot',
          'Bytespider', // 字节跳动 (豆包)
          'Baiduspider', // 百度 (文心一言)
          'Sogou web spider', // 搜狗
          'YisouSpider', // 神马 (阿里)
          '360Spider', // 360
        ],
        allow: '/',
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
