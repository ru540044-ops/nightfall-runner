// Poly Haven (CC0) の木と草の 3D モデルを 8 方向から撮り、1 枚の絵 shogun/public/trees.webp にまとめる（出力は git に含める）
// 使い方: PH_CACHE=<一時フォルダ> node shogun/tools/bake-trees.mjs   （playwright・curl・python3 + numpy・Pillow が必要。数分かかる）
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, existsSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = dirname(fileURLToPath(import.meta.url)), REPO = resolve(HERE, '../..'), CACHE = resolve(process.env.PH_CACHE || mkdtempSync(join(tmpdir(), 'ph-'))), CELLS = join(CACHE, 'cells');
const path4 = (n) => [n, `${n}_1`, `${n}_2`, `${n}_3`];
// [絵の段の名前, Poly Haven の ID, 使う部品（null = 全部）]
const JOBS = [['firA', 'fir_tree_01', path4('NurbsPath001')], ['firB', 'fir_tree_01', path4('NurbsPath004')], ['matsu', 'island_tree_02', null], ['leaf', 'jacaranda_tree', null], ['sakura', 'jacaranda_tree', null], ['grass', 'grass_medium_01', null]];

function download(id) {
  const curl = (url, out) => execFileSync('curl', ['-sf', '-m', '300', ...(out ? ['-o', out] : []), url], { maxBuffer: 1 << 26 });
  const g = JSON.parse(curl(`https://api.polyhaven.com/files/${id}`)).gltf['1k'].gltf, dir = join(CACHE, 'm', id);
  for (const [name, url] of [[`${id}.gltf`, g.url], ...Object.entries(g.include).map(([n, v]) => [n, v.url])]) {
    const to = resolve(dir, name);
    if (!to.startsWith(dir + sep)) throw new Error(`変なファイル名: ${name}`);
    if (!existsSync(to)) { mkdirSync(dirname(to), { recursive: true }); curl(url, to); }
  }
}
const PAGE = `<!doctype html><script type="importmap">{"imports":{"three":"/nm/three/build/three.module.js","three/addons/":"/nm/three/examples/jsm/"}}</script><script type="module">
import * as T from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(768, 768); R.setClearColor(0, 0);
const snap = (s, r, c, yaw, pitch, far) => { const cam = new T.OrthographicCamera(-r, r, r, -r, 0.001, far * 2); cam.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(far).add(c); cam.lookAt(c); R.render(s, cam); return R.domElement.toDataURL('image/png'); };
window.bake = async (name, id, only) => {
  const root = (await new GLTFLoader().loadAsync('/m/' + id + '/' + id + '.gltf')).scene, s = new T.Scene(), all = [], out = [], b = new T.Box3(), c = new T.Vector3();
  s.add(root); root.updateMatrixWorld(true); root.traverse((m) => { if (m.isMesh) all.push(m); });
  if (name === 'grass') {
    s.add(new T.HemisphereLight('#fff', '#777', 4));
    for (const n of ['mid_a', 'large_b', 'mid_b', 'tall_a', 'mid_c', 'tall_b', 'large_a', 'tall_c']) { const m = all.find((x) => x.name.includes(n)); for (const x of all) x.visible = x === m; m.material.side = T.DoubleSide; b.setFromObject(m).getCenter(c); const r = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) * 0.56; c.y = b.min.y + r * 0.92; out.push(snap(s, r, c, 0, 0.45, 5)); }
    return { out };
  }
  for (const m of all) { m.visible = !only || only.includes(m.name); if (!m.visible) continue; const leaf = /leaves|twig/.test(m.material.name); m.material = m.material.clone(); Object.assign(m.material, { side: T.DoubleSide, metalness: 0, roughness: 1 }); if (leaf && name === 'sakura') { m.material.map = null; m.material.color.set('#f2b3c4'); } if (leaf && name === 'leaf') m.material.color.set('#c9d8a0'); b.expandByObject(m); }
  const sun = new T.DirectionalLight('#fff', 0.9); sun.position.set(0, 5, 0); s.add(sun, new T.HemisphereLight('#ffffff', '#5a5a50', 3.4)); b.getCenter(c);
  const h = b.max.y - Math.max(0, b.min.y), r = Math.hypot(Math.max(b.max.x - c.x, b.max.z - c.z), h / 2) * 0.93;
  for (let k = 0; k < 8; k++) out.push(snap(s, r, c, (k % 4) * Math.PI / 2, k < 4 ? 0.38 : 0.9, r * 4));
  return { out, radius: r / h, middle: c.y / h };
};
window.ready = true;</script>`;

mkdirSync(CELLS, { recursive: true });
for (const id of new Set(JOBS.map((j) => j[1]))) download(id);
const type = { js: 'text/javascript', jpg: 'image/jpeg', gltf: 'application/json' };
const server = createServer((q, a) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/') { a.setHeader('content-type', 'text/html'); return a.end(PAGE); }
  const base = u.startsWith('/nm/') ? join(REPO, 'node_modules') : CACHE, p = resolve(base, u.startsWith('/nm/') ? u.slice(4) : u.slice(1));
  if (!p.startsWith(base + sep) || !existsSync(p) || !statSync(p).isFile()) { a.writeHead(404); return a.end(); }
  a.setHeader('content-type', type[p.split('.').pop()] || 'application/octet-stream'); a.end(readFileSync(p));
});
await new Promise((f) => server.listen(0, '127.0.0.1', f));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [name, id, only] of JOBS) {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction('window.ready');
  const { out, radius, middle } = await page.evaluate(([n, i, o]) => window.bake(n, i, o), [name, id, only]);
  out.forEach((url, k) => writeFileSync(join(CELLS, `${name}-${k}.png`), Buffer.from(url.split(',')[1], 'base64')));
  if (radius) console.log(`${name}: 半径 ${radius.toFixed(3)} 中心 ${middle.toFixed(3)}（render/nature.js の KIND）`);
  await page.close();
}
await browser.close(); server.close();
execFileSync('python3', ['-I', join(HERE, 'atlas.py'), CELLS, process.env.TREES_OUT || join(REPO, 'shogun/public/trees.webp')], { stdio: 'inherit' });
