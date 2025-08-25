import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import logger from './logger';

describe('Logger', () => {
  let consoleSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Spy on console methods to capture log output
    consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  describe('Basic Logging', () => {
    it('logs info messages', () => {
      logger.info('Test info message');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs error messages', () => {
      logger.error('Test error message');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs warn messages', () => {
      logger.warn('Test warning message');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs debug messages', () => {
      logger.debug('Test debug message');
      expect(consoleSpy).toHaveBeenCalled();
    });
  });

  describe('Structured Logging', () => {
    it('logs with metadata object', () => {
      const metadata = {
        userId: 'user123',
        action: 'login',
        timestamp: new Date().toISOString(),
      };

      logger.info(metadata, 'User logged in');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs error with error object', () => {
      const error = new Error('Test error');
      logger.error({ err: error }, 'An error occurred');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs with request metadata', () => {
      const requestMeta = {
        method: 'POST',
        url: '/api/auth/login',
        userAgent: 'Mozilla/5.0',
        ip: '192.168.1.1',
      };

      logger.info(requestMeta, 'API request received');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs with performance metrics', () => {
      const metrics = {
        duration: 150,
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage(),
      };

      logger.info(metrics, 'Request completed');
      expect(consoleSpy).toHaveBeenCalled();
    });
  });

  describe('Log Levels', () => {
    it('has correct log level methods', () => {
      expect(typeof logger.info).toBe('function');
      expect(typeof logger.error).toBe('function');
      expect(typeof logger.warn).toBe('function');
      expect(typeof logger.debug).toBe('function');
      expect(typeof logger.trace).toBe('function');
      expect(typeof logger.fatal).toBe('function');
    });

    it('logs at different levels', () => {
      logger.trace('Trace message');
      logger.debug('Debug message');
      logger.info('Info message');
      logger.warn('Warning message');
      logger.error('Error message');
      logger.fatal('Fatal message');

      expect(consoleSpy).toHaveBeenCalledTimes(6);
    });
  });

  describe('Error Handling', () => {
    it('handles Error objects', () => {
      const error = new Error('Test error message');
      error.stack = 'Error stack trace';

      logger.error({ err: error }, 'Error occurred');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('handles custom error objects', () => {
      const customError = {
        name: 'CustomError',
        message: 'Custom error message',
        code: 'ERR_CUSTOM',
        details: { field: 'email', reason: 'invalid' },
      };

      logger.error({ err: customError }, 'Custom error occurred');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('handles null and undefined values', () => {
      logger.info(null, 'Null metadata');
      logger.info(undefined, 'Undefined metadata');
      logger.info({}, 'Empty metadata');

      expect(consoleSpy).toHaveBeenCalledTimes(3);
    });
  });

  describe('API Request Logging', () => {
    it('logs HTTP request details', () => {
      const requestLog = {
        method: 'GET',
        url: '/api/dropzones',
        status: 200,
        duration: 45,
        userAgent: 'Mozilla/5.0 (compatible; test)',
        ip: '127.0.0.1',
        userId: 'user123',
      };

      logger.info(requestLog, 'HTTP request completed');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs authentication events', () => {
      const authLog = {
        event: 'login_attempt',
        email: 'user@example.com',
        success: true,
        ip: '192.168.1.100',
        userAgent: 'Chrome/91.0',
      };

      logger.info(authLog, 'Authentication attempt');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs database operations', () => {
      const dbLog = {
        operation: 'SELECT',
        table: 'dropzones',
        duration: 25,
        rowCount: 150,
        query: 'SELECT * FROM dropzones WHERE country = ?',
      };

      logger.debug(dbLog, 'Database query executed');
      expect(consoleSpy).toHaveBeenCalled();
    });
  });

  describe('Business Logic Logging', () => {
    it('logs dropzone operations', () => {
      const dropzoneLog = {
        operation: 'search',
        filters: {
          country: 'USA',
          hasAff: true,
          maxPrice: 300,
        },
        resultCount: 25,
        duration: 120,
      };

      logger.info(dropzoneLog, 'Dropzone search performed');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs user actions', () => {
      const userActionLog = {
        userId: 'user456',
        action: 'save_dropzone',
        dropzoneId: 'dz789',
        timestamp: new Date().toISOString(),
      };

      logger.info(userActionLog, 'User saved dropzone');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs review submissions', () => {
      const reviewLog = {
        userId: 'user123',
        dropzoneId: 'dz456',
        rating: 5,
        reviewLength: 250,
        isApproved: false,
      };

      logger.info(reviewLog, 'Review submitted');
      expect(consoleSpy).toHaveBeenCalled();
    });
  });

  describe('Security and Audit Logging', () => {
    it('logs security events', () => {
      const securityLog = {
        event: 'failed_login_attempt',
        email: 'attacker@malicious.com',
        ip: '10.0.0.1',
        attempts: 5,
        blocked: true,
      };

      logger.warn(securityLog, 'Security event detected');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs admin actions', () => {
      const adminLog = {
        adminId: 'admin123',
        action: 'approve_review',
        targetId: 'review456',
        reason: 'Content meets guidelines',
      };

      logger.info(adminLog, 'Admin action performed');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs data access', () => {
      const accessLog = {
        userId: 'user789',
        resource: 'user_profile',
        action: 'read',
        sensitive: false,
      };

      logger.debug(accessLog, 'Data access logged');
      expect(consoleSpy).toHaveBeenCalled();
    });
  });

  describe('Performance and Monitoring', () => {
    it('logs performance metrics', () => {
      const perfLog = {
        endpoint: '/api/dropzones',
        responseTime: 150,
        memoryUsage: 45.2,
        cpuUsage: 12.5,
        activeConnections: 25,
      };

      logger.info(perfLog, 'Performance metrics');
      expect(consoleSpy).toHaveBeenCalled();
    });

    it('logs system health', () => {
      const healthLog = {
        service: 'api',
        status: 'healthy',
        uptime: 3600,
        version: '1.0.0',
        environment: 'production',
      };

      logger.info(healthLog, 'Health check');
      expect(consoleSpy).toHaveBeenCalled();
    });
  });

  describe('Edge Cases', () => {
    it('handles circular references in objects', () => {
      const obj: any = { name: 'test' };
      obj.self = obj; // Create circular reference

      expect(() => {
        logger.info({ data: obj }, 'Circular reference test');
      }).not.toThrow();
    });

    it('handles very large log messages', () => {
      const largeMessage = 'x'.repeat(10000);
      const largeData = {
        bigString: largeMessage,
        array: new Array(1000).fill('data'),
      };

      expect(() => {
        logger.info(largeData, 'Large log message');
      }).not.toThrow();
    });

    it('handles special characters and unicode', () => {
      const unicodeLog = {
        message: '🚀 Deployment successful! 测试 العربية',
        emoji: '✅❌⚠️',
        special: 'Special chars: !@#$%^&*()[]{}|;:,.<>?',
      };

      logger.info(unicodeLog, 'Unicode test message');
      expect(consoleSpy).toHaveBeenCalled();
    });
  });
});
