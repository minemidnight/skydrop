import { describe, it, expect } from 'vitest';
import { haversineDistanceKm } from '../../packages/web/src/lib/geo';

describe('haversineDistanceKm', () => {
  it('returns 0 for identical points', () => {
    expect(
      haversineDistanceKm({ lat: 0, lon: 0 }, { lat: 0, lon: 0 })
    ).toBeCloseTo(0, 5);
  });
  it('distance between same point is 0', () => {
    expect(haversineDistanceKm({ lat: 0, lon: 0 }, { lat: 0, lon: 0 })).toBe(0);
  });
  it('distance between NYC and LA is around 3936 km', () => {
    const d = haversineDistanceKm(
      { lat: 40.7128, lon: -74.006 },
      { lat: 34.0522, lon: -118.2437 }
    );
    expect(Math.round(d)).toBeGreaterThan(3800);
    expect(Math.round(d)).toBeLessThan(4100);
  });
});
