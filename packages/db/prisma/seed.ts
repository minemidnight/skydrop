import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.dropzone.deleteMany();
  await prisma.user.deleteMany();

  // Create sample dropzones
  const sampleDropzones = [
    {
      name: 'Above the Poconos Skydivers',
      country: 'US',
      region: 'PA',
      city: 'Hazle Township',
      latitude: 40.98842,
      longitude: -75.9936,
      currency: 'USD',
      priceTandem: 199,
      priceAff: 299,
      website: 'https://paskydive.com',
      phone: '(888) 654-7529',
      email: 'paskydivecenter@gmail.com',
      description: 'Located at Hazleton Regional Airport',
      isYearRound: true,
      indoorTunnel: false,
      hasAff: true,
    },
    {
      name: 'Bay Area Skydiving',
      country: 'US',
      region: 'CA',
      city: 'Byron',
      latitude: 37.83516,
      longitude: -121.63264,
      currency: 'USD',
      priceTandem: 229,
      priceAff: 349,
      website: 'http://www.bayareaskydiving.com',
      phone: '(925) 634-7575',
      email: 'jump@bayareaskydiving.com',
      description: 'Located at Byron Airport (C83)',
      isYearRound: true,
      indoorTunnel: false,
      hasAff: true,
    },
    {
      name: 'Alaska Skydive Center',
      country: 'US',
      region: 'AK',
      city: 'Palmer',
      latitude: 61.595,
      longitude: -149.0886,
      currency: 'USD',
      priceTandem: 259,
      priceAff: 379,
      website: 'http://www.alaskaskydivecenter.com',
      phone: '(907) 715-4300',
      email: 'jump@alaskaskydivecenter.com',
      description: 'Located at Palmer Municipal Airport (PAQ)',
      isYearRound: true,
      indoorTunnel: false,
      hasAff: true,
    },
  ];

  await prisma.dropzone.createMany({
    data: sampleDropzones,
    skipDuplicates: true,
  });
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
