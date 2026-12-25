// 新しいゲーム（オープンワールド）のビルド。出力先は、公開フォルダの world/
import { defineConfig } from 'vite';
import { readFile } from 'node:fs/promises';
import { join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)), release = here + '../external/nightfall-html/release/';
/** 開発の時だけ: 本物の街のデータ（公開フォルダの city/）を、同じ住所で出す */
const city = { name: 'ow-city', configureServer(s) { s.middlewares.use('/city', async (q, r, next) => { try { const f = normalize(decodeURIComponent(q.url.split('?')[0])); if (f.includes('..')) return next(); const b = await readFile(join(release, 'city', f)); r.setHeader('content-type', f.endsWith('.json') ? 'application/json' : f.endsWith('.webp') ? 'image/webp' : 'application/octet-stream'); r.end(b); } catch { next(); } }); } };
export default defineConfig({ root: here, base: './', publicDir: here + 'public', plugins: [city], build: { outDir: process.env.OW_OUT || release + 'world', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 900 }, worker: { format: 'es' }, server: { port: 5199 } });
