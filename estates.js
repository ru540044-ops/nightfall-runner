// Ready-made buildings in three grades. A piece is [name, cell x, cell z, storey, quarter turns, own grade].
// Turns: 0 back wall, 1 left, 2 front (the side the runner sees), 3 right.
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const at=(t,cells,s=0,r=0,g)=>cells.map(([x,z])=>[t,x,z,s,r,g])
const fill=(t,x0,z0,w,d,s,skip=[])=>range(w*d,n=>[t,x0+n%w,z0+(n/w|0),s,0]).filter(([,x,z])=>!skip.some(([a,c])=>a===x&&c===z))
// Walls round a rectangle. pick(side, n, length) names the piece, or nothing to leave a gap.
function rim(x0,z0,w,d,s,pick){
 const out=[],put=(t,x,z,r)=>t&&out.push([t,x,z,s,r])
 for(let n=0;n<w;n++){put(pick('back',n,w),x0+n,z0,0);put(pick('front',n,w),x0+n,z0+d-1,2)}
 for(let n=0;n<d;n++){put(pick('left',n,d),x0,z0+n,1);put(pick('right',n,d),x0+w-1,z0+n,3)}
 return out
}
const only=t=>()=>t
// A wall with a way in at the middle of the front.
const gated=(wall,way)=>(side,n,len)=>side==='front'&&n===len>>1?way:wall
// Windows and walls, with the front door at cell `door`.
const home=door=>(side,n,len)=>side==='front'?(n===door?'door':'window'):side==='back'?(n===len>>1?'window':'wall'):n===1||len<3?'wall':'window'

const SHACK=[['floor',0,0,0,0],['floor',0,1,0,0],['wall',0,0,0,0],['window',0,0,0,1],['wall',0,0,0,3],['wall',0,1,0,1],['window',0,1,0,3],['door',0,1,0,2],['gable',0,0,0,0],['gable',0,1,0,0],['bed',0,0,0,0],['lamp',0,1,0,0],
 ['torch',1,2,0,0],['chair',1,1,0,0],['shelf',-1,0,0,0]]
const COTTAGE=[...fill('floor',0,0,2,2,0),...rim(0,0,2,2,0,home(0)),...fill('gable',0,0,2,2,0),['bed',0,0,0,0],['lamp',1,0,0,0],['table',1,1,0,0],['shelf',0,1,0,1],['chimney',1,0,0,0],['flower',-1,1,0,0],['flower',2,1,0,0],['chair',1,2,0,2]]
// Manor: a two storey middle with a spire, a terrace wing on each side, a porch and a front garden.
const wing=(x,outer,r)=>[...fill('floor',x,0,1,3,0),...rim(x,0,1,3,0,side=>side==='back'||side==='front'?'window':side===outer?'window':null),...fill('ceiling',x,0,1,3,0),
 ...rim(x,0,1,3,1,side=>side==='back'||side==='front'||side===outer?'fence':null),['flag',x,0,1,0],['flower',x,1,1,0]]
const MANOR=[
 ...fill('floor',1,0,3,3,0),...rim(1,0,3,3,0,(side,n)=>side==='front'?(n===1?'door':'window'):side==='back'?'wall':n===1?'door':'window'),
 ...fill('ceiling',1,0,3,3,0,[[3,0]]),['stairs',3,0,0,0],['table',1,0,0,0],['lamp',1,1,0,0],['shelf',2,0,0,0],['chair',2,1,0,0],['table',3,2,0,0],['lamp',1,2,0,0],
 ...wing(0,'left'),...wing(4,'right'),['chair',0,0,0,0],['table',0,1,0,0],['bath',4,1,0,0],['shelf',4,0,0,0],
 // Porch with a balcony over it.
 ...[1,2,3].flatMap(x=>[['floor',x,3,0,0],['ceiling',x,3,0,0],['fence',x,3,1,2]]),['pillar',1,3,0,0],['pillar',3,3,0,0],['fence',1,3,1,1],['fence',3,3,1,3],
 ...rim(1,0,3,3,1,home(1)),...fill('gable',1,0,3,3,1,[[2,1]]),['spire',2,1,1,0],['chimney',1,0,1,0],['chimney',3,2,1,0],
 ['bed',1,0,1,0],['bed',1,1,1,0],['lamp',2,0,1,0],['table',1,2,1,0],['lamp',3,2,1,0],
 ['fountain',2,5,0,0],['statue',1,4,0,0],['statue',3,4,0,0],['flower',0,3,0,0],['flower',4,3,0,0],['torch',0,4,0,0],['torch',4,4,0,0]
]

