/**
 * index.ts — the "barrel" / public entry point of the @gcp-learning/shared package.
 *
 * A barrel file re-exports everything from the package's internal files so
 * consumers can write ONE tidy import:
 *
 *     import { Order, Product, CreateOrderInput } from '@gcp-learning/shared';
 *
 * ...instead of reaching into deep paths like
 * '@gcp-learning/shared/dist/domain/order'. It's the package's front door:
 * whatever we export here is the package's public API.
 */
export * from './domain/product';
export * from './domain/order';
