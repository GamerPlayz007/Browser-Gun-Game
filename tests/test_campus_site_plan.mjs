// Campus Commons Phase 1: normalized schematic zone contract.
import assert from "node:assert/strict";
import { SITE_PLAN_V1, validateCampusPlan } from "../static/campus-site-data.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const page=readFileSync(resolve(root,"static/campus-site-plan.html"),"utf8");
const sportsPlan=readFileSync(resolve(root,"static/campus-sports-plan.js"),"utf8");
const result=validateCampusPlan();
assert.equal(result.valid,true,result.errors.join("; "));
assert.equal(result.polygonCount,13);
assert.equal(SITE_PLAN_V1.metricScaleVerified,false);
assert.equal(SITE_PLAN_V1.north,"-z");
assert.deepEqual(Object.keys(SITE_PLAN_V1.areas).sort(),
 ["buildings","bus","court","field","kids","parking","pool"]);
for(const [id,zone] of Object.entries(SITE_PLAN_V1.areas)){
 assert.ok(Array.isArray(zone.focus)&&zone.focus.length===2,id+" lacks camera focus");
 assert.ok(zone.focus.every(n=>Number.isFinite(n)&&n>=0&&n<=100),id+" invalid camera focus");
 assert.ok(page.includes('data-zone="'+id+'"'),"UI missing focus action for "+id);
}
for(const key of ["pool","court","southSchool","eastSchool","connectingSchool","mainSchool"]){
 assert.ok(page.includes("SITE_PLAN_V1."+key),key+" not integrated into renderer");
}
assert.match(sportsPlan,/site\.poolWater/);
assert.match(page,/buildCampusSports\(scene,SITE_PLAN_V1/);
const rec=readFileSync(resolve(root,"static/campus-recreation-v5.js"),"utf8");
assert.match(page,/buildCampusRecreation\(scene,SITE_PLAN_V1/);
assert.match(rec,/buildCampusRecreation/);
const transportPlan=readFileSync(resolve(root,"static/campus-transport-plan.js"),"utf8");
assert.match(transportPlan,/site\.bus/);
assert.match(page,/buildCampusTransport\(scene,SITE_PLAN_V1/);
for(const view of ["overview","top","walk","field","buildings"])
 assert.ok(page.includes('data-view="'+view+'"'),view+" preset missing");
assert.match(page,/Grid: Off/);
assert.match(page,/resolveWalk/);
assert.match(page,/non-combat/);
assert.match(page,/from '\.\/campus-site-data\.js'/);
assert.ok(!page.includes("from './campus-v03-exterior.js'"),"site-plan must remain separately deployable");
console.log("Campus Phase 1 PASS · 13 valid footprints · 7 zones · 5 camera presets · conceptual, non-combat");
