import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db, pool } from './index.js';
import { categories, users } from './schema.js';
import { env } from '../config/env.js';
import { newId } from '../lib/ids.js';

const DEFAULT_CATEGORIES = [
  { slug: 'leather-goods', name: 'Leather Goods', displayOrder: 1 },
  { slug: 'jute-eco', name: 'Jute & Eco-Friendly', displayOrder: 2 },
  { slug: 'handicrafts', name: 'Handicrafts & Home Decor', displayOrder: 3 },
  { slug: 'ceramics', name: 'Ceramics & Tableware', displayOrder: 4 },
  { slug: 'knitwear-apparel', name: 'Knitwear & Apparel', displayOrder: 5 },
];

async function seed() {
  for (const cat of DEFAULT_CATEGORIES) {
    await db
      .insert(categories)
      .values(cat)
      .onDuplicateKeyUpdate({ set: { name: cat.name, displayOrder: cat.displayOrder } });
  }

  const adminEmail = env.ADMIN_EMAIL.trim().toLowerCase();
  const [existing] = await db.select().from(users).where(eq(users.email, adminEmail)).limit(1);

  if (!existing) {
    const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
    await db.insert(users).values({
      id: newId(),
      email: adminEmail,
      passwordHash,
      emailVerified: 1,
      role: 'admin',
      fullName: 'AliBangla Admin',
      country: 'US',
    });
    console.log(`Seeded admin account: ${adminEmail}`);
  } else {
    console.log(`Admin account already exists: ${adminEmail}`);
  }
}

seed()
  .then(() => pool.end())
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
