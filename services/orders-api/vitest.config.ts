import { defineConfig } from 'vitest/config';

/**
 * Vitest runs our TypeScript tests directly (no build step needed). Defaults
 * pick up files named *.test.ts. We just pin the Node environment explicitly.
 */
export default defineConfig({
  test: {
    environment: 'node',
  },
});
