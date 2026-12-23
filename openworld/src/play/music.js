// 音楽: 車のラジオと、スマホの音楽アプリ。同じ局を聴ける
export function createMusic(X, P) {
  const { G, I, save, hud, sound } = X, R = sound.radio; let from = '', told = false; R.volume(save.set.music); const car = () => G.mode === 'car' && !G.ride.model.bike, say = () => hud.say(R.on ? `♪ ${R.on.name}　${R.on.sub}` : 'ラジオを切りました。', 2.6); void P;
  const M = {
    get now() { return R.on; },
    /** スマホから。同じ局をもう一度えらぶと止まる */
    pick(id) { R.tune(R.on?.id === id ? '' : id); from = R.on ? (car() ? 'car' : 'phone') : ''; if (car()) save.set.radio = R.on?.id || ''; },
    page: () => ({ title: '音楽', text: R.on ? `♪ 再生中: ${R.on.name}` : '聴きたい局を選んでください。車のラジオでも聴けます。', rows: [...R.list.map((s) => ({ t: s.name, sub: s.sub, on: R.on === s, note: R.on === s ? '停止' : '再生', f: () => M.pick(s.id) })), { t: '音楽の大きさ', note: Math.round(save.set.music * 100) + ' %', f: () => { const L = [0.2, 0.4, 0.6, 0.8, 1], i = L.findIndex((v) => Math.abs(v - save.set.music) < 0.01); save.set.music = L[(i + 1) % L.length]; R.volume(save.set.music); } }] }),
    step() { const c = car(); if (I.take('radio') && c) { save.set.radio = R.skip()?.id || ''; from = 'car'; say(); } if (c && !R.on && from !== 'car') { from = 'car'; if (save.set.radio && R.tune(save.set.radio)) say(); else if (!told) { told = true; hud.say(I.touch ? '「ラジオ」のボタンで、音楽が聴けます。' : 'N でラジオ、H でクラクション', 3); } } if (!c && from === 'car') { from = ''; R.tune(''); } },
  }; return M;
}
