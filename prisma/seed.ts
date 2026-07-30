import { PrismaClient, Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { DEFAULT_LAYOUT_CONFIG, DEFAULT_THEME_CONFIG } from '../src/stores/store-layout.types';

const prisma = new PrismaClient();

const SEED_PASSWORD = 'password123';

async function upsertUser(email: string, name: string, roles: Role[]) {
  const passwordHash = await argon2.hash(SEED_PASSWORD);
  return prisma.user.upsert({
    where: { email },
    update: { name },
    create: { email, name, passwordHash, roles, emailVerified: true },
  });
}

async function main() {
  const admin = await upsertUser('admin@apnidukaan.com', 'Admin', [
    Role.admin,
  ]);
  const seller1 = await upsertUser(
    'hostel.treats@nust.test',
    'Hostel Treats',
    [Role.seller],
  );
  const seller2 = await upsertUser('desi.threads@nust.test', 'Desi Threads', [
    Role.seller,
  ]);
  const buyer = await upsertUser('buyer@nust.test', 'Buyer Demo', [
    Role.buyer,
  ]);

  const store1 = await prisma.store.upsert({
    where: { handle: 'hostel-treats' },
    update: {},
    create: {
      ownerUserId: seller1.id,
      handle: 'hostel-treats',
      name: 'Hostel Treats',
      description: 'Late-night snacks and homemade food delivered across NUST hostels.',
      status: 'active',
      shippingFee: 100,
      publishedAt: new Date(),
      layoutConfig: DEFAULT_LAYOUT_CONFIG as object,
      themeConfig: DEFAULT_THEME_CONFIG as object,
    },
  });

  const store2 = await prisma.store.upsert({
    where: { handle: 'desi-threads' },
    update: {},
    create: {
      ownerUserId: seller2.id,
      handle: 'desi-threads',
      name: 'Desi Threads',
      description: 'Custom printed hoodies and tees for NUST societies and departments.',
      status: 'active',
      shippingFee: 150,
      publishedAt: new Date(),
      layoutConfig: DEFAULT_LAYOUT_CONFIG as object,
      themeConfig: DEFAULT_THEME_CONFIG as object,
    },
  });

  const snacksCategory = await prisma.category.upsert({
    where: { storeId_slug: { storeId: store1.id, slug: 'snacks' } },
    update: {},
    create: { storeId: store1.id, name: 'Snacks', slug: 'snacks' },
  });

  const apparelCategory = await prisma.category.upsert({
    where: { storeId_slug: { storeId: store2.id, slug: 'apparel' } },
    update: {},
    create: { storeId: store2.id, name: 'Apparel', slug: 'apparel' },
  });

  const store1Products = [
    { name: 'Chocolate Chip Cookies', price: 250, stock: 40, description: 'Freshly baked, 6 pieces per box.' },
    { name: 'Spicy Chicken Sandwich', price: 350, stock: 25, description: 'Grilled chicken, spicy mayo, toasted bun.' },
    { name: 'Cold Coffee', price: 200, stock: 60, description: 'Iced cold coffee with cream.' },
  ];

  for (const p of store1Products) {
    const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    await prisma.product.upsert({
      where: { storeId_slug: { storeId: store1.id, slug } },
      update: {},
      create: {
        storeId: store1.id,
        categoryId: snacksCategory.id,
        name: p.name,
        slug,
        description: p.description,
        price: p.price,
        stock: p.stock,
        status: 'published',
        images: { create: [{ url: 'https://placehold.co/600x600?text=' + encodeURIComponent(p.name), order: 0, isPrimary: true }] },
      },
    });
  }

  const store2Products = [
    { name: 'NUST Hoodie', price: 2200, stock: 15, description: 'Premium fleece hoodie with embroidered logo.' },
    { name: 'Society Printed Tee', price: 1200, stock: 30, description: 'Custom printed cotton t-shirt.' },
  ];

  for (const p of store2Products) {
    const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    await prisma.product.upsert({
      where: { storeId_slug: { storeId: store2.id, slug } },
      update: {},
      create: {
        storeId: store2.id,
        categoryId: apparelCategory.id,
        name: p.name,
        slug,
        description: p.description,
        price: p.price,
        stock: p.stock,
        status: 'published',
        images: { create: [{ url: 'https://placehold.co/600x600?text=' + encodeURIComponent(p.name), order: 0, isPrimary: true }] },
      },
    });
  }

  console.log('Seed complete:');
  console.log(`  admin:   admin@apnidukaan.com / ${SEED_PASSWORD}`);
  console.log(`  seller1: hostel.treats@nust.test / ${SEED_PASSWORD} (store: /stores/hostel-treats)`);
  console.log(`  seller2: desi.threads@nust.test / ${SEED_PASSWORD} (store: /stores/desi-threads)`);
  console.log(`  buyer:   buyer@nust.test / ${SEED_PASSWORD}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
