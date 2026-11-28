const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://geof-gilberts-site.onrender.com').replace(/\/+$/, '')
const configuredApiServer = process.env.API_SERVER_URL || 'http://localhost:8000'
const apiServerUrl = configuredApiServer.includes('://') ? configuredApiServer : `https://${configuredApiServer}`
const apiServerOrigin = new URL(apiServerUrl).origin

export const dynamic = 'force-dynamic'

export default async function sitemap() {
  const pages = [
    { url: siteUrl, changeFrequency: 'weekly', priority: 1 },
    { url: `${siteUrl}/apps`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/suggestions`, changeFrequency: 'monthly', priority: 0.5 },
  ]

  try {
    const response = await fetch(`${apiServerOrigin}/api/v1/applications`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) return pages

    const applications = await response.json()
    return [
      ...pages,
      ...applications.filter((application) => application.slug).map((application) => ({
        url: `${siteUrl}/apps/${encodeURIComponent(application.slug)}`,
        lastModified: application.updated_at || undefined,
        changeFrequency: 'weekly',
        priority: 0.7,
      })),
    ]
  } catch {
    return pages
  }
}