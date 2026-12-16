// The kinds of infected: toughness, pace, what they do to you and what they leave behind.
// dmg: damage per claw. reach: extra reach over an ordinary body. girth: extra size as a target.
// push: how much a blow throws it back. loot: whose drop table it uses.
const kind=(name,hp,speed,size,dmg,exp,extra)=>({name,hp,speed,size,dmg,exp,push:1,reach:0,girth:0,loot:'walker',eye:[10,.8,.03],...extra})
export const TYPES={
 walker:kind('歩くゾンビ',3,1,.98,25,12),
 runner:kind('走るゾンビ',2,1.45,.93,20,16,{loot:'runner'}),
 bloater:kind('膨れゾンビ',6,.66,1.2,30,30,{loot:'bloater',push:.5,skin:0x93a05a}),
 ripper:kind('裂け頭',4,1.05,1.07,32,25,{loot:'ripper'}),
 crawler:kind('這いずり',2,1.25,.92,15,14,{skin:0x7b6a5c}),
 screamer:kind('叫び女',3,.9,1,15,30,{loot:'runner',skin:0xd9d4c8,eye:[9,9,9]}),
 exploder:kind('自爆ゾンビ',2,1.15,1.05,0,24,{loot:'bloater',skin:0xb5653a,eye:[14,6,.2]}),
 armored:kind('鎧ゾンビ',10,.78,1.14,30,40,{loot:'ripper',push:.35,skin:0x77806c,cloth:0x3b424b}),
 spitter:kind('毒吐き',3,.85,1,18,30,{loot:'ripper',skin:0x6c8f3a,eye:[1,11,1]}),
 leaper:kind('跳びかかり',3,1.2,.95,28,28,{loot:'runner',skin:0xa06b6b}),
 shadow:kind('影ゾンビ',3,1.05,1,25,30,{loot:'runner',skin:0x1b1724,cloth:0x0d0b13,night:1.7,eye:[7,.5,14]}),
 giant:kind('巨人ゾンビ',24,.62,1.95,45,90,{loot:'bloater',push:.2,reach:.8,girth:.6,skin:0x8a7268}),
 hunter:kind('夜狩り',6,1.5,1.08,22,35,{loot:'runner',reach:.2,skin:0x4a2f33,cloth:0x190d12,eye:[18,1.6,.1]}),
 king:kind('ゾンビ王',70,.72,2.5,55,300,{loot:'bloater',push:.1,reach:1.3,girth:1,skin:0x6d4a63,cloth:0x5a0f1f,eye:[14,10,.5]})
}
const bag=list=>Object.entries(list).flatMap(([k,n])=>Array(n).fill(k))
// How common each is out in the city, and along the first route (no giants there).
const CITY=bag({walker:26,runner:14,bloater:7,ripper:8,crawler:10,screamer:6,exploder:7,armored:8,spitter:6,leaper:6,shadow:7,giant:4,king:2})
const ROUTE=bag({walker:12,runner:6,bloater:3,ripper:3,crawler:4,screamer:2,exploder:2,armored:2,spitter:2,leaper:2,shadow:2})
// 29 shares no factor with either list length (111 and 40), so every kind turns up, well mixed.
export const breed=(n,route)=>{const list=route?ROUTE:CITY;return list[(n*29+5)%list.length]}
