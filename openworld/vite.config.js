// 新しいゲーム（オープンワールド）のビルド。出力先は、公開フォルダの world/
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({ root: here, base: './', publicDir: here + 'public', build: { outDir: process.env.OW_OUT || here + '../external/nightfall-html/release/world', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 900 }, worker: { format: 'es' }, server: { port: 5199 } });
