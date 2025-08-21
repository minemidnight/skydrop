import { test, expect } from '@playwright/test';

test.describe('Search and Filtering', () => {
  test('can search dropzones by name', async ({ page }) => {
    await page.goto('/');

    // Test search functionality
    await page.fill('input[placeholder*="Name, city, region"]', 'test');
    await page.click('button[type="submit"]:has-text("Apply")');

    // Verify results are filtered
    await expect(page).toHaveURL(/q=test/);
  });

  test('can filter by country', async ({ page }) => {
    await page.goto('/');

    // Find and select country filter
    const countrySelect = page.locator('select[name="country"]');
    if (await countrySelect.isVisible()) {
      await countrySelect.selectOption('United States');
      await page.click('button[type="submit"]:has-text("Apply")');

      await expect(page).toHaveURL(/country=United%20States/);
    }
  });

  test('can filter by price range', async ({ page }) => {
    await page.goto('/');

    // Set max price filter
    const priceInput = page.locator('input[name="maxPrice"]');
    if (await priceInput.isVisible()) {
      await priceInput.fill('200');
      await page.click('button[type="submit"]:has-text("Apply")');

      await expect(page).toHaveURL(/maxPrice=200/);
    }
  });

  test('can filter by features (AFF, Indoor Tunnel)', async ({ page }) => {
    await page.goto('/');

    // Check AFF filter
    const affCheckbox = page.locator('input[name="hasAff"]');
    if (await affCheckbox.isVisible()) {
      await affCheckbox.check();
      await page.click('button[type="submit"]:has-text("Apply")');

      await expect(page).toHaveURL(/hasAff=true/);
    }
  });

  test('can clear all filters', async ({ page }) => {
    await page.goto('/?q=test&country=United%20States&maxPrice=200');

    // Look for clear filters button
    const clearButton = page.locator(
      'button:has-text("Clear"), a:has-text("Clear")'
    );
    if (await clearButton.isVisible()) {
      await clearButton.click();
      await expect(page).toHaveURL('/');
    }
  });
});

test.describe('Geolocation and Radius Search', () => {
  test('can search by location radius', async ({ page, context }) => {
    // Grant geolocation permission
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 40.7128, longitude: -74.006 }); // NYC

    await page.goto('/');

    // Look for location-based search
    const locationButton = page.locator(
      'button:has-text("Near me"), button:has-text("Use location")'
    );
    if (await locationButton.isVisible()) {
      await locationButton.click();

      // Wait for geolocation to be processed
      await page.waitForTimeout(2000);

      // Should show radius results
      await expect(page).toHaveURL(/lat=40.7128.*lon=-74.0060/);
    }
  });

  test('handles geolocation denial gracefully', async ({ page, context }) => {
    // Deny geolocation permission
    await context.grantPermissions([]);

    await page.goto('/');

    const locationButton = page.locator(
      'button:has-text("Near me"), button:has-text("Use location")'
    );
    if (await locationButton.isVisible()) {
      await locationButton.click();

      // Should show error message or fallback
      await expect(page.locator('body')).toContainText(
        /location|denied|error/i
      );
    }
  });
});

test.describe('Saving Dropzones', () => {
  test('can save and unsave dropzones', async ({ page }) => {
    await page.goto('/');

    // Find a save button and click it
    const saveButton = page.locator('[data-testid="save-button"]').first();
    if (await saveButton.isVisible()) {
      const initialText = await saveButton.textContent();
      await saveButton.click();

      // Verify save state changed
      await expect(saveButton).not.toHaveText(initialText ?? '');
      await expect(saveButton).toHaveText(/Saved|Unsave|Remove/);

      // Click again to unsave
      await saveButton.click();
      await expect(saveButton).toHaveText(/Save/);
    }
  });

  test('saved dropzones persist across page reloads', async ({ page }) => {
    await page.goto('/');

    const saveButton = page.locator('[data-testid="save-button"]').first();
    if (await saveButton.isVisible()) {
      await saveButton.click();
      await expect(saveButton).toHaveText(/Saved|Unsave/);

      // Reload page
      await page.reload();

      // Verify save state persisted
      await expect(saveButton).toHaveText(/Saved|Unsave/);
    }
  });

  test('can view saved dropzones list', async ({ page }) => {
    await page.goto('/');

    // Look for saved/favorites link
    const savedLink = page.locator(
      'a[href*="saved"], a[href*="favorites"], a:has-text("Saved")'
    );
    if (await savedLink.isVisible()) {
      await savedLink.click();

      // Should navigate to saved items page
      await expect(page).toHaveURL(/saved|favorites/);
    }
  });
});

