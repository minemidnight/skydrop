import { describe, it, expect } from 'vitest';
import { dropzoneFilterSchema } from '../../packages/web/src/lib/validation';

describe('dropzoneFilterSchema', () => {
  it('parses booleans from strings', () => {
    const result = dropzoneFilterSchema.parse({
      hasAff: 'true',
      indoorTunnel: 'false',
      isYearRound: 'true',
    });
    expect(result.hasAff).toBe(true);
    expect(result.indoorTunnel).toBe(false);
    expect(result.isYearRound).toBe(true);
  });

  it('parses numbers from strings', () => {
    const result = dropzoneFilterSchema.parse({ maxPrice: '300' });
    expect(result.maxPrice).toBe(300);
  });
});
