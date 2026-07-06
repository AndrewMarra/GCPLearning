/**
 * productRepository.ts — the Product "repository".
 *
 * REPOSITORY PATTERN (a Domain-Driven Design building block):
 * A repository is the ONE place allowed to read/write a given entity in the
 * database. Route handlers call the repository; they NEVER touch Firestore
 * directly. Why this matters:
 *   1. Isolation  — all Firestore code for products lives in this one file.
 *                   Swap databases someday? Only this file changes.
 *   2. Testability — a test can pass in a FAKE Firestore (see the constructor),
 *                   so business logic can be tested without a real database.
 *   3. Clean routes — handlers read like plain English: "create this product".
 */
import { randomUUID } from 'node:crypto';
import type { Firestore } from '@google-cloud/firestore';
import type { Product, CreateProductInput } from '@gcp-learning/shared';
import { db as defaultDb } from '../firestore';

const COLLECTION = 'products';

export class ProductRepository {
  // The specific Firestore collection this repository manages.
  private readonly collection;

  // DEPENDENCY INJECTION: we accept a Firestore instance instead of hard-wiring
  // the global one. Normal code uses the default (our shared client); a test can
  // pass a fake Firestore to run without a real database.
  constructor(firestore: Firestore = defaultDb) {
    this.collection = firestore.collection(COLLECTION);
  }

  /**
   * Create a product. The SERVER assigns `id` and `createdAt` — never the
   * client (that's why CreateProductInput omits them).
   */
  async create(input: CreateProductInput): Promise<Product> {
    const product: Product = {
      id: randomUUID(), // server-generated unique id (also the document id)
      ...input, // name, description, priceCents, category
      createdAt: new Date().toISOString(),
    };
    // .doc(id).set(data) writes the document at products/{id}.
    await this.collection.doc(product.id).set(product);
    return product;
  }

  /** Fetch one product by id, or null if there's no document at that path. */
  async getById(id: string): Promise<Product | null> {
    const snap = await this.collection.doc(id).get();
    return snap.exists ? (snap.data() as Product) : null;
  }

  /** List all products. (Fine for a demo; a real app would paginate.) */
  async list(): Promise<Product[]> {
    const snap = await this.collection.get();
    return snap.docs.map((doc) => doc.data() as Product);
  }
}

// A ready-to-use singleton for normal application code.
export const productRepository = new ProductRepository();
