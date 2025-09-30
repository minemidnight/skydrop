import { beforeEach, describe, expect, it, vi } from 'vitest';

const MODULE_PATH = '../../../src/config/public-app';

describe('publicAppConfig', () => {
  beforeEach(() => {
    delete process.env.APP_URL;
    vi.resetModules();
  });

  it('falls back to the default local app URL when APP_URL is not set', async () => {
    const { publicAppConfig } = await import(MODULE_PATH);

    expect(publicAppConfig.url).toBe(
      'https://app.local.skydrop.zone:47281'
    );
  });

  it('normalizes trailing slashes from the configured APP_URL', async () => {
    process.env.APP_URL = 'https://example.com/app///';

    const { publicAppConfig } = await import(MODULE_PATH);

    expect(publicAppConfig.url).toBe('https://example.com/app');
  });

  it('throws a validation error when APP_URL is not a valid URL', async () => {
    process.env.APP_URL = 'not-a-valid-url';

    await expect(import(MODULE_PATH)).rejects.toThrowError(
      /APP_URL must be a valid URL/
    );
  });
});
