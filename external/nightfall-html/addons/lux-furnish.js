// 豪華な家の家具（純ロジック）。部屋の種類ごとに、箱を足す。b(x, y, z, 幅, 高さ, 奥行, 材質, 固体か)。y は部屋の床の高さからの相対ではなく、絶対（家のローカル座標）。
// 材質: wall trim roof floor glass metal cloth wood term marble dark water warm concrete earth
export function furnish(kind, r, y, fh, b) {
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, w = r.x1 - r.x0, d = r.z1 - r.z0;
  const far = r.inner === 's' ? r.z0 : r.z1, dir = r.inner === 's' ? 1 : -1;   // 奥の壁の位置と、そこから部屋の中へ向かう向き
  const light = (x, z, lw = 1.2, ld = 1.2) => b(x, y + fh - 0.32, z, lw, 0.05, ld, 'warm');
  if (kind === 'bedroom') {
    const zb = far + dir * 1.4;
    b(cx, y + 0.025, cz, Math.max(1, w - 2.4), 0.03, Math.max(1, d - 3), 'dark');                               // ラグ
    b(cx, y + 0.28, zb, 2.2, 0.5, 2.1, 'dark'); b(cx, y + 0.62, zb, 2.0, 0.25, 1.9, 'marble');                  // ベッド・マットレス
    b(cx, y + 0.78, zb + dir * 0.55, 2.0, 0.1, 0.85, 'cloth'); b(cx - 0.55, y + 0.86, zb - dir * 0.7, 0.6, 0.14, 0.38, 'marble'); b(cx + 0.55, y + 0.86, zb - dir * 0.7, 0.6, 0.14, 0.38, 'marble');
    b(cx, y + 1.0, far + dir * 0.18, 2.5, 1.5, 0.14, 'wood');                                                      // ヘッドボード
    for (const s of [-1, 1]) { b(cx + s * 1.45, y + 0.3, far + dir * 0.4, 0.5, 0.6, 0.45, 'wood'); b(cx + s * 1.45, y + 0.68, far + dir * 0.4, 0.14, 0.14, 0.14, 'warm'); }   // ナイトテーブルとランプ
    b(r.x1 - 0.45, y + 1.1, cz + dir * 0.6, 0.6, 2.2, 1.8, 'dark');                                                // クローゼット
    light(cx, cz);
  } else if (kind === 'sauna') {
    b(cx, y + 1.4, far + dir * 0.08, w - 0.2, 2.8, 0.1, 'wood');                                                   // 板張りの壁
    for (let i = 0; i < 2; i++) b(cx, y + 0.45 + i * 0.5, far + dir * (0.45 + i * 0.5), w - 0.9, 0.2, 0.5, 'wood');   // 段のベンチ
    b(r.x1 - 0.8, y + 0.45, cz, 0.7, 0.9, 0.7, 'metal'); b(r.x1 - 0.8, y + 0.95, cz, 0.55, 0.14, 0.55, 'warm'); light(cx, cz, 0.8, 0.8);   // ストーブ
  } else if (kind === 'bath') {
    const pw = Math.max(1.5, w - 2.2), pd = Math.max(1.5, d - 2.6);
    b(cx, y + 0.03, cz, w - 0.3, 0.05, d - 0.3, 'marble');
    b(cx, y + 0.16, cz, pw, 0.26, pd, 'water');                                                                     // 湯ぶね
    for (const s of [-1, 1]) { b(cx + s * (pw / 2 + 0.2), y + 0.25, cz, 0.4, 0.5, pd + 0.8, 'marble'); b(cx, y + 0.25, cz + s * (pd / 2 + 0.2), pw + 0.8, 0.5, 0.4, 'marble'); }
    b(cx, y + 1.0, far + dir * 0.06, w - 0.5, 0.9, 0.05, 'warm'); light(cx, cz, 2, 2);
  } else if (kind === 'changing') {
    const n = Math.max(1, Math.floor((w - 0.6) / 0.75));
    for (let i = 0; i < n; i++) b(r.x0 + 0.5 + i * 0.75 + 0.3, y + 0.95, far + dir * 0.3, 0.7, 1.9, 0.5, 'metal');   // ロッカー
    b(cx, y + 0.25, cz, Math.max(0.8, w - 1.4), 0.5, 0.5, 'wood'); b(cx, y + 1.35, cz + dir * 1.1, Math.max(0.8, w - 1.6), 1.4, 0.05, 'glass'); light(cx, cz, 1, 1);   // ベンチ・鏡
  } else if (kind === 'power') {
    b(cx - 0.9, y + 0.8, cz, 1.8, 1.6, 1.3, 'metal'); b(cx + 1.1, y + 0.8, cz, 1.8, 1.6, 1.3, 'metal');           // 発電機
    for (const dx of [-0.9, 1.1]) { b(cx + dx, y + 1.5, cz + dir * 0.67, 0.5, 0.12, 0.05, 'warm'); b(cx + dx, y + 2.4, cz - dir * 0.3, 0.3, 1.6, 0.3, 'metal'); }
    b(r.x0 + 0.35, y + 1.6, cz, 0.18, 3.2, 0.18, 'metal'); b(cx, y + 0.04, cz, w - 0.6, 0.06, d - 0.6, 'dark'); light(cx, cz, 0.8, 0.8);
  } else if (kind === 'food') {
    for (let i = 0; i < 3; i++) { b(cx, y + 0.45 + i * 0.7, far + dir * 0.4, w - 0.8, 0.07, 0.6, 'dark'); b(cx - w * 0.2, y + 0.65 + i * 0.7, far + dir * 0.4, 0.5, 0.35, 0.4, 'wood'); b(cx + w * 0.15, y + 0.65 + i * 0.7, far + dir * 0.4, 0.6, 0.3, 0.45, 'cloth'); }
    b(r.x1 - 0.6, y + 0.9, cz + dir * 1.2, 0.9, 1.8, 0.8, 'marble'); b(r.x1 - 0.6, y + 1.5, cz + dir * 1.2 - 0.41, 0.06, 0.4, 0.02, 'term'); light(cx, cz, 0.8, 0.8);   // 冷凍庫
  } else if (kind === 'hall') {
    b(cx, y + 0.035, cz, w - 0.4, 0.04, d - 0.4, 'marble'); b(cx + w * 0.22, y + 0.55, far + dir * 1.1, 2.6, 1.1, 0.7, 'marble'); b(cx + w * 0.22, y + 1.1, far + dir * 1.1, 2.7, 0.08, 0.8, 'dark');   // 受付
    b(cx - w * 0.3, y + 1.1, far + dir * 0.1, 1.6, 1.2, 0.08, 'term'); light(cx, cz, 2, 2); light(cx, cz + dir * 3, 2, 2);
  } else if (kind === 'lounge') {
    b(cx, y + 0.025, cz, Math.max(2, w * 0.6), 0.03, Math.max(2, d * 0.6), 'dark');                                // ラグ
    b(cx, y + 0.4, far + dir * 1.2, Math.min(5, w * 0.5), 0.8, 1.0, 'cloth'); b(cx, y + 0.95, far + dir * 0.75, Math.min(5, w * 0.5), 0.7, 0.25, 'cloth');   // ソファ
    b(cx, y + 0.3, cz, 1.8, 0.1, 1.0, 'marble'); b(cx - 1.4, y + 0.15, cz, 0.12, 0.3, 0.12, 'warm'); b(cx + 1.4, y + 0.15, cz, 0.12, 0.3, 0.12, 'warm');
    b(r.x0 + 0.6, y + 1.2, far + dir * 0.3, 0.1, 2.4, 0.1, 'metal'); b(r.x0 + 0.6, y + 2.45, far + dir * 0.3, 0.5, 0.16, 0.5, 'warm'); light(cx, cz, 2, 2);   // フロアランプ
  }
}
