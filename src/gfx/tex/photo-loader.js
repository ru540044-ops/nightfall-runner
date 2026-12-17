import { TextureLoader, RepeatWrapping, SRGBColorSpace, Color, LinearFilter, ClampToEdgeWrapping } from 'three';

// 写真テクスチャの非同期読み込み（ゲームは待たない。失敗しても手続き生成のまま動く）
const loader = new TextureLoader(), cache = new Map();
const url = (f) => `${import.meta.env.BASE_URL}${f}`;

// 画像の平均色（線形）。detail を「明るさ中立」にするため
function meanOf(img) {
  const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 8, 8);
  const d = x.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  const n = 64 * 255; return new Color().setRGB(r / n, g / n, b / n, SRGBColorSpace);
}

// 戻り値: Promise<{ tex, mean }>。同じファイルは 1 回だけ読む。sky=true は継ぎ目対策でミップなし・横方向は繰り返し
export function loadPhoto(file, { srgb = true, sky = false } = {}) {
  if (cache.has(file)) return cache.get(file);
  const p = new Promise((resolve, reject) => loader.load(url(file), (tex) => {
    if (srgb) tex.colorSpace = SRGBColorSpace;
    if (sky) { tex.generateMipmaps = false; tex.minFilter = LinearFilter; tex.wrapS = RepeatWrapping; tex.wrapT = ClampToEdgeWrapping; }
    else { tex.wrapS = tex.wrapT = RepeatWrapping; tex.anisotropy = 4; }
    resolve({ tex, mean: sky ? null : meanOf(tex.image) });
  }, undefined, reject));
  cache.set(file, p); p.catch(() => cache.delete(file)); return p;
}
export function disposePhotos() { for (const p of cache.values()) p.then((r) => r.tex.dispose(), () => {}); cache.clear(); }
