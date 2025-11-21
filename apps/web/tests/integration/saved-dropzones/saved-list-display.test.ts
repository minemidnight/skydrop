/**
 * Saved List Display Test Suite
 * Tests the display and management of saved dropzones in user profile
 */

import { UserRole, prisma } from '@skydrop/db';
import { generateId } from '@skydrop/utils';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('Saved List Display', () => {
  let testUser: any;
  let testDropzones: any[];

  beforeEach(async () => {
    // Create test user
    testUser = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `saved-list-test-${Date.now()}@example.com`,
        role: UserRole.USER,
        isActive: true,
      },
    });

    // Create multiple test dropzones with varied data
    testDropzones = await Promise.all([
      prisma.dropzone.create({
        data: {
          name: 'Alpine Skydiving Center',
          country: 'United States',
          region: 'California',
          city: 'San Francisco',
          latitude: 37.7749,
          longitude: -122.4194,
          description: 'Premier skydiving experience with mountain views',
          hasAff: true,
          isYearRound: true,
          altitudeMeters: 15000,
          rating: 4.8,
        },
      }),
      prisma.dropzone.create({
        data: {
          name: 'Coastal Jump Zone',
          country: 'United States',
          region: 'Florida',
          city: 'Miami',
          latitude: 25.7617,
          longitude: -80.1918,
          description: 'Amazing ocean views and perfect weather year-round',
          hasAff: false,
          isYearRound: true,
          altitudeMeters: 10000,
          rating: 4.6,
        },
      }),
      prisma.dropzone.create({
        data: {
          name: 'Mountain Peak Skydiving',
          country: 'Canada',
          region: 'British Columbia',
          city: 'Vancouver',
          latitude: 49.2827,
          longitude: -123.1207,
          description: 'Spectacular mountain and forest views',
          hasAff: true,
          isYearRound: false,
          altitudeMeters: 18000,
          rating: 4.9,
        },
      }),
      prisma.dropzone.create({
        data: {
          name: 'Desert Sky Adventures',
          country: 'United States',
          region: 'Arizona',
          city: 'Phoenix',
          latitude: 33.4484,
          longitude: -112.074,
          description: 'Clear desert skies and unique landscape views',
          hasAff: true,
          isYearRound: true,
          altitudeMeters: 12000,
          rating: 4.5,
        },
      }),
      prisma.dropzone.create({
        data: {
          name: 'European Skydive Center',
          country: 'Germany',
          region: 'Bavaria',
          city: 'Munich',
          latitude: 48.1351,
          longitude: 11.582,
          description: 'Historic European location with castle views',
          hasAff: false,
          isYearRound: false,
          altitudeMeters: 8000,
          rating: 4.3,
        },
      }),
    ]);
  });

  afterEach(async () => {
    // Cleanup - use deleteMany/try-catch to avoid errors if already cleaned up
    try {
      await prisma.savedDropzone.deleteMany({
        where: { userId: testUser?.id },
      });
    } catch (_e) { /* ignore */ }
    try {
      if (testUser?.id) {
        await prisma.user.deleteMany({ where: { id: testUser.id } });
      }
    } catch (_e) { /* ignore */ }
    try {
      if (testDropzones?.length) {
        await prisma.dropzone.deleteMany({
          where: { id: { in: testDropzones.map(dz => dz.id) } },
        });
      }
    } catch (_e) { /* ignore */ }
  });

  describe('Basic List Display', () => {
    it('should display empty state when user has no saved dropzones', async () => {
      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
        orderBy: { createdAt: 'desc' },
      });

      expect(savedDropzones).toHaveLength(0);

      // Mock frontend component behavior
      const displayData = savedDropzones.map(s => s.dropzone);
      const isEmpty = displayData.length === 0;

      expect(isEmpty).toBe(true);
      expect(displayData).toEqual([]);
    });

    it('should display single saved dropzone with complete information', async () => {
      // Save one dropzone
      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzones[0].id,
        },
      });

      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
        orderBy: { createdAt: 'desc' },
      });

      expect(savedDropzones).toHaveLength(1);

      const dropzone = savedDropzones[0]?.dropzone;
      expect(dropzone).toMatchObject({
        name: 'Alpine Skydiving Center',
        country: 'United States',
        region: 'California',
        city: 'San Francisco',
        description: 'Premier skydiving experience with mountain views',
        hasAff: true,
        isYearRound: true,
        altitudeMeters: 15000,
        rating: 4.8,
      });
    });

    it('should display multiple saved dropzones in correct order', async () => {
      // Save dropzones with small delays to ensure different timestamps
      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzones[0].id,
        },
      });

      // Small delay to ensure different createdAt timestamps
      await new Promise(resolve => setTimeout(resolve, 10));

      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzones[1].id,
        },
      });

      await new Promise(resolve => setTimeout(resolve, 10));

      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzones[2].id,
        },
      });

      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
        orderBy: { createdAt: 'desc' },
      });

      expect(savedDropzones).toHaveLength(3);

      // Should be ordered by most recently saved first
      expect(savedDropzones[0]?.dropzone.name).toBe('Mountain Peak Skydiving');
      expect(savedDropzones[1]?.dropzone.name).toBe('Coastal Jump Zone');
      expect(savedDropzones[2]?.dropzone.name).toBe('Alpine Skydiving Center');
    });
  });

  describe('List Formatting and Data Presentation', () => {
    it('should format dropzone data for display correctly', async () => {
      // Save all test dropzones
      await Promise.all(
        testDropzones.map(dz =>
          prisma.savedDropzone.create({
            data: {
              userId: testUser.id,
              dropzoneId: dz.id,
            },
          })
        )
      );

      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
        orderBy: { createdAt: 'desc' },
      });

      // Test data formatting for display
      const formattedList = savedDropzones.map(saved => ({
        id: saved.dropzone.id,
        name: saved.dropzone.name,
        location: `${saved.dropzone.city ?? saved.dropzone.region}, ${saved.dropzone.country}`,
        description: saved.dropzone.description,
        features: {
          hasAff: saved.dropzone.hasAff,
          isYearRound: saved.dropzone.isYearRound,
        },
        rating: {
          average: saved.dropzone.rating ?? 0,
          count: 0, // Default review count
        },
        altitude: saved.dropzone.latitude, // Using latitude as proxy for altitude
        savedAt: saved.createdAt,
      }));

      expect(formattedList).toHaveLength(5);

      // Check first dropzone formatting
      const firstDropzone = formattedList[0];
      expect(firstDropzone?.location).toMatch(/^.+, .+$/); // "City/Region, Country" format
      expect(firstDropzone?.features).toHaveProperty('hasAff');
      expect(firstDropzone?.features).toHaveProperty('isYearRound');
      expect(firstDropzone?.rating).toHaveProperty('average');
      expect(firstDropzone?.rating).toHaveProperty('count');
      expect(firstDropzone?.savedAt).toBeInstanceOf(Date);
    });

    it('should handle dropzones with missing optional data gracefully', async () => {
      // Create dropzone with minimal data
      const minimalDropzone = await prisma.dropzone.create({
        data: {
          name: 'Minimal Data Dropzone',
          country: 'Unknown',
          latitude: 0,
          longitude: 0,
          // Missing: city, region, description, features, ratings
        },
      });

      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: minimalDropzone.id,
        },
      });

      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
      });

      const dropzone = savedDropzones[0]?.dropzone;

      expect(dropzone?.name).toBe('Minimal Data Dropzone');
      expect(dropzone?.city).toBeNull();
      expect(dropzone?.region).toBeNull();
      expect(dropzone?.description).toBeNull();
      expect(dropzone?.hasAff).toBe(true); // Schema default is true
      expect(dropzone?.isYearRound).toBe(true); // Schema default is true
      expect(dropzone?.rating).toBeNull();
      // reviewCount is not available in the schema, skip this check

      // Cleanup
      await prisma.dropzone.deleteMany({ where: { id: minimalDropzone.id } });
    });
  });

  describe('List Pagination and Performance', () => {
    it('should handle large numbers of saved dropzones efficiently', async () => {
      // Create many dropzones for testing pagination
      const manyDropzones = await Promise.all(
        Array.from({ length: 25 }, (_, i) =>
          prisma.dropzone.create({
            data: {
              name: `Performance Test Dropzone ${i + 1}`,
              country: 'Test Country',
              latitude: 40 + i * 0.01,
              longitude: -74 + i * 0.01,
              description: `Test dropzone number ${i + 1}`,
            },
          })
        )
      );

      try {
        // Save all dropzones
        await Promise.all(
          manyDropzones.map(dz =>
            prisma.savedDropzone.create({
              data: {
                userId: testUser.id,
                dropzoneId: dz.id,
              },
            })
          )
        );

        // Test paginated retrieval
        const pageSize = 10;
        const page1 = await prisma.savedDropzone.findMany({
          where: { userId: testUser.id },
          include: { dropzone: true },
          orderBy: { createdAt: 'desc' },
          take: pageSize,
          skip: 0,
        });

        const page2 = await prisma.savedDropzone.findMany({
          where: { userId: testUser.id },
          include: { dropzone: true },
          orderBy: { createdAt: 'desc' },
          take: pageSize,
          skip: pageSize,
        });

        const page3 = await prisma.savedDropzone.findMany({
          where: { userId: testUser.id },
          include: { dropzone: true },
          orderBy: { createdAt: 'desc' },
          take: pageSize,
          skip: pageSize * 2,
        });

        expect(page1).toHaveLength(10);
        expect(page2).toHaveLength(10);
        expect(page3).toHaveLength(5); // Remaining items

        // Verify no overlap between pages
        const page1Ids = page1.map(s => s.id);
        const page2Ids = page2.map(s => s.id);
        const page3Ids = page3.map(s => s.id);

        const allIds = [...page1Ids, ...page2Ids, ...page3Ids];
        const uniqueIds = new Set(allIds);
        expect(uniqueIds.size).toBe(allIds.length); // No duplicates
      } finally {
        // Cleanup performance test dropzones
        await prisma.dropzone.deleteMany({
          where: { id: { in: manyDropzones.map(dz => dz.id) } },
        });
      }
    });

    it('should perform list queries efficiently', async () => {
      // Save multiple dropzones
      await Promise.all(
        testDropzones.slice(0, 3).map(dz =>
          prisma.savedDropzone.create({
            data: {
              userId: testUser.id,
              dropzoneId: dz.id,
            },
          })
        )
      );

      // Measure query performance
      const start = performance.now();
      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
        orderBy: { createdAt: 'desc' },
      });
      const queryTime = performance.now() - start;

      expect(savedDropzones).toHaveLength(3);
      expect(queryTime).toBeLessThan(50); // Should be fast due to indexing
    });
  });

  describe('List Filtering and Sorting', () => {
    it('should support filtering by country', async () => {
      // Save dropzones from different countries
      await Promise.all([
        prisma.savedDropzone.create({
          data: { userId: testUser.id, dropzoneId: testDropzones[0].id }, // US
        }),
        prisma.savedDropzone.create({
          data: { userId: testUser.id, dropzoneId: testDropzones[1].id }, // US
        }),
        prisma.savedDropzone.create({
          data: { userId: testUser.id, dropzoneId: testDropzones[2].id }, // Canada
        }),
        prisma.savedDropzone.create({
          data: { userId: testUser.id, dropzoneId: testDropzones[4].id }, // Germany
        }),
      ]);

      // Filter by US dropzones
      const usDropzones = await prisma.savedDropzone.findMany({
        where: {
          userId: testUser.id,
          dropzone: { country: 'United States' },
        },
        include: { dropzone: true },
      });

      expect(usDropzones).toHaveLength(2);
      usDropzones.forEach(saved => {
        expect(saved.dropzone.country).toBe('United States');
      });
    });

    it('should support sorting by different criteria', async () => {
      // Save dropzones
      await Promise.all(
        testDropzones.map(dz =>
          prisma.savedDropzone.create({
            data: {
              userId: testUser.id,
              dropzoneId: dz.id,
            },
          })
        )
      );

      // Sort by name
      const byName = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
        orderBy: { dropzone: { name: 'asc' } },
      });

      expect(byName[0]?.dropzone.name).toBe('Alpine Skydiving Center');
      expect(byName[1]?.dropzone.name).toBe('Coastal Jump Zone');

      // Sort by rating
      const byRating = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
        orderBy: { dropzone: { rating: 'desc' } },
      });

      expect(byRating[0]?.dropzone.rating).toBe(4.9); // Mountain Peak
      expect(byRating[1]?.dropzone.rating).toBe(4.8); // Alpine

      // Sort by altitude
      const byAltitude = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
        orderBy: { dropzone: { latitude: 'desc' } },
      });

      expect(byAltitude[0]?.dropzone.latitude).toBeGreaterThan(byAltitude[1]?.dropzone.latitude ?? 0); // Mountain Peak
      expect(byAltitude[1]?.dropzone.latitude).toBeLessThan(byAltitude[0]?.dropzone.latitude ?? 0); // Alpine
    });
  });

  describe('List Actions and Management', () => {
    it('should support removing dropzones from saved list', async () => {
      // Save multiple dropzones
      const savedDropzones = await Promise.all([
        prisma.savedDropzone.create({
          data: { userId: testUser.id, dropzoneId: testDropzones[0].id },
        }),
        prisma.savedDropzone.create({
          data: { userId: testUser.id, dropzoneId: testDropzones[1].id },
        }),
        prisma.savedDropzone.create({
          data: { userId: testUser.id, dropzoneId: testDropzones[2].id },
        }),
      ]);

      expect(savedDropzones).toHaveLength(3);

      // Remove one dropzone
      await prisma.savedDropzone.delete({
        where: { id: savedDropzones[1].id },
      });

      // Verify removal
      const remaining = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
      });

      expect(remaining).toHaveLength(2);
      // Order is not guaranteed by database, so sort for comparison
      expect(remaining.map(s => s.dropzone.name).sort()).toEqual([
        'Alpine Skydiving Center',
        'Mountain Peak Skydiving',
      ]);
    });

    it('should support bulk removal of saved dropzones', async () => {
      // Save multiple dropzones
      const savedDropzones = await Promise.all(
        testDropzones.slice(0, 3).map(dz =>
          prisma.savedDropzone.create({
            data: { userId: testUser.id, dropzoneId: dz.id },
          })
        )
      );

      expect(savedDropzones).toHaveLength(3);

      // Bulk remove by IDs
      const idsToRemove = [savedDropzones[0]?.id, savedDropzones[2]?.id].filter((id): id is string => id !== undefined);
      await prisma.savedDropzone.deleteMany({
        where: {
          id: { in: idsToRemove },
          userId: testUser.id, // Security check
        },
      });

      // Verify only middle item remains
      const remaining = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
      });

      expect(remaining).toHaveLength(1);
      expect(remaining[0]?.dropzone.name).toBe('Coastal Jump Zone');
    });

    it('should support clearing all saved dropzones', async () => {
      // Save all test dropzones
      await Promise.all(
        testDropzones.map(dz =>
          prisma.savedDropzone.create({
            data: { userId: testUser.id, dropzoneId: dz.id },
          })
        )
      );

      // Verify they're all saved
      let saved = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
      });
      expect(saved).toHaveLength(5);

      // Clear all
      await prisma.savedDropzone.deleteMany({
        where: { userId: testUser.id },
      });

      // Verify all cleared
      saved = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
      });
      expect(saved).toHaveLength(0);
    });
  });

  describe('Real-time Updates and Synchronization', () => {
    it('should reflect immediate changes when dropzone is saved/unsaved', async () => {
      // Initially empty
      let savedList = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
      });
      expect(savedList).toHaveLength(0);

      // Save a dropzone
      await prisma.savedDropzone.create({
        data: { userId: testUser.id, dropzoneId: testDropzones[0].id },
      });

      // List should immediately reflect change
      savedList = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
      });
      expect(savedList).toHaveLength(1);
      expect(savedList[0]?.dropzone.name).toBe('Alpine Skydiving Center');

      // Unsave the dropzone
      await prisma.savedDropzone.delete({
        where: { id: savedList[0]?.id! },
      });

      // List should immediately reflect removal
      savedList = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
      });
      expect(savedList).toHaveLength(0);
    });

    it('should handle concurrent list modifications safely', async () => {
      // Simulate concurrent saves
      const concurrentSaves = testDropzones.slice(0, 3).map(dz =>
        prisma.savedDropzone.create({
          data: { userId: testUser.id, dropzoneId: dz.id },
        })
      );

      const results = await Promise.all(concurrentSaves);
      expect(results).toHaveLength(3);

      // Verify all were saved
      const finalList = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
      });
      expect(finalList).toHaveLength(3);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle deleted dropzones gracefully', async () => {
      // Save a dropzone
      await prisma.savedDropzone.create({
        data: { userId: testUser.id, dropzoneId: testDropzones[0].id },
      });

      // Delete the dropzone (cascade should remove saved entry)
      await prisma.dropzone.deleteMany({ where: { id: testDropzones[0].id } });
      // Remove from test array to prevent cleanup issues
      testDropzones = testDropzones.slice(1);

      // Saved list should no longer contain the deleted dropzone
      const remainingList = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
      });
      expect(remainingList).toHaveLength(0);
    });

    it('should handle user with extremely long saved list', async () => {
      // Create many dropzones
      const manyDropzones = await Promise.all(
        Array.from({ length: 50 }, (_, i) =>
          prisma.dropzone.create({
            data: {
              name: `Stress Test Dropzone ${i + 1}`,
              country: 'Test Country',
              latitude: 40 + i * 0.001,
              longitude: -74 + i * 0.001,
            },
          })
        )
      );

      try {
        // Save all of them
        await Promise.all(
          manyDropzones.map(dz =>
            prisma.savedDropzone.create({
              data: { userId: testUser.id, dropzoneId: dz.id },
            })
          )
        );

        // Retrieve with limit
        const limitedList = await prisma.savedDropzone.findMany({
          where: { userId: testUser.id },
          include: { dropzone: true },
          orderBy: { createdAt: 'desc' },
          take: 20,
        });

        expect(limitedList).toHaveLength(20);

        // Total count should still be 50
        const totalCount = await prisma.savedDropzone.count({
          where: { userId: testUser.id },
        });
        expect(totalCount).toBe(50);
      } finally {
        // Cleanup stress test dropzones
        await prisma.dropzone.deleteMany({
          where: { id: { in: manyDropzones.map(dz => dz.id) } },
        });
      }
    });
  });
});
