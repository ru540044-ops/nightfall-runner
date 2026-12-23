// 写真を端末に保存する（iPhone は共有の画面、パソコンはダウンロード）
export async function savePhoto(url, name = 'free-world.jpg') {
  const blob = await (await fetch(url)).blob(), file = new File([blob], name, { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch { /* 閉じられた */ } } const a = document.createElement('a'); a.href = url; a.download = name; a.click();
}