const SCRAP2=[...fill('floor',0,0,2,2,0),...rim(0,0,2,2,0,gated('wall','door')),...fill('ceiling',0,0,2,2,0,[[1,1]]),['stairs',1,1,0,2],
 ...rim(0,0,2,2,1,side=>side==='back'?'wall':'fence'),['gable',0,0,1,0],['bed',0,0,1,0],['chair',0,1,1,0],['torch',1,0,1,0],['lamp',0,0,0,0]]
const TWO=[...fill('floor',0,0,2,2,0),...rim(0,0,2,2,0,home(0)),...fill('ceiling',0,0,2,2,0,[[1,1]]),['stairs',1,1,0,2],...rim(0,0,2,2,1,home(-1)),...fill('gable',0,0,2,2,1),
 ['bed',0,0,1,0],['table',0,1,1,0],['lamp',1,0,1,0],['lamp',0,0,0,0],['shelf',0,1,0,1],['chimney',0,0,1,0],['flower',-1,1,0,0],['flower',2,1,0,0]]
// A four-turreted western mansion.
const TURRETS=[[0,0],[3,0],[0,2],[3,2]]
const PALACE=[...fill('floor',0,0,4,3,0),...rim(0,0,4,3,0,(side,n)=>side==='front'?(n===1||n===2?'door':'window'):side==='back'?(n%3?'window':'wall'):'window'),
 ...fill('ceiling',0,0,4,3,0,[[3,0]]),['stairs',3,0,0,0],...rim(0,0,4,3,1,side=>side==='front'||side==='back'?'window':'window'),
 ...fill('gable',0,0,4,3,1,TURRETS),...at('ceiling',TURRETS,1),
 ...[[0,0,0,1],[3,0,0,3],[0,2,2,1],[3,2,2,3]].flatMap(([x,z,a,c])=>[['window',x,z,2,a],['window',x,z,2,c],['window',x,z,2,x?1:3],['window',x,z,2,z?0:2],['spire',x,z,2,0]]),
 ['chair',1,0,0,0],['table',1,1,0,0],['table',2,1,0,0],['lamp',0,1,0,0],['lamp',3,2,0,0],['shelf',0,0,0,0],['shelf',2,0,0,0],['bed',0,0,1,0],['bed',0,1,1,0],['lamp',1,0,1,0],['table',2,2,1,0],['lamp',3,2,1,0],['bath',2,1,1,0],
 ...[0,1,2,3].flatMap(x=>[['floor',x,3,0,0],['ceiling',x,3,0,0],['fence',x,3,1,2]]),['pillar',0,3,0,0],['pillar',3,3,0,0],['fence',0,3,1,1],['fence',3,3,1,3],
 ['statue',0,4,0,0],['statue',3,4,0,0],['torch',1,4,0,0],['torch',2,4,0,0],['flower',-1,3,0,0],['flower',4,3,0,0],['flag',-1,4,0,0],['flag',4,4,0,0]]

