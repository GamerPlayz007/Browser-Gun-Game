/**
 * Campus Commons | Phase 4
 * Peaceful, fictional sports environment derived from normalized site-zone
 * footprints. Not a real-world measured school sports/site reconstruction.
 * Independently generated geometry and textures; no combat mechanics.
 */
import * as T from './vendor/three.module.js';
import {makeSportsPlan,validateSportsPlan} from './campus-sports-plan.js';

const color=(hex,roughness=.82,metalness=0)=>new T.MeshStandardMaterial({color:hex,roughness,metalness,side:T.DoubleSide});
const STYLES=Object.freeze(['Performance','Balanced','Detailed']);

function noise(x,y,s=19){
 let n=(Math.imul(x+17,374761393)^Math.imul(y+5,668265263)^Math.imul(s+31,2246822519))|0;
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967295;
}
function tex(size,painter){
 const c=document.createElement('canvas');c.width=size;c.height=size;
 const ctx=c.getContext('2d');const pixels=ctx.createImageData(size,size);
 painter(pixels.data,size);
 ctx.putImageData(pixels,0,0);
 const map=new T.CanvasTexture(c);
 map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.minFilter=T.LinearMipmapLinearFilter;
 map.anisotropy=4;map.generateMipmaps=true;
 return map;
}
function turfTexture(size=256){
 const t=tex(size,(d,n)=>{
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const p=4*(y*n+x);
   const stripe=(Math.floor(y/n*10)%2)*.91+.07;
   const v=(noise(x,y)-.5)*29+(noise(x>>2,y>>2,61)-.5)*18;
   d[p]=Math.round(69+v+stripe*9);
   d[p+1]=Math.round(132+v+stripe*15);
   d[p+2]=Math.round(77+v+stripe*8);d[p+3]=255;
  }
 });t.repeat.set(.012,.017);return t;
}
function turfNormal(size=256){
 const t=tex(size,(d,n)=>{
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=(y*n+x)*4;
   const v=noise(x,y,81)-.5;
   d[i]=128+Math.round(v*20);d[i+1]=128+Math.round(v*20);
   d[i+2]=252;d[i+3]=255;
  }
 });t.colorSpace=T.NoColorSpace;t.repeat.set(.012,.017);return t;
}
function waterTexture(size=256){
 const t=tex(size,(d,n)=>{
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const wave=Math.sin(x*.12+y*.073+Math.sin(y*.07)*3)*9+
              Math.sin(x*.042-y*.16)*10;
   const grain=(noise(x>>1,y>>1,8)-.5)*12;
   const val=wave+grain;const i=(y*n+x)*4;
   d[i]=Math.round(130+val*.55);d[i+1]=Math.round(206+val*.55);
   d[i+2]=Math.round(219+val*.65);d[i+3]=255;
  }
 });t.repeat.set(3.5,2.6);return t;
}
function flatPolygon(points,scale,y,material){
 const shape=new T.Shape();
 for(let i=0;i<points.length;i++){
  const x=(points[i][0]-50)*scale,z=(points[i][1]-50)*scale;
  if(i===0)shape.moveTo(x,-z);else shape.lineTo(x,-z);
 }
 shape.closePath();
 const mesh=new T.Mesh(new T.ShapeGeometry(shape),material);
 mesh.rotation.x=-Math.PI/2;mesh.position.y=y;mesh.receiveShadow=true;
 return mesh;
}
function extrudePolygon(points,scale,depth,material,y=0){
 const s=new T.Shape();
 points.forEach((p,i)=>{
  const x=(p[0]-50)*scale,z=(p[1]-50)*scale;
  if(!i)s.moveTo(x,-z);else s.lineTo(x,-z);
 });
 s.closePath();
 const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:1});
 geo.rotateX(-Math.PI/2);
 const out=new T.Mesh(geo,material);
 out.position.y=y;
 return out;
}
const w=(p,scale)=>new T.Vector3((p[0]-50)*scale,0,(p[1]-50)*scale);

