import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { hash } from '@node-rs/argon2';
import { loadEnv } from '../src/config/env.js';
import { createPrismaClient } from '../src/lib/prisma.js';
import { processImage } from '../src/storage/image.js';
import { createLocalStorage } from '../src/storage/local-storage.js';
import { type EventSeed, eventSeeds } from './seed-events.js';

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
    name: 'Industry',
    children: [{ name: 'Ports', children: [{ name: 'Logistics' }, { name: 'Trade' }] }],
  },
  {
    name: 'Culture',
    children: [
      { name: 'Workshops', children: [{ name: 'Crafts' }, { name: 'Photography' }] },
      { name: 'Food', children: [{ name: 'Markets' }] },
    ],
  },
];

const env = loadEnv();
const { SEED_PASSWORD } = process.env;
if (!SEED_PASSWORD) throw new Error('SEED_PASSWORD must be set. Copy .env.example to .env.');

const prisma = createPrismaClient(env.DATABASE_URL);
const storage = createLocalStorage(env.UPLOAD_DIR);

async function seedUsers(password: string): Promise<Map<string, string>> {
  const passwordHash = await hash(password);
  const ids = new Map<string, string>();
  for (const user of users) {
    const { id } = await prisma.user.upsert({
      where: { username: user.username },
      update: { passwordHash },
      create: { ...user, passwordHash },
    });
    ids.set(user.username, id);
  }
  return ids;
}

async function seedCategories(
  nodes: CategorySeed[],
  parentId: string | null = null,
  ids = new Map<string, string>(),
): Promise<Map<string, string>> {
  for (const { name, children = [] } of nodes) {
    const category =
      (await prisma.category.findFirst({ where: { name, parentId } })) ??
      (await prisma.category.create({ data: { name, parentId } }));
    ids.set(name, category.id);
    await seedCategories(children, category.id, ids);
  }
  return ids;
}

async function savePhoto(name: string, position: number) {
  const image = await processImage(
    await readFile(new URL(`./seed-photos/${name}.webp`, import.meta.url)),
  );
  if (!image) throw new Error(`Could not read the demo photo "${name}"`);
  const { content, ...details } = image;
  const storageKey = `${randomUUID()}.webp`;
  const url = await storage.save(storageKey, content);
  return { ...details, storageKey, url, sizeBytes: content.length, position };
}

function idFor(ids: Map<string, string>, name: string): string {
  const id = ids.get(name);
  if (!id) throw new Error(`The demo data mentions "${name}", which does not exist`);
  return id;
}

async function seedEvent(
  event: EventSeed,
  userIds: Map<string, string>,
  categoryIds: Map<string, string>,
) {
  const createdById = idFor(userIds, event.createdBy);
  await prisma.event.create({
    data: {
      title: event.title,
      description: event.description,
      categoryId: idFor(categoryIds, event.category),
      createdById,
      publishAt: new Date(Date.now() + event.minutesFromNow * 60_000),
      ...(event.deleted && { deletedAt: new Date(), deletedById: createdById }),
      media: { create: await Promise.all(event.photos.map(savePhoto)) },
    },
  });
}

// Safe to run more than once: existing rows are kept, and events are added only to an empty table.
try {
  const userIds = await seedUsers(SEED_PASSWORD);
  const categoryIds = await seedCategories(categories);
  if ((await prisma.event.count()) === 0) {
    for (const event of eventSeeds) await seedEvent(event, userIds, categoryIds);
  }
  console.log(
    `Ready: ${await prisma.user.count()} users, ${await prisma.category.count()} categories, ` +
      `${await prisma.event.count()} events.`,
  );
} finally {
  await prisma.$disconnect();
}
