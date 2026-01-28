import { prisma } from '../src/lib/db.js';

// Clean up database before each test
beforeEach(async () => {
  // Delete in order to respect foreign key constraints
  await prisma.verificationStatus.deleteMany();
  await prisma.onboardingSubmission.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
});

// Disconnect after all tests
afterAll(async () => {
  await prisma.$disconnect();
});
