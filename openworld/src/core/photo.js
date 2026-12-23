// 写真を撮る: 今の画面を 1 枚の絵にして、見せる・保存する
export function takePhoto({ ui, view, hud, sound }) {
  const c = view.renderer.domElement; view.draw(0.001, 0); let url = ''; try { url = c.toDataURL('image/jpeg', 0.92); } catch { return hud.say('この端末では、写真を保存できませんでした。'); } sound.blip(1);
  const box = document.createElement('section'), img = document.createElement('img'), row = document.createElement('div'); box.className = 'photo'; img.src = url; img.alt = '撮った写真'; const add = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', f); row.append(b); }; const name = 'free-world.jpg';
  add('保存する', async () => { const blob = await (await fetch(url)).blob(), file = new File([blob], name, { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch { /* 閉じられた */ } } const a = document.createElement('a'); a.href = url; a.download = name; a.click(); }); add('閉じる', () => box.remove()); box.append(img, row); box.addEventListener('pointerdown', (e) => e.stopPropagation()); ui.append(box);
}
