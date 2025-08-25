import pino from 'pino';

const isProduction = process.env.NODE_ENV === 'production';

// Configure Pino logger
// In development, use pino-pretty for human-readable logs.
// In production, output structured JSON for log collectors.
const logger = isProduction
  ? pino({ level: 'info' })
  : pino({
      level: 'debug',
      transport: {
        targets: [
          {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'SYS:standard',
              ignore: 'pid,hostname',
            },
          },
        ],
      },
    });

export default logger;
