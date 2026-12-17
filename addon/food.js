// Ingredients and dishes. Ten kinds of effect; ten new ingredients each, in seven strengths.
const TIERS=['弱い','ちょい弱い','ちょい普通','普通','ちょい強い','強い','最強']
const TIER_COLOR=['#9aa7b4','#c9d6e2','#7ee08a','#5fd0ff','#c79bff','#ffb340','#ff5d5d']
const KINDS={
 heal:{name:'回復',color:0x6dff7a},power:{name:'力',color:0xff5040},guard:{name:'守り',color:0xb9a27c},
 speed:{name:'速さ',color:0x66e6ff},stamina:{name:'持久',color:0xffb35c},jump:{name:'跳躍',color:0xd4ff50},
 glide:{name:'滑空',color:0xbfd4ff},regen:{name:'癒し',color:0xff9ecb},immune:{name:'免疫',color:0xd9a0ff},luck:{name:'幸運',color:0xffe95a}
}
// In order of strength. A leading * means the infected drop it.
const PANTRY={
 heal:'りんご *卵 はちみつ *牛乳缶 赤にんじん 月見草 命の実 黄金りんご 女王の蜜 不死鳥の卵',
 power:'にんにく *干し肉 しょうが *豆缶 鬼とうがらし *猛牛の缶詰 雷の根 竜の爪の実 炎帝ペッパー 鬼神の角',
 guard:'大根 *貝の缶詰 かたい木の実 *岩塩 鉄ほうれん草 亀甲きのこ 鋼の芋 要塞メロン 金剛の実 神盾の結晶',
 speed:'ミント レモン *コーヒー豆 走りにら 兎耳草 隼の実 稲妻しょうが 疾風ベリー 音速の葉 神速の花',
 stamina:'じゃがいも *米 *乾麺 *黒糖 長寿いも 山主きのこ 不眠の実 無限豆 巨人の麦 太古の霊芝',
 jump:'バッタ豆 ぜんまい *跳ね貝 ばねきのこ とび梅 月うさぎ草 天馬の菜 雷雲ホップ 流星の種 月の雫',
 glide:'たんぽぽ綿毛 そよぎ瓜 羽衣草 雲わた 風船かずら 渡り鳥の実 虹の羽根 星くず果 天の雫 天空の冠花',
 regen:'よもぎ *味噌 アロエ *納豆 朝露の実 生命の苔 *発酵の王 大樹の蜜 聖樹の若芽 世界樹の葉',
 immune:'*梅干し ゆず *緑茶葉 ハッカ 光る胞子 ひまわりの種 太陽の実 抗体の花 暁の結晶 太陽の心臓',
 luck:'クローバー *缶コーン *金ごま 銀杏 招き豆 黄金の穂 四つ葉の王 宝石ざくろ 星の砂糖 *虹色キャビア'
}
const ITEMS=new Map()
const item=(name,kind,grade,loot=false)=>ITEMS.set(name,{name,kind,grade,loot})
item('薬草','heal',1);item('きのこ','stamina',1);item('辛い実','power',1);item('風の草','speed',1);item('空の実','glide',5)
for(const [kind,list] of Object.entries(PANTRY))list.split(' ').forEach((word,i)=>item(word.replace('*',''),kind,[1,1,2,2,3,3,4,5,6,7][i],word[0]==='*'))

