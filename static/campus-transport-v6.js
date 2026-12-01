/**
 * Campus Commons Phase 6: procedural transport dressing for a fictional,
 * non-combat, schematic school-inspired environment.
 *
 * These placements are not actual school bus routes, traffic circulation,
 * access routes, parking measurements or operational arrangements.
 */
import * as T from './vendor/three.module.js';
import {makeTransportPlan,validateTransportPlan} from './campus-transport-plan.js';

const mat=(color,roughness=.84,metalness=0)=>new T.MeshStandardMaterial({
 color,roughness,metalness,side:T.DoubleSide
});
const P={
 asphalt:mat('#acb9bc',.98),paving:mat('#d1d4cd',.93),busPad:mat('#c9c8b6',.95),
 curb:mat('#e8e4d9'),curbShadow:mat('#7b8888'),
 white:mat('#f4f2e5'),yellow:mat('#e9bc56'),brick:mat('#c5a689'),
 busBody:mat('#e1ae43',.52,.14),busAlt:mat('#e6d4a2',.55),
 busAccent:mat('#6f9097',.55),windows:mat('#4d7681',.27,.27),
 glassReflect:mat('#80a1a3',.28,.24),rubber:mat('#293438',.95),
 wheelHub:mat('#b9c4c2',.53,.67),sill:mat('#52656b',.65),
 lamp:mat('#526b72',.48,.6),light:mat('#f8e8c4',.49),
 bin:mat('#6b8a7f'),shade:mat('#e6dcc3'),roof:mat('#c5d3d2'),
 carColors:['#d5e0dd','#aabfc9','#d3b6a7','#7f9fb4','#ddd8c3'].map(c=>mat(c,.49,.24))
};
function hash(x,y){
 let n=Math.imul(x+79,374761393)^Math.imul(y+23,668265263);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967295;
}
function asphaltTexture(){
 const c=document.createElement('canvas');c.width=c.height=256;
 const x=c.getContext('2d'),img=x.createImageData(256,256);
 for(let y=0;y<256;y++)for(let xx=0;xx<256;xx++){
   const i=(y*256+xx)*4;
   const grain=(hash(xx,y)-.5)*32;
   const fleck=hash(xx>>2,y>>2);
   const v=Math.min(240,Math.max(0,178+grain+(fleck>.988?28:0)));
   img.data[i]=v-4;img.data[i+1]=v+1;img.data[i+2]=v+2;img.data[i+3]=255;
 }
 x.putImageData(img,0,0);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.repeat.set(3.6,4.0);map.anisotropy=4;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;
 return map;
}
const world=(p,s)=>[(p[0]-50)*s,(p[1]-50)*s];
function surface(polygon,s,y,material){
 const sh=new T.Shape();
 polygon.forEach((p,i)=>{
  const [x,z]=world(p,s);
  if(!i)sh.moveTo(x,-z);else sh.lineTo(x,-z)
 });
 sh.closePath();const mesh=new T.Mesh(new T.ShapeGeometry(sh),material);
 mesh.rotation.x=-Math.PI/2;mesh.position.y=y;mesh.receiveShadow=true;return mesh;
}
function thinLine(points,s,y,color,parent,loop=false){
 const pts=points.map(p=>{const [x,z]=world(p,s);return new T.Vector3(x,y,z)});
 const geometry=new T.BufferGeometry().setFromPoints(pts);
 const m=new T.LineBasicMaterial({color,transparent:true,opacity:.87});
 const obj=new (loop?T.LineLoop:T.Line)(geometry,m);parent.add(obj);return obj;
}
function makeTransportGroup(){const g=new T.Group();g.name='CAMPUS_TRANSPORT_PHASE_6';return g}

