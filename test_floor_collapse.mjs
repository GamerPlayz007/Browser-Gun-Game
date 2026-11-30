import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('./static/floor-collapse.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
assert.equal(scripts.length,2);
for(const script of scripts)new vm.Script(script);
const sandbox=vm.createContext({});
vm.runInContext(scripts[0]+'\nglobalThis.engine=FLOOR;',sandbox);
const e=sandbox.engine;
let seed=42;
const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
function arena(mode='normal'){
 const s=e.create(mode,rng);e.begin(s);
 for(const b of s.players.slice(1)){b.wait=100;b.goal=null;s.fuses[b.level*e.AREA+e.index(b.x,b.y)]=100}
 return s
}
const s=arena(),p=s.players[0],original=p.level*e.AREA+e.index(p.x,p.y);
assert.equal(s.board.length,432);assert.equal(Object.keys(s.fuses).length,8);
assert.equal(s.fuse_duration,1);assert.equal(s.fuses[original],1);
assert.equal(e.safeTile(s,{x:10.5,y:10.5}),true);
assert.equal(e.index(11.5,11.5),143);
s.destination={x:p.x+1,y:p.y};
for(let i=0;i<12;i++)e.step(s,.02);
const second=p.level*e.AREA+e.index(p.x,p.y);
assert.notEqual(second,original);assert.ok(s.fuses[original]<1);
assert.ok(s.fuses[second]>0);
s.destination=null;
for(let i=0;i<40;i++)e.step(s,.02);
assert.ok(s.holes.includes(original));assert.equal(s.fuses[original],undefined);
assert.equal(p.alive,true);
const j=arena(),q=j.players[0];
Object.assign(q,{x:.5,y:.5});e.arm(j,q);j.destination={x:2.5,y:.5};
e.step(j,.02,{x:0,y:0,jump:true});
for(let i=0;i<15;i++)e.step(j,.02);
assert.ok(q.height>0);assert.equal(j.fuses[2*e.AREA+1],undefined);
for(let i=0;i<25;i++)e.step(j,.02);
assert.equal(q.height,0);assert.ok(j.fuses[2*e.AREA+2]>0);assert.equal(j.fuses[2*e.AREA+1],undefined);
assert.equal(q.alive,true);
const g=arena(),v=g.players[0];Object.assign(v,{x:.5,y:.5});g.holes=[2*e.AREA];
e.step(g,.1);assert.ok(v.height<0);assert.equal(v.alive,true);
for(let i=0;i<35;i++)e.step(g,.02);
assert.equal(v.level,1);assert.equal(v.height,0);assert.equal(v.alive,true);assert.ok(g.fuses[e.AREA]>0);assert.equal(g.fuses[0],undefined);
const through=arena(),t=through.players[0];Object.assign(t,{x:.5,y:.5});through.holes=[2*e.AREA,e.AREA];
for(let i=0;i<50;i++)e.step(through,.02);
assert.equal(t.level,0);assert.equal(t.alive,true);assert.equal(t.height,0);assert.ok(through.fuses[0]>0);
const bottom=arena(),z=bottom.players[0];Object.assign(z,{x:.5,y:.5,level:0});bottom.holes=[0];
e.step(bottom,.1);assert.equal(z.alive,true);assert.ok(z.height<0);
for(let i=0;i<25;i++)e.step(bottom,.02);
assert.equal(z.alive,false);assert.ok(z.height<=-1.15);
const last=arena();for(const b of last.players.slice(1))b.alive=false;
e.step(last,.02);assert.equal(last.phase,'done');assert.equal(last.result,'winner');
const timeout=arena();timeout.elapsed=59.95;e.step(timeout,.1);
assert.equal(timeout.phase,'done');assert.equal(timeout.result,'survivor');
assert.equal(e.create('relaxed').fuse_duration,1.45);assert.equal(e.create('hard').fuse_duration,.65);
// All three floors occupy separate visible bands; rebasing local height must not teleport an avatar.
const views=[0,1,2].map(level=>e.projectStack(6,6,level*e.LEVEL_GAP,960,710));
assert.ok(views[2].y<views[1].y&&views[1].y<views[0].y);
for(let level=0;level<3;level++){
 const front=e.projectStack(12,12,level*e.LEVEL_GAP,960,710);
 const back=e.projectStack(0,0,level*e.LEVEL_GAP,960,710);
 assert.ok(front.y<710&&back.y>0&&back.x>0&&front.x<960);
 const q=e.projectStack(4.5,8.5,level*e.LEVEL_GAP,960,710);
 const p=e.inverseStack(q.x,q.y,level,960,710);
 assert.ok(Math.abs(p.x-4.5)<1e-8&&Math.abs(p.y-8.5)<1e-8);
}
const before={level:2,height:-e.LEVEL_GAP},after={level:1,height:0};
assert.equal(e.worldAltitude(before),e.worldAltitude(after));
assert.equal(e.projectStack(5,5,e.worldAltitude(before),960,710).y,e.projectStack(5,5,e.worldAltitude(after),960,710).y);
const descent=arena(),falling=descent.players[0];Object.assign(falling,{x:.5,y:.5});descent.holes=[2*e.AREA,e.AREA];
let previous=e.projectStack(falling.x,falling.y,e.worldAltitude(falling),960,710).y;
for(let i=0;i<50;i++){e.step(descent,.02);const next=e.projectStack(falling.x,falling.y,e.worldAltitude(falling),960,710).y;assert.ok(next>=previous-1e-8&&next-previous<24,'Descent must remain continuous');previous=next}
assert.equal(falling.level,0);assert.equal(falling.alive,true);
// A focused floor uses the same full-size projection at every level.
for(let level=0;level<3;level++){
 const base=level*e.LEVEL_GAP;
 const q=e.projectSingle(4.5,8.5,base,base,960,600);
 const ref=e.projectSingle(4.5,8.5,0,0,960,600);
 assert.equal(q.y,ref.y);assert.equal(q.x,ref.x);
 for(const offset of [0,.5,1.5]){
  const cam=base-offset;
  const point=e.projectSingle(4.5,8.5,base,cam,960,600);
  const inv=e.inverseSingle(point.x,point.y,level,cam,960,600);
  assert.ok(Math.abs(inv.x-4.5)<1e-8&&Math.abs(inv.y-8.5)<1e-8);
 }
}
const oldFall={level:2,height:-e.LEVEL_GAP},newLand={level:1,height:0};
assert.equal(e.cameraAltitude(oldFall),e.cameraAltitude(newLand));
const airborne={level:2,height:.6,vz:2};
assert.equal(e.cameraAltitude(airborne),2*e.LEVEL_GAP);
assert.equal(e.cameraAltitude({level:0,height:-.6}),0);
const onlineLand={level:1,height:0,vz:0,renderZ:e.LEVEL_GAP+.12};
assert.equal(e.cameraAltitude(onlineLand),onlineLand.renderZ);
const cat=fs.readFileSync(new URL('./static/multiverse.html',import.meta.url),'utf8');
assert.ok(cat.includes('href:"/static/floor-collapse.html"'));
assert.ok(cat.includes("m.id==='floor'?location.assign(m.href)"));
console.log('Floor Collapse: three floors, independent fuses, lower-floor landing, multi-floor falls, bottom-only void death, victory, timeout and launch checks passed.');
