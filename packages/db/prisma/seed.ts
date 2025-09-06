import { PrismaClient } from '../src/generated/client';

const prisma = new PrismaClient();

async function main() {
  console.warn('Database seeded successfully');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async e => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
