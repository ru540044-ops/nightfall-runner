// 将軍ゲーム「天下布武」のビルド。出力先は、公開フォルダの shogun/
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({ root: here, base: './', publicDir: here + 'public', build: { outDir: here + '../external/nightfall-html/release/shogun', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 900 }, server: { port: 5201 } });
