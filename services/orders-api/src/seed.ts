/**
 * seed.ts — populate the LOCAL emulator with sample data for development.
 *
 * Run with `npm run seed` (which sets FIRESTORE_EMULATOR_HOST). It:
 *   1. REFUSES to run unless pointed at the emulator (safety — never seed prod),
 *   2. CLEARS existing data so re-running gives a clean, known state
 *      (the same "database refresh" trick automated tests use),
 *   3. creates sample products + orders through our REAL repositories/service,
 *      so seeded orders get proper snapshots + computed totals.
 */
import { productRepository } from './repositories/productRepository';
import { orderService } from './services/orderService';

const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST;
const PROJECT_ID = process.env.GCLOUD_PROJECT ?? 'demo-gcplearning';

/** Wipe ALL data in the emulator via its special reset endpoint. */
async function clearEmulator(): Promise<void> {
  const url = `http://${EMULATOR_HOST}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
  await fetch(url, { method: 'DELETE' });
}

async function main(): Promise<void> {
  // SAFETY: if this env var is missing, the client would talk to REAL Firestore.
  if (!EMULATOR_HOST) {
    console.error('Refusing to seed: FIRESTORE_EMULATOR_HOST is not set (would hit REAL Firestore).');
    process.exit(1);
  }

  console.log(`Clearing emulator data at ${EMULATOR_HOST}...`);
  await clearEmulator();

  console.log('Creating products...');
  const mouse = await productRepository.create({
    name: 'Wireless Mouse',
    description: 'Ergonomic 2.4GHz mouse',
    priceCents: 1999,
    category: 'electronics',
  });
  const keyboard = await productRepository.create({
    name: 'Mechanical Keyboard',
    description: 'Blue switches, tactile',
    priceCents: 7500,
    category: 'electronics',
  });
  const cable = await productRepository.create({
    name: 'USB-C Cable',
    description: '1m braided cable',
    priceCents: 899,
    category: 'accessories',
  });
  console.log('  created 3 products');

  console.log('Creating orders...');
  const o1 = await orderService.createOrder({
    customerId: 'cust_alice',
    items: [
      { productId: mouse.id, quantity: 1 },
      { productId: keyboard.id, quantity: 1 },
    ],
  });
  const o2 = await orderService.createOrder({
    customerId: 'cust_bob',
    items: [{ productId: cable.id, quantity: 3 }],
  });
  console.log(
    `  created 2 orders (totals: $${(o1.totalCents / 100).toFixed(2)}, $${(o2.totalCents / 100).toFixed(2)})`
  );

  console.log('Seed complete.');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
