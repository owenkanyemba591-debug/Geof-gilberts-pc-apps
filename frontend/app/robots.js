const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://geof-gilberts-site.onrender.com').replace(/\/+$/, '')

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/owner', '/board'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}