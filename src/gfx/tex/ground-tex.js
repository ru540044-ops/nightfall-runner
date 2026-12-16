import { makeCanvas, canvasTexture, addNoise, mulberry } from './canvas-tex.js';

// 路地のアスファルト: 粒状のノイズ、ひび割れ、補修跡、油染み。1 枚（16m 四方）をタイルする
let cached = null;
export function getGroundTexture(tier) {
  if (cached) return cached;
  const S = tier.tex === 512 ? 512 : 256, r = mulberry(77);
  const cv = makeCanvas(S, S, (c) => {
    c.fillStyle = '#34373a'; c.fillRect(0, 0, S, S);
    addNoise(c, S, S, 0.07, 5, Math.max(1, S / 256));
    for (let i = 0; i < 4; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},.05)`; c.fillRect(r() * S, r() * S, S * (0.1 + r() * 0.25), S * (0.08 + r() * 0.2)); } // 補修跡
    for (let i = 0; i < 5; i++) { // ひび割れ
      c.strokeStyle = 'rgba(8,8,10,.55)'; c.lineWidth = Math.max(1, S / 256); c.beginPath(); let x = r() * S, y = r() * S; c.moveTo(x, y);
      for (let k = 0; k < 7; k++) { x += (r() - 0.5) * S * 0.18; y += (r() - 0.3) * S * 0.14; c.lineTo(x, y); } c.stroke();
    }
    for (let i = 0; i < 3; i++) { const x = r() * S, y = r() * S, rad = S * (0.05 + r() * 0.08), g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(6,6,12,.6)'); g.addColorStop(1, 'rgba(6,6,12,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); } // 油染み
  });
  cached = canvasTexture(cv); return cached;
}
