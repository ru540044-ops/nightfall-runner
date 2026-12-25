// どの路線の電車が、どの駅に止まるか（純ロジック）。データは「近くを通る駅」なので、本物と同じ止まり方に直す。電車・駅の表・ホームの道具が使う
const S = (t) => new Set(t.split(' '));
/** 東京: 路線の名前 → 止まる駅だけ。表に無い路線は、近い駅の全部 */
const JP = [
  [/新幹線/, S('東京 上野 品川')], [/東海道線/, S('東京 新橋 品川')], [/湘南新宿/, S('池袋 新宿 渋谷 恵比寿 大崎')], [/^中央線/, S('東京 神田 御茶ノ水 四ツ谷 新宿')],
  [/山手線/, S('日暮里 鶯谷 上野 御徒町 秋葉原 神田 東京 有楽町 新橋 浜松町 田町 高輪ゲートウェイ 品川 大崎 五反田 目黒 恵比寿 渋谷 原宿 代々木 新宿 新大久保 高田馬場 目白 池袋 大塚 巣鴨 駒込 田端 西日暮里')],
  [/京浜東北線/, S('日暮里 鶯谷 上野 御徒町 秋葉原 神田 東京 有楽町 新橋 浜松町 田町 高輪ゲートウェイ 品川 大井町 西日暮里 田端')],
  [/中央・総武線/, S('両国 浅草橋 秋葉原 御茶ノ水 水道橋 飯田橋 市ケ谷 四ツ谷 信濃町 千駄ケ谷 代々木 新宿 大久保 東中野 中野 錦糸町')],
  [/西武線/, S('西武新宿 高田馬場 下落合 中井 椎名町 池袋 東長崎')], [/小田急線/, S('新宿 南新宿 参宮橋 代々木八幡 代々木上原')], [/東武線/, S('浅草 とうきょうスカイツリー')], [/東横線/, S('渋谷 代官山 中目黒 祐天寺 学芸大学')], [/モノレール/, S('浜松町 モノレール浜松町')],
];
/** 東京: 路線が止まらない駅（ほかは全部） */
const JP_NOT = [[/荒川線/, S('雑司が谷')], [/ゆりかもめ/, S('国際展示場')]];
/** ニューヨーク: 線路は近くを通るだけの、地下鉄の駅など */
const US_NOT = [[/Hudson Line/, S('149th_Street–Hostos 138th_Street–Grand_Concourse 125th_Street')], [/Harlem Line/, S('149th_Street–Hostos')], [/Northeast/, S('Astoria–Ditmars_Boulevard')], [/Jamaica/, S('Broadway')], [/Flushing/, S('Queens_Plaza Court_Square–23rd_Street')], [/Astoria/, S('Queens_Plaza')], [/Brighton/, S('York_Street')]];
/** 路線 route の電車が、駅 name に止まるか */
export function stopsAt(route, name) {
  const a = JP.find(([q]) => q.test(route)); if (a) return a[1].has(name); const k = name.replace(/ /g, '_'), b = [...JP_NOT, ...US_NOT].find(([q]) => q.test(route)); return !b || !b[1].has(k);
}
/** rail.bin の駅の表 → 電車が止まる所だけにした物 [[名前, x, z, [[線路, 始まりからの道のり]]]] */
export const servedStations = (data) => data.stations.map(([name, x, z, on]) => [name, x, z, on.filter(([t]) => stopsAt(data.routes[data.tracks[t][0]][0], name))]).filter((s) => s[3].length);