const PERCH=[['pillar',0,0,0,0],['ceiling',0,0,0,0],['stairs',0,1,0,0],['fence',0,0,1,0],['fence',0,0,1,1],['fence',0,0,1,3],['flag',0,0,1,0],['torch',1,1,0,0]]
const LOOKOUT=[['pillar',0,0,0,0],['ceiling',0,0,0,0],['pillar',0,0,1,0],['ceiling',0,0,1,0],['stairs',0,1,0,0],['ceiling',0,-1,0,0],['stairs',0,-1,1,2],['fence',0,0,2,1],['fence',0,0,2,2],['fence',0,0,2,3],['lamp',0,0,2,0],['canopy',0,0,2,0],['flag',0,-1,1,0]]
// Great watchtower: stone foot, two white floors with eaves, and a lit deck under a golden roof.
const GREAT=[...fill('floor',0,0,3,3,0),...rim(0,0,3,3,0,gated('ishigaki','gate')),
 ...fill('ceiling',0,0,3,3,0,[[2,0]]),['stairs',2,0,0,0],['eave3',1,1,0,0],
 ...rim(0,0,3,3,1,only('shikkui')),...fill('ceiling',0,0,3,3,1,[[0,0]]),['stairs',0,0,1,2],['eave3',1,1,1,0],
 ...rim(0,0,3,3,2,only('shikkui')),...fill('ceiling',0,0,3,3,2,[[2,0]]),['stairs',2,0,2,0],['eave3',1,1,2,0],
 ...rim(0,0,3,3,3,only('battlement')),['great',1,1,3,0],['beacon',1,1,3,0],['flag',0,2,3,0],['flag',2,2,3,0],
 ['lamp',1,1,0,0],['shelf',0,0,0,0],['table',1,1,1,0],['lamp',1,1,2,0],['torch',0,3,0,0],['torch',2,3,0,0]]

const STOCKADE=[...rim(0,0,3,3,0,gated('battlement','gate')),['pillar',1,0,0,0],['ceiling',1,0,0,0],['stairs',1,1,0,0],['fence',1,0,1,0],['fence',1,0,1,1],['fence',1,0,1,3],['flag',1,0,1,0],['torch',0,3,0,0],['torch',2,3,0,0],['chair',0,0,0,0],['table',2,0,0,0]]
const KEEP=[...fill('floor',0,0,3,3,0),...rim(0,0,3,3,0,gated('ishigaki','gate')),...fill('ceiling',0,0,3,3,0,[[2,0]]),['stairs',2,0,0,0],
 ...rim(0,0,3,3,1,only('battlement')),['flag',0,0,1,0],['flag',0,2,1,0],['flag',2,2,1,0],['torch',1,1,1,0],['lamp',1,1,0,0],['shelf',0,0,0,0],['torch',0,3,0,0],['torch',2,3,0,0]]
// A Japanese castle: stone base, white floors stepping in, tiled eaves and golden fish on top.
const RING=fill('kawara',0,0,5,5,1,fill('',1,1,3,3,1).map(([,x,z])=>[x,z]))
const TENSHU=[...fill('floor',0,0,5,5,0),...rim(0,0,5,5,0,gated('ishigaki','gate')),
 ...fill('ceiling',0,0,5,5,0,[[3,1]]),['stairs',3,1,0,0],['eave5',2,2,0,0],
 ...rim(0,0,5,5,1,only('shikkui')),...RING,...fill('ceiling',1,1,3,3,1,[[1,1]]),['stairs',1,1,1,2],['eave5',2,2,1,0],
 ...rim(1,1,3,3,2,only('shikkui')),...fill('ceiling',1,1,3,3,2,[[3,1]]),['stairs',3,1,2,0],['eave3',2,2,2,0],
 ...rim(1,1,3,3,3,only('shikkui')),...fill('ceiling',1,1,3,3,3),['great',2,2,3,0],
 ['chair',2,2,3,0],['shelf',1,1,3,0],['lamp',1,3,3,0],['lamp',3,3,3,0],['table',2,2,2,0],['lamp',1,3,2,0],
 ['shelf',0,0,0,0],['shelf',1,0,0,0],['statue',0,2,0,0],['statue',4,2,0,0],['lamp',2,2,0,0],['table',1,2,0,0],['bed',0,4,1,0],['bed',4,4,1,0],['lamp',0,0,1,0],['lamp',4,0,1,0],
 ['statue',1,5,0,0],['statue',3,5,0,0],['flag',0,5,0,0],['flag',4,5,0,0],['torch',1,3,0,0],['torch',3,3,0,0]]

