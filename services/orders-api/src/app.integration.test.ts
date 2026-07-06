/**
 * app.integration.test.ts — INTEGRATION tests: drive the real HTTP app against
 * the real Firestore EMULATOR. This exercises the full stack: routing →
 * validation → service → repository → Firestore.
 *
 * `supertest` sends requests to the Express `app` IN-PROCESS (no server to
 * start). Each test clears the emulator first so tests don't interfere — the
 * "database refresh" pattern we discussed.
 *
 * These skip automatically unless FIRESTORE_EMULATOR_HOST is set (i.e. run via
 * `npm run test`, with the emulator running), so they never hit real Firestore.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from './app';

const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST;
const PROJECT_ID = process.env.GCLOUD_PROJECT ?? 'demo-gcplearning';

async function clearEmulator(): Promise<void> {
  await fetch(
    `http://${EMULATOR_HOST}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`,
    { method: 'DELETE' }
  );
}

describe.skipIf(!EMULATOR_HOST)('orders-api HTTP (integration — real emulator)', () => {
  beforeEach(async () => {
    await clearEmulator(); // isolate every test with a clean database
  });

  it('creates a product and reads it back', async () => {
    const created = await request(app)
      .post('/products')
      .send({ name: 'Mouse', description: 'x', priceCents: 1999, category: 'electronics' });
    expect(created.status).toBe(201);
    expect(created.body.id).toBeDefined();

    const fetched = await request(app).get(`/products/${created.body.id}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.name).toBe('Mouse');
  });

  it('rejects an invalid product with 400', async () => {
    const res = await request(app)
      .post('/products')
      .send({ name: '', description: '', priceCents: -1, category: '' });
    expect(res.status).toBe(400);
  });

  it('places an order and computes the total from product prices', async () => {
    const product = await request(app)
      .post('/products')
      .send({ name: 'Keyboard', description: 'x', priceCents: 7500, category: 'electronics' });

    const order = await request(app)
      .post('/orders')
      .send({ customerId: 'c1', items: [{ productId: product.body.id, quantity: 2 }] });

    expect(order.status).toBe(201);
    expect(order.body.totalCents).toBe(15000);
    expect(order.body.items[0].name).toBe('Keyboard'); // denormalized snapshot
    expect(order.body.status).toBe('pending');
  });

  it('rejects an order for a nonexistent product with 400', async () => {
    const res = await request(app)
      .post('/orders')
      .send({ customerId: 'c1', items: [{ productId: 'nope', quantity: 1 }] });
    expect(res.status).toBe(400);
  });
});
