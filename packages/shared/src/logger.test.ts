import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock pino before importing logger
vi.mock('pino', () => ({
  default: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    trace: vi.fn(),
    fatal: vi.fn(),
  })),
}));

describe('Logger configuration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should create logger with production config when NODE_ENV is production', async () => {
    process.env.NODE_ENV = 'production';

    // Clear module cache to force re-import
    vi.resetModules();

    const pino = await import('pino');
    const logger = await import('./logger.js');

    expect(pino.default).toHaveBeenCalledWith({
      level: 'info',
    });

    expect(logger.default).toBeDefined();
  });

  it('should create logger with development config when NODE_ENV is not production', async () => {
    process.env.NODE_ENV = 'development';

    // Clear module cache to force re-import
    vi.resetModules();

    const pino = await import('pino');
    await import('./logger.js');

    expect(pino.default).toHaveBeenCalledWith({
      level: 'debug',
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      },
    });
  });

  it('should create logger with development config when NODE_ENV is undefined', async () => {
    delete process.env.NODE_ENV;

    // Clear module cache to force re-import
    vi.resetModules();

    const pino = await import('pino');
    await import('./logger.js');

    expect(pino.default).toHaveBeenCalledWith({
      level: 'debug',
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      },
    });
  });

  it('should export a logger instance with expected methods', async () => {
    const logger = await import('./logger.js');

    expect(logger.default).toBeDefined();
    expect(typeof logger.default.info).toBe('function');
    expect(typeof logger.default.warn).toBe('function');
    expect(typeof logger.default.error).toBe('function');
    expect(typeof logger.default.debug).toBe('function');
  });

  it('should use info level for production', async () => {
    process.env.NODE_ENV = 'production';

    vi.resetModules();

    const pino = await import('pino');
    await import('./logger.js');

    const pinoCall = vi.mocked(pino.default).mock.calls[0];
    expect(pinoCall?.[0]).toEqual(
      expect.objectContaining({
        level: 'info',
      })
    );
  });

  it('should use debug level for development', async () => {
    process.env.NODE_ENV = 'development';

    vi.resetModules();

    const pino = await import('pino');
    await import('./logger.js');

    const pinoCall = vi.mocked(pino.default).mock.calls[0];
    expect(pinoCall?.[0]).toEqual(
      expect.objectContaining({
        level: 'debug',
      })
    );
  });

  it('should include transport config for non-production environments', async () => {
    process.env.NODE_ENV = 'test';

    vi.resetModules();

    const pino = await import('pino');
    await import('./logger.js');

    const pinoCall = vi.mocked(pino.default).mock.calls[0];
    expect(pinoCall?.[0]).toEqual(
      expect.objectContaining({
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        },
      })
    );
  });

  it('should not include transport config for production', async () => {
    process.env.NODE_ENV = 'production';

    vi.resetModules();

    const pino = await import('pino');
    await import('./logger.js');

    const pinoCall = vi.mocked(pino.default).mock.calls[0];
    expect(pinoCall?.[0]).not.toHaveProperty('transport');
  });
});
