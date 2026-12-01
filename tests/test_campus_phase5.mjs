// Campus Commons Phase 5 recreation regression checks.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SITE_PLAN_V1} from '../static/campus-site-data.js';
import {RECREATION_FEATURES,lerpPolygonQuad,planRecreationZones,validateRecreationPlan} from '../static/campus-recreation-plan.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const page=readFileSync(resolve(root,'static/campus-site-plan.html'),'utf8');
const code=readFileSync(resolve(root,'static/campus-recreation-v5.js'),'utf8');
const plan=planRecreationZones(SITE_PLAN_V1);
const validated=validateRecreationPlan(plan);
assert.equal(validated.valid,true,validated.errors.join('; '));
assert.equal(validated.zoneCount,2);
assert.equal(validated.featureCount,12);
assert.equal(plan.isSchematic,true);
assert.equal(plan.combatEnabled,false);
assert.deepEqual(plan.zones.map(v=>v.poly),[SITE_PLAN_V1.kids,SITE_PLAN_V1.coveredPlay]);
assert.equal(RECREATION_FEATURES.open.length,7);
assert.equal(RECREATION_FEATURES.covered.length,5);
for(const zone of plan.zones)for(const feature of zone.features){
 assert.ok(feature.u>0 && feature.u<1 && feature.v>0 && feature.v<1);
 assert.ok(feature.point.every(Number.isFinite));
}
assert.deepEqual(lerpPolygonQuad(SITE_PLAN_V1.kids,0,0),SITE_PLAN_V1.kids[0]);
assert.deepEqual(lerpPolygonQuad(SITE_PLAN_V1.kids,1,1),SITE_PLAN_V1.kids[2]);
assert.match(page,/import \{buildCampusRecreation\} from '\.\/campus-recreation-v5\.js'/);
assert.match(page,/buildCampusRecreation\(scene,SITE_PLAN_V1,\{scale:1\.38,initial:'Balanced'\}\)/);
assert.match(page,/recreation\.setQuality\(profile\)/);
assert.match(page,/data-view="play"/);
assert.match(page,/data-view="shade"/);
assert.doesNotMatch(page,/\/\/ Outdoor play space and smaller covered play feature\./);
for(const feature of ['Tension fabric canopy','Soft safety tile markers','swings(obj)','climber(obj,false)',
 'seesaw(obj)','bench(obj,true)','picnic(obj)','nook(obj,true)','planter(obj,true)',
 'new T.InstancedMesh','new T.CanvasTexture','setQuality(profile)','ground.needsUpdate=true']){
 assert.ok(code.includes(feature),'Missing Phase 5 feature: '+feature);
}
assert.doesNotMatch(code,/weapon|gun|combat damage|shooting controls/i);
console.log('Campus Phase 5 PASS — 2 recreation zones, 12 props, playground equipment, safety ground, fabric pavilion and graphics profiles');
