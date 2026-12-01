// Campus Commons Phase 2 architecture data/regression tests.
// Deliberately tests invented facade geometry, not real-world building details.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SITE_PLAN_V1} from '../static/campus-site-data.js';
import {ARCH_BUILDINGS,PHASE2_LIMITS,planCampusArchitecture,validateCampusArchitecture} from '../static/campus-architecture-plan.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const page=readFileSync(resolve(root,'static/campus-site-plan.html'),'utf8');
const code=readFileSync(resolve(root,'static/campus-architecture-v2.js'),'utf8');
const layout=planCampusArchitecture(SITE_PLAN_V1);
const validation=validateCampusArchitecture(layout);
assert.ok(validation.valid,validation.errors.join('; '));
assert.equal(layout.isSchematic,true);
assert.equal(layout.combatEnabled,false);
assert.equal(layout.buildings.length,4);
assert.ok(layout.totalWindows>=100 && layout.totalWindows<=PHASE2_LIMITS.maxWindowCount);
assert.ok(layout.exposedEdges>=8 && layout.facadeEdges>=18);
assert.deepEqual(layout.buildings.map(b=>b.key),ARCH_BUILDINGS.map(b=>b.key));
for(const building of layout.buildings){
 assert.ok(building.windowCount>=(building.key==='connectingSchool'?4:10),'no facade detail: '+building.key);
 assert.deepEqual(building.polygon,SITE_PLAN_V1[building.key]);
 assert.equal(building.height,SITE_PLAN_V1.buildingHeightUnits[building.heightKey]);
 for(const edge of building.edges){
  assert.ok(Number.isFinite(edge.yaw) && edge.length>0);
  for(const w of edge.windows){
   assert.ok(Number.isFinite(w.x) && Number.isFinite(w.z));
   assert.ok(w.y+w.height*.5<building.height);
  }
 }
}
assert.match(page,/import \{buildCampusArchitecture\} from '\.\/campus-architecture-v2\.js'/);
assert.match(page,/buildCampusArchitecture\(scene,SITE_PLAN_V1,\{scale:1\.38,materialProfile:'Balanced',textureSize:256\}\)/);
assert.match(page,/data-view="facade"/);
assert.match(page,/id="arch"/);
assert.match(page,/architecture\.setDetailed\(detailedArchitecture\)/);
assert.match(code,/new T\.InstancedMesh/);
assert.match(code,/T\.TorusGeometry/);
assert.match(code,/setDetailed\(value\)/);
assert.match(code,/CAMPUS_ARCHITECTURE_PHASE_2/);
assert.match(code,/transparent:true/);
assert.match(page,/data-view="roofline"/);
assert.match(page,/ARCHITECTURAL DETAIL \/ 2B|MATERIALS & TEXTURES \/ 03|SPORTS COMPLEX \/ 04|RECREATION AREAS \/ 05|ROADS & TRANSPORT \/ 06/);
for(const feature of ['roof-cornice','roof-upstands','window-shadow','window-reveal','sun-shelf','vertical-sun-fins','link-lower-glazing','roof-screen-slats']){
 assert.ok(code.includes("'"+feature+"'"),"Missing Phase 2B feature: "+feature);
}
assert.match(code,/instancedBatches/);
assert.doesNotMatch(code,/weapons|targets|combat damage|shooting controls/i);
console.log('Campus Phase 2 PASS — '+layout.buildings.length+' building masses, '+layout.totalWindows+' windows, '+layout.facadeEdges+' facade edges; fictional non-combat architecture');
