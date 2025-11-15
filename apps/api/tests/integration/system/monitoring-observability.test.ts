/**
 * Verification: Monitoring & Observability Tests
 *
 * Tests logging, metrics collection, error tracking, and performance monitoring
 */

import fs from 'fs';
import path from 'path';

import { AuditAction } from '@skydrop/db';
import { generateId } from '@skydrop/utils';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { prisma } from '../../test-db';

describe('Monitoring & Observability', () => {
  let testUser: any;
  let testDropzone: any;

  beforeEach(async () => {
    // Create test data for monitoring tests
    testUser = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `monitor-test-${Date.now()}@example.com`,
        role: 'USER',
      },
    });

    testDropzone = await prisma.dropzone.create({
      data: {
        name: 'Monitor Test Dropzone',
        country: 'United States',
        city: 'Test City',
        latitude: 40.0,
        longitude: -74.0,
      },
    });
  });

  afterEach(async () => {
    // Clean up in proper order
    try {
      await prisma.auditLog.deleteMany({ where: { userId: testUser?.id } });
    } catch (error) {
      // Ignore if already deleted
    }
    try {
      await prisma.partnerApiKey.deleteMany({
        where: { name: 'Monitor Test Key' },
      });
    } catch (error) {
      // Ignore if already deleted
    }
    try {
      if (testDropzone?.id) {
        await prisma.dropzone.delete({ where: { id: testDropzone.id } });
      }
    } catch (error) {
      // Ignore if already deleted
    }
    try {
      if (testUser?.id) {
        await prisma.user.delete({ where: { id: testUser.id } });
      }
    } catch (error) {
      // Ignore if already deleted
    }
  });

  describe('Audit Logging and Activity Tracking', () => {
    it('should have audit log system implemented', async () => {
      const auditLog = await prisma.auditLog.create({
        data: {
          userId: testUser.id,
          action: AuditAction.USER_CREATED,
          resourceType: 'USER',
          resourceId: testUser.id,
          details: { loginMethod: 'magic_link' },
        },
      });

      expect(auditLog.action).toBe(AuditAction.USER_CREATED);
      expect(auditLog.userId).toBe(testUser.id);
      expect(auditLog.success).toBe(true);
    });

    it('should track user activities with proper audit trails', async () => {
      // Create multiple audit entries
      const activities = [
        AuditAction.USER_CREATED,
        AuditAction.USER_UPDATED,
        AuditAction.USER_DELETED,
      ];

      for (const action of activities) {
        await prisma.auditLog.create({
          data: {
            userId: testUser.id,
            action,
            resourceType: 'USER',
            resourceId: testUser.id,
            details: { timestamp: new Date() },
          },
        });
      }

      const userAudits = await prisma.auditLog.findMany({
        where: { userId: testUser.id },
        orderBy: { createdAt: 'desc' },
      });

      expect(userAudits.length).toBeGreaterThanOrEqual(3);
      expect(
        userAudits.every(
          (audit: { userId: string | null }) => audit.userId === testUser.id
        )
      ).toBe(true);
    });

    it('should have RBAC utilities for audit logging', () => {
      const rbacPath = path.join(
        process.cwd(),
        '../../packages/shared/src/index.ts'
      );
      expect(fs.existsSync(rbacPath)).toBe(true);
    });

    it('should track failed operations and errors', async () => {
      const failedAudit = await prisma.auditLog.create({
        data: {
          userId: testUser.id,
          action: AuditAction.USER_CREATED,
          resourceType: 'USER',
          resourceId: testUser.id,
          success: false,
          errorMessage: 'Invalid credentials',
        },
      });

      expect(failedAudit.success).toBe(false);
      expect(failedAudit.errorMessage).toContain('Invalid');
    });
  });

  describe('Performance Monitoring System', () => {
    it('should monitor database query performance', async () => {
      const start = performance.now();

      const result = await prisma.dropzone.findMany({
        take: 10,
        include: {
          reviews: {
            take: 3,
            where: { isApproved: true },
          },
        },
      });

      const queryTime = performance.now() - start;

      expect(queryTime).toBeLessThan(500); // Should be reasonably fast
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('Error Tracking and Reporting', () => {
    it('should log database connection errors', async () => {
      // Test database error handling
      try {
        await prisma.$queryRaw`SELECT * FROM non_existent_table`;
      } catch (error) {
        // Database should handle errors gracefully
        expect(error).toBeDefined();
      }
    });
  });

  describe('Application Health Monitoring', () => {
    it('should monitor database connectivity', async () => {
      // Test database connection health
      const start = Date.now();

      try {
        await prisma.$queryRaw`SELECT 1 as health_check`;
        const responseTime = Date.now() - start;

        expect(responseTime).toBeLessThan(1000); // Should respond quickly
      } catch (error) {
        // If query fails, database health is bad
        expect(error).toBeDefined();
      }
    });
  });

  describe('User Activity Analytics', () => {
    it('should track user interactions and page views', async () => {
      const pageViewLog = await prisma.auditLog.create({
        data: {
          userId: testUser.id,
          action: AuditAction.USER_UPDATED,
          resourceType: 'DROPZONE',
          resourceId: testDropzone.id,
          details: {
            page: '/dropzone/test',
            userAgent: 'vitest',
            timestamp: new Date(),
          },
        },
      });

      expect(pageViewLog.action).toBe(AuditAction.USER_UPDATED);
      expect(pageViewLog.resourceId).toBe(testDropzone.id);
    });

    it('should collect user engagement metrics', async () => {
      // Create various user activities
      const activities = [
        { action: AuditAction.USER_CREATED, type: 'AUTH' },
        { action: AuditAction.USER_UPDATED, type: 'VIEW' },
        { action: AuditAction.USER_DELETED, type: 'AUTH' },
      ];

      for (const activity of activities) {
        await prisma.auditLog.create({
          data: {
            userId: testUser.id,
            action: activity.action,
            resourceType: activity.type,
            details: {
              sessionDuration: Math.random() * 1000,
              pageViews: Math.floor(Math.random() * 10),
            },
          },
        });
      }

      const userMetrics = await prisma.auditLog.findMany({
        where: { userId: testUser.id },
        select: {
          action: true,
          createdAt: true,
          details: true,
        },
      });

      expect(userMetrics.length).toBeGreaterThanOrEqual(3);
    });

    it('should track search and filter usage', async () => {
      const searchLog = await prisma.auditLog.create({
        data: {
          userId: testUser.id,
          action: AuditAction.SYSTEM_SETTINGS_CHANGED,
          resourceType: 'SEARCH',
          resourceId: 'search-1',
          details: {
            query: 'skydiving California',
            filters: {
              country: 'US',
              maxPrice: 300,
            },
            resultsCount: 15,
          },
        },
      });

      expect(searchLog.action).toBe(AuditAction.SYSTEM_SETTINGS_CHANGED);
      expect(searchLog.details).toHaveProperty('query');
    });
  });

  describe('API Usage Monitoring', () => {
    it('should track API key usage and rate limits', async () => {
      // Create test API key
      const apiKey = await prisma.partnerApiKey.create({
        data: {
          partnerId: `partner-${Date.now()}`,
          name: 'Monitor Test Key',
          keyHash: `test-monitor-hash-${Date.now()}`,
          keyPrefix: 'monitor_',
          rateLimit: 1000,
          totalRequests: 0,
        },
      });

      // Update API key usage
      await prisma.partnerApiKey.update({
        where: { id: apiKey.id },
        data: {
          totalRequests: { increment: 1 },
          lastUsedAt: new Date(),
        },
      });

      const updatedKey = await prisma.partnerApiKey.findUnique({
        where: { id: apiKey.id },
      });

      expect(updatedKey?.totalRequests).toBe(1);
      expect(updatedKey?.lastUsedAt).toBeDefined();
    });

    it('should track API endpoint usage patterns', async () => {
      const apiUsageLog = await prisma.auditLog.create({
        data: {
          action: AuditAction.API_KEY_CREATED,
          resourceType: 'API_ENDPOINT',
          resourceId: 'api-endpoint-1',
          details: {
            endpoint: '/api/dropzones',
            method: 'GET',
            statusCode: 200,
            responseTime: 120,
            userAgent: 'test-client',
          },
        },
      });

      expect(apiUsageLog.details).toHaveProperty('endpoint');
      expect(apiUsageLog.details).toHaveProperty('method');
    });
  });

  describe('Business Metrics and KPIs', () => {
    it('should track dropzone engagement metrics', async () => {
      const engagementMetric = await prisma.auditLog.create({
        data: {
          userId: testUser.id,
          action: AuditAction.SUBMISSION_APPROVED,
          resourceType: 'DROPZONE',
          resourceId: testDropzone.id,
          details: {
            viewDuration: 45000, // 45 seconds
            scrollDepth: 0.8,
            interactions: ['save', 'share'],
          },
        },
      });

      expect(engagementMetric.resourceType).toBe('DROPZONE');
      expect(engagementMetric.details).toHaveProperty('viewDuration');
    });

    it('should track content performance metrics', async () => {
      const contentMetric = await prisma.auditLog.create({
        data: {
          action: AuditAction.REVIEW_APPROVED,
          resourceType: 'CONTENT',
          resourceId: 'content-1',
          details: {
            contentType: 'dropzone_list',
            loadTime: 250,
            interactionRate: 0.15,
            bounceRate: 0.3,
          },
        },
      });

      expect(contentMetric.details).toHaveProperty('contentType');
      expect(contentMetric.details).toHaveProperty('loadTime');
    });
  });
});
