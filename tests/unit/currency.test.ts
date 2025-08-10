import { describe, it, expect } from 'vitest';
import { formatCurrency } from '../../packages/web/src/lib/currency';

describe('formatCurrency', () => {
  it('formats USD', () => {
    const s = formatCurrency(100, 'USD');
    expect(s).toMatch(/(\$|USD).*100/);
  });
  it('handles nullish', () => {
    expect(formatCurrency(undefined, 'USD')).toBe('—');
  });
});
