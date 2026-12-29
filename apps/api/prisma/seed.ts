import { hash } from '@node-rs/argon2';
import { createPrismaClient } from '../src/lib/prisma.js';

const users = [
  { username: 'admin', name: 'Portal Admin', role: 'ADMIN', timezone: 'Asia/Kolkata' },
  { username: 'priya', name: 'Priya Sharma', role: 'USER', timezone: 'Asia/Kolkata' },
  { username: 'james', name: 'James Carter', role: 'USER', timezone: 'Europe/London' },
] as const;

interface CategorySeed {
  name: string;
  children?: CategorySeed[];
}

const categories: CategorySeed[] = [
  {
    name: 'Technology',
    children: [
      { name: 'Software', children: [{ name: 'Artificial Intelligence' }, { name: 'Web' }] },
      { name: 'Hardware' },
    ],
  },
  {
    name: 'Arts',
    children: [{ name: 'Music', children: [{ name: 'Live' }] }, { name: 'Theatre' }],
  },
  { name: 'Business', children: [{ name: 'Logistics' }, { name: 'Startups' }] },
];

const { DATABASE_URL, SEED_PASSWORD } = process.env;
if (!DATABASE_URL || !SEED_PASSWORD) {
  throw new Error('DATABASE_URL and SEED_PASSWORD must be set. Copy .env.example to .env.');
}

const prisma = createPrismaClient(DATABASE_URL);

// Safe to run more than once: existing rows are kept.
async function seedCategories(nodes: CategorySeed[], parentId: string | null): Promise<void> {
  for (const { name, children = [] } of nodes) {
    const category =
      (await prisma.category.findFirst({ where: { name, parentId } })) ??
      (await prisma.category.create({ data: { name, parentId } }));
    await seedCategories(children, category.id);
  }
}

try {
  const passwordHash = await hash(SEED_PASSWORD);
  for (const user of users) {
    await prisma.user.upsert({
      where: { username: user.username },
      update: { passwordHash },
      create: { ...user, passwordHash },
    });
  }
  await seedCategories(categories, null);
  console.log(
    `Seeded ${await prisma.user.count()} users, ${await prisma.category.count()} categories.`,
  );
} finally {
  await prisma.$disconnect();
}
