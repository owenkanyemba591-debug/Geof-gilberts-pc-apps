import '../styles/globals.css'
import '../styles/marketplace.css'
import AppChrome from '../components/layout/AppChrome'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://geof-gilberts-site.onrender.com'

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Geof Gilberts Innovations — Practical PC Apps',
  description: 'Discover practical Windows applications from Geof Gilberts Innovations, developed by Owen Kanyemba.',
  applicationName: 'Geof Gilberts Innovations',
  keywords: ['Windows apps', 'PC software', 'Geof Gilberts Innovations', 'Owen Kanyemba'],
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    url: '/',
    title: 'Geof Gilberts Innovations — Practical PC Apps',
    description: 'Discover practical Windows applications developed by Owen Kanyemba.',
    siteName: 'Geof Gilberts Innovations',
    locale: 'en_US',
  },
  twitter: { card: 'summary', title: 'Geof Gilberts Innovations', description: 'Practical Windows applications developed by Owen Kanyemba.' },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  )
}
