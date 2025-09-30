import { PrismaClient, SubmissionStatus, UserRole } from '@skydrop/db';

interface SeedOptions {
  dropzoneCount?: number;
}

export async function seedTestData(databaseUrl: string, options: SeedOptions = {}) {
  const prisma = new PrismaClient({ datasourceUrl: databaseUrl });
  const { dropzoneCount = 2 } = options;

  try {
    const reviewer = await prisma.user.create({
      data: {
        email: 'reviewer@skydrop.test',
        name: 'Review Pilot',
        role: UserRole.USER,
      },
    });

    const dropzones = await Promise.all(
      Array.from({ length: dropzoneCount }).map((_, index) => {
        const idSuffix = index + 1;
        return prisma.dropzone.create({
          data: {
            name: idSuffix === 1 ? 'Aurora Skydiving Center' : 'Blue Horizon Skydiving',
            country: 'United States',
            region: idSuffix === 1 ? 'California' : 'Texas',
            city: idSuffix === 1 ? 'Los Angeles' : 'Austin',
            latitude: idSuffix === 1 ? 34.0522 : 30.2672,
            longitude: idSuffix === 1 ? -118.2437 : -97.7431,
            currency: 'USD',
            priceTandem: idSuffix === 1 ? 299 : 279,
            priceAff: idSuffix === 1 ? 189 : 199,
            website:
              idSuffix === 1
                ? 'https://aurora-skydive.example.com'
                : 'https://blue-horizon.example.com',
            phone: idSuffix === 1 ? '+1-555-0100' : '+1-555-0101',
            email:
              idSuffix === 1
                ? 'contact@aurora-skydive.example.com'
                : 'hello@blue-horizon.example.com',
            description:
              idSuffix === 1
                ? 'Experience California skies with panoramic views of the Pacific and mountains.'
                : 'Jump over the Texas Hill Country with experienced instructors and modern aircraft.',
            altitudeMeters: idSuffix === 1 ? 4000 : 3800,
            aircraft: {
              fleet: [
                { type: 'Twin Otter', capacity: 18 },
                { type: 'Caravan', capacity: 15 },
              ],
            },
            facilities: {
              gearRental: true,
              indoorTunnel: idSuffix === 1,
              onSiteRigging: true,
            },
            isYearRound: true,
            indoorTunnel: idSuffix === 1,
            hasAff: true,
            rating: 4.8,
            openingMonths: {
              spring: true,
              summer: true,
              fall: true,
              winter: index === 0,
            },
            photos: [{ url: 'https://images.example.com/dropzone.jpg', caption: 'Landing area' }],
            hasAccommodation: index === 0,
            hasRestaurant: true,
            hasEquipmentRental: true,
          },
        });
      })
    );

    await prisma.review.create({
      data: {
        dropzoneId: dropzones[0]!.id,
        userId: reviewer.id,
        rating: 5,
        title: 'Incredible staff and views',
        content: 'The team was welcoming and professional. Views over the coast are unreal.',
        isApproved: true,
        createdAt: new Date('2024-05-20T10:00:00Z'),
      },
    });

    await prisma.dropzoneSubmission.create({
      data: {
        payload: {
          name: 'Existing Submission',
          country: 'Canada',
          submitterEmail: 'submitter@skydrop.test',
        },
        status: SubmissionStatus.PENDING,
        submitterEmail: 'submitter@skydrop.test',
      },
    });
  } finally {
    await prisma.$disconnect();
  }
}
