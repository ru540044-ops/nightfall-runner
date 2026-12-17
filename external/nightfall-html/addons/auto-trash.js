// 自動ゴミ箱: 段階ごとに「拾ったらすぐ捨てる」を切り替える（純ロジック + 持ち物画面の HTML 生成）
const KEY = 'nr-trash';
const blank = () => ({ w: Array(7).fill(false), m: Array(7).fill(false) });

export function createTrash({ TIERS, COLORS, storage = localStorage }) {
  let s = blank();
  try {
    const d = JSON.parse(storage.getItem(KEY));
    if (d && Array.isArray(d.w) && Array.isArray(d.m)) s = { w: d.w.slice(0, 7).map(Boolean), m: d.m.slice(0, 7).map(Boolean) };
    while (s.w.length < 7) s.w.push(false); while (s.m.length < 7) s.m.push(false);
  } catch { /* 壊れていたら全 OFF */ }
  const save = () => { try { storage.setItem(KEY, JSON.stringify(s)); } catch { /* 保存失敗は無視 */ } };
  const list = (kind) => (kind === 'mat' ? s.m : s.w);
  const row = (title, kind, code) => `<h3>${title}</h3><div class="strength">${TIERS.map((n, i) =>
    `<button type="button" data-act="trash:${code}${i + 1}" class="${list(kind)[i] ? 'on' : ''}" style="--c:${COLORS[i]}">${n}${list(kind)[i] ? ' ✕' : ''}</button>`).join('')}</div>`;
  return {
    // 拾う直前の判定。true なら捨てる
    trash: (kind, tier) => !!list(kind)[tier - 1],
    // 持ち物画面「ゴミ箱」タブの中身
    menu: () => '<p>ONにした強さの物は、拾った瞬間に自動で捨てます（✕ が付いた強さ）。</p>'
      + row('武器を自動で捨てる', 'weapon', 'w') + row('素材を自動で捨てる', 'mat', 'm'),
    toggle(code) {
      const kind = code[0] === 'm' ? 'mat' : 'weapon', i = +code.slice(1) - 1;
      if (!(i >= 0 && i < 7)) return;
      list(kind)[i] = !list(kind)[i]; save();
    },
    state: () => ({ w: [...s.w], m: [...s.m] }),
  };
}
