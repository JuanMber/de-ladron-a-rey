import { defineConfig } from 'vite';

/** Empaqueta el banco de medidas para Node: `npm run medir -- niveles novato 40`. */
export default defineConfig({ build: { copyPublicDir: false, ssr: 'medidas/medir.ts', outDir: 'node_modules/.medidas', emptyOutDir: true, minify: false }, logLevel: 'warn' });
