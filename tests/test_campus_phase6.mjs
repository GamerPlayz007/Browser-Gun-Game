// Phase 6 conceptual transport — no real access or operational route mapping.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SITE_PLAN_V1} from '../static/campus-site-data.js';
import {makeTransportPlan,validateTransportPlan,pointInZone,TRANSPORT_PROFILE_NAMES} from '../static/campus-transport-plan.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const page=readFileSync(resolve(root,'static/campus-site-plan.html'),'utf8');
const code=readFileSync(resolve(root,'static/campus-transport-v6.js'),'utf8');
const plan=makeTransportPlan(SITE_PLAN_V1),status=validateTransportPlan(plan);
assert.ok(status.valid,status.errors.join('; '));
assert.equal(plan.isSchematic,true);assert.equal(plan.combatEnabled,false);
assert.equal(plan.summary.roadAreas,3);
assert.equal(status.buses,10);assert.equal(status.cars,20);
assert.equal(status.paintedLines,28);
assert.deepEqual(plan.roads.bus.polygon,SITE_PLAN_V1.bus);
assert.deepEqual(plan.roads.front.polygon,SITE_PLAN_V1.frontParking);
assert.deepEqual(plan.roads.side.polygon,SITE_PLAN_V1.sideParking);
assert.deepEqual(TRANSPORT_PROFILE_NAMES,['Performance','Balanced','Detailed']);
assert.equal(new Set([...plan.cars,...plan.buses].map(v=>v.id)).size,30);
for(const item of [...plan.buses,...plan.cars]){
 const poly=item.id.startsWith('bus-')?plan.roads.bus.polygon:item.area==='front'?plan.roads.front.polygon:plan.roads.side.polygon;
 assert.ok(pointInZone(item.point,poly),'Vehicle outside schematic zone '+item.id);
}
assert.match(page,/import \{buildCampusTransport\} from '\.\/campus-transport-v6\.js'/);
assert.match(page,/buildCampusTransport\(scene,SITE_PLAN_V1,\{scale:1\.38,initial:'Balanced'\}\)/);
assert.match(page,/transport\.setQuality\(profile\)/);
assert.match(page,/transport\.canWalk\(x,z\)/);
for(const view of ['bus','parking','sideparking'])
 assert.ok(page.includes('data-view="'+view+'"'),'Missing camera: '+view);
for(const feature of ['CAMPUS_TRANSPORT_PHASE_6','new T.InstancedMesh',
 'All bus and car rubber wheels','Wheel hub highlights','Schematic bus yard',
 'zebra-crossing','parking-stops','road-dashes','asphaltTexture',
 'setQuality(next)','canWalk(x,z)'])
 assert.ok(code.includes(feature),'Missing transport feature: '+feature);
assert.doesNotMatch(code,/weapon|gun|combat damage|shooting controls/i);
console.log('Campus Phase 6 PASS — 3 conceptual road zones, 10 buses, 20 cars, 28 markings, quality and walking collision');
