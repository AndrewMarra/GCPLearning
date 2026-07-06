/**
 * orderService.test.ts — UNIT tests for OrderService.
 *
 * These use FAKE repositories (plain objects), so they run with NO database and
 * NO emulator — instantly. This is the payoff of the interface-based DI we just
 * added: we can hand the service fakes and test its logic in isolation.
 */
import { describe, it, expect } from 'vitest';
import type { Product, Order } from '@gcp-learning/shared';
import { OrderService, OrderValidationError, type ProductReader, type OrderStore } from './orderService';

// A fake ProductReader backed by an in-memory map of products.
function fakeProducts(byId: Record<string, Product>): ProductReader {
  return { getById: async (id) => byId[id] ?? null };
}

// A fake OrderStore that just remembers what it was told to save.
function fakeOrders(): OrderStore & { saved: Order[] } {
  const saved: Order[] = [];
  return {
    saved,
    save: async (o) => { saved.push(o); },
    getById: async (id) => saved.find((o) => o.id === id) ?? null,
    list: async () => saved,
  };
}

const keyboard: Product = {
  id: 'p1',
  name: 'Keyboard',
  description: 'Blue switches',
  priceCents: 7500,
  category: 'electronics',
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('OrderService.createOrder', () => {
  it('computes the total and snapshots product name + price', async () => {
    const orders = fakeOrders();
    const service = new OrderService(fakeProducts({ p1: keyboard }), orders);

    const order = await service.createOrder({
      customerId: 'c1',
      items: [{ productId: 'p1', quantity: 2 }],
    });

    expect(order.totalCents).toBe(15000); // 2 × 7500
    expect(order.items[0]).toMatchObject({
      productId: 'p1',
      name: 'Keyboard', // snapshot copied from the product
      priceCents: 7500, // snapshot
      quantity: 2,
    });
    expect(order.status).toBe('pending');
    expect(orders.saved).toHaveLength(1); // it persisted via the store
  });

  it('throws OrderValidationError when a product does not exist', async () => {
    const service = new OrderService(fakeProducts({}), fakeOrders());

    await expect(
      service.createOrder({ customerId: 'c1', items: [{ productId: 'nope', quantity: 1 }] })
    ).rejects.toBeInstanceOf(OrderValidationError);
  });
});
