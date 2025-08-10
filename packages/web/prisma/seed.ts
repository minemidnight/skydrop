import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  await prisma.dropzone.deleteMany();

  await prisma.dropzone.createMany({
    data: [
      {
        name: 'Skydive California',
        country: 'USA',
        region: 'California',
        city: 'Tracy',
        latitude: 37.7393,
        longitude: -121.4249,
        currency: 'USD',
        priceTandem: 249,
        priceAff: 450,
        website: 'https://skydivecalifornia.com',
        phone: '+1-555-0100',
        description: 'Year-round sunshine with turbine aircraft.',
        altitudeMeters: 3962,
        isYearRound: true,
        indoorTunnel: false,
        hasAff: true,
      },
      {
        name: 'Skydive Algarve',
        country: 'Portugal',
        region: 'Algarve',
        city: 'Alvor',
        latitude: 37.1366,
        longitude: -8.5911,
        currency: 'EUR',
        priceTandem: 289,
        priceAff: 500,
        website: 'https://skydivealgarve.com',
        phone: '+351-555-0200',
        description: 'Beach views and winter boogies.',
        altitudeMeters: 4300,
        isYearRound: true,
        indoorTunnel: false,
        hasAff: true,
      },
      {
        name: 'Skydive Dubai',
        country: 'UAE',
        region: 'Dubai',
        city: 'Dubai',
        latitude: 25.093,
        longitude: 55.154,
        currency: 'AED',
        priceTandem: 2199,
        priceAff: 6500,
        website: 'https://skydivedubai.ae',
        phone: '+971-555-0300',
        description: 'Iconic Palm Dropzone with stunning skyline views.',
        altitudeMeters: 4000,
        isYearRound: true,
        indoorTunnel: true,
        hasAff: true,
      },
      {
        name: 'Skydive Empuriabrava',
        country: 'Spain',
        region: 'Catalonia',
        city: 'Empuriabrava',
        latitude: 42.2607,
        longitude: 3.109,
        currency: 'EUR',
        priceTandem: 269,
        priceAff: 520,
        website: 'https://skydivespain.com',
        phone: '+34-555-0400',
        description:
          "One of Europe's biggest dropzones with constant turbine lifts.",
        altitudeMeters: 4000,
        isYearRound: true,
        indoorTunnel: false,
        hasAff: true,
      },
      {
        name: 'Skydive Auckland',
        country: 'New Zealand',
        region: 'Auckland',
        city: 'Auckland',
        latitude: -36.7606,
        longitude: 174.3895,
        currency: 'NZD',
        priceTandem: 369,
        priceAff: 700,
        website: 'https://skydiveauckland.com',
        phone: '+64-555-0500',
        description: 'North Island scenery with friendly vibes.',
        altitudeMeters: 3658,
        isYearRound: true,
        indoorTunnel: false,
        hasAff: true,
      },
    ],
  });
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
