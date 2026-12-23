// 暗転の幕と、まん中の文字（DOM）。飛行機での移動などに使う
export function createVeil(root) {
  const box = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); box.className = 'veil'; box.setAttribute('role', 'status'); box.append(b, s); root.append(box); let on = null;
  return { set(v, title = '', text = '') { if (on !== v) { on = v; box.classList.toggle('on', v); } if (title && b.textContent !== title) b.textContent = title; if (s.textContent !== text) s.textContent = text; } };
}
