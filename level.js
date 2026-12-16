// Experience from downed infected raises the health ceiling and the stamina. It is saved in the browser.
import {TYPES} from './breeds'
const TOP=50
const need=lv=>30+(lv-1)*20

export function levels(){
 let total=0,lv=1,rest=0,extra={hp:0,wind:1}
 try{total=Math.max(0,Number(localStorage.getItem('nr-exp'))||0)}catch{}
 const box=document.createElement('div');box.id='level'
 box.innerHTML='<b></b><div><i></i></div><small></small>'
 document.body.append(box)
 const [label,track,gain]=box.children
 function count(){
  lv=1;rest=total
  while(lv<TOP&&rest>=need(lv))rest-=need(lv++)
 }
 function draw(){
  label.textContent='Lv '+lv
  track.firstChild.style.transform='scaleX('+(lv<TOP?rest/need(lv):1)+')'
 }
 count();draw()
 return {
  // Returns true when this kill reached a new level.
  kill(type){return this.earn((TYPES[type]||TYPES.walker).exp)},
  earn(got){
   const before=lv
   total+=got;count();draw()
   gain.textContent='+'+got+' EXP';gain.classList.remove('show');void gain.offsetWidth;gain.classList.add('show')
   try{localStorage.setItem('nr-exp',total)}catch{}
   return lv>before
  },
  get lv(){return lv},
  get total(){return total},
  // Health and stamina from the picks made on level up.
  perks(hp,wind){extra={hp,wind}},
  get maxHp(){return 100+(lv-1)*15+extra.hp},
  get vigor(){return (1+(lv-1)*.06)*extra.wind}
 }
}
