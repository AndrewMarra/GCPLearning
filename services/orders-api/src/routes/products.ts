/**
 * routes/products.ts — HTTP routes for the "products" resource.
 *
 * This Router owns everything under /products. Because app.ts mounts it at
 * '/products', the paths here are RELATIVE:
 *     '/'    -> /products
 *     '/:id' -> /products/:id
 */
import { Router } from 'express';
import type { CreateProductInput } from '@gcp-learning/shared';
import { productRepository } from '../repositories/productRepository';

export const productsRouter = Router();

/**
 * Validate + whitelist the incoming body.
 *
 * WHY: never trust client input. We (a) check every field's type, (b) enforce
 * our domain invariant that priceCents is a NON-NEGATIVE INTEGER (money as whole
 * cents), and (c) copy ONLY the known fields — so a client can't smuggle in
 * extra fields like `id` or `isAdmin` (that attack is called mass-assignment).
 *
 * Real projects often use a schema library (e.g. zod) for this; we do it by
 * hand so you can see exactly what "validation" means.
 */
function parseCreateProduct(
  body: unknown
): { ok: true; value: CreateProductInput } | { ok: false; error: string } {
  const b = (body ?? {}) as Record<string, unknown>;

  if (typeof b.name !== 'string' || b.name.trim() === '')
    return { ok: false, error: 'name is required and must be a non-empty string' };
  if (typeof b.description !== 'string')
    return { ok: false, error: 'description must be a string' };
  if (!Number.isInteger(b.priceCents) || (b.priceCents as number) < 0)
    return { ok: false, error: 'priceCents must be a non-negative integer (in cents)' };
  if (typeof b.category !== 'string' || b.category.trim() === '')
    return { ok: false, error: 'category is required and must be a non-empty string' };

  return {
    ok: true,
    value: {
      name: b.name,
      description: b.description,
      priceCents: b.priceCents as number,
      category: b.category,
    },
  };
}

// POST /products — create a product
productsRouter.post('/', async (req, res) => {
  const parsed = parseCreateProduct(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error }); // 400 Bad Request
    return;
  }
  const product = await productRepository.create(parsed.value);
  res.status(201).json(product); // 201 Created — return the new resource
});

// GET /products/:id — fetch one product
productsRouter.get('/:id', async (req, res) => {
  const product = await productRepository.getById(req.params.id);
  if (!product) {
    res.status(404).json({ error: 'product not found' }); // 404 Not Found
    return;
  }
  res.json(product); // 200 OK (default)
});

// GET /products — list all products
productsRouter.get('/', async (_req, res) => {
  const products = await productRepository.list();
  res.json(products);
});
