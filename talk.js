// Talking with residents: a sheet with what they say and choices to answer with, plus errands.
import {ROLES} from './village'
import {SITES} from './sites'

const SMALL=['今日は風がいい。屋根の上まで匂いが来ない。','靴の底がもう一枚ほしいな。走ると穴にひびく。','夜は火のそばが一番だよ。音があると安心する。','缶詰のラベルが読めなくてね。開けるまでの楽しみさ。',
 '雨水をためる樽を増やしたんだ。これで少し楽になる。','昔はこの道を車が何百台も走ってたんだって。','きのう屋根の上を走る人を見た。あんただったのかい。','眠れない夜は、UV灯を数えることにしてる。',
 '畑の葉っぱが少し大きくなった。それだけで嬉しいもんだね。','ネジって、前はただのネジだったのにな。','高い所は好きだけど、降り方を考えてから登るんだよ。','ここの飯は薄いが、温かい。それが大事。']
const STORIES=['前はパン屋だった。今でも朝早くに目が覚めるんだ。','妹を探してる。赤いリュックの子を見たら教えてほしい。','橋の向こうから逃げてきた。ここの人は何も聞かずに入れてくれた。',
 '自転車屋の息子でね。車輪を見ると直したくなる。','看護学校の途中だった。包帯の巻き方だけは自信があるよ。','ラジオを直してる。いつか誰かの声が聞こえる気がしてさ。','高所作業の仕事をしてた。今はそれが一番役に立つ。',
 '絵を描くのが好きだった。壁の看板は私が塗ったんだ。','犬を飼ってた。今もつい、足元を見ちゃう。','ここで生まれた子に、海を見せてやりたい。']
const RUMORS=['頭の裂けたやつは速くて痛い。距離を取って。','大きく膨れたやつは、倒すと弾け飛ぶ。近づきすぎないこと。','豪華な武器を落とすのは、強いやつが多いらしい。',
 'ジップラインはケーブルに歩いて触れるだけで乗れる。','燃料缶を合成した武器は、一振りで大爆発だってさ。','板に扇風機を二つと翼をつけたら、空を飛んだ人がいるらしい。','屋上の端から飛び込める大穴がある。底は光る根の世界だって。']
const RIDDLES=[['足がないのに走るものは？','水',['水','いす','石']],['使うほど小さくなって、泣きながら明るくするものは？','ろうそく',['電球','ろうそく','月']],
 ['上は大水、下は大火事。なあに？','おふろ',['おふろ','かざん','なべぶた']],['朝は長くて、昼は短く、夕方また長くなるものは？','かげ',['へび','かげ','みち']],['取れば取るほど大きくなるものは？','あな',['あな','荷物','年']]]
const ABOUT={camp:'たき火ひとつから始めた野営地だ。テントと小屋だけど、夜は越せる。',hamlet:'小屋が並んで、やっと畑ができた。見張り台から遠くが見えるよ。',village:'ここは村と呼んでいい大きさになった。鍛冶屋も料理人もいる。',
 fort:'壁の高さが自慢の拠点だ。四隅の見張り台で、昼も夜も交代で立ってる。',citadel:'街で一番大きな拠点さ。七十人が暮らして、奥の屋敷で皆の相談を聞いてる。'}
const HELLO={
 leader:['よく来たね。ここのまとめ役をしている。','外から来た顔だな。歓迎するよ。'],merchant:['いらっしゃい。ネジさえあれば話は早い。','掘り出し物、あるよ。'],doctor:['怪我はない？見せてごらん。','顔色が悪いね。座って。'],
 smith:['その得物、ずいぶん傷んでるな。','鉄の音が聞こえたろ。腕は確かだぞ。'],cook:['ちょうど煮えたところだよ。','腹が減っては走れないよ。'],guard:['止まれ…なんだ、人間か。通っていいぞ。','異常なし。今のところはな。'],
 farmer:['土をいじってると落ち着くんだ。','踏まないでおくれよ、芽が出たばかりだ。'],child:['ねえねえ、屋根の上を走れるってほんと？','お兄ちゃん、どこから来たの？'],resident:['こんにちは。見ない顔だね。','やあ。無事で何より。']
}
const hash=(n,len)=>(n>>>0)%len
const compass=(dx,dz)=>['北','北東','東','南東','南','南西','西','北西'][Math.round(Math.atan2(dx,-dz)/(Math.PI/4)+8)%8]

