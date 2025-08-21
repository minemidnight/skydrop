import pino from 'pino';

const isProduction = process.env.NODE_ENV === 'production';

// For production, we'll use the default JSON logger.
// For development, we'll use pino-pretty for human-readable logs.
const logger = pino({
  level: isProduction ? 'info' : 'debug',
  ...(isProduction
    ? {}
    : {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        },
      }),
});

export default logger;
