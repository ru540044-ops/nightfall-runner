// 取り返した跡地に住みはじめた人の台詞（純データ）。段階で、話す事が変わる。
const HELLO = {
  1: ['あんたが取り返してくれた人か。……やっと、壁に背中をつけて眠れる。', '荷物はまだ袋のままなんだ。でも、もう逃げなくていいんだよな。', 'がれきの下から、ちゃんと床が出てきたんだ。見てくれよ。'],
  2: ['やあ、恩人さん。窓にガラスが入ったよ。', '洗濯物が乾くって、こんなに嬉しいことだったかな。', '花の種、だれが持ってたと思う？ 子供たちだよ。'],
  3: ['ようこそ、私たちの町へ。もう跡地とは呼ばせないよ。', '看板を出したんだ。店の名前は、みんなで決めた。', 'この町はもう大丈夫。あんたのことは、ずっと覚えてる。'],
};
const CHAT = {
  bank: ['金庫のおかげで、この壁はやたら厚いんだ。守るにはもってこいさ。', '窓口は開けてるよ。預かった物は、必ず返す。それが銀行だからね。', 'お札の束で焚き火をしたこともあったよ。今思えば、もったいないな。'],
  town: ['夜に群れが来ることがある。でも、灯りがついてる限り、町は町のままだ。', '前に住んでた人の名前が、柱に彫ってあった。消さずに残すことにしたよ。', 'ここの家賃は、町のみんなで決めた。安いだろ？ 払える人が払えばいいんだ。'],
};
const LEADER = ['まとめ役を引き受けたよ。あんたが取り返してくれた町だ、下手なことはできないね。', '人が増えてきた。今度は、守る番だな。'], CLERK = ['いらっしゃいませ。第4銀行は、本日も営業しております。……やっと、こう言えました。', '窓口へようこそ。お預かりしたお金は、何があってもお守りします。'];
const at = (a, n) => a[(n >>> 0) % a.length];
export function ruinGreet(p, stage) { if (!stage) return null; if (p.role === 'leader') return at(LEADER, p.seed); if (p.role === 'merchant' && p.site.bank) return at(CLERK, p.seed); return p.role === 'resident' || p.role === 'child' ? at(HELLO[stage], p.seed) : null; }
export function ruinChat(p, stage, rand = Math.random) { if (!stage || rand() < 0.4) return null; const a = p.site.bank && rand() < 0.6 ? CHAT.bank : CHAT.town; return a[Math.min(a.length - 1, Math.floor(rand() * a.length))]; }
