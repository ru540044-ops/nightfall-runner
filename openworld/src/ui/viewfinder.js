// カメラの画面（DOM）: 枠・ズーム・自撮り・シャッター。撮った後は、ひとことを付けて投稿・保存できる
const btn = (cls, text, f, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; if (label) b.setAttribute('aria-label', label); b.addEventListener('pointerdown', (e) => e.stopPropagation()); b.addEventListener('click', f); return b; }, div = (cls) => { const e = document.createElement('div'); e.className = cls; return e; };
export function createViewfinder(root) {
  const box = document.createElement('section'); box.className = 'finder'; box.hidden = true; box.setAttribute('aria-label', 'カメラ'); root.append(box); let o = null, busy = false;
  const F = {
    get open() { return !box.hidden; },
    /** opt = { zoom [倍率], self 自撮りできるか, name 機種, onLens(lens), onShot() → Promise<{url, small}>, onClose(), tags [], ready 投稿の文字, onPost(shot, text), onStory(shot, text), onSave(url) } */
    show(opt) { o = opt; busy = false; root.dataset.cam = 1; box.hidden = false; if (document.pointerLockElement) document.exitPointerLock(); view(); },
    close() { if (box.hidden) return; box.hidden = true; box.replaceChildren(); delete root.dataset.cam; const q = o; o = null; q?.onClose(); },
  }; let lens = null;
  function view() {
    lens = { zoom: 1, self: false }; o.onLens(lens); const frame = div('frame'), zooms = div('zooms'), row = div('row'), name = document.createElement('span'); name.className = 'dev'; name.textContent = o.name; frame.append(div('grid'));
    const draw = () => { zooms.replaceChildren(...(lens.self ? [btn('pill on', 'ポーズ', () => o.onPose())] : o.zoom.map((z) => { const b = btn('pill' + (lens.zoom === z ? ' on' : ''), z + '×', () => { lens.zoom = z; o.onLens(lens); draw(); }); b.setAttribute('aria-pressed', lens.zoom === z); return b; }))); };
    row.append(btn('side', '✕', () => F.close(), '閉じる'), btn('shutter', '', shoot, 'シャッター'), o.self ? btn('side', '⟲', () => { lens.self = !lens.self; lens.zoom = 1; o.onLens(lens); draw(); }, '自撮りに切り替え') : div('side')); draw(); box.replaceChildren(frame, name, zooms, row);
  }
  async function shoot() { if (busy || !o) return; busy = true; const q = o, flash = div('flash'); const s = await q.onShot(); box.append(flash); setTimeout(() => flash.remove(), 260); busy = false; if (o === q) done(s); }
  function done(s) {
    const img = document.createElement('img'), side = div('after'), text = document.createElement('input'), tags = div('tags'); img.src = s.url; img.alt = '撮った写真'; text.type = 'text'; text.maxLength = 120; text.placeholder = 'ひとこと（書かなくても投稿できます）'; text.setAttribute('aria-label', 'ひとこと'); text.addEventListener('pointerdown', (e) => e.stopPropagation());
    for (const t of o.tags()) tags.append(btn('tag', t, () => { text.value = (text.value + ' ' + t).trim(); })); const q = o; side.append(text, tags, btn('main', '投稿する', () => { q.onPost(s, text.value); F.close(); }), btn('', 'ストーリーにのせる', () => { q.onStory(s, text.value); F.close(); }), btn('', '端末に保存', () => q.onSave(s.url)), btn('', '撮り直す', view), btn('', '閉じる', () => F.close())); box.replaceChildren(img, side);
  }
  addEventListener('keydown', (e) => { if (box.hidden || e.repeat) return; if (e.target instanceof HTMLInputElement) { if (e.code === 'Escape') F.close(); else return; } if (e.code === 'Escape' || e.code === 'KeyC') F.close(); else if ((e.code === 'Space' || e.code === 'Enter') && box.querySelector('.shutter')) { e.preventDefault(); shoot(); } else return; e.stopImmediatePropagation(); }, true); return F;
}