const BARRICADE=[...at('battlement',[[0,0],[1,0],[3,0],[4,0]],0,0),['torch',1,1,0,0],['torch',3,1,0,0],['gate',2,0,0,0],['flag',0,0,0,0]]
const RAMPART=[...[0,1,3,4].map(x=>['ishigaki',x,0,0,0]),['gate',2,0,0,0],...fill('ceiling',0,0,5,1,0),...[0,1,2,3,4].map(x=>['battlement',x,0,1,0]),
 ['stairs',0,1,0,0],['stairs',4,1,0,0],['flag',1,0,1,0],['flag',3,0,1,0],['torch',1,1,0,0],['torch',3,1,0,0]]
const tower=x=>[...[0,1,2].flatMap(s=>rim(x,0,1,1,s,(side)=>s?'shikkui':side==='front'?'shikkui':'ishigaki')),['ceiling',x,0,0,0],['ceiling',x,0,1,0],['spire',x,0,2,0]]
const GATEHOUSE=[...tower(0),...tower(4),['ishigaki',1,0,0,0],['gate',2,0,0,0],['ishigaki',3,0,0,0],...fill('ceiling',1,0,3,1,0),
 ...[1,2,3].flatMap(x=>[['battlement',x,0,1,0],['battlement',x,0,1,2]]),['canopy',2,0,1,0],['flag',1,0,1,0],['flag',3,0,1,0],['beacon',2,0,1,0],
 ['stairs',1,1,0,0],['statue',1,-1,0,0],['statue',3,-1,0,0],['torch',0,-1,0,0],['torch',4,-1,0,0],['torch',0,1,0,0],['torch',4,1,0,0]]

const CAMPFIRE=[['torch',1,1,0,0],['chair',0,1,0,0],['chair',2,1,0,0],['chair',1,0,0,0],['table',2,0,0,0],['fence',0,0,0,1],['fence',0,0,0,0],['flag',0,2,0,0]]
const WELLYARD=[...fill('floor',0,0,3,3,0,[[0,0],[2,0],[0,2],[2,2]]),['fountain',1,1,0,0],...at('flower',[[0,0],[2,0],[0,2],[2,2]]),['chair',0,1,0,1],['chair',2,1,0,3],...rim(0,0,3,3,0,side=>side==='back'?'fence':null),['lamp',1,0,0,0]]
const PARK=[...fill('floor',0,0,5,5,0,[[0,0],[4,0],[0,4],[4,4],[1,1],[3,1],[1,3],[3,3]]),
 ['fountain',2,2,0,0],...at('flower',[[1,1],[3,1],[1,3],[3,3],[0,2],[4,2],[2,0]]),...at('statue',[[0,0],[4,0]]),...at('torch',[[0,4],[4,4]]),
 ...at('chair',[[1,2],[3,2]]),...rim(0,0,5,5,0,(side,n)=>side==='front'&&n>0&&n<4?null:'fence'),['gate',2,4,0,2],['flag',1,4,0,0],['flag',3,4,0,0],['canopy',2,0,0,0],['lamp',1,0,0,0],['lamp',3,0,0,0]]

const DRUM=[['bath',0,0,0,0],['fence',0,0,0,1],['fence',0,0,0,0],['chair',1,0,0,0],['shelf',1,1,0,0],['torch',0,1,0,0]]
const BATHHOUSE=[...fill('floor',0,0,2,2,0),...rim(0,0,2,2,0,side=>side==='front'?null:side==='back'?'window':'wall'),...fill('gable',0,0,2,2,0),['pillar',0,1,0,0],['bath',0,0,0,0],['bath',1,0,0,0],['chair',1,1,0,0],['lamp',0,2,0,0],['fence',0,2,0,1],['fence',1,2,0,3]]
// A hot spring inn: two floors behind three open-air pools.
const INN=[...fill('floor',1,0,3,2,0),...rim(1,0,3,2,0,(side,n)=>side==='front'?(n===1?'door':'window'):'shikkui'),...fill('ceiling',1,0,3,2,0,[[3,0]]),['stairs',3,0,0,0],
 ...rim(1,0,3,2,1,side=>side==='front'?'window':'shikkui'),...fill('kawara',1,0,3,2,1),['eave3',2,0,0,0],['eave3',2,0,1,0],
 ['table',1,0,0,0],['lamp',2,0,0,0],['bed',1,0,1,0],['bed',1,1,1,0],['lamp',3,1,1,0],
 ...at('bath',[[0,3],[2,3],[4,3]]),...at('flower',[[1,3],[3,3]]),...at('torch',[[0,2],[4,2]]),...at('flag',[[0,1],[4,1]]),
 ...rim(0,2,5,3,0,(side,n)=>side==='back'?(n===0||n===4?'fence':null):'fence'),['statue',1,4,0,0],['fountain',2,4,0,0],['statue',3,4,0,0]]

