import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  // Hay pruebas que juegan incursiones enteras: con el equipo cargado, cinco segundos no les llegan.
  test: { testTimeout: 30_000 },
});
