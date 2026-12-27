import '../server/src/config/bootstrap-env';
import { PrismaClient } from '@prisma/client';
import { assertSeedAllowed } from '../server/src/config/app-config';
import { hashPassword } from '../server/src/auth/password.util';
import { PRODUCTS } from '../src/data/products';
import { CATEGORIES } from '../src/data/categories';
import { SEED_REVIEWS } from '../src/data/reviews';

const DEMO_USER_ID = 'usr-demo-1';
const demoMode = process.argv.includes('--demo-user');

// Sample data is limited to development and test; this guard runs before any database connection is made.
assertSeedAllowed(process.env);
const prisma = new PrismaClient();

async function seedCatalog() {
  for (const category of CATEGORIES) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: {},
      create: {
        id: category.id,
        name: category.name,
        description: category.description,
        image: category.image,
        subcategories: category.subcategories,
      },
    });
  }

  for (const product of PRODUCTS) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: {},
      create: {
        id: product.id,
        sku: product.sku,
        brand: product.brand,
        categoryId: product.category,
        title: product.title,
        description: product.description,
        highlights: product.highlights,
        price: product.price,
        originalPrice: product.originalPrice,
        rating: product.rating,
        reviewCount: product.reviewCount,
        stock: product.stock,
        images: product.images,
        badges: product.badges,
        dealClaimedPercent: product.dealClaimedPercent,
        isFastDelivery: product.isFastDelivery,
        deliveryDays: product.deliveryDays,
        seller: product.seller,
        variants: product.variants,
        specs: product.specs,
        frequentlyBoughtWith: product.frequentlyBoughtWith,
        createdAt: product.createdAt,
      },
    });
  }

  for (const review of SEED_REVIEWS) {
    await prisma.review.upsert({
      where: { id: review.id },
      update: {},
      create: {
        id: review.id,
        productId: review.productId,
        userId: null,
        author: review.author,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        date: review.date,
        verified: review.verified,
        helpful: review.helpful,
        language: review.language ?? null,
      },
    });
  }

  console.log(`Seeded missing records from ${PRODUCTS.length} products, ${CATEGORIES.length} categories, ${SEED_REVIEWS.length} reviews`);
}

// Opt-in only (npm run db:seed:demo). Credentials come from the operator's environment and are never printed.
async function seedDemoUser() {
  const email = process.env.DEMO_USER_EMAIL?.trim().toLowerCase();
  const password = process.env.DEMO_USER_PASSWORD;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('DEMO_USER_EMAIL must be set to a valid email address.');
  if (!password || password.length < 12) throw new Error('DEMO_USER_PASSWORD must be set and at least 12 characters long.');

  const existing = await prisma.user.findFirst({ where: { OR: [{ id: DEMO_USER_ID }, { email }] }, select: { id: true } });
  if (existing) {
    console.log('A user with the demo id or email already exists; it was left unchanged and no demo account was created.');
    return;
  }
  const productCount = await prisma.product.count({ where: { id: { in: ['p-iphone-13-pro', 'p-chanel-coco', 'p-airpods'] } } });
  if (productCount !== 3) throw new Error('Sample catalog is missing; run npm run db:seed before creating the demo account.');

  await prisma.user.create({
    data: {
      id: DEMO_USER_ID,
      name: 'Layla Hassan',
      email,
      passwordHash: hashPassword(password),
      role: 'customer',
      helpfulVotes: [],
      wishlist: { create: [{ productId: 'p-iphone-13-pro' }, { productId: 'p-chanel-coco' }] },
      addresses: {
        create: [
          {
            id: 'addr-demo-1',
            fullName: 'Layla Hassan',
            phone: '+971 50 482 1920',
            street: 'Downtown Boulevard, Tower B, Apt 1402',
            city: 'Dubai',
            country: 'United Arab Emirates',
            postalCode: '00000',
            isDefault: true,
          },
          {
            id: 'addr-demo-2',
            fullName: 'Max Weber',
            phone: '+49 170 9821344',
            street: 'Friedrichstraße 114',
            city: 'Berlin',
            country: 'Germany',
            postalCode: '10117',
            isDefault: false,
          },
        ],
      },
      orders: {
        create: {
          id: 'MS-2026-481209',
          createdAt: new Date('2026-12-10T14:22:00.000Z'),
          status: 'delivered',
          subtotal: 119,
          shipping: 0,
          discount: 0,
          tax: 5.95,
          total: 124.95,
          currency: 'USD',
          address: {
            fullName: 'Layla Hassan',
            phone: '+971 50 482 1920',
            street: 'Downtown Boulevard, Tower B, Apt 1402',
            city: 'Dubai',
            country: 'United Arab Emirates',
            postalCode: '00000',
            isDefault: true,
          },
          deliveryMethod: 'express',
          paymentMethod: 'card',
          estimatedDelivery: new Date('2026-12-12T14:22:00.000Z'),
          items: {
            create: {
              key: 'p-airpods__default',
              productId: 'p-airpods',
              quantity: 1,
              selectedVariants: {},
              unitPrice: 119,
            },
          },
        },
      },
    },
  });

  console.log('Demo account created.');
}

(demoMode ? seedDemoUser() : seedCatalog())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
