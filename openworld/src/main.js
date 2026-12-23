import { boot } from './core/boot.js';

boot().catch((e) => { console.error(e); const p = document.createElement('p'); p.style.cssText = 'position:fixed;inset:auto 16px 16px;color:#fff'; p.textContent = '始められませんでした: ' + e.message; document.body.append(p); });
