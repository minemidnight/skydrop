export async function GET() {
  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL || 'https://skydrop.directory';

  const body = `User-agent: *
Allow: /
Allow: /dropzone/
Allow: /country/
Allow: /submit
Allow: /api/dropzones
Allow: /api/currency

# Block admin and API key management
Disallow: /admin
Disallow: /api/admin
Disallow: /api/auth
Disallow: /api/saved
Disallow: /api/reviews
Disallow: /api/weather/update
Disallow: /api/currency/update

# Block development and testing paths
Disallow: /test
Disallow: /_next
Disallow: /dev

# Allow search engines to crawl API endpoints that provide public data
Allow: /api/dropzones/list
Allow: /api/dropzones/markers
Allow: /api/currency/rates

# Sitemap location
Sitemap: ${baseUrl}/sitemap.xml

# Crawl delay for polite crawling
Crawl-delay: 1

# Specific rules for different bots
User-agent: Googlebot
Allow: /
Crawl-delay: 1

User-agent: Bingbot
Allow: /
Crawl-delay: 2

User-agent: Slurp
Allow: /
Crawl-delay: 3
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
