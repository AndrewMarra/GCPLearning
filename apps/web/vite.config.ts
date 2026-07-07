import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The web app is its own world (browser + ESM), separate from the Node services,
// so it has its own tsconfig and Vite build. `npm run dev` serves it locally;
// `npm run build` outputs static files to dist/ (deployable to any static host).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
