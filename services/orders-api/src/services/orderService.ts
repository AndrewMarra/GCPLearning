/**
 * orderService.ts — the Order SERVICE (the business-logic layer).
 *
 * THIS is why orders get a service layer and products didn't: there's real
 * work here that belongs to neither HTTP nor the database:
 *   • look up each product's CURRENT price (reads the product repository)
 *   • build a denormalized SNAPSHOT of name + price at purchase time
 *   • compute the total on the SERVER (so a client can't fake a price)
 *   • stamp id / status / createdAt and hand it to the order repository
 *
 * The controller (routes/orders.ts) calls this; this calls the repositories.
 */
import { randomUUID } from 'node:crypto';
import type { Order, OrderLineItem, CreateOrderInput } from '@gcp-learning/shared';
import { ProductRepository, productRepository } from '../repositories/productRepository';
import { OrderRepository, orderRepository } from '../repositories/orderRepository';

/**
 * A domain error meaning "the client's order was invalid" (e.g. references a
 * product that doesn't exist). The controller catches this and returns HTTP 400.
 * Anything else that throws is an unexpected 500.
 */
export class OrderValidationError extends Error {}

export class OrderService {
  // Dependency injection again: the service depends on the two repositories.
  // Defaults are the singletons; tests can pass fakes for both.
  constructor(
    private readonly products: ProductRepository = productRepository,
    private readonly orders: OrderRepository = orderRepository
  ) {}

  /** Create an order from a client's "customer + product ids + quantities". */
  async createOrder(input: CreateOrderInput): Promise<Order> {
    // 1) Turn each requested {productId, quantity} into a full line item by
    //    looking up the product and SNAPSHOTTING its name + price right now.
    const lineItems: OrderLineItem[] = [];
    for (const item of input.items) {
      const product = await this.products.getById(item.productId);
      if (!product) {
        // Client asked for a product that doesn't exist -> their fault -> 400.
        throw new OrderValidationError(`product not found: ${item.productId}`);
      }
      lineItems.push({
        productId: product.id,
        name: product.name, // SNAPSHOT — frozen at purchase time
        priceCents: product.priceCents, // SNAPSHOT — price at purchase time
        quantity: item.quantity,
      });
    }

    // 2) Compute the total from the snapshots. reduce() walks the array,
    //    accumulating sum + (unit price * quantity), starting from 0.
    const totalCents = lineItems.reduce(
      (sum, li) => sum + li.priceCents * li.quantity,
      0
    );

    // 3) Assemble the full Order entity (server owns id/status/createdAt/total).
    const order: Order = {
      id: randomUUID(),
      customerId: input.customerId,
      items: lineItems,
      totalCents,
      status: 'pending', // every new order starts here
      createdAt: new Date().toISOString(),
    };

    // 4) Persist it.
    await this.orders.save(order);
    return order;
  }

  /** Reads pass straight through to the repository (no logic needed). */
  getById(id: string): Promise<Order | null> {
    return this.orders.getById(id);
  }

  list(): Promise<Order[]> {
    return this.orders.list();
  }
}

export const orderService = new OrderService();
