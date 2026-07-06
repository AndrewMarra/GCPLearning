/**
 * routes/orders.ts — HTTP routes for the "orders" resource (the CONTROLLER).
 *
 * Thin on purpose: it validates the request SHAPE, calls the OrderService for
 * the real work, and translates results/errors into HTTP responses. No business
 * logic and no database code live here.
 */
import { Router } from 'express';
import type { CreateOrderInput } from '@gcp-learning/shared';
import { orderService, OrderValidationError } from '../services/orderService';

export const ordersRouter = Router();

/**
 * Shape-validate the request body (types + structure only). Business rules
 * like "does this product exist?" are the SERVICE's job, not this function's.
 */
function parseCreateOrder(
  body: unknown
): { ok: true; value: CreateOrderInput } | { ok: false; error: string } {
  const b = (body ?? {}) as Record<string, unknown>;

  if (typeof b.customerId !== 'string' || b.customerId.trim() === '')
    return { ok: false, error: 'customerId is required and must be a non-empty string' };
  if (!Array.isArray(b.items) || b.items.length === 0)
    return { ok: false, error: 'items is required and must be a non-empty array' };

  const items: Array<{ productId: string; quantity: number }> = [];
  for (const raw of b.items) {
    const it = (raw ?? {}) as Record<string, unknown>;
    const productId = it.productId;
    const quantity = it.quantity;
    if (typeof productId !== 'string' || productId.trim() === '')
      return { ok: false, error: 'each item needs a productId (non-empty string)' };
    if (!Number.isInteger(quantity) || (quantity as number) <= 0)
      return { ok: false, error: 'each item needs a positive integer quantity' };
    items.push({ productId, quantity: quantity as number });
  }

  return { ok: true, value: { customerId: b.customerId, items } };
}

// POST /orders — place an order
ordersRouter.post('/', async (req, res) => {
  const parsed = parseCreateOrder(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  try {
    const order = await orderService.createOrder(parsed.value);
    res.status(201).json(order);
  } catch (err) {
    // Translate a KNOWN domain error into 400; let anything else bubble up to
    // the centralized 500 handler in app.ts.
    if (err instanceof OrderValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    throw err;
  }
});

// GET /orders/:id — fetch one order
ordersRouter.get('/:id', async (req, res) => {
  const order = await orderService.getById(req.params.id);
  if (!order) {
    res.status(404).json({ error: 'order not found' });
    return;
  }
  res.json(order);
});

// GET /orders — list all orders
ordersRouter.get('/', async (_req, res) => {
  const orders = await orderService.list();
  res.json(orders);
});
