// SNS の文のつづき（純データ）: 話題のタグ・アンケート・きびしいコメント・グループの会話・友だちの誘い
/** 話題 [タグ, 話すこと（lines-*.js の見出し）] */
export const TAGS = {
  jp: [['#星渡カフェ部', 'cafe'], ['#限定スイーツ', 'cafe'], ['#ラーメン日和', 'meal'], ['#今日のランチ', 'meal'], ['#定時退社', 'talk'], ['#深夜のひとりごと', 'talk'], ['#環状線', 'train'], ['#駅のホーム', 'train'], ['#朝ラン', 'run'], ['#川ぞい 10 km', 'run'], ['#今日のコーデ', 'self'], ['#休日の過ごし方', 'self'], ['#愛車', 'car'], ['#洗車日和', 'car'], ['#おうちごはん', 'home'], ['#作り置き', 'home'], ['#夕焼け', 'city'], ['#夜の街', 'city'], ['#看板のある風景', 'city'], ['#買ってよかった', 'item'], ['#ごほうび', 'item'], ['#空もよう', 'sky']],
  us: [['#OceanDrive', 'city'], ['#SunsetHour', 'city'], ['#CityLights', 'city'], ['#CoffeeFirst', 'cafe'], ['#BrunchTime', 'cafe'], ['#TacoTuesday', 'meal'], ['#BestBurger', 'meal'], ['#V8Life', 'car'], ['#RoadTrip', 'car'], ['#VanLife', 'desert'], ['#DesertSky', 'desert'], ['#OOTD', 'self'], ['#BeachDay', 'self'], ['#MorningRun', 'run'], ['#LegDay', 'run'], ['#NanaKnowsBest', 'home'], ['#FamilyRecipe', 'home'], ['#WorthIt', 'item'], ['#TreatYourself', 'item'], ['#Overheard', 'talk'], ['#MondayMood', 'talk'], ['#SantaLunaSky', 'sky']],
};
/** 自分のした事が、話題になる時のタグ [日本, アメリカ, 1 回の勢い] */
export const HOT = { money: ['#お金くばってる人', '#FreeMoney', 2], moneyBig: ['#札束の雨', '#CashRain', 5], kill: ['#市内で事件', '#BreakingNews', 5], shoot: ['#銃声が聞こえた', '#ShotsFired', 3], chase: ['#カーチェイス', '#PoliceChase', 3], fight: ['#駅前のけんか', '#StreetFight', 1.2], mug: ['#カツアゲ注意', '#WatchYourWallet', 1.4], hurt: ['#ひったくりと暴力', '#StaySafe', 1.2], race: ['#夜の公道レース', '#StreetRace', 2], drift: ['#ドリフト音', '#DriftNight', 1.2], road: ['#車道にすわる人', '#GetOffTheRoad', 2], shop: ['#店で大さわぎ', '#StoreMeltdown', 2], tease: ['#突撃配信', '#PrankStream', 1.4], dance: ['#街角ダンス', '#SidewalkDance', 0.8], sing: ['#街角ライブ', '#StreetSinger', 0.8], raid: ['#あの配信がすごい', '#WatchThisStream', 1.6], collab: ['#夢のコラボ', '#DreamCollab', 1.6] };
/** アンケート [文, 左, 右, 訳（英語だけ）] */
export const POLLS = {
  jp: [['朝ごはんは？', 'パン', 'ごはん'], ['休みの日は？', '家でのんびり', '外に出る'], ['目玉焼きには？', 'しょうゆ', 'ソース'], ['旅行に行くなら？', '海', '山'], ['ラーメンは？', 'こってり', 'あっさり'], ['連絡は？', '電話', 'メッセージ'], ['雨の日は？', '好き', '苦手'], ['犬と猫、どっち？', '犬', '猫']],
  us: [['Pineapple on pizza?', 'Yes', 'Never', 'ピザにパイナップルは？'], ['Morning or night person?', 'Morning', 'Night', '朝型？ 夜型？'], ['Coffee order?', 'Iced', 'Hot', 'コーヒーは？'], ['Weekend plan?', 'Beach', 'Couch', '週末は？'], ['Fries dip?', 'Ketchup', 'Ranch', 'ポテトには？'], ['Road trip music?', 'Country', 'Hip-hop', 'ドライブの音楽は？']],
};
/** 炎上した時のコメント。日本は文だけ、アメリカは [文, 訳] */
export const HARSH = {
  jp: ['これ、迷惑をかけた人の投稿ですよね？', '反省してますか？', 'あなたのせいで、店員さんが泣いてました。', 'フォロー外します。', '見損ないました。', '警察に相談した方がいいレベル。', '楽しそうですね。被害者の気持ちは？', 'まず、あやまるべきでは。', '拡散します。', '動画、見ました。最低です。'],
  us: [['Is this the person from that video?', 'これ、あの動画の人？'], ['Unfollowed.', 'フォロー外した。'], ['You owe people an apology.', 'みんなにあやまるべき。'], ['Not cool. At all.', '全然よくない。'], ['Somebody got hurt because of you.', 'あなたのせいで、けがをした人がいる。'], ['Screenshotting this.', 'これ、保存しておくね。'], ['Do better.', 'もっとちゃんとして。'], ['Imagine posting this after what you did.', 'あんな事の後に、よく投稿できるね。']],
};
/** あやまる投稿への返事 */
export const PARDON = { jp: ['ちゃんとあやまれて、えらいと思います。', '次から気をつけてください。', '言葉だけじゃなくて、行動で見せて。', '許すかどうかは、これからを見て決めます。'], us: [['Respect for owning it.', '認めたのは、えらい。'], ['Actions speak louder.', '言葉より行動で。'], ['Okay. Fresh start.', '分かった。やり直そう。']] };
/** グループ { 名前, 人（people.js の ID）, 会話 [[だれ, 文, 訳]…]、返事 }。だれ = who の番号 */
export const GROUPS = {
  jp: {
    walk: { n: '星渡さんぽ部', who: ['hinata', 'ren', 'misaki'], talks: [[[0, '今度の休み、川ぞい歩かない？'], [2, '行く！ 走ってもいい？'], [1, '歩く会だよ（笑）']], [[1, '裏通りに、いい感じの階段を見つけた。'], [0, 'え、場所教えて！'], [1, '地図送るね。夕方がおすすめ。']], [[2, '朝の空気、最高だったよ。'], [0, '起きられない…'], [2, '起こしに行こうか？'], [0, 'こわい（笑）']], [[0, '駅前に新しいケーキ屋さん！'], [1, '写真映えする？'], [0, 'する。まちがいない。']], [[1, '明日、雨らしい。'], [2, '雨の街もいいよね。'], [1, '分かってるね。水たまり撮りに行こう。']]], ans: ['いいね、それ！', '行こう行こう！', '写真、忘れずにね。', 'みんなの予定、合わせよう。', '楽しみ！'] },
    ramen: { n: 'ラーメン部 連絡用', who: ['ramenbu', 'kenichi', 'aoi'], talks: [[[0, '今週の一杯: 駅裏の煮干し。'], [1, '昨日行きました。替え玉 2 回。'], [2, '部長より食べてる…']], [[2, '残業なので、カップめんで参加します。'], [0, '心は一つだ。'], [1, 'お湯は 2 分半がおすすめです。']], [[0, '味玉は、先に食べる？ 後？'], [1, '最後です。'], [2, '最初でしょ！'], [0, '部が割れた。']], [[1, '子どもと行ける店、ありますか。'], [0, '座敷のある店を、まとめておきます。'], [1, '部長、ありがとうございます！']]], ans: ['味は、どっち派？', 'スープは残すなよ。', '今度の集まり、来る？', 'その店、メモした。', 'おなかすいてきた…'] },
    car: { n: '夜の駐車場', who: ['kazu', 'ren', 'tetsu'], talks: [[[0, '今夜、いつもの所。安全運転で。'], [1, 'カメラ持って行く。'], [2, '電車で行っていい？'], [0, 'いいけど、車の会だぞ。']], [[0, 'タイヤ、すり減ってたら言えよ。'], [1, 'さすが整備士。'], [0, 'ドリフトする奴ほど、見に来ない。']], [[2, '踏切で並んで走ってたの、だれ？'], [1, '…写真ある。'], [2, 'ちょうだい。']], [[0, '洗車したら雨。いつもの事。'], [2, '環状線も濡れて、いい色でしたよ。'], [1, '今日の夜景、絶対いいな。']]], ans: ['安全運転でな。', 'その車、今度見せて。', '夜景スポット、知ってる？', 'タイヤ見てやるよ。', '了解。'] },
  },
  us: {
    beach: { n: 'Ocean Drive Crew', who: ['emily', 'tasha', 'olivia'], talks: [[[0, 'Beach at six? Golden hour.', '6 時にビーチ？ 夕焼けの時間。'], [1, 'Only if we run first.', '先に走るなら。'], [2, 'I will run to the taco truck.', '私はタコスまで走る。']], [[2, 'Found a donut place. Life changing.', 'ドーナツ屋を見つけた。人生変わる。'], [0, 'Address. Now.', '住所。今すぐ。'], [2, 'Sending!', '送る！']], [[1, 'New routine is done. Who wants to film?', '新しい振り付けができた。だれか撮って！'], [0, 'Me!', '私！'], [1, 'Bring good shoes.', 'いい靴でね。']], [[0, 'It is raining. In Santa Luna.', '雨。サンタルナで。'], [1, 'Is this the end?', '世界の終わり？'], [2, 'Soup day!', 'スープの日だ！']]], ans: [['Yes! Count me in.', 'いいね！ 行く。'], ['Pics or it did not happen.', '写真ないと信じない。'], ['See you there!', 'そこで会おう！'], ['Love that.', 'それ好き。']] },
    road: { n: 'Route Club', who: ['dan', 'mike', 'joe'], talks: [[[0, 'Slept under the stars again.', 'また星の下で寝た。'], [1, 'Check your oil, man.', 'オイル見ておけよ。'], [0, 'Always.', 'いつもしてる。']], [[2, 'Traffic on Sunset is a parking lot.', 'サンセット通り、駐車場みたい。'], [1, 'Take the back road.', '裏道で行け。'], [2, 'I invented the back road.', '裏道は、俺が作った。']], [[1, 'Got an old V8 running today.', '古い V8 が動いた。'], [0, 'Sound on, please.', '音を聞かせて。'], [1, 'You will hear it from the desert.', '砂漠まで聞こえるぞ。']], [[2, 'Passenger left a whole pizza in my cab.', 'お客さんがピザを丸ごと忘れた。'], [0, 'And?', 'それで？'], [2, 'It was a good night.', 'いい夜だった。']]], ans: [['Drive safe.', '安全運転で。'], ['That is the spirit.', 'その調子。'], ['Coffee is on me.', 'コーヒーおごるよ。'], ['Copy that.', '了解。']] },
  },
};
/** 友だちの誘い { 文, 着いた時の一言, かかるお金（日本円）, おなか, 元気 } */
export const INVITES = { meal: { t: '今から、ごはん行かない？', hi: 'こっちこっち！ もうおなかペコペコ！', yen: 1400, food: 34, mood: 12 }, cafe: { t: 'いいカフェ見つけたんだ。来ない？', hi: '席、取っておいたよ！', yen: 900, food: 12, mood: 14 }, walk: { t: 'ひまだったら、散歩しようよ。', hi: 'おーい！ いい天気だね。', yen: 0, food: 0, mood: 16 }, shop: { t: '買い物、つきあってくれない？', hi: '来てくれた！ 服、いっしょに選んで！', yen: 0, food: 0, mood: 13 }, talk: { t: 'ちょっと話したい事があるんだ。', hi: '来てくれて、ありがとう。', yen: 0, food: 0, mood: 15 } };
/** 話題を見た人の、ひとこと */
export const SEEN = { jp: ['これ、さっき見た！', '動画が回ってきたけど、本当？', '現場の近くにいたよ…。', 'みんな、この話してるね。', '何があったのか、だれか教えて。', 'この街、最近にぎやかだな。'], us: [['I saw this happen.', '目の前で見た。'], ['Is this real?', 'これ、本当？'], ['Everyone is talking about it.', 'みんなこの話をしてる。'], ['Only in Santa Luna.', 'サンタルナらしいね。'], ['Somebody explain, please.', 'だれか説明して。']] };