export function talker(ctx){
 const sheet=document.createElement('div');sheet.id='talk';sheet.hidden=true
 const button=document.createElement('button');button.id='talkbtn';button.type='button';button.hidden=true
 document.body.append(sheet,button)
 let who=null,riddle=null,turns=0,errand=null
 try{errand=JSON.parse(localStorage.getItem('nr-errand'))}catch{}
 const save=()=>{try{errand?localStorage.setItem('nr-errand',JSON.stringify(errand)):localStorage.removeItem('nr-errand')}catch{}}
 const pick=list=>list[Math.random()*list.length|0]
 let last=''
 const fresh=list=>{let s=pick(list);if(s===last)s=list[(list.indexOf(s)+1)%list.length];return last=s}

 function show(line,choices){
  const list=choices||menu()
  sheet.innerHTML=`<div class="who"><b>${who.name}</b><small>${who.site.name}　${ROLES[who.role]}</small></div><p></p><div class="say">${list.map(([act,text])=>`<button type="button" data-say="${act}">${text}</button>`).join('')}</div>`
  sheet.querySelector('p').textContent=line
 }
 function menu(){
  const out=[]
  const r=who.role
  if(r==='merchant')out.push(['bandage','包帯を買う（ネジ10）'],['goods','素材を買う（ネジ15）'])
  if(r==='doctor')out.push(['heal','手当てしてほしい'])
  if(r==='smith')out.push(['repair','武器を直して（ネジ8）'])
  if(r==='cook')out.push(['eat','何か食べさせて'])
  if(r==='child')out.push(['riddle','なぞなぞ出して'])
  if(['leader','guard','farmer'].includes(r))out.push(errand?.giver===who.id?['report','依頼の報告をする']:['errand','手伝えることはある？'])
  out.push(['chat','世間話をする'],['place','ここはどんな所？'],['rumor','噂を聞かせて'],['self','あなたのことを教えて'],['bye','またね'])
  return out
 }
 function open(npc){
  if(who)return
  who=npc;turns=0;sheet.hidden=false;button.hidden=true;document.body.classList.add('talking');ctx.opened(npc)
  const again=npc.talks++>0
  const night=ctx.day()<.3
  show(again?pick(['また会ったね。','おや、戻ってきたね。','やあ、調子はどう？']):(night?'こんな夜に出歩くなんて。':'')+HELLO[npc.role][hash(npc.seed,2)])
 }
 function close(){
  if(!who)return
  who=null;sheet.hidden=true;document.body.classList.remove('talking');ctx.closed()
 }
 function rumor(){
  if(Math.random()<.45){
   const s=pick(SITES.filter(s=>s.id!==who.site.id)),dx=s.x-who.site.x,dz=s.z-who.site.z
   return `${compass(dx,dz)}へ${Math.round(Math.hypot(dx,dz)/10)*10}mくらい行くと「${s.name}」がある。${s.pop}人が暮らしてるそうだ。持ち物の「集落」からなら、すぐ行けるよ。`
  }
  return fresh(RUMORS)
 }
 function offer(){
  const size=who.site.pop
  const need=2+Math.round(size/20)+Math.floor(Math.random()*3)
  return {giver:who.id,name:who.name,place:who.site.name,need,got:0,screws:need*7,exp:need*9}
 }
 let proposed=null
 function say(act){
  turns++
  if(act==='bye')return close()
  if(act==='back')return show('ほかに何かある？')
  if(act==='chat')return show(fresh(SMALL))
  if(act==='place')return show(`${ABOUT[who.site.id]}（人口 ${who.site.pop}人の${who.site.kind}）`)
  if(act==='rumor')return show(rumor())
  if(act==='self')return show(STORIES[hash(who.seed+(turns>3?1:0),STORIES.length)])
  if(act==='bandage')return show(ctx.spend(10)?(ctx.bandage(),'まいど。包帯ひと巻きだよ。'):'ネジが足りないね。外で倒してきな。')
  if(act==='goods'){
   if(!ctx.spend(15))return show('ネジが足りないね。')
   return show(`「${ctx.material()}」をどうぞ。武器にくっつけて使いな。`)
  }
  if(act==='heal')return show(ctx.heal()?'これでよし。無理はしないでね。':'どこも悪くないよ。元気なのが一番。')
  if(act==='eat'){ctx.heal();ctx.stamina();return show('熱いうちに食べな。体力もスタミナも戻るよ。')}
  if(act==='repair'){
   const state=ctx.repairable()
   if(!state)return show('それはまだ直すほど傷んでないぞ。')
   return show(ctx.spend(8)?(ctx.repair(),'よし、新品同様だ。'):'ネジが足りんな。')
  }
  if(act==='riddle'){
   riddle=pick(RIDDLES)
   return show('いくよ！ '+riddle[0],[...riddle[2].map(a=>['answer:'+a,a]),['back','降参']])
  }
  if(act.startsWith('answer:')){
   const right=act.slice(7)===riddle[1]
   if(right&&!who.solved){who.solved=true;ctx.gain(3);return show('せいかーい！ すごい！ これあげる（ネジ3）。')}
   return show(right?'せいかい！':'ぶっぶー。答えは「'+riddle[1]+'」でした。')
  }
  if(act==='errand'){
   if(errand)return show(`今は${errand.place}の${errand.name}の頼みを受けてるんだろ？ そっちを済ませてからで。（${errand.got}/${errand.need}）`)
   proposed=offer()
   return show(`ゾンビを${proposed.need}体倒してくれないか。礼はネジ${proposed.screws}個。経験にもなる。`,[['accept','引き受ける'],['back','今はやめておく']])
  }
  if(act==='accept'){errand=proposed;save();return show('助かるよ。終わったら戻ってきて報告してくれ。')}
  if(act==='report'){
   if(errand.got<errand.need)return show(`まだ${errand.need-errand.got}体残ってる。気をつけてな。`)
   const done=errand;errand=null;save()
   ctx.reward(done.screws,done.exp)
   return show(`よくやってくれた！ 約束のネジ${done.screws}個だ。皆も喜ぶよ。`)
  }
 }
 sheet.addEventListener('click',e=>{const b=e.target.closest('button[data-say]');if(b)say(b.dataset.say)})
 button.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(near)open(near)})
 let near=null,label=''
 return {open,close,say,
  // Offer to talk when somebody is within reach.
  prompt(npc){
   near=who?null:npc;button.hidden=!near
   const text=near?`話す：${near.name}（${ROLES[near.role]}）`:''
   if(text&&text!==label)button.textContent=label=text
  },
  // A downed enemy counts towards the errand in hand.
  kill(){
   if(!errand||errand.got>=errand.need)return
   errand.got++;save()
   if(errand.got>=errand.need)ctx.toast(`依頼達成！ ${errand.place}の${errand.name}に報告しよう`)
   else ctx.toast(`依頼：${errand.got} / ${errand.need}`)
  },
  get active(){return !!who},get near(){return near},get errand(){return errand}
 }
}