const WEEDS=[...fill('crop',0,0,2,2,0),['statue',2,0,0,0],['fence',0,0,0,1],['fence',0,1,0,1],['chair',2,1,0,0]]
const FIELD=[...fill('crop',0,0,3,3,0,[[1,1]]),['statue',1,1,0,0,'poor'],...rim(0,0,3,3,0,gated('fence',null)),['shelf',3,0,0,0],['fountain',3,1,0,0],['torch',3,2,0,0]]
const GLASSHOUSE=[...fill('floor',0,0,4,4,0,[[0,0],[1,0],[2,0],[3,0],[0,1],[3,1],[0,2],[3,2]]),...at('crop',[[0,0],[1,0],[2,0],[3,0],[0,1],[3,1],[0,2],[3,2]]),
 ...rim(0,0,4,4,0,(side,n)=>side==='front'&&(n===1||n===2)?(n===1?'gate':null):'pane'),...rim(0,0,4,4,1,only('pane')),...fill('canopy',0,0,4,4,1,fill('',1,1,2,2,0).map(([,x,z])=>[x,z])),
 ['fountain',1,1,0,0],['flower',2,1,0,0],['flower',1,2,0,0],['flower',2,2,0,0],['chair',1,3,0,2],['table',2,3,0,0],['lamp',0,3,0,0],['lamp',3,3,0,0]]

const plan=(name,pieces,about)=>({name,pieces,about})
export const BUILDINGS=[
 {key:'house',grades:{poor:plan('ボロ小屋',SHACK,'寝床とドラム缶の火'),std:plan('一軒家',COTTAGE,'煙突と花壇つき'),rich:plan('豪邸',MANOR,'尖塔・テラス・噴水の庭')}},
 {key:'two',grades:{poor:plan('継ぎはぎ2階',SCRAP2,'屋上に寝床'),std:plan('2階建て',TWO,'階段で2階へ'),rich:plan('四つ塔の洋館',PALACE,'塔4本・バルコニー・像')}},
 {key:'tower',grades:{poor:plan('ぐらぐら見張り台',PERCH,'1段だけの足場'),std:plan('見張り台',LOOKOUT,'2段と屋根'),rich:plan('黄金の大望楼',GREAT,'4階・石垣・照明塔・登れる')}},
 {key:'castle',grades:{poor:plan('丸太の砦',STOCKADE,'杭の柵と足場'),std:plan('石の砦',KEEP,'石垣と屋上'),rich:plan('天守閣',TENSHU,'4階建て・金のしゃちほこ・玉座')}},
 {key:'wall',grades:{poor:plan('バリケード',BARRICADE,'杭と入口'),std:plan('城壁',RAMPART,'上を歩ける'),rich:plan('大城門',GATEHOUSE,'塔2本・朱の大門・像')}},
 {key:'garden',grades:{poor:plan('焚き火広場',CAMPFIRE,'丸太の椅子'),std:plan('井戸の庭',WELLYARD,'井戸と花壇'),rich:plan('噴水庭園',PARK,'大噴水・像・花園')}},
 {key:'bath',grades:{poor:plan('ドラム缶風呂',DRUM,'火であたためる'),std:plan('風呂小屋',BATHHOUSE,'木の湯船2つ'),rich:plan('温泉旅館',INN,'2階建ての宿と露天3つ')}},
 {key:'farm',grades:{poor:plan('荒れ畑',WEEDS,'かかし1体'),std:plan('畑',FIELD,'柵と井戸'),rich:plan('硝子の温室',GLASSHOUSE,'金の骨組みと噴水')}}
]
