/**
 * orderService.ts — the Order SERVICE (business-logic layer).
 *
 * Business logic that belongs to neither HTTP nor the database:
 *   • look up each product's CURRENT price (reads a product source)
 *   • build a denormalized SNAPSHOT of name + price at purchase time
 *   • compute the total on the SERVER (so a client can't fake a price)
 *   • stamp id / status / createdAt and hand it to an order store
 */
import { randomUUID } from 'node:crypto';
import type { Product, Order, OrderLineItem, CreateOrderInput } from '@gcp-learning/shared';
import { productRepository } from '../repositories/productRepository';
import { orderRepository } from '../repositories/orderRepository';

/**
 * DEPENDENCY INVERSION: instead of depending on the concrete repository CLASSES,
 * OrderService declares the small INTERFACES it actually needs. Any object with
 * these methods works — the real Firestore repositories in production, or tiny
 * FAKES in unit tests. This is what makes the service testable without a DB.
 */
export interface ProductReader {
  getById(id: string): Promise<Product | null>;
}
export interface OrderStore {
  save(order: Order): Promise<void>;
  getById(id: string): Promise<Order | null>;
  list(): Promise<Order[]>;
}

/** Domain error: the client's order was invalid (controller maps this to 400). */
export class OrderValidationError extends Error {}

export class OrderService {
  // Depends on the interfaces above; defaults are the real repositories.
  constructor(
    private readonly products: ProductReader = productRepository,
    private readonly orders: OrderStore = orderRepository
  ) {}

  async createOrder(input: CreateOrderInput): Promise<Order> {
    // 1) Snapshot each requested product into a line item.
    const lineItems: OrderLineItem[] = [];
    for (const item of input.items) {
      const product = await this.products.getById(item.productId);
      if (!product) {
        throw new OrderValidationError(`product not found: ${item.productId}`);
      }
      lineItems.push({
        productId: product.id,
        name: product.name, // SNAPSHOT — frozen at purchase time
        priceCents: product.priceCents, // SNAPSHOT — price at purchase time
        quantity: item.quantity,
      });
    }

    // 2) Server computes the total from the snapshots.
    const totalCents = lineItems.reduce(
      (sum, li) => sum + li.priceCents * li.quantity,
      0
    );

    // 3) Assemble the full Order entity.
    const order: Order = {
      id: randomUUID(),
      customerId: input.customerId,
      items: lineItems,
      totalCents,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    // 4) Persist and return.
    await this.orders.save(order);
    return order;
  }

  getById(id: string): Promise<Order | null> {
    return this.orders.getById(id);
  }

  list(): Promise<Order[]> {
    return this.orders.list();
  }
}

export const orderService = new OrderService();