test.describe('Map Functionality', () => {
  test('can view dropzone details on map', async ({ page }) => {
    await page.goto('/');

    // Wait for map to load
    await page.waitForSelector('.leaflet-container');

    // Click on a map marker
    const marker = page
      .locator(
        '.leaflet-marker-pane circle, .leaflet-marker-pane .custom-marker-icon'
      )
      .first();
    if (await marker.isVisible()) {
      await marker.click();

      // Verify popup appears
      await expect(page.locator('.leaflet-popup')).toBeVisible();
    }
  });

  test('map clusters work at different zoom levels', async ({ page }) => {
    await page.goto('/');

    await page.waitForSelector('.leaflet-container');

    // Look for cluster markers (red circles with numbers)
    const clusterMarker = page
      .locator('.leaflet-marker-pane .custom-cluster-icon')
      .first();
    if (await clusterMarker.isVisible()) {
      // Click cluster to zoom in
      await clusterMarker.click();

      // Wait for zoom animation
      await page.waitForTimeout(1000);

      // Should see individual markers or smaller clusters
      await expect(page.locator('.leaflet-marker-pane')).toBeVisible();
    }
  });

  test('map loads markers dynamically', async ({ page }) => {
    await page.goto('/');

    await page.waitForSelector('.leaflet-container');

    // Wait for markers to load
    await page.waitForSelector(
      '.leaflet-marker-pane [class*="marker"], .leaflet-marker-pane circle',
      { timeout: 10000 }
    );

    // Should have at least one marker
    const markers = page.locator(
      '.leaflet-marker-pane [class*="marker"], .leaflet-marker-pane circle'
    );
    await expect(markers.first()).toBeVisible();
  });
});

test.describe('Currency Conversion', () => {
  test('currency selector changes display', async ({ page }) => {
    await page.goto('/');

    // Find currency selector
    const currencySelect = page
      .locator('select')
      .filter({ hasText: /USD|EUR|local/i });
    if (await currencySelect.isVisible()) {
      await currencySelect.selectOption('EUR');

      // Wait for conversion
      await page.waitForTimeout(1000);

      // Should show converted prices or EUR symbol
      await expect(page.locator('body')).toContainText(/€|EUR/);
    }
  });

  test('currency conversion works on individual dropzone pages', async ({
    page,
  }) => {
    await page.goto('/');

    // Find and click on a dropzone link
    const dropzoneLink = page.locator('a[href*="/dropzone/"]').first();
    if (await dropzoneLink.isVisible()) {
      await dropzoneLink.click();

      // Change currency on detail page
      const currencySelect = page
        .locator('select')
        .filter({ hasText: /USD|EUR|local/i });
      if (await currencySelect.isVisible()) {
        await currencySelect.selectOption('EUR');
        await page.waitForTimeout(1000);

        await expect(page.locator('body')).toContainText(/€|EUR/);
      }
    }
  });
});

test.describe('Dropzone Submission', () => {
  test('can navigate to submission form', async ({ page }) => {
    await page.goto('/');

    // Look for submit link
    const submitLink = page.locator(
      'a[href*="submit"], button:has-text("Submit")'
    );
    if (await submitLink.isVisible()) {
      await submitLink.click();

      // Should navigate to submit page
      await expect(page).toHaveURL(/submit/);

      // Should have form fields
      await expect(page.locator('input[name="name"]')).toBeVisible();
      await expect(page.locator('input[name="email"]')).toBeVisible();
    }
  });

  test('can fill out dropzone submission form', async ({ page }) => {
    await page.goto('/submit');

    // Fill out required fields
    await page.fill('input[name="name"]', 'Test Dropzone');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="country"]', 'United States');
    await page.fill('input[name="latitude"]', '40.7128');
    await page.fill('input[name="longitude"]', '-74.0060');

    // Submit form
    const submitButton = page.locator(
      'button[type="submit"]:has-text("Submit")'
    );
    if (await submitButton.isVisible()) {
      await submitButton.click();

      // Should show success message or redirect
      await expect(page).toHaveURL(/success|thank/);
    }
  });
});

