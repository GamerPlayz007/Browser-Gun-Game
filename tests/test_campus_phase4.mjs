// Campus Commons Phase 4: sports geometry and integration regression tests.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SITE_PLAN_V1} from '../static/campus-site-data.js';
import {sportsStadiumOutline,makeSportsPlan,validateSportsPlan} from '../static/campus-sports-plan.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const page=readFileSync(resolve(root,'static/campus-site-plan.html'),'utf8');
const code=readFileSync(resolve(root,'static/campus-sports-v4.js'),'utf8');
const plan=makeSportsPlan(SITE_PLAN_V1);
const check=validateSportsPlan(plan);
assert.ok(check.valid,check.issues.join('; '));
assert.equal(plan.isSurveyed,false);
assert.equal(plan.combatEnabled,false);
assert.equal(plan.track.center[0],SITE_PLAN_V1.fieldTrack.center[0]);
assert.deepEqual(plan.pool.polygon,SITE_PLAN_V1.pool);
assert.deepEqual(plan.pool.water,SITE_PLAN_V1.poolWater);
assert.deepEqual(plan.court.polygon,SITE_PLAN_V1.court);
assert.equal(plan.laneOutlines.length,4);
assert.equal(check.poolLanes,4);
assert.equal(check.trackSegments,89);
for(const poly of [plan.outerTrack,plan.innerTrack,...plan.laneOutlines]){
 assert.equal(poly.length,90);
 for(const point of poly)assert.ok(point.every(Number.isFinite));
}
const outer=plan.outerTrack;
assert.ok(outer.some(p=>p[0]<40));
assert.ok(outer.some(p=>p[0]>64));
assert.equal(sportsStadiumOutline([50,50],10,30,10).length,22);
assert.match(page,/import \{buildCampusSports\} from '\.\/campus-sports-v4\.js'/);
assert.match(page,/buildCampusSports\(scene,SITE_PLAN_V1,\{scale:1\.38,initial:'Balanced'\}\)/);
assert.match(page,/data-view="court"/);
assert.match(page,/data-view="pool"/);
assert.match(page,/sports\.update\(dt\)/);
assert.match(page,/sports\.setQuality\(profile\)/);
for(const feature of [
 "Football pitch","Athletics track","Covered multi-sport court","Pool area",
 "Arched covered court roof","Pool shimmering surface","Pool lane rope floats",
 "new T.InstancedMesh","new T.CanvasTexture","T.MeshPhysicalMaterial",
 "goal(near,-1)","hoop(1);hoop(-1)","setQuality(initial)"
]){
 assert.ok(code.includes(feature),'Missing sports feature: '+feature);
}
assert.match(code,/setQuality\(mode\)/);
assert.match(code,/qualityMode==='Performance'/);
assert.doesNotMatch(code,/gun|weapon|combat damage|shooting controls/i);
console.log('Campus Phase 4 PASS — 4 conceptual zones, football field, 4 running lane guides, curved roof, 4 swimming lanes');
