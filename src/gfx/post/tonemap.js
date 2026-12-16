import { ACESFilmicToneMapping, NeutralToneMapping } from 'three';

// 昼は Neutral（ACES は明るい空を灰色にする）、夜は ACES（ネオンや街灯の肩がきれい）。
// 切替は暗い側（nf が高い）でだけ行い、境目のちらつきをヒステリシスで防ぐ
export function createToneSwitch(up = 0.92, down = 0.85) {
  let cur = NeutralToneMapping;
  return (nf) => {
    if (cur === NeutralToneMapping && nf >= up) cur = ACESFilmicToneMapping;
    else if (cur === ACESFilmicToneMapping && nf < down) cur = NeutralToneMapping;
    return cur;
  };
}
