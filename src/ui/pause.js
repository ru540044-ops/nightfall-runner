import { game } from '../core/state.js';
import { input } from '../input/input-state.js';
// ダイアログ/ジャーナル表示中のゲーム一時停止
export function pause() { if (game.status !== 'playing') return false; game.status = 'paused'; document.exitPointerLock?.(); return true; }
export function resume() { if (game.status === 'paused') { game.status = 'playing'; input.reset(); } }
// 安全な DOM 生成（テキストは textContent で入れる）
export function h(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