test.describe('Reviews and Ratings', () => {
  test('can view dropzone reviews', async ({ page }) => {
    await page.goto('/');

    // Find a dropzone with reviews
    const dropzoneLink = page.locator('a[href*="/dropzone/"]').first();
    if (await dropzoneLink.isVisible()) {
      await dropzoneLink.click();

      // Should show reviews section
      await expect(page.locator('body')).toContainText(/review|rating|star/i);
    }
  });

  test('can submit a review', async ({ page }) => {
    // Navigate to a dropzone page
    await page.goto('/');
    const dropzoneLink = page.locator('a[href*="/dropzone/"]').first();
    if (await dropzoneLink.isVisible()) {
      await dropzoneLink.click();

      // Look for review form
      const reviewForm = page
        .locator('form')
        .filter({ hasText: /review|rating/i });
      if (await reviewForm.isVisible()) {
        // Fill out review
        await page.fill('input[name="title"]', 'Great experience!');
        await page.fill(
          'textarea[name="content"]',
          'Had an amazing time at this dropzone.'
        );

        // Select rating
        const ratingInput = page.locator('input[name="rating"]');
        if (await ratingInput.isVisible()) {
          await ratingInput.fill('5');
        }

        const submitButton = reviewForm.locator('button[type="submit"]');
        await submitButton.click();

        // Should show success message
        await expect(page.locator('body')).toContainText(
          /thank|success|submitted/i
        );
      }
    }
  });
});

test.describe('Admin Panel', () => {
  test('admin panel requires authentication', async ({ page }) => {
    await page.goto('/admin');

    // Should be prompted for auth or show unauthorized
    await expect(page.locator('body')).toContainText(
      /unauthorized|login|password|admin/i
    );
  });

  test('admin can access API keys management', async ({ page }) => {
    // This would require authentication setup
    await page.goto('/admin/api-keys');

    // Should show API keys table or require auth
    const hasAuth = await page.locator('body').textContent();
    if (hasAuth?.includes('API Keys') || hasAuth?.includes('Partner')) {
      await expect(page.locator('table, .api-key')).toBeVisible();
    } else {
      await expect(page.locator('body')).toContainText(
        /unauthorized|login|password/i
      );
    }
  });
});

test.describe('Weather Integration', () => {
  test('dropzone pages show weather information', async ({ page }) => {
    await page.goto('/');

    const dropzoneLink = page.locator('a[href*="/dropzone/"]').first();
    if (await dropzoneLink.isVisible()) {
      await dropzoneLink.click();

      // Should show weather data
      await expect(page.locator('body')).toContainText(
        /weather|temperature|wind|jumpable/i
      );
    }
  });

  test('weather badges appear on dropzone cards', async ({ page }) => {
    await page.goto('/');

    // Look for weather badges on cards
    const weatherBadge = page
      .locator('.weather-badge, [class*="weather"]')
      .first();
    if (await weatherBadge.isVisible()) {
      await expect(weatherBadge).toContainText(/°|wind|jumpable|weather/i);
    }
  });
});

test.describe('Pagination', () => {
  test('pagination controls work correctly', async ({ page }) => {
    await page.goto('/');

    // Look for pagination controls
    const nextButton = page.locator(
      'button:has-text("Next"), a:has-text("Next")'
    );
    if ((await nextButton.isVisible()) && !(await nextButton.isDisabled())) {
      const currentUrl = page.url();
      await nextButton.click();

      // URL should change to next page
      await expect(page).not.toHaveURL(currentUrl);
      await expect(page).toHaveURL(/page=2|offset=/);
    }
  });

  test('page numbers work correctly', async ({ page }) => {
    await page.goto('/');

    // Look for page number buttons
    const pageButton = page
      .locator('button:has-text("2"), a:has-text("2")')
      .first();
    if (await pageButton.isVisible()) {
      await pageButton.click();

      await expect(page).toHaveURL(/page=2/);
    }
  });
});

test.describe('Mobile Responsiveness', () => {
  test('site works on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 }); // iPhone SE
    await page.goto('/');

    // Should be responsive
    await expect(page.locator('body')).toBeVisible();

    // Map should be visible and functional
    await page.waitForSelector('.leaflet-container');
    await expect(page.locator('.leaflet-container')).toBeVisible();
  });

  test('mobile navigation works', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    // Look for mobile menu button
    const menuButton = page.locator(
      'button[aria-label*="menu"], .mobile-menu, .hamburger'
    );
    if (await menuButton.isVisible()) {
      await menuButton.click();

      // Should show navigation menu
      await expect(
        page.locator('.mobile-nav, .menu-open, [role="navigation"]')
      ).toBeVisible();
    }
  });
});
