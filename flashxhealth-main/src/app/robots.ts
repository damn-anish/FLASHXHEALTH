import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = 'https://flashxhealth.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/store', '/checkout', '/p/*'],
        disallow: ['/admin', '/dashboard', '/api/*'],
      },
      {
        userAgent: [
          'GPTBot',
          'ChatGPT-User',
          'PerplexityBot',
          'ClaudeBot',
          'Claude-Web',
          'Google-Extended',
          'Applebot-Extended',
          'cohere-ai',
          'Bytespider',
        ],
        allow: ['/', '/store', '/checkout', '/p/*'],
        disallow: ['/admin', '/dashboard'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
