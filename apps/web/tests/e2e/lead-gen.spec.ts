import { test, expect } from '@playwright/test';

test.describe('Dropzone Page - Lead Gen Features', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to a test dropzone page
    await page.goto('/dropzone/uspa_12345');
  });

  test('should render dropzone page with SSR', async ({ page }) => {
    // Check that content is server-rendered (not client-side only)
    const content = await page.content();
    expect(content).toContain('Skydive');
    expect(content).toContain('Book Now');
  });

  test('should have SEO meta tags', async ({ page }) => {
    const title = await page.title();
    expect(title).toContain('Skydiving');
    expect(title).toContain('SkyDrop');

    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toBeTruthy();
    expect(description!.length).toBeGreaterThan(50);
  });

  test('should have JSON-LD structured data', async ({ page }) => {
    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
    expect(jsonLd).toBeTruthy();
    
    const data = JSON.parse(jsonLd!);
    expect(data['@type']).toBe('SportsActivityLocation');
    expect(data.name).toBeTruthy();
    expect(data.address).toBeTruthy();
    expect(data.geo).toBeTruthy();
  });

  test('should show "Book Now" button', async ({ page }) => {
    const bookButton = page.getByText('Book Now');
    await expect(bookButton).toBeVisible();
    
    const href = await bookButton.getAttribute('href');
    expect(href).toMatch(/^https?:\/\//);
  });

  test('should track click when "Book Now" is clicked', async ({ page }) => {
    // Mock PostHog
    await page.addInitScript(() => {
      (window as any).posthog = {
        capture: (event: string, props: any) => {
          (window as any).__posthog_events = (window as any).__posthog_events || [];
          (window as any).__posthog_events.push({ event, props });
        },
      };
    });

    // Mock fetch to prevent actual API call
    await page.route('**/api/dropzones/*/track-click', route => {
      route.fulfill({ status: 200, body: JSON.stringify({ success: true, clicks: 1 }) });
    });

    const bookButton = page.getByText('Book Now');
    await bookButton.click();

    // Check PostHog event was fired
    const events = await page.evaluate(() => (window as any).__posthog_events);
    expect(events).toHaveLength(1);
    expect(events[0].event).toBe('dropzone_book_click');
    expect(events[0].props.dropzone_id).toBeTruthy();
  });

  test('should show "Claim This Listing" for unclaimed dropzones', async ({ page }) => {
    const claimBanner = page.getByText('Own this dropzone?');
    await expect(claimBanner).toBeVisible();

    const claimButton = page.getByText('Claim This Listing');
    await expect(claimButton).toBeVisible();
    
    const href = await claimButton.getAttribute('href');
    expect(href).toBe('/for-dropzones');
  });

  test('should NOT show "Claim This Listing" for claimed dropzones', async ({ page }) => {
    // Navigate to a claimed dropzone
    await page.goto('/dropzone/claimed_dropzone_id');

    const claimBanner = page.getByText('Own this dropzone?');
    await expect(claimBanner).not.toBeVisible();
  });

  test('should display pricing information', async ({ page }) => {
    const tandemPrice = page.getByText(/Tandem Price/);
    await expect(tandemPrice).toBeVisible();
  });

  test('should display reviews', async ({ page }) => {
    const reviewsSection = page.getByText(/Reviews/);
    await expect(reviewsSection).toBeVisible();
  });

  test('should display map', async ({ page }) => {
    // Wait for Leaflet map to load
    await page.waitForSelector('.leaflet-container', { timeout: 10000 });
    
    const map = page.locator('.leaflet-container');
    await expect(map).toBeVisible();
  });
});

test.describe('Sitemap', () => {
  test('should generate sitemap.xml', async ({ request }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.status()).toBe(200);
    
    const contentType = response.headers()['content-type'];
    expect(contentType).toContain('application/xml');
    
    const body = await response.text();
    expect(body).toContain('<?xml version="1.0"');
    expect(body).toContain('<urlset');
    expect(body).toContain('<url>');
    expect(body).toContain('<loc>');
  });

  test('sitemap should include dropzone URLs', async ({ request }) => {
    const response = await request.get('/sitemap.xml');
    const body = await response.text();
    
    expect(body).toContain('/dropzone/');
    expect(body).toContain('<priority>0.9</priority>');
  });
});

test.describe('SEO Routes', () => {
  test('should load country page', async ({ page }) => {
    await page.goto('/country/united-states');
    
    const title = await page.title();
    expect(title).toContain('United States');
    expect(title).toContain('SkyDrop');
  });

  test('should load region page', async ({ page }) => {
    await page.goto('/country/united-states/california');
    
    const title = await page.title();
    expect(title).toContain('California');
    expect(title).toContain('United States');
  });

  test('should have breadcrumbs on region page', async ({ page }) => {
    await page.goto('/country/united-states/california');
    
    // Check for navigation breadcrumbs
    const content = await page.content();
    expect(content).toContain('United States');
    expect(content).toContain('California');
  });
});
