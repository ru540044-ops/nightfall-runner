import {Runner} from './motion.js'
import {blocks} from './city.js'
function assert(ok,msg){if(!ok)throw Error(msg||'assert failed')}
assert.equal=(a,b)=>assert(a===b,a+' != '+b)
const dt=1/120,p=new Runner(),k={KeyW:true,ShiftLeft:true}
function ticks(n){for(let i=0;i<n;i++)p.step(dt,k)}
function jump(){k.Space=true;p.jump=.15}
// Cables are grabbed by walking up to them, no button press.
function cable(){let n=600;while(!p.ride&&--n)ticks(1);assert(p.ride,'cable not grabbed '+p.p.toArray());ticks(264)}
function run(z,limit=480){while(p.p.z>z&&limit-->0)ticks(1);assert(limit>0,'blocked '+p.p.toArray())}
run(-3.5);jump();run(-14)
console.log('roof 2',p.p.toArray())
assert(p.p.y>=1);run(-19.5);jump();cable()
run(-70);assert.equal(p.p.y,-4)
console.log('extracted',p.p.toArray())
p.reset();delete k.KeyE;delete k.Space
ticks(70);k.KeyC=true;ticks(20);assert(p.slide>0);delete k.KeyC
p.reset();p.p.set(0,.03,-7.65);p.ground=false;p.v.set(0,-.25,-7);k.Space=true
ticks(6);assert(p.climb);ticks(55);assert.equal(p.p.y,1)
p.reset();p.p.set(1.98,1.2,-21.4);p.ground=false;p.v.set(0,0,-8)
ticks(10);assert(p.wall);jump();ticks(1);assert(p.v.x<-4&&p.v.y>4)
console.log('slide, mantle and wall jump OK')
for(const side of [-1,1]){
 p.reset()
 p.p.set(0,-4,-72)
 k.KeyW=true;k.ShiftLeft=true;k.Space=false;k.KeyE=false
 run(-85.4)
 function cross(x){
  const sign=Math.sign(x-p.p.x)
  p.yaw=-sign*Math.PI/2
  let count=480
  while((x-p.p.x)*sign>0&&--count)ticks(1)
  assert(count>0,'bridge blocked at '+p.p.toArray())
  p.yaw=0
 }
 cross(21.4*side)
 run(-94.7);jump();run(-112);assert.equal(p.p.y,-3)
 run(-114.6);jump();run(-125.4);assert.equal(p.p.y,-3)
 cross(.6*side)
 run(-134);assert(Math.abs(p.p.x)<1.4,'missed second shelter')
 run(-138.7);jump();cable()
 run(-188.6);jump();run(-211)
 assert.equal(p.p.y,-8)
 assert(Math.abs(p.p.x)<1.4,'missed extraction')
 console.log('route',side,'OK')
}
