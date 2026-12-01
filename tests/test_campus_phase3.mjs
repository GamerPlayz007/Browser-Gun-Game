// Campus Commons Phase 3 — deterministic procedural texture & integration tests.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const mat=readFileSync(resolve(root,'static/campus-materials-v3.js'),'utf8');
const arch=readFileSync(resolve(root,'static/campus-architecture-v2.js'),'utf8');
const page=readFileSync(resolve(root,'static/campus-site-plan.html'),'utf8');
// The pixel generator is pure: evaluate without WebGL or a browser.
const safe=mat.replace(/^import .*\n/gm,'').replace(/export /g,'');
const pure=new Function(safe+';return {createSurfacePixels,normalPixels,MATERIAL_PROFILES,MATERIAL_FAMILIES};')();
assert.deepEqual(pure.MATERIAL_PROFILES,['Performance','Balanced','Detailed']);
assert.equal(pure.MATERIAL_FAMILIES.length,6);
for(const family of pure.MATERIAL_FAMILIES){
 const one=pure.createSurfacePixels(family,64);
 const two=pure.createSurfacePixels(family,64);
 assert.equal(one.albedo.length,64*64*4,family+' albedo');
 assert.equal(one.rough.length,64*64*4,family+' roughness');
 assert.equal(one.height.length,64*64,family+' displacement');
 assert.deepEqual(one.albedo,two.albedo,family+' must be deterministic');
 assert.deepEqual(one.rough,two.rough,family+' roughness deterministic');
 const n=pure.normalPixels(one.height,64);
 assert.equal(n.length,64*64*4,family+' normal size');
 for(let i=0;i<64*64;i++){
   assert.equal(one.albedo[i*4+3],255,family+' alpha');
   assert.equal(n[i*4+3],255,family+' normal alpha');
   assert.ok(n[i*4+2]>=127,family+' positive tangent normal');
 }
}
const brick=pure.createSurfacePixels('brick',64);
const seam=4*(1*64+1),brickFace=4*(4*64+4);
assert.notDeepEqual([...brick.albedo.slice(seam,seam+3)],[...brick.albedo.slice(brickFace,brickFace+3)],'brick should have visible brick/mortar variation');
assert.match(mat,/new T\.CanvasTexture/);
assert.match(mat,/T\.LinearMipmapLinearFilter/);
assert.match(mat,/normalMap:makeTexture/);
assert.match(mat,/roughnessMap:makeTexture/);
assert.match(mat,/apply\('Performance'\)/);
assert.match(mat,/getTextureCount/);
assert.match(arch,/attachCampusMaterials\(STYLE/);
assert.match(arch,/setMaterialProfile\(profile\)/);
assert.match(page,/id="materials"/);
assert.match(page,/architecture\.setMaterialProfile\(profile\)/);
assert.match(page,/textureSize:256/);
assert.match(page,/attachCampusSiteMaterials\(M,\{initial:'Balanced',size:256\}\)/);
assert.match(page,/siteMaterials\.setProfile\(profile\)/);
assert.match(mat,/export function attachCampusSiteMaterials/);
assert.doesNotMatch(mat,/fetch\(|http:|https:|localStorage|navigator\.gpu/i);
console.log('Campus Phase 3 PASS — six deterministic material families, normals + roughness maps, three quality profiles, integrated controls');
