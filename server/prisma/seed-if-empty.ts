import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { seedDatabase } from './seed.js';

const prisma = new PrismaClient();

async function run() {
  if (!process.env.DATABASE_URL) {
    console.log('Skipping seed-if-empty: DATABASE_URL is not set.');
    return;
  }
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log(`Database already has ${existingUsers} user(s); skipping demo seed.`);
    return;
  }
  await seedDatabase();
}

run()
  .catch((err) => {
    console.error('seed-if-empty failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
