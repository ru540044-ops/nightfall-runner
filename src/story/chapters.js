import ch1 from './data/ch1.js';
import ch2 from './data/ch2.js';
import ch3 from './data/ch3.js';
import ch4 from './data/ch4.js';
import ch5 from './data/ch5.js';
import ch6 from './data/ch6.js';

// 章レジストリ。章を足す = data/chN.js を作ってここに 1 行足す。
// 章定義: { id, title, summary, spawn, mods, radio:{enter,exit}, objectives(flags)→[...], next(state)→章番号|null }
//  ・objectives(flags) は「前の章までに決まったフラグ」だけに依存させる（セーブ復元時に再計算するため）
//  ・next が null/未定義の章の完了 = エンディング
export const CHAPTERS = Object.fromEntries([ch1, ch2, ch3, ch4, ch5, ch6].map((c) => [c.id, c]));
export const CHAPTER_COUNT = Object.keys(CHAPTERS).length;
