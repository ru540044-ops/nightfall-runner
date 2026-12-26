// 写真の素材を読み込んで、描画で使える形にする（出典は docs/THIRD_PARTY.md）
import * as THREE from 'three';
const BASE = import.meta.env?.BASE_URL ?? './';
const image = (name) => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error(name)); i.src = BASE + name; });
/** 縦にならんだ絵を、質感の束（DataArrayTexture）にする。最後に無地を 1 枚足す */
function stack(img, plain, srgb) {
  const w = img.width, n = img.height / w, size = w * w * 4, data = new Uint8Array(size * (n + 1));
  const c = document.createElement('canvas'); c.width = c.height = w;
  const g = c.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < n; i++) { g.drawImage(img, 0, i * w, w, w, 0, 0, w, w); data.set(g.getImageData(0, 0, w, w).data, i * size); }
  for (let i = n * size; i < data.length; i += 4) data.set(plain, i);
  const t = new THREE.DataArrayTexture(data, w, w, n + 1);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
function rock(m) {
  const g = new THREE.BufferGeometry(), k = m.ext / 32767 / Math.max(...m.box);
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bytes(m.v).buffer), (v) => v * k), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(bytes(m.nr).buffer), (v) => v / 127), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(m.i).buffer), 1));
  return g;
}
export async function loadAssets(onProgress = () => {}) {
  let done = 0;
  const step = (p) => p.then((v) => { onProgress(++done / 5); return v; });
  const [layers, normals, trees, sky, rocks] = await Promise.all([step(image('layers.webp')), step(image('layers-n.webp')), step(image('trees.webp')), step(image('sky.webp')), step(fetch(BASE + 'rocks.json').then((r) => r.json()))]);
  const treeTex = new THREE.Texture(trees);
  treeTex.colorSpace = THREE.SRGBColorSpace; treeTex.anisotropy = 2; treeTex.needsUpdate = true;
  const skyTex = new THREE.Texture(sky);
  skyTex.colorSpace = THREE.SRGBColorSpace; skyTex.mapping = THREE.EquirectangularReflectionMapping; skyTex.wrapS = THREE.RepeatWrapping; skyTex.needsUpdate = true;
  return { layers: stack(layers, [255, 255, 255, 255], true), normals: stack(normals, [128, 128, 255, 255], false), trees: treeTex, sky: skyTex, rocks: Object.values(rocks).map(rock) };
}
