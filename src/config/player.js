// プレイヤー数値（docs/GAME_DESIGN.md と一致させる）
export const PLAYER = {
  radius: 0.35, height: 1.75, crouchHeight: 1.0, eye: 1.62, eyeCrouch: 0.9,
  walk: 4, dash: 7, crouchSpeed: 2, slideSpeed: 8.5, slideEnd: 3, slideTime: 0.8, slideMinSpeed: 5.5,
  gravity: 22, jumpV: 8.4, maxFall: 32, coyote: 0.1, jumpBuffer: 0.12,
  groundAccel: 40, airAccel: 7, fatigueJumpV: 0.8, fatigueJumpH: 0.6,
  maxHp: 100,
  mantle: { time: 0.55, reach: 0.7, forward: 0.4 },
  fall: { safe: 4, perMeter: 7 },
};
export const STAMINA = { max: 100, dash: 15, jump: 12, mantle: 20, attack: 10, kick: 15, regen: 20, regenDelay: 1, recoverAt: 20 };
export const MELEE = {
  pipe: { dmg: 34, range: 2.3, cone: 0.45, time: 0.45, hitAt: 0.18, knock: 3, stagger: 0.3, noise: 12 },
  kick: { dmg: 8, range: 2.1, cone: 0.5, time: 0.5, hitAt: 0.15, knock: 14, stagger: 1.1, noise: 8 },
};
