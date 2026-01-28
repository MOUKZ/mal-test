import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 12);

  const user = await prisma.user.upsert({
    where: { email: 'omar@test.com' },
    update: {},
    create: {
      email: 'omar@test.com',
      passwordHash,
      fullName: 'Omar Test',
      verificationStatus: {
        create: {
          status: 'NOT_STARTED',
        },
      },
    },
  });

  console.log('Seeded user:', { id: user.id, email: user.email, fullName: user.fullName });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
