import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('./static/arcade-racing.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
assert.equal(scripts.length,2);
scripts.forEach(s=>new vm.Script(s));
const ctx=vm.createContext({});vm.runInContext(scripts[0]+'\nglobalThis.engine=RACE;',ctx);
const e=ctx.engine;
const s=e.begin(e.create()),p=s.players[0];
for(let i=0;i<20;i++)e.step(s,.1,{throttle:1});assert.equal(s.phase,'countdown');assert.equal(p.distance,0);
for(let i=0;i<10;i++)e.step(s,.1);assert.equal(s.phase,'race');
for(let i=0;i<20;i++)e.step(s,.05,{throttle:1});assert.ok(p.speed>50);assert.ok(p.distance>0);
const k=e.kart(0);k.speed=130;k.energy=30;
e.move(k,.1,1,{throttle:1,steer:.6,drift:true});assert.ok(k.drifting);assert.ok(k.energy>30);
const energy=k.energy;e.move(k,.1,1.1,{throttle:1,boost:true});assert.ok(k.boosting);assert.ok(k.energy<energy);
const pad=e.kart(0);pad.distance=e.PADS[0]*e.LENGTH-3;pad.lane=-.55;pad.speed=100;pad.energy=0;
e.move(pad,.05,2,{throttle:1});assert.equal(pad.energy,35);
const off=e.kart(0);off.speed=170;off.lane=1.25;e.move(off,.1,1,{throttle:1,boost:true});assert.ok(off.offroad);assert.equal(off.boosting,false);assert.ok(off.speed<170);
const finish=e.kart(0);finish.distance=e.LAPS*e.LENGTH-2;finish.speed=100;e.move(finish,.05,17,{throttle:1});assert.equal(finish.finish,17);assert.equal(finish.distance,5400);assert.equal(finish.speed,0);
for(let i=0;i<6500&&s.phase!=='done';i++){const p=s.players[0];e.step(s,.02,{throttle:1,steer:Math.max(-1,Math.min(1,(-p.lane*.85-p.heading)*2.6+e.bend(p.distance+20)*p.speed/1.95)),boost:Math.abs(e.bend(p.distance+20))<.003})}
assert.equal(s.phase,'done');assert.equal(s.players[0].distance,5400);assert.ok(s.players.every(p=>p.finish!==null));assert.equal(s.winners.length,1);
for(let i=0;i<240;i++){const a=e.pose(i*e.LENGTH/240);assert.ok(Number.isFinite(a.x)&&Number.isFinite(a.y)&&Number.isFinite(a.angle))}
const a=e.center(0),b=e.center(e.LENGTH);assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-8);
// Perspective view and near-plane clipping must remain finite throughout the circuit.
for(let i=0;i<60;i++){
 const d=i*e.LENGTH/60,cam=e.pose(d,0);
 const ahead=e.cameraSpace({x:cam.x+Math.cos(cam.angle)*30,y:cam.y+Math.sin(cam.angle)*30},cam);
 assert.ok(Math.abs(ahead.x)<1e-8&&Math.abs(ahead.z-30)<1e-8);
 const q=e.perspective(ahead,960,600);assert.ok(Math.abs(q.x-480)<1e-8&&Number.isFinite(q.y));
}
const clipped=e.clipNear([{x:-1,y:0,z:1},{x:1,y:0,z:10},{x:2,y:0,z:10},{x:-2,y:0,z:1}]);
assert.equal(clipped.length,4);assert.ok(clipped.every(p=>p.z>=5&&Number.isFinite(p.x)));
function simulatedRace(active){
 const s=e.begin(e.create());
 for(let i=0;i<6500&&s.phase!=='done';i++){
  const p=s.players[0],curve=e.bend(p.distance);
  e.step(s,.02,{throttle:1,steer:active?Math.max(-1,Math.min(1,(-p.lane*.85-p.heading)*2.6+e.bend(p.distance+20)*p.speed/1.95)):0,boost:active&&Math.abs(e.bend(p.distance+20))<.003});
 }
 return {time:s.players[0].finish,place:e.standings(s).findIndex(p=>p.id===0)+1};
}
const passive=simulatedRace(false),active=simulatedRace(true);
assert.equal(passive.place,8);assert.ok(active.place<=3);assert.ok(active.time<passive.time*.6);
const left=e.kart(0),right=e.kart(0);left.distance=right.distance=230;left.lane=right.lane=0;left.speed=right.speed=110;
for(let i=0;i<8;i++){e.move(left,.02,i*.02,{throttle:1,steer:-1});e.move(right,.02,i*.02,{throttle:1,steer:1})}
assert.ok(left.heading<right.heading);assert.ok(left.lane<right.lane);assert.ok(left.steering<0&&right.steering>0);
const forward=e.pose(230,0,0),turned=e.pose(230,0,.4);assert.ok(Math.abs(turned.angle-forward.angle-.4)<1e-8);
for(let i=0;i<360;i++){const a=e.center(i*5),b=e.center((i+1)*5);assert.ok(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-5*e.WORLD_SCALE)<1)}
assert.equal(e.SECTORS.length,5);
for(let i=0;i<5;i++)assert.equal(e.sectorIndex([.1,.3,.5,.73,.92][i]*e.LENGTH),i);
assert.equal(e.elevation(0),e.elevation(e.LENGTH));assert.ok(e.elevation(.77*e.LENGTH)>30);
for(let i=0;i<360;i++){const d=i*5;assert.ok(Math.abs(e.elevation(d+5)-e.elevation(d))<2);assert.ok(Number.isFinite(e.bend(d)))}
const high=e.elevation(.77*e.LENGTH);assert.equal(e.cameraSpace({x:1,y:0},{x:0,y:0,angle:0,height:high},high).y,0);
const cat=fs.readFileSync(new URL('./static/multiverse.html',import.meta.url),'utf8');assert.ok(cat.includes('href:"/static/arcade-racing.html"'));assert.ok(cat.includes("m.id==='race'?location.assign(m.href)"));
console.log('Arcade Racing: countdown, acceleration, drift, boost, pads, off-track penalty, three laps, AI finishes and launch passed.');
