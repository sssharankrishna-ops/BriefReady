import { build } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

await build({
  root: rootDir,
  logLevel: 'warn',
  build: {
    ssr: path.resolve(rootDir, 'src/engine/index.ts'),
    outDir: path.resolve(rootDir, 'dist-server'),
    emptyOutDir: true,
    target: 'node20',
    rollupOptions: {
      output: {
        format: 'es',
        entryFileNames: 'engine.mjs',
      },
    },
  },
});

console.log('Built dist-server/engine.mjs successfully.');
