import * as THREE from 'three';
import { bus } from '../core/events.js';
import { game } from '../core/state.js';

// HUD のクエストトラッカー（章・メイン目標・サイド数）と目標方位マーカー、操作プロンプト
export function createStoryHud({ engine, camera, locate }) {
  const $ = (id) => document.getElementById(id);
  const el = { quest: $('quest'), ch: $('q-ch'), obj: $('q-obj'), side: $('q-side'), wp: $('wp'), wpd: $('wp-d'), prompt: $('act-prompt'), label: $('act-label'), act: $('btn-act') };
  let target = null, lastP = null;
  const v = new THREE.Vector3();
  function refresh() {
    const s = engine.snapshot(); el.quest.hidden = false;
    el.ch.textContent = `CH.${s.chapter.n} ${s.chapter.title}`;
    el.obj.textContent = s.objective ? s.objective.text + (s.objective.progress ? `  ${s.objective.progress}` : '') : '—';
    el.side.textContent = `SIDE ${s.sideActive.length}` + (s.sideOffers.length ? ` / 新着${s.sideOffers.length}` : '');
    const t = engine.targets().find((x) => x.kind === 'main'); target = t ? locate(t.id) : null;
    el.quest.classList.remove('is-flash'); void el.quest.offsetWidth; el.quest.classList.add('is-flash');
  }
  bus.on('story:changed', refresh); bus.on('start', () => setTimeout(refresh, 0));
  el.quest.addEventListener('click', () => bus.emit('ui:journal'));
  return {
    update(dt, w, h) {
      // 操作プロンプト
      const pr = game.prompt, pk = pr ? pr.id : null;
      if (pk !== lastP) {
        lastP = pk; el.prompt.hidden = !pr; el.act.hidden = !pr;
        if (pr) el.label.textContent = `${pr.label}`;
      }
      // 方位マーカー
      if (!target) { if (!el.wp.hidden) el.wp.hidden = true; return; }
      const dist = Math.hypot(target[0] - camera.position.x, target[1] - camera.position.y, target[2] - camera.position.z);
      if (dist < 3) { el.wp.hidden = true; return; }
      v.set(target[0], target[1] + 1.2, target[2]).project(camera);
      let x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      if (v.z > 1) { x = w - x; y = h; }
      x = Math.max(28, Math.min(w - 28, x)); y = Math.max(70, Math.min(h - 70, y));
      el.wp.hidden = false; el.wp.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
      const d = Math.round(dist) + 'm'; if (el.wpd.textContent !== d) el.wpd.textContent = d;
    },
  };
}
