// 1 階の店の名前を、1 枚の白黒の絵にまとめる（たて 24 × よこ 2）。壁の絵（facade-shop.js）が、ここから字を読む
import * as THREE from 'three';
import { SHOP_COUNT, shopList } from '../world/real/shopfront.js';

export const BOARD = { cols: 2, rows: SHOP_COUNT / 2, w: 512, h: 80 };
const JP = ['800 P "Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",sans-serif', '700 P "Hiragino Mincho ProN","Noto Serif JP","Yu Mincho",serif', '800 P "Hiragino Maru Gothic ProN","Noto Sans JP",sans-serif'];
const US = ['800 P "Avenir Next Condensed","Helvetica Neue","Arial Narrow",sans-serif', '700 P "Didot","Georgia","Times New Roman",serif', '700 P "Rockwell","American Typewriter","Georgia",serif', '800 P "Futura","Century Gothic","Helvetica Neue",sans-serif'];
const SCRIPT = 'italic 700 P "Snell Roundhand","Brush Script MT","Georgia",cursive';
export function createShopBoards(base) {
  const { cols, rows, w, h } = BOARD, W = cols * w, H = 2048, cell = H / rows, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  shopList(base).forEach((t, i) => { const F = base === 'us' ? (/[a-z]{3}/.test(t) ? SCRIPT : US[i % US.length]) : JP[(i * 7 + Math.floor(i / 6)) % JP.length]; let p = h * 0.82; do { c.font = F.replace('P', `${p}px`); p -= 2; } while (p > 16 && c.measureText(t).width > w - 28); c.fillText(t, (i % cols) * w + w / 2, (Math.floor(i / cols) + 0.5) * cell + 2); });
  const px = c.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H); for (let i = 0; i < a.length; i++) a[i] = px[i * 4]; cv.width = cv.height = 0;
  const x = new THREE.DataTexture(a, W, H, THREE.RedFormat); x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.generateMipmaps = true; x.anisotropy = 4; x.needsUpdate = true; x.onUpdate = () => { x.image.data = null; x.onUpdate = null; }; return x;
}
