// 本物の街の、1 階の店の名前と種類（純データ）。名前は、全部この世界の架空のもの。足す時は、種類ごとに同じ数だけ足す
//   種類: 0 喫茶・1 服・2 食堂・3 薬・4 本・5 美容室・6 窓口（銀行・不動産・歯科）・7 食料品と花とパン。店の中の絵は render/facade-shop.js
export const SHOP_KINDS = 8, PER_KIND = 6, SHOP_NAMES = {
  jp: [
    ['喫茶 つぐみ', '珈琲 月と猫', '喫茶 みずうみ', 'COFFEE ひだまり', '珈琲 灯台もと', 'パーラー さくらんぼ'],
    ['洋品店 こはる', '古着 ロケット', 'ブティック ミモザ', '仕立て屋 藍', '靴 まるた', 'きもの 花いかだ'],
    ['らーめん 雲海', '中華そば とんび', '定食 やまびこ', 'そば処 かわせみ', 'カレー 象の耳', '焼鳥 ほたる'],
    ['くすり みどり堂', '薬局 千草', 'ドラッグ こまどり', '漢方 竜胆堂', 'くすりの ふくろう', '薬 ことり薬局'],
    ['古書 木もれび', '書店 みみずく', 'まんが ロボット堂', '文具 えんぴつ屋', 'レコード 夕凪', '本と雑貨 しおり'],
    ['美容室 はなうた', 'HAIR そよかぜ', '理容 たいよう', 'ネイル つきのわ', '整体 ほぐし庵', '床屋 はさみ堂'],
    ['あけぼし信用金庫', '不動産 とまりぎ', '旅行 かもめツアー', '保険 よつば相談所', '学習塾 北極星', '歯科 しろくま'],
    ['青果 やおまさ', 'パン こむぎ座', '花 すみれ草', '酒 樽正', '雑貨 てんとう虫', '豆腐 白川屋'],
  ],
  us: [
    ['Paper Crane Coffee', 'OWL & KETTLE', 'Foghorn Coffee', 'LITTLE COMET CAFE', 'Marble Cup', 'THE DAILY THIMBLE'],
    ['JUNIPER & THREAD', 'Moth Vintage', 'COPPER BUTTON', 'Velvet Finch', 'ODD SOCK SHOES', 'TALL ORDER TAILOR'],
    ['Nonna Pia Pizza', 'LUCKY LADLE RAMEN', 'BLUE STOOL DINER', 'Taco Marigold', 'DUMPLING MOON', 'BIG OLIVE GRILL'],
    ['WILLOW PHARMACY', 'CORNER Rx DRUGS', 'Birch & Balm', 'CLOVERLEAF DRUGS', 'Morning Dose', 'ELM STREET DRUGS'],
    ['INKWELL & OWL BOOKS', 'Folded Page Books', 'COMET COMICS', 'Crooked Needle Records', 'PENCIL GARDEN', 'GALLERY 19½'],
    ['SHARP LARK BARBER', 'Halo Hair Studio', 'TEN TINY NAILS', 'RAZOR & FERN', 'Curl Theory', 'MISTER COMB'],
    ['KESTREL SAVINGS', 'BRICK & KEY REALTY', 'LANTERN INSURANCE', 'Paper Plane Travel', 'TWO RIVERS CREDIT', 'BRIGHT MOLAR DENTAL'],
    ['SUNNY SIDE DELI', 'Tall Pickle Deli', 'MANGO MART', 'Wild Tulip Florist', 'BARREL & CORK WINES', 'Crumb Theory Bakery'],
  ],
};
/** 並べた順の一覧（絵の番号 = 種類 × 6 + 何番目） */
export const shopList = (base) => SHOP_NAMES[base].flat();
export const SHOP_COUNT = SHOP_KINDS * PER_KIND;
/** 1 階の種類 door と、間口の数 bays を 1 つの数にする（壁の情報の 3 つ目）。31 をこえる広い壁は 0（数えない） */
export const packDoor = (door, bays) => door + 8 * (bays > 0 && bays < 32 && Number.isInteger(bays) ? bays : 0);
export const unpackDoor = (v) => [v % 8, Math.floor(v / 8)];