function path(sceneGroup,points,scale,y,material,loop=false){
 const pts=points.map(p=>new T.Vector3((p[0]-50)*scale,y,(p[1]-50)*scale));
 const line=new (loop?T.LineLoop:T.Line)(new T.BufferGeometry().setFromPoints(pts),material);
 sceneGroup.add(line);
 return line;
}
function lineLocal(parent,arr,y,material,loop=false){
 const pts=arr.map(([x,z])=>new T.Vector3(x,y,z));
 const obj=new (loop?T.LineLoop:T.Line)(new T.BufferGeometry().setFromPoints(pts),material);
 parent.add(obj);return obj;
}
function ellipseLocal(parent,rX,rZ,y,material,ox=0,oz=0,segments=48){
 const pts=[];
 for(let i=0;i<segments;i++){let a=i*Math.PI*2/segments;pts.push([ox+Math.cos(a)*rX,oz+Math.sin(a)*rZ]);}
 return lineLocal(parent,pts,y,material,true);
}
function rod(group,a,b,r,material){
 const A=new T.Vector3(...a),B=new T.Vector3(...b),difference=B.clone().sub(A);
 const mesh=new T.Mesh(new T.CylinderGeometry(r,r,difference.length(),7),material);
 mesh.position.copy(A.add(B).multiplyScalar(.5));
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),difference.normalize());
 group.add(mesh);return mesh;
}
function unitBox(group,w,h,d,x,y,z,material){
 const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
 mesh.position.set(x,y,z);group.add(mesh);return mesh;
}
export function buildCampusSports(scene,site,{scale=1.38,initial='Balanced'}={}){
 const plan=makeSportsPlan(site,scale);
 const verification=validateSportsPlan(plan);
 if(!verification.valid)throw Error('Invalid Phase 4 geometry: '+verification.issues.join('; '));
 const parent=new T.Group();parent.name='CAMPUS_SPORTS_PHASE_4';
 const essential=new T.Group(),decor=new T.Group();
 essential.name='field court pool geometry';decor.name='sports small-scale detailing';
 parent.add(essential,decor);scene.add(parent);

 const grass=color('#629464'),run=color('#92785e'),whiteLine=new T.LineBasicMaterial({color:0xf7fbef,transparent:true,opacity:.93,depthTest:true});
 const laneLine=new T.LineBasicMaterial({color:0xf1edda,transparent:true,opacity:.82});
 const darkLine=new T.LineBasicMaterial({color:0xd5cdb4});
 const coping=color('#e0e7e3'),waterMat=new T.MeshPhysicalMaterial({color:0xd9f8fc,roughness:.17,metalness:.07,transparent:true,opacity:.96,clearcoat:.35,side:T.DoubleSide,depthWrite:false});
 const deck=color('#d6d2c6'),courtFloor=color('#bfad8b'),courtBand=color('#69918e'),canopy=color('#e9dfc6',.64),columns=color('#f2eee7'),steel=color('#7a8b88',.36,.63);
 const safety=color('#ab6b43'),buoyWhite=color('#f3f0d7'),buoyRed=color('#cc605c');
 const waterMap=waterTexture(256),grassMap=turfTexture(256),grassNormal=turfNormal(256);
 const groupTurf=new T.Group();groupTurf.name='Football pitch';essential.add(groupTurf);
 const groupTrack=new T.Group();groupTrack.name='Athletics track';essential.add(groupTrack);
 const groupCourt=new T.Group();groupCourt.name='Covered multi-sport court';essential.add(groupCourt);
 const groupPool=new T.Group();groupPool.name='Pool area';essential.add(groupPool);

 // Running oval: grass sits above the track surface, leaving a clear lane ring.
 groupTrack.add(extrudePolygon(plan.outerTrack,scale,.19,run,.07));
 groupTurf.add(extrudePolygon(plan.innerTrack,scale,.11,grass,.28));
 for(const lane of plan.laneOutlines)path(groupTrack,lane,scale,.276,laneLine,true);
 const start=[site.fieldTrack.center[0]-site.fieldTrack.outerRadius,
              site.fieldTrack.center[1]-site.fieldTrack.totalLength*.5+site.fieldTrack.outerRadius];
 const finishZ=site.fieldTrack.center[1]-site.fieldTrack.totalLength*.5+.25;
 const finishStart=[site.fieldTrack.center[0]-site.fieldTrack.outerRadius,finishZ],
       finishEnd=[site.fieldTrack.center[0]-site.fieldTrack.fieldRadius,finishZ];
 path(groupTrack,[finishStart,finishEnd],scale,.285,whiteLine);
 // Turn markers and short dashed track annotations are purely decorative.
 for(let i=0;i<8;i++){
  const u=(i+.5)/8;
  const s=site.fieldTrack.center[1]-site.fieldTrack.totalLength/2+site.fieldTrack.outerRadius+u*12;
  path(decor,[[site.fieldTrack.center[0]-14.7,s],[site.fieldTrack.center[0]-14.25,s]],scale,.295,laneLine);
 }
 // Field lines derived from the conceptual pitch dimensions.
 const cx=site.fieldTrack.center[0],cz=site.fieldTrack.center[1];
 const fx=cx-8.25,fX=cx+8.25,near=cz-16.9,far=cz+16.9;
 const fieldY=.401;
 path(groupTurf,[[fx,near],[fX,near],[fX,far],[fx,far]],scale,fieldY,whiteLine,true);
 path(groupTurf,[[fx,cz],[fX,cz]],scale,fieldY,whiteLine);
 const midRadius=3.35;
 const circle=[];
 for(let i=0;i<56;i++){const a=2*Math.PI*i/56;circle.push([cx+Math.cos(a)*midRadius,cz+Math.sin(a)*midRadius]);}
 path(groupTurf,circle,scale,fieldY,whiteLine,true);
 for(const z of [near,far]){
  const dir=z===near?1:-1;
  path(groupTurf,[[cx-4.25,z],[cx+4.25,z],[cx+4.25,z+5.2*dir],[cx-4.25,z+5.2*dir]],
       scale,fieldY,whiteLine,false);
  path(groupTurf,[[cx-1.9,z],[cx+1.9,z],[cx+1.9,z+1.9*dir],[cx-1.9,z+1.9*dir]],
       scale,fieldY,whiteLine,false);
 }
 function goal(zNorm,facing){
  const g=new T.Group();
  g.position.set((cx-50)*scale,fieldY,(zNorm-50)*scale);
  groupTurf.add(g);
  const W=4.35,H=2.45,D=1.2;
  rod(g,[-W/2,0,0],[-W/2,H,0],.078,steel);
  rod(g,[W/2,0,0],[W/2,H,0],.078,steel);
  rod(g,[-W/2,H,0],[W/2,H,0],.078,steel);
  rod(g,[-W/2,0,facing*D],[-W/2,H,0],.043,steel);
  rod(g,[W/2,0,facing*D],[W/2,H,0],.043,steel);
  const net=new T.LineBasicMaterial({color:0xcde4e1,transparent:true,opacity:.58});
  for(let i=0;i<=10;i++){
    const x=-W/2+i*W/10;
    lineLocal(g,[[x,0],[x,facing*D]],.07,net);
    rod(g,[x,.08,facing*D],[x,H,0],.009,steel);
  }
  for(let i=1;i<=5;i++){
    const y=i*H/6;
    rod(g,[-W/2,y,facing*D*(1-i/6)],[W/2,y,facing*D*(1-i/6)],.012,steel);
  }
 }
 goal(near,-1);goal(far,1);
 // Athletic field furniture, low cost and invented, without real school details.
 for(const xOffset of [-20.8,20.8]){
  const x=(cx-50)*scale+xOffset,z=(cz-50)*scale;
  const bench=new T.Group();bench.position.set(x,0.16,z);groupTrack.add(bench);
  unitBox(bench,3,.15,.68,0,.38,0,steel);
  for(const px of [-1.26,1.26])unitBox(bench,.1,.68,.1,px,.19,0,steel);
 }

 // Covered court — a new roofed pavilion following the exact *schematic*
 // court polygon, with fictional court lines, light steel supports and hoops.
 const court=plan.court, courtG=groupCourt;
 courtG.position.set((court.center[0]-50)*scale,0,(court.center[1]-50)*scale);
 courtG.rotation.y=court.yaw;
 const L=court.length-.5,W=court.width-.5;
 const floor=new T.Mesh(new T.BoxGeometry(L,.25,W),courtFloor);
 floor.position.y=.23;courtG.add(floor);
 const border=new T.Mesh(new T.BoxGeometry(L-.18,.028,W-.18),courtBand);
 border.position.y=.376;courtG.add(border);
 const inner=new T.Mesh(new T.BoxGeometry(L-.72,.026,W-.72),courtFloor);
 inner.position.y=.394;courtG.add(inner);
 const courtWhite=new T.LineBasicMaterial({color:0xf8f0d7});
 const inL=L-1.4,inW=W-1.4;
 lineLocal(courtG,[[-inL/2,-inW/2],[inL/2,-inW/2],[inL/2,inW/2],[-inL/2,inW/2]],.415,courtWhite,true);
 lineLocal(courtG,[[0,-inW/2],[0,inW/2]],.418,courtWhite);
 ellipseLocal(courtG,2.8,2.8,.422,courtWhite);
 for(const side of [-1,1]){
   const x=side*(inL/2);
   lineLocal(courtG,[[x-side*4,-inW*.23],[x,-inW*.23],[x,inW*.23],[x-side*4,inW*.23]],.423,courtWhite);
 }
 // Soft arch roof; discrete mesh avoids a solid flat ceiling over the court.
 const roofVertices=[],indices=[],stepsX=22,stepsZ=14;
 const roofLength=L+1.6,roofWidth=W+2;
 for(let i=0;i<=stepsX;i++)for(let j=0;j<=stepsZ;j++){
   const x=-roofLength/2+roofLength*i/stepsX;
   const z=-roofWidth/2+roofWidth*j/stepsZ;
   const rising=1-(2*z/roofWidth)**2;
   roofVertices.push(x,5.8+1.5*Math.max(0,rising),z);
 }
 for(let i=0;i<stepsX;i++)for(let j=0;j<stepsZ;j++){
   const a=i*(stepsZ+1)+j,b=a+stepsZ+1;
   indices.push(a,b,a+1,b,b+1,a+1);
 }
 const roofGeo=new T.BufferGeometry();
 roofGeo.setAttribute('position',new T.Float32BufferAttribute(roofVertices,3));
 roofGeo.setIndex(indices);roofGeo.computeVertexNormals();
 const roof=new T.Mesh(roofGeo,canopy);roof.name='Arched covered court roof';roof.material.side=T.DoubleSide;courtG.add(roof);
 for(const side of [-1,1]){
  for(const zside of [-1,1]){
   const x=side*(L/2+.55),z=zside*(W/2+.6);
   rod(courtG,[x,.35,z],[x,5.65,z],.14,columns);
   unitBox(courtG,.48,.25,.48,x,.38,z,steel);
  }
 }
 for(const zside of [-1,0,1]){
   const zz=zside*(W/2+1);
   const yy=5.8+1.5*Math.max(0,1-(2*zz/roofWidth)**2);
   rod(courtG,[-roofLength/2,yy,zz],[roofLength/2,yy,zz],.08,steel);
 }
 function hoop(side){
  const x=side*(L/2-1.2);
  rod(courtG,[x,.4,0],[x,3.1,0],.08,steel);
  unitBox(courtG,.1,1.03,1.72,x-side*.16,3.18,0,columns);
  const rim=new T.Mesh(new T.TorusGeometry(.45,.045,8,22),safety);
  rim.position.set(x-side*.72,2.95,0);rim.rotation.x=Math.PI/2;
  courtG.add(rim);
 }
 hoop(1);hoop(-1);

 // Conceptual pool basin with water plane, lane ropes and guard-free decking.
 const pool=plan.pool;
 groupPool.add(extrudePolygon(pool.polygon,scale,.44,deck,.04));
 groupPool.add(extrudePolygon(pool.water,scale,.09,color('#77bfce'),.38));
 const waterMesh=flatPolygon(pool.water,scale,.49,waterMat);
 waterMesh.name='Pool shimmering surface';groupPool.add(waterMesh);
 path(groupPool,pool.polygon,scale,.49,new T.LineBasicMaterial({color:0xf0ece3}),true);
 const A=pool.water[0],B=pool.water[1],C=pool.water[2],D=pool.water[3];
 const ropeMat=new T.LineBasicMaterial({color:0xf9f8ed});
 for(let lane=1;lane<pool.laneCount;lane++){
   const k=lane/pool.laneCount;
   const p=[A[0]+(D[0]-A[0])*k,A[1]+(D[1]-A[1])*k];
   const q=[B[0]+(C[0]-B[0])*k,B[1]+(C[1]-B[1])*k];
   path(groupPool,[p,q],scale,.548,ropeMat);
   const buoys=[];
   for(let j=0;j<11;j++){
     const f=(j+.5)/11;
     buoys.push([(p[0]+(q[0]-p[0])*f-50)*scale,.551,
                  (p[1]+(q[1]-p[1])*f-50)*scale]);
   }
   const parts=new T.InstancedMesh(new T.SphereGeometry(.09,6,4),lane%2?buoyWhite:buoyRed,buoys.length);
   const dummy=new T.Object3D();
   buoys.forEach((b,i)=>{dummy.position.set(...b);dummy.updateMatrix();parts.setMatrixAt(i,dummy.matrix)});
   parts.instanceMatrix.needsUpdate=true;
   parts.name='Pool lane rope floats';groupPool.add(parts);
 }
 // Stylised stainless ladder and visual lane starting blocks.
 const poolStart=w(A,scale);
 const ladder=new T.Group();ladder.position.set(poolStart.x-1,.49,poolStart.z+1);groupPool.add(ladder);
 for(const offset of [-.34,.34]){
  rod(ladder,[offset,0,-.4],[offset,.95,-.4],.045,steel);
  rod(ladder,[offset,.95,-.4],[offset,1.2,0],.045,steel);
 }
 for(const level of [.14,.40,.66])rod(ladder,[-.34,level,-.4],[.34,level,-.4],.032,steel);
 // Two minimalist shaded lounge benches beside the conceptual water zone.
 for(const [x,z] of [[23.1,15.7],[36.8,23.8]]){
  const p=w([x,z],scale);const g=new T.Group();g.position.set(p.x,.05,p.z);groupPool.add(g);
  unitBox(g,2.05,.13,.6,0,.37,0,columns);
  for(const xx of [-.8,.8])unitBox(g,.11,.66,.10,xx,.16,0,steel);
 }

 const metrics={
  stage:'4',zones:4,trackLaneLines:plan.laneOutlines.length,
  fieldLineSegments:8,poolLaneCount:pool.laneCount,
  roofSegments:stepsX*stepsZ*2,
  proceduralTextures:3,drawCallsMode:'shared-material groups'
 };
 let qualityMode='Performance';
 function setQuality(mode){
  if(!STYLES.includes(mode))throw Error('Invalid sports quality mode '+mode);
  qualityMode=mode;
  grass.map=mode==='Performance'?null:grassMap;
  grass.normalMap=mode==='Detailed'?grassNormal:null;
  grass.roughness=mode==='Detailed'?.93:.89;
  grass.needsUpdate=true;
  waterMat.map=mode==='Performance'?null:waterMap;
  waterMat.roughness=mode==='Detailed'?.13:.23;
  waterMat.needsUpdate=true;
  decor.visible=mode!=='Performance';
  return {profile:qualityMode,metrics};
 }
 setQuality(initial);
 let animationTime=0;
 function update(dt){
  if(qualityMode==='Performance')return;
  animationTime+=Math.min(Math.max(dt,0),.08);
  waterMap.offset.x=(animationTime*.009)%1;
  waterMap.offset.y=(animationTime*.003)%1;
 }
 const owned=[grass,run,waterMat,deck,courtFloor,courtBand,canopy,columns,steel,
              coping,whiteLine,laneLine,darkLine,safety,buoyWhite,buoyRed];
 return {
  root:parent,metrics,plan,setQuality,getQuality:()=>qualityMode,update,
  dispose(){
    parent.traverse(o=>o.geometry?.dispose?.());
    for(const m of owned)m.dispose();
    for(const t of [waterMap,grassMap,grassNormal])t.dispose();
    scene.remove(parent);
  }
 };
}
