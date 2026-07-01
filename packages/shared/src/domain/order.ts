/**
 * order.ts — the Order domain type (and its pieces).
 *
 * An Order is the heart of our system. Modeling it well shows off two big
 * NoSQL concepts: DENORMALIZATION and treating a document as a self-contained
 * unit. Read the comments on OrderLineItem carefully — that's the key idea.
 */

/**
 * The lifecycle states an order can be in. This is a "union type": the value
 * MUST be one of these exact strings, and TypeScript will reject typos like
 * "shiped". It's the type-safe version of an enum.
 */
export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'cancelled';

/**
 * OrderLineItem — one product line within an order.
 *
 * KEY NoSQL LESSON — DENORMALIZATION:
 * We deliberately COPY the product's `name` and `priceCents` INTO the order,
 * instead of only storing a `productId` and looking the product up later.
 *
 * WHY copy data that already exists elsewhere?
 *  1. History integrity: if the product's price changes next week, this order
 *     must still show what the customer ACTUALLY paid. A snapshot guarantees that.
 *  2. Read performance: showing an order needs ZERO extra lookups — everything
 *     is right there in one document. In MySQL you'd JOIN orders->products;
 *     NoSQL favors storing the answer pre-assembled instead of joining.
 *
 * The trade-off (the thing you'd mention in an interview): denormalized data
 * can go stale and uses more storage. You accept that on purpose here because
 * an order is a historical record — it SHOULD be frozen in time.
 */
export interface OrderLineItem {
  /** Which product this line refers to (still handy for analytics/joins). */
  productId: string;

  /** Snapshot of the product name AT PURCHASE TIME. */
  name: string;

  /** Snapshot of the unit price (in cents) AT PURCHASE TIME. */
  priceCents: number;

  /** How many units the customer bought. */
  quantity: number;
}

/**
 * An Order as it is STORED (in Firestore) and returned by the API.
 */
export interface Order {
  /** Unique id — the Firestore document id. */
  id: string;

  /** Who placed the order. (A real app would validate this against users.) */
  customerId: string;

  /** The lines. An array-of-objects INSIDE one document is very natural in a
   *  document database — no separate "order_items" table/join required. */
  items: OrderLineItem[];

  /** Order total in integer cents. The SERVER computes this from the items so
   *  a client can't lie about the price. */
  totalCents: number;

  /** Current lifecycle state. New orders start as 'pending'. */
  status: OrderStatus;

  /** ISO-8601 creation timestamp. */
  createdAt: string;
}

/**
 * CreateOrderInput — what a CLIENT sends to place an order.
 *
 * The client only says "which products and how many". It does NOT send
 * prices, totals, names, ids, or status — the server looks up current prices,
 * builds the snapshots, computes the total, and assigns the id/status. This is
 * exactly how you prevent a client from ordering a $2000 laptop for $1.
 */
export interface CreateOrderInput {
  customerId: string;
  items: Array<{
    productId: string;
    quantity: number;
  }>;
}
