/**
 * orderRepository.ts — the Order repository (Firestore access for orders only).
 *
 * Same pattern as ProductRepository: this is the ONLY place that reads/writes
 * the `orders` collection. Note it has NO business logic — it just persists and
 * fetches whatever it's given. Building the order (prices, totals, snapshots)
 * is the OrderService's job, not the repository's.
 */
import type { Firestore } from '@google-cloud/firestore';
import type { Order } from '@gcp-learning/shared';
import { db as defaultDb } from '../firestore';

const COLLECTION = 'orders';

export class OrderRepository {
  private readonly collection;

  constructor(firestore: Firestore = defaultDb) {
    this.collection = firestore.collection(COLLECTION);
  }

  /** Persist a fully-built order at orders/{id}. */
  async save(order: Order): Promise<void> {
    await this.collection.doc(order.id).set(order);
  }

  /** Fetch one order by id, or null if it doesn't exist. */
  async getById(id: string): Promise<Order | null> {
    const snap = await this.collection.doc(id).get();
    return snap.exists ? (snap.data() as Order) : null;
  }

  /** List all orders. (A real app would paginate.) */
  async list(): Promise<Order[]> {
    const snap = await this.collection.get();
    return snap.docs.map((doc) => doc.data() as Order);
  }
}

export const orderRepository = new OrderRepository();
