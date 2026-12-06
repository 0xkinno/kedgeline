import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  plugins: [react(), tailwind()],
  resolve: { alias: { viem: here('./node_modules/viem'), '@root': here('../src') }, dedupe: ['viem'] },
  server: { fs: { allow: [here('..')] } },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
