/**
 * app.ts — the Express application: middleware, routes, and error handling.
 *
 * app.ts stays small: it wires middleware, MOUNTS each resource's router, and
 * registers one error handler. The actual per-resource logic lives in
 * src/routes/*. Think of this file as the table of contents.
 */
import express, { type ErrorRequestHandler } from 'express';
import { db } from './firestore';
import { productsRouter } from './routes/products';
import { ordersRouter } from './routes/orders';

export const app = express();

// --- Middleware -----------------------------------------------------------
// Parse JSON request bodies into req.body.
app.use(express.json());

// --- Routes ---------------------------------------------------------------
// Mount the products router. Everything it defines lives under /products.
app.use('/products', productsRouter);
app.use('/orders', ordersRouter);

// GET /health — kept inline because it's a cross-cutting concern, not a
// "resource". A deep check: also pings Firestore to confirm connectivity.
app.get('/health', async (_req, res) => {
  try {
    await db.listCollections();
    res.json({ status: 'ok', firestore: 'reachable', time: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      firestore: 'unreachable',
      message: (err as Error).message,
    });
  }
});

// --- Error handling -------------------------------------------------------
// Express 5 automatically forwards errors thrown in async handlers here, so our
// route code stays clean (no try/catch in every handler). An error handler is
// identified by having FOUR arguments, and must be registered LAST.
const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error('[error]', err);
  res.status(500).json({ error: 'internal server error' });
};
app.use(errorHandler);
