// The opening: four stills from the game with the story, tapped through before the menu.
import {city,horde,shelter,craft} from './intro-art'

const SCENES=[
 [city,'感染は、一晩で街をのみこんだ','陽が沈むと、やつらの時間が始まる。'],
 [horde,'噛まれた者は、もう人の形をしていない','裂けた頭、膨れた体。逃げるか、叩き壊すか。'],
 [shelter,'残された希望は、紫の光','UVシェルターの中だけは、感染が止まる。\n街に眠る95の避難所に、もう一度光を灯せ。'],
 [craft,'拾え。くっつけろ。組み立てろ。','きみはランナー。生き残る道は、自分で作る。']
]

export function intro(){
 const root=document.createElement('div')
 root.id='intro'
 root.innerHTML=SCENES.map(([src],i)=>`<img alt="" src="${src}"${i?'':' class="on"'}>`).join('')+
  '<div class="words"><h2></h2><p></p><div class="dots">'+SCENES.map(()=>'<i></i>').join('')+'</div><button type="button" class="next"></button></div><button type="button" class="skip">スキップ</button>'
 const replay=document.createElement('button')
 replay.type='button';replay.id='replay';replay.textContent='INTRO'
 let at=0,open=false,since=0
 const images=root.querySelectorAll('img'),dots=root.querySelectorAll('i')
 function show(n){
  at=n;since=performance.now()
  images.forEach((e,i)=>e.classList.toggle('on',i===n))
  dots.forEach((e,i)=>e.classList.toggle('on',i===n))
  root.querySelector('h2').textContent=SCENES[n][1]
  root.querySelector('p').textContent=SCENES[n][2]
  root.querySelector('.next').textContent=n===SCENES.length-1?'はじめる':'次へ'
  const words=root.querySelector('.words')
  words.style.animation='none';words.offsetWidth;words.style.animation=''
 }
 function close(){open=false;root.remove()}
 function next(){
  // A double tap should not jump past a page.
  if(performance.now()-since<350)return
  at<SCENES.length-1?show(at+1):close()
 }
 function start(){open=true;document.body.append(root);show(0);since=0}
 root.addEventListener('click',e=>e.target.closest('.skip')?close():next())
 addEventListener('keydown',e=>{
  if(!open)return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.code==='Escape')close()
  else if(!e.repeat&&['Space','Enter','ArrowRight'].includes(e.code))next()
 },true)
 replay.onclick=start
 document.querySelector('#options').append(replay)
 start()
}
