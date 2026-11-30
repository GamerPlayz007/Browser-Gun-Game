import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('./static/color-panic.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
assert.equal(scripts.length,2);
for (const source of scripts) new vm.Script(source);
const sandbox=vm.createContext({});
vm.runInContext(scripts[0]+'\nglobalThis.engine=PANIC;',sandbox);
const e=sandbox.engine;
let seed=12345;
const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<100;i++){
 const board=e.makeBoard(rng);
 assert.equal(board.length,64);
 for(let c=0;c<6;c++) assert.ok(board.filter(v=>v===c).length>=10);
}
const s=e.create('normal',rng);e.begin(s);
assert.equal(s.round,1);assert.equal(s.players.length,8);assert.equal(s.duration,3);
const p=s.players[0],old=p.x;e.step(s,.1,{x:1,y:0});assert.ok(p.x>old);
s.board=Array(64).fill(0);s.board[1]=1;s.board[60]=2;s.board[61]=3;s.board[62]=4;s.target=1;
p.x=.5;p.y=.5;s.players[1].x=1.5;s.players[1].y=.5;s.players[1].path=[];
s.time=.01;e.step(s,.02);
assert.equal(s.phase,'choose');assert.equal(s.wave,2);assert.equal(p.alive,true);
assert.equal(s.players[1].alive,false);assert.deepEqual(Array.from(s.holes),[1]);assert.equal(s.score,0);
assert.notEqual(s.target,1);assert.ok(s.duration<3);
s.destination={x:2.5,y:.5};e.step(s,.02,{x:0,y:0,jump:true});
for(let i=0;i<32;i++)e.step(s,.02,{x:0,y:0});
assert.equal(p.alive,true);assert.ok(p.x>2);
for(const b of s.players.slice(1))b.alive=false;
for(const target of [2,3,4]){s.target=target;s.time=.01;e.step(s,.02)}
assert.equal(s.phase,'done');assert.equal(s.result,'winner');assert.equal(s.score,125);
assert.deepEqual(Array.from(s.holes),[1,60,61,62]);
const w=e.create('hard',rng);e.begin(w);w.holes=[1];
Object.assign(w.players[0],{x:.5,y:.5});w.destination={x:2.5,y:.5};
for(let i=0;i<20;i++)e.step(w,.02,{x:0,y:0});
assert.equal(w.players[0].alive,false,'Walking into a hole must eliminate');
for(const mode of ['relaxed','normal','hard']){
 const v=e.create(mode,rng);e.begin(v);
 for(let i=0;i<3;i++){
  const prior=v.target;const oldHoles=[...v.holes];
  for(const p of v.players){p.jump=.58;p.path=[]}
  v.time=.01;e.step(v,.02);
  assert.equal(v.phase,'choose');assert.notEqual(v.target,prior);
  assert.ok(oldHoles.every(h=>v.holes.includes(h)));
  assert.ok(v.board.some((c,i)=>c===v.target&&!v.holes.includes(i)));
 }
}
const catalogue=fs.readFileSync(new URL('./static/multiverse.html',import.meta.url),'utf8');
assert.ok(catalogue.includes('href:"/static/color-panic.html"'));
assert.ok(catalogue.includes("m.id==='color'?location.assign(m.href)"));
console.log('Color Panic: syntax, 100 balanced boards, movement, continuous drops, jumping, persistent gaps, scoring, winner, and launch contract passed.');
