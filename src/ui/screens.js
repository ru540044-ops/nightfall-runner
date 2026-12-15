import { game } from '../core/state.js';
import { bus } from '../core/events.js';
import { initAudio } from '../audio/synth.js';

const WHY = { fall: '高所からの転落', infection: '感染が全身に回った', enemy: 'ゾンビに襲われた' };
// タイトル / ゲームオーバー / クリア画面
export function createScreens(touch) {
  const $ = (id) => document.getElementById(id);
  $('hint').textContent = touch
    ? '左スティック=移動 / 右画面ドラッグ=視点 / JUMP・PIPE・KICK・DASH・LIGHT・SLIDE。縁に向かってジャンプで自動よじ登り。'
    : 'WASD=移動 / マウス=視点(クリックで開始) / Space=ジャンプ / Shift=ダッシュ / C=スライド・しゃがみ / 左クリック=鉄パイプ / Q=キック / F=ライト / N=昼夜切替';
  $('btn-start').addEventListener('click', () => {
    initAudio(); $('scr-title').hidden = true; $('hud').hidden = false;
    game.status = 'playing'; bus.emit('start');
  });
  const reload = () => location.reload();
  $('btn-retry').addEventListener('click', reload); $('btn-again').addEventListener('click', reload);
  bus.on('dead', ({ reason }) => setTimeout(() => { $('dead-why').textContent = WHY[reason] || ''; $('scr-dead').hidden = false; document.exitPointerLock?.(); }, 1500));
  bus.on('win', () => { $('scr-win').hidden = false; document.exitPointerLock?.(); });
}
