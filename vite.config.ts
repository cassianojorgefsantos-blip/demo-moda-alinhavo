import { defineConfig } from 'vite';
import { resolve } from "node:path";
export default defineConfig({
  build: {
    target: 'es2022',
    rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), creditos: resolve(import.meta.dirname, 'creditos/index.html'), privacidade: resolve(import.meta.dirname, 'privacidade/index.html') } },
  },
});
