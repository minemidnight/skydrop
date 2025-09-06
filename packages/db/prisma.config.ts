import path from 'node:path';

export default {
  schema:
    process.env.NODE_ENV === 'test'
      ? path.join('prisma', 'test.prisma')
      : path.join('prisma'),
  migrations: {
    path: path.join('prisma', 'migrations'),
  },
};
