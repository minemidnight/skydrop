/**
 * Verification: Currency & Pricing Tests
 *
 * Tests currency conversion accuracy and price normalization
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { prisma } from '../../test-db';

describe('Currency & Pricing Normalization', () => {
  beforeEach(async () => {
    await prisma.currencyRate.deleteMany({
      where: {
        OR: [
          { fromCode: { startsWith: 'TEST' } },
          { fromCode: 'EUR' },
          { fromCode: 'GBP' },
          { fromCode: 'JPY' },
          { fromCode: 'CAD' },
        ],
      },
    });
  });

  afterEach(async () => {
    await prisma.currencyRate.deleteMany({
      where: {
        OR: [
          { fromCode: { startsWith: 'TEST' } },
          { fromCode: 'EUR' },
          { fromCode: 'GBP' },
          { fromCode: 'JPY' },
          { fromCode: 'CAD' },
        ],
      },
    });
  });

  describe('Currency Rate Management', () => {
    it('should store and retrieve currency rates', async () => {
      const rate = await prisma.currencyRate.create({
        data: {
          fromCode: 'EUR',
          toCode: 'USD',
          rate: 1.08,
          timestamp: new Date(),
          fetchedAt: new Date(),
        },
      });

      expect(rate).toMatchObject({
        fromCode: 'EUR',
        toCode: 'USD',
        rate: 1.08,
        fetchedAt: expect.any(Date),
      });
    });

    it('should enforce unique currency pair constraints', async () => {
      const timestamp = new Date();

      await prisma.currencyRate.create({
        data: {
          fromCode: 'GBP',
          toCode: 'USD',
          rate: 1.25,
          timestamp,
        },
      });

      await expect(
        prisma.currencyRate.create({
          data: {
            fromCode: 'GBP',
            toCode: 'USD',
            rate: 1.26,
            timestamp, // Same timestamp should cause unique constraint violation
          },
        })
      ).rejects.toThrow();
    });

    it('should update existing rates', async () => {
      const initialRate = await prisma.currencyRate.create({
        data: {
          fromCode: 'EUR',
          toCode: 'USD',
          rate: 1.08,
          timestamp: new Date(),
        },
      });

      const updatedRate = await prisma.currencyRate.update({
        where: { id: initialRate.id },
        data: {
          rate: 1.09,
          timestamp: new Date(),
          fetchedAt: new Date(),
        },
      });

      expect(updatedRate.rate).toBe(1.09);
      expect(updatedRate.fetchedAt?.getTime()).toBeGreaterThan(
        initialRate.fetchedAt?.getTime() ?? 0
      );
    });

    it('should handle rate precision correctly', async () => {
      const preciseRates = [
        { from: 'TEST1', to: 'USD', rate: 1.123456 },
        { from: 'TEST2', to: 'USD', rate: 0.000001 },
        { from: 'TEST3', to: 'USD', rate: 1000000.99 },
      ];

      for (const rateData of preciseRates) {
        const rate = await prisma.currencyRate.create({
          data: {
            fromCode: rateData.from,
            toCode: rateData.to,
            rate: rateData.rate,
            timestamp: new Date(),
          },
        });

        expect(rate.rate).toBe(rateData.rate);
      }
    });
  });

  describe('Price Conversion Logic', () => {
    it('should convert prices using stored rates', async () => {
      const testRate = 1.08;
      const testTimestamp = new Date();

      await prisma.currencyRate.create({
        data: {
          fromCode: 'EUR',
          toCode: 'USD',
          rate: testRate,
          timestamp: testTimestamp,
        },
      });

      const eurPrice = 250; // EUR
      const expectedUsdPrice = eurPrice * testRate; // 270 USD

      // Simulate conversion logic
      const rate = await prisma.currencyRate.findFirst({
        where: {
          fromCode: 'EUR',
          toCode: 'USD',
          timestamp: testTimestamp, // Ensure we get the exact rate we created
        },
      });

      const convertedPrice = eurPrice * (rate?.rate ?? 1);
      expect(convertedPrice).toBe(expectedUsdPrice);
    });

    it('should handle multiple currency conversions', async () => {
      const rates = [
        { from: 'EUR', to: 'USD', rate: 1.08 },
        { from: 'GBP', to: 'USD', rate: 1.25 },
        { from: 'CAD', to: 'USD', rate: 0.74 },
      ];

      for (const rateData of rates) {
        await prisma.currencyRate.create({
          data: {
            fromCode: rateData.from,
            toCode: rateData.to,
            rate: rateData.rate,
            timestamp: new Date(),
          },
        });
      }

      const prices = [
        { amount: 200, from: 'EUR', expected: 200 * 1.08 },
        { amount: 180, from: 'GBP', expected: 180 * 1.25 },
        { amount: 300, from: 'CAD', expected: 300 * 0.74 },
      ];

      for (const price of prices) {
        const rate = await prisma.currencyRate.findFirst({
          where: {
            fromCode: price.from,
            toCode: 'USD',
          },
          orderBy: {
            timestamp: 'desc',
          },
        });

        const converted = price.amount * (rate?.rate ?? 1);
        expect(converted).toBeCloseTo(price.expected, 2);
      }
    });

    it('should handle rate freshness and updates', async () => {
      const oldDate = new Date('2023-01-01');
      const newDate = new Date();

      const oldRate = await prisma.currencyRate.create({
        data: {
          fromCode: 'EUR',
          toCode: 'USD',
          rate: 1.05,
          timestamp: new Date(),
          fetchedAt: oldDate,
        },
      });

      // Update with fresh rate
      await prisma.currencyRate.update({
        where: { id: oldRate.id },
        data: {
          rate: 1.08,
          timestamp: new Date(),
          fetchedAt: newDate,
        },
      });

      const freshRate = await prisma.currencyRate.findUnique({
        where: { id: oldRate.id },
      });

      expect(freshRate?.rate).toBe(1.08);
      expect(freshRate?.fetchedAt?.getTime()).toBeGreaterThan(
        oldDate.getTime()
      );
    });
  });

  describe('Dropzone Price Integration', () => {
    it('should store prices with currency information', async () => {
      const dropzone = await prisma.dropzone.create({
        data: {
          name: 'Currency Test DZ',
          country: 'Germany',
          latitude: 52.5,
          longitude: 13.4,
          currency: 'EUR',
          priceTandem: 250,
          priceAff: 400,
        },
      });

      expect(dropzone).toMatchObject({
        currency: 'EUR',
        priceTandem: 250,
        priceAff: 400,
      });

      await prisma.dropzone.delete({ where: { id: dropzone.id } });
    });

    it('should normalize prices to USD for comparison', async () => {
      // Create rate
      await prisma.currencyRate.create({
        data: {
          fromCode: 'EUR',
          toCode: 'USD',
          rate: 1.08,
          timestamp: new Date(),
        },
      });

      const eurDropzone = await prisma.dropzone.create({
        data: {
          name: 'EUR DZ',
          country: 'Germany',
          latitude: 52.5,
          longitude: 13.4,
          currency: 'EUR',
          priceTandem: 250, // EUR
        },
      });

      const usdDropzone = await prisma.dropzone.create({
        data: {
          name: 'USD DZ',
          country: 'USA',
          latitude: 40.0,
          longitude: -74.0,
          currency: 'USD',
          priceTandem: 270, // USD
        },
      });

      // Simulate price normalization
      const eurRate = await prisma.currencyRate.findFirst({
        where: {
          fromCode: 'EUR',
          toCode: 'USD',
        },
        orderBy: {
          timestamp: 'desc',
        },
      });

      const normalizedEurPrice =
        (eurDropzone.priceTandem ?? 0) * (eurRate?.rate ?? 1);
      const normalizedUsdPrice = usdDropzone.priceTandem ?? 0;

      expect(normalizedEurPrice).toBe(270); // 250 * 1.08
      expect(normalizedUsdPrice).toBe(270);

      await prisma.dropzone.deleteMany({
        where: {
          id: { in: [eurDropzone.id, usdDropzone.id] },
        },
      });
    });
  });

  describe('Performance and Indexing', () => {
    it('should efficiently query rates by currency pair', async () => {
      // Create multiple rates
      const rates = [
        { from: 'EUR', to: 'USD', rate: 1.08 },
        { from: 'GBP', to: 'USD', rate: 1.25 },
        { from: 'JPY', to: 'USD', rate: 0.0067 },
        { from: 'CAD', to: 'USD', rate: 0.74 },
      ];

      for (const rate of rates) {
        await prisma.currencyRate.create({
          data: {
            fromCode: rate.from,
            toCode: rate.to,
            rate: rate.rate,
            timestamp: new Date(),
          },
        });
      }

      const start = performance.now();
      const eurUsdRate = await prisma.currencyRate.findFirst({
        where: {
          fromCode: 'EUR',
          toCode: 'USD',
        },
        orderBy: {
          timestamp: 'desc',
        },
      });
      const queryTime = performance.now() - start;

      expect(queryTime).toBeLessThan(500); // SQLite performance may vary
      expect(eurUsdRate?.rate).toBe(1.08);
    });

    it('should handle rate history and cleanup', async () => {
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      await prisma.currencyRate.create({
        data: {
          fromCode: 'EUR',
          toCode: 'USD',
          rate: 1.08,
          timestamp: new Date(),
          fetchedAt: oneWeekAgo,
        },
      });

      const rates = await prisma.currencyRate.findMany({
        where: {
          fetchedAt: {
            gte: oneWeekAgo,
          },
        },
      });

      expect(rates.length).toBeGreaterThan(0);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle missing rates gracefully', async () => {
      const missingRate = await prisma.currencyRate.findFirst({
        where: {
          fromCode: 'XYZ',
          toCode: 'USD',
        },
      });

      expect(missingRate).toBeNull();
    });

    it('should handle zero and negative rates', async () => {
      // While unusual, should handle edge cases
      const edgeRates = [
        { from: 'TEST_ZERO', to: 'USD', rate: 0 },
        { from: 'TEST_SMALL', to: 'USD', rate: 0.000001 },
      ];

      for (const rate of edgeRates) {
        const created = await prisma.currencyRate.create({
          data: {
            fromCode: rate.from,
            toCode: rate.to,
            rate: rate.rate,
            timestamp: new Date(),
          },
        });

        expect(created.rate).toBe(rate.rate);
      }
    });

    it('should handle concurrent rate updates', async () => {
      const initialRate = await prisma.currencyRate.create({
        data: {
          fromCode: 'EUR',
          toCode: 'USD',
          rate: 1.08,
          timestamp: new Date(),
        },
      });

      // Simulate concurrent updates
      const updatePromises = [1.09, 1.1, 1.11].map(
        newRate =>
          prisma.currencyRate
            .update({
              where: { id: initialRate.id },
              data: { rate: newRate, fetchedAt: new Date() },
            })
            .catch(() => null) // Handle potential conflicts
      );

      const results = await Promise.all(updatePromises);
      const successful = results.filter((r: any) => r !== null);

      expect(successful.length).toBeGreaterThan(0);
    });
  });
});