// name:ingredients. A dish is as strong as its best ingredient.
const RECIPES=`
回復スープ:薬草,薬草|力のいため物:辛い実,辛い実|きのこ汁:きのこ,きのこ|風のサラダ:風の草,風の草|空のごちそう:空の実
焼きりんご:りんご,りんご|目玉焼き:卵,卵|ガーリックポテト:にんにく,じゃがいも|炙り干し肉:干し肉,にんにく|大根の味噌煮:大根,味噌
貝のスープ:貝の缶詰,大根|ミントレモン水:ミント,レモン|りんごのレモン煮:レモン,りんご|ふかし芋:じゃがいも,じゃがいも|梅おにぎり:米,梅干し
バッタ豆の煎り物:バッタ豆,バッタ豆|ぜんまいの煮物:ぜんまい,米|綿毛サラダ:たんぽぽ綿毛,ゆず|そよぎ瓜の浅漬け:そよぎ瓜,梅干し|よもぎ団子:よもぎ,米
ぜんまいの味噌汁:味噌,ぜんまい|ゆずよもぎ茶:ゆず,よもぎ|コーンエッグ:缶コーン,卵|クローバーサラダ:クローバー,レモン|卵かけご飯:卵,米
はちみつミルク:はちみつ,牛乳缶|しょうが焼き:しょうが,干し肉|豆の煮込み:豆缶,にんにく|木の実クッキー:かたい木の実,はちみつ|塩焼きポテト:岩塩,じゃがいも
黒糖コーヒー:コーヒー豆,黒糖|にら玉:走りにら,卵|にら焼きうどん:乾麺,走りにら|黒糖まんじゅう:黒糖,米|跳ね貝の蒸し焼き:跳ね貝,しょうが
ばねきのこソテー:ばねきのこ,岩塩|羽衣の天ぷら:羽衣草,卵|雲わたあめ:雲わた,黒糖|アロエヨーグルト:アロエ,牛乳缶|納豆ごはん:納豆,米
ハッカ緑茶:緑茶葉,ハッカ|金ごまおはぎ:金ごま,黒糖|銀杏の串焼き:銀杏,岩塩
赤にんじんポタージュ:赤にんじん,牛乳缶|月見うどん:月見草,乾麺|鬼辛麻婆:鬼とうがらし,豆缶|猛牛ステーキ:猛牛の缶詰,にんにく|鉄ほうれん草のごま和え:鉄ほうれん草,金ごま
亀甲きのこ鍋:亀甲きのこ,味噌|兎耳草の納豆和え:兎耳草,納豆|隼ジュース:隼の実,レモン|長寿とろろ飯:長寿いも,米|山主の炊き込みご飯:山主きのこ,米,しょうが
とび梅おにぎり:とび梅,米|月うさぎ餅:月うさぎ草,黒糖|風船ゼリー:風船かずら,はちみつ|渡り鳥のフルーツ盛り:渡り鳥の実,りんご|朝露の生命粥:朝露の実,生命の苔,米
招福の黄金炒飯:招き豆,黄金の穂,卵
命の実タルト:命の実,はちみつ|雷鳴カレー:雷の根,米,鬼とうがらし|鋼のコロッケ:鋼の芋,岩塩|稲妻ジンジャーエール:稲妻しょうが,黒糖|徹夜ブレンド:不眠の実,コーヒー豆
天馬の野菜炒め:天馬の菜,しょうが|虹の羽根サラダ:虹の羽根,風船かずら|王の発酵鍋:発酵の王,亀甲きのこ|太陽のオムレツ:太陽の実,卵|四つ葉の大福:四つ葉の王,黒糖
光る命のシチュー:光る胞子,命の実|徹夜グラノーラ:ひまわりの種,不眠の実|雷牛丼:雷の根,猛牛の缶詰,米|鉄壁ポトフ:鋼の芋,鉄ほうれん草,貝の缶詰|早駆け焼きそば:稲妻しょうが,乾麺,隼の実
跳躍ピザ:天馬の菜,ばねきのこ,牛乳缶
黄金アップルパイ:黄金りんご,黒糖|竜爪の火鍋:竜の爪の実,鬼とうがらし|要塞メロンパン:要塞メロン,牛乳缶|疾風スムージー:疾風ベリー,牛乳缶|無限ずんだ餅:無限豆,米
雷雲サイダー:雷雲ホップ,レモン|星くずパフェ:星くず果,牛乳缶,はちみつ|大樹の蜜団子:大樹の蜜,よもぎ|抗体ハーブティー:抗体の花,緑茶葉|宝石ゼリー:宝石ざくろ,はちみつ
空の実ソルベ:空の実,ハッカ|猛者の満漢盛り:竜の爪の実,要塞メロン,疾風ベリー
女王のロイヤルミルク:女王の蜜,牛乳缶|炎帝の麻辣鍋:炎帝ペッパー,猛牛の缶詰|金剛の煮込み:金剛の実,鋼の芋|音速ガレット:音速の葉,卵|巨人のサンドイッチ:巨人の麦,干し肉
流星クッキー:流星の種,黒糖|天の雫ラムネ:天の雫,雲わた|聖樹の七草粥:聖樹の若芽,米,よもぎ|暁のブイヤベース:暁の結晶,貝の缶詰|星の金平糖:星の砂糖,黄金の穂
不死鳥の親子丼:不死鳥の卵,米|鬼神の角煮:鬼神の角,神盾の結晶|神速のミルフィーユ:神速の花,女王の蜜|太古の薬膳スープ:太古の霊芝,世界樹の葉|月光の舞踏ジュレ:月の雫,天の雫
天空王の晩餐:天空の冠花,虹色キャビア,空の実|太陽神のフルコース:太陽の心臓,鬼神の角,不死鳥の卵|世界を救う定食:世界樹の葉,不死鳥の卵,虹色キャビア
`.trim().split(/[|\n]/)
// How strong each level is: health, percentages, health a second, and seconds it lasts.
const HEAL=[50,75,100,140,200,300,9999]
const AMOUNT={power:[20,30,45,60,80,110,160],guard:[15,22,30,38,46,58,72],speed:[10,14,18,22,27,33,40],jump:[8,12,16,20,25,31,40],
 glide:[20,30,40,50,60,70,85],regen:[1,2,3,4,6,9,14],luck:[20,35,50,70,90,130,200]}
const LASTS=[60,80,100,120,150,200,300],ENDLESS=[30,45,60,80,100,140,240]
const DISHES=RECIPES.map(line=>{
 const [name,list]=line.split(':'),need={},top={},count={}
 for(const word of list.split(',')){
  const {kind,grade}=ITEMS.get(word)
  need[word]=(need[word]||0)+1;count[kind]=(count[kind]||0)+1;top[kind]=Math.max(top[kind]||0,grade)
 }
 const effects={}
 for(const kind in top)effects[kind]=Math.min(7,top[kind]+count[kind]-1)
 // The sky feast keeps its old promise of everything at once.
 if(name==='空のごちそう')Object.assign(effects,{heal:5,power:5,speed:5,stamina:5})
 return {name,need,effects,tier:Math.max(...Object.keys(need).map(word=>ITEMS.get(word).grade))}
})
const lasts=(kind,level)=>(kind==='stamina'||kind==='immune'?ENDLESS:LASTS)[level-1]
function describe(kind,level){
 if(kind==='heal')return level===7?'体力全回復':`体力+${HEAL[level-1]}`
 const time=`${lasts(kind,level)}秒`,n=AMOUNT[kind]?.[level-1]
 return ({power:`攻撃+${n}%`,guard:`被害-${n}%`,speed:`足の速さ+${n}%`,jump:`ジャンプ+${n}%`,glide:`ゆっくり滑空${n}%`,
  regen:`毎秒+${n}回復`,luck:`ネジと経験値+${n}%`,stamina:'スタミナ減らない',immune:'免疫が減らない'})[kind]+` ${time}`
}