export function buildCampusTransport(scene,site,{scale=1.38,initial='Balanced'}={}){
 const plan=makeTransportPlan(site,scale);
 const checked=validateTransportPlan(plan);
 if(!checked.valid)throw Error('Phase 6 transport plan invalid: '+checked.errors.join('; '));
 const root=makeTransportGroup(),base=new T.Group(),decor=new T.Group(),micro=new T.Group();
 root.add(base,decor,micro);scene.add(root);
 base.name='Roads and stationary vehicles';decor.name='Road markings and street furniture';micro.name='Subtle micro-details';
 const asphalt=asphaltTexture();
 const tile=new T.BoxGeometry(1,1,1);
 const pieces=new Map();
 const object=new T.Object3D();

 // This single instancing system keeps 30 stylised vehicles inexpensive to draw.
 function part(kind,m,x,y,z,w,h,d,yaw=0,to=base){
  if(!(w>0&&h>0&&d>0))return;
  const key=(to===micro?'micro-':to===decor?'decor-':'base-')+kind;
  if(!pieces.has(key))pieces.set(key,{mat:m,parent:to,instances:[]});
  pieces.get(key).instances.push({x,y,z,w,h,d,yaw});
 }
 function patchStreet(polygon,m,name){
  const obj=surface(polygon,scale,.17,m);obj.name=name;base.add(obj)
 }
 patchStreet(plan.roads.front.polygon,P.asphalt,'Schematic front road and parking');
 patchStreet(plan.roads.side.polygon,P.asphalt,'Schematic side parking');
 patchStreet(plan.roads.bus.polygon,P.busPad,'Schematic bus yard');
 // A neutral paving collar defines the edge of the main abstract road surfaces.
 for(const zone of Object.values(plan.roads)){
  thinLine(zone.polygon,scale,.19,0xd8dcd4,decor,true);
 }
 function segment(a,b,thick,y,m,kind,to=decor){
  const [ax,az]=world(a,scale),[bx,bz]=world(b,scale);
  const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
  part(kind,m,(ax+bx)/2,y,(az+bz)/2,thick,.055,length,
       Math.atan2(dx,dz),to);
 }
 for(const [area,paths] of Object.entries(plan.paintedLines)){
  for(const [a,b] of paths)segment(a,b,area==='bus'?.075:.095,.221,
    area==='bus'?P.yellow:P.white,'stall-guides');
 }
 // Generalised dividing bands and dash markers for a recognisable roadway.
 segment([9.5,87.6],[75,87.6],.085,.218,P.white,'front-road-edge');
 segment([87,35],[87,89],.085,.218,P.white,'side-road-edge');
 for(let i=0;i<15;i++){
  const x=12+i*4.1;
  segment([x,89],[x+1.4,89],.11,.22,P.yellow,'road-dashes',micro);
 }
 for(let i=0;i<12;i++){
  const z=34+i*4.1;
  segment([89.2,z],[89.2,z+1.5],.10,.22,P.yellow,'side-road-dashes',micro);
 }
 // Conceptual wide pedestrian crosswalk, placed as a decorative campus motif.
 for(let i=0;i<7;i++){
  const x=64.5+i*1.05;
  segment([x,88.1],[x,90.4],.65,.223,P.white,'zebra-crossing',decor);
 }
 // Parking stops along the conceptual front lot; not a real count or layout.
 for(let i=0;i<11;i++){
  const [x,z]=world([15.5+i*5.2,94.5],scale);
  part('parking-stops',P.yellow,x,.31,z,1.50,.20,.32,0,decor);
 }
 // Vertical bus bodies, glazing, wheels, headlights, fleet ribbon.
 const wheelGeometry=new T.CylinderGeometry(.34,.34,.16,10);
 wheelGeometry.rotateZ(Math.PI/2);
 const wheelBatch=[];
 for(const vehicle of [...plan.buses,...plan.cars]){
  const bus=vehicle.id.startsWith('bus-');
  const [x,z]=world(vehicle.point,scale),yaw=vehicle.yaw||0;
  const W=bus?2.42:1.72,L=bus?5.95:3.43;
  const bodyMat=bus?(vehicle.color===0?P.busBody:P.busAlt):P.carColors[vehicle.color];
  part('shell-'+(bus?'bus-'+vehicle.color:'car-'+vehicle.color),bodyMat,x,bus?1.13:.84,z,W,bus?1.53:.87,L,yaw);
  if(bus){
   part('bus-roof',P.roof,x,2.13,z,W-.10,.19,L-.34,yaw);
   part('bus-windshield',P.windows,x,1.68,z-L/2-.042,W-.38,.95,.085,yaw);
   part('bus-rear',P.windows,x,1.64,z+L/2+.04,W-.43,.92,.085,yaw);
   for(const side of [-1,1]){
    const dx=side*(W/2+.038);
    part('bus-side-glazing',P.windows,x+dx,1.66,z,W*.02,.82,L-1.05,yaw);
    part('bus-belt',P.busAccent,x+dx,1.15,z,.057,.13,L-.25,yaw,decor);
   }
   part('bus-front-grille',P.sill,x,.65,z-L/2-.10,W-.36,.37,.055,yaw,decor);
   for(const side of [-1,1])
    part('bus-front-lights',P.light,x+side*.83,.65,z-L/2-.14,.26,.16,.045,yaw,micro);
  }else{
   part('car-cabin',bodyMat,x,1.42,z,1.41,.51,1.85,yaw);
   part('car-glazing-front',P.windows,x,1.43,z-L*.26,1.20,.40,.086,yaw);
   part('car-glazing-rear',P.windows,x,1.43,z+L*.26,1.20,.40,.086,yaw);
   for(const side of [-1,1]){
    part('car-side-glass',P.windows,x+side*.74,1.44,z,.07,.35,1.10,yaw);
    part('car-doorline',P.sill,x+side*.87,.81,z,.035,.035,1.25,yaw,micro);
   }
   for(const side of [-1,1])part('car-lights',P.light,x+side*.56,.73,z-L/2-.06,.24,.13,.05,yaw,micro);
  }
  // Wheel mesh batches are shared and placed at approximate local corners.
  for(const side of [-1,1])for(const end of [-1,1]){
   const localX=side*(bus?W*.48:W*.48),localZ=end*(bus?L*.30:L*.31);
   const wx=x+localX*Math.cos(yaw)+localZ*Math.sin(yaw);
   const wz=z-localX*Math.sin(yaw)+localZ*Math.cos(yaw);
   wheelBatch.push({x:wx,y:.36,z:wz,yaw});
  }
 }
 const wheels=new T.InstancedMesh(wheelGeometry,P.rubber,wheelBatch.length);
 wheels.name='All bus and car rubber wheels';
 wheelBatch.forEach((v,i)=>{
  object.position.set(v.x,v.y,v.z);object.rotation.set(0,v.yaw,0);object.scale.set(1,1,1);
  object.updateMatrix();wheels.setMatrixAt(i,object.matrix);
 });
 wheels.instanceMatrix.needsUpdate=true;wheels.frustumCulled=false;base.add(wheels);
 // A simple lightweight wheel hub in Detailed quality.
 const hubGeometry=new T.CylinderGeometry(.20,.20,.17,9);
 hubGeometry.rotateZ(Math.PI/2);
 const hubs=new T.InstancedMesh(hubGeometry,P.wheelHub,wheelBatch.length);
 hubs.name='Wheel hub highlights';
 wheelBatch.forEach((v,i)=>{
  object.position.set(v.x,v.y,v.z);object.rotation.set(0,v.yaw,0);object.scale.set(1,1,1);
  object.updateMatrix();hubs.setMatrixAt(i,object.matrix);
 });
 hubs.instanceMatrix.needsUpdate=true;hubs.frustumCulled=false;micro.add(hubs);
 // No operational route/gate detail; these are generic ambient fixtures.
 for(const [px,pz] of plan.streetFixtures){
  const [x,z]=world([px,pz],scale);
  part('lamp-pole',P.lamp,x,2.8,z,.15,5.55,.15,0,decor);
  part('lamp-head',P.sill,x,5.64,z,.82,.19,.34,0,decor);
  part('lamp-diffuser',P.light,x,5.48,z,.67,.075,.28,0,micro);
  part('lamp-foot',P.curb,x,.30,z,.46,.22,.46,0,decor);
 }
 // Soft garden curb and two low planters, not a real circulation system.
 for(const [x0,z0] of [[32,89.2],[69,88.4],[87.0,71]]){
  const [x,z]=world([x0,z0],scale);
  part('planter',P.brick,x,.36,z,2.2,.59,.85,0,decor);
  part('planter-soil',P.busPad,x,.68,z,2.07,.07,.75,0,decor);
  part('planter-green',P.shade,x,1.16,z,1.62,.76,.55,0,micro);
 }
 // Stationary street furniture, deliberately unbranded.
 for(const [px,pz] of [[20,86],[83,53],[62,88]]){
  const [x,z]=world([px,pz],scale);
  part('litter-bin',P.bin,x,.54,z,.52,.94,.55,0,decor);
  part('bin-cap',P.sill,x,1.04,z,.64,.13,.65,0,micro);
 }
 // Create one InstancedMesh per part family; repeated geometry is shared.
 const drawStats={batches:0,instances:0,wheels:wheelBatch.length};
 for(const [key,partData] of pieces){
  const mesh=new T.InstancedMesh(tile,partData.mat,partData.instances.length);
  mesh.frustumCulled=false;mesh.name='TRANSPORT_'+key;
  partData.instances.forEach((p,i)=>{
   object.position.set(p.x,p.y,p.z);object.rotation.set(0,p.yaw,0);
   object.scale.set(p.w,p.h,p.d);object.updateMatrix();mesh.setMatrixAt(i,object.matrix);
  });
  mesh.instanceMatrix.needsUpdate=true;partData.parent.add(mesh);
  drawStats.batches++;drawStats.instances+=partData.instances.length;
 }
 let profile='Performance';
 function setQuality(next){
  if(!['Performance','Balanced','Detailed'].includes(next))
   throw Error('Unsupported transport graphics profile '+next);
  profile=next;
  P.asphalt.map=next==='Performance'?null:asphalt;
  P.asphalt.needsUpdate=true;
  decor.visible=next!=='Performance';
  micro.visible=next==='Detailed';
  return {profile,vehicleCount:plan.buses.length+plan.cars.length};
 }
 setQuality(initial);
 function canWalk(x,z){
  // Broad fictional vehicle collision volumes for walk mode; no traffic paths.
  for(const car of [...plan.buses,...plan.cars]){
   const [px,pz]=world(car.point,scale);
   const width=(car.width+.68)/2,length=(car.length+.58)/2;
   if(Math.abs(x-px)<width&&Math.abs(z-pz)<length)return false;
  }
  return true;
 }
 const metrics={stage:'6',busCount:plan.buses.length,carCount:plan.cars.length,
   roadZones:Object.keys(plan.roads).length,markings:drawStats.instances,
   instancedBatches:drawStats.batches,drawnWheels:drawStats.wheels,
   qualityLevels:3,schematic:true};
 return {
  root,base,decor,micro,plan,metrics,setQuality,getQuality:()=>profile,canWalk,
  dispose(){
   const geometries=new Set();
   root.traverse(o=>{if(o.geometry)geometries.add(o.geometry)});
   geometries.forEach(g=>g.dispose());
   asphalt.dispose();P.asphalt.map=null;
   scene.remove(root);
  }
 };
}