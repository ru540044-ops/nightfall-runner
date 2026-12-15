import { settings } from '../core/settings.js';
// 入力の共有状態。pressed=1フレームだけ立つ入力、held=押しっぱなし
export const input = {
  moveX: 0, moveY: 0, lookX: 0, lookY: 0, lookTotal: 0,
  held: { dash: false, jump: false },
  _p: {},
  press(name) { this._p[name] = true; },
  take(name) { const v = this._p[name]; this._p[name] = false; return !!v; },
  addLook(dx, dy) { const k = settings.get('lookSens'); this.lookX += dx * k; this.lookY += dy * k; this.lookTotal += Math.abs(dx * k) + Math.abs(dy * k); }, // 視点感度は設定の倍率
  takeLook() { const r = [this.lookX, this.lookY]; this.lookX = this.lookY = 0; return r; },
  reset() { this.moveX = this.moveY = 0; this.held.dash = this.held.jump = false; this._p = {}; },
};
