import { game } from '../core/state.js';
import { bus } from '../core/events.js';
import { BIO } from '../config/systems.js';

// HUD: DOM 参照をキャッシュし、値が変わった時だけ書き込む
export function createHud() {
  const $ = (id) => document.getElementById(id);
  const el = { hp: $('hp'), st: $('st'), bio: $('bio'), bioT: $('bio-t'), phase: $('phase'), bat: $('bat'), chase: $('chase'), vig: $('vignette'), dmg: $('dmg') };
  const last = {};
  const set = (k, v, fn) => { if (last[k] !== v) { last[k] = v; fn(v); } };
  let pulse = 0, hurt = 0;
  bus.on('heartbeat', ({ k }) => { pulse = 0.5 + 0.5 * k; });
  bus.on('player:hurt', ({ amount }) => { hurt = Math.min(1, 0.3 + amount / 30); });
  return {
    update(dt) {
      set('hp', Math.round(game.hp / game.maxHp * 100), (v) => { el.hp.firstElementChild.style.setProperty('--v', v / 100); el.hp.classList.toggle('is-low', v < 30); });
      set('st', Math.round(game.stamina), (v) => el.st.firstElementChild.style.setProperty('--v', v / game.maxStamina));
      set('ex', game.exhausted, (v) => el.st.classList.toggle('is-empty', v));
      const secs = Math.ceil(game.bio / BIO.drain);
      set('bio', Math.round(game.bio), (v) => el.bio.style.setProperty('--v', v / game.maxBio));
      set('biot', secs, (v) => { el.bioT.textContent = v; });
      set('biocls', game.inSafe ? 'safe' : game.bio < 25 ? 'danger' : game.bio < 50 ? 'warn' : '', (v) => { el.bio.className = 'biomarker' + (v ? ' is-' + v : ''); });
      const pl = game.phase === 'night' ? 'NIGHT' : 'DAY', t = Math.max(0, Math.ceil(game.phaseLeft));
      set('phase', pl + t, () => { el.phase.textContent = `${pl} ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; });
      set('bat', game.batteries, (v) => { el.bat.textContent = `BATTERY ${v}/${game.batteryTotal}`; });
      set('chase', game.chase, (v) => { el.chase.hidden = v <= 0; el.chase.textContent = '! PURSUIT ' + '▮'.repeat(v) + ' !'; });
      // 縁の赤い脈動: 感染が進むほど強く、鼓動で脈打つ。追跡中も赤く
      pulse = Math.max(0, pulse - dt * 2.2); hurt = Math.max(0, hurt - dt * 2.5);
      const base = Math.max(0, 1 - game.bio / BIO.heartbeatBelow) * 0.55 + game.chase * 0.1 + (game.hp < 30 ? 0.2 : 0);
      el.vig.style.opacity = Math.min(1, base * (0.55 + pulse * 0.9)).toFixed(2);
      el.dmg.style.opacity = hurt.toFixed(2);
    },
  };
}
