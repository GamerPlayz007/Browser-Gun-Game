/**
 * Campus Commons — Phase 5 playground and covered recreation.
 * A completely fictional, peaceful campus social environment, based only on
 * abstract user-drawn outdoor zones. No actual school's recreation layout.
 */
import * as T from './vendor/three.module.js';
import {planRecreationZones,validateRecreationPlan} from './campus-recreation-plan.js';

const MAT=(color,roughness=.82,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
const PALETTE={
  rubber:MAT('#83a3a0'),turf:MAT('#a6c59d'),cream:MAT('#f3e5c8'),
  canopy:MAT('#dfb96f'),canopy2:MAT('#d9dfca'),steel:MAT('#708a8b',.42,.65),
  wood:MAT('#ac8262'),woodDark:MAT('#805e44'),teal:MAT('#4b9ba1'),
  coral:MAT('#d98b67'),gold:MAT('#e1b658'),blue:MAT('#538ba6'),
  white:MAT('#f0f4e7'),green:MAT('#69966e'),greenLight:MAT('#91b581'),
  earth:MAT('#a18d73'),gravel:MAT('#d5d1c2'),shade:MAT('#d6c5a3'),
  black:MAT('#424e51')
};
function makeTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d');
 const im=ctx.createImageData(128,128);
 const hash=(x,y)=>{
   let n=Math.imul(x+3,16807)^Math.imul(y+91,48271);
   n=Math.imul(n^(n>>>11),2246822519);
   return ((n^(n>>>15))>>>0)/4294967295;
 };
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   const i=(y*128+x)*4;
   const g=(hash(x,y)-.5)*20;
   const checker=(Math.floor(x/32)+Math.floor(y/32))%2;
   const seam=(x%32<2)||(y%32<2);
   im.data[i]=seam?102:129+checker*8+g;
   im.data[i+1]=seam?119:160+checker*5+g;
   im.data[i+2]=seam?120:156+checker*5+g;
   im.data[i+3]=255;
 }
 ctx.putImageData(im,0,0);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,2);
 t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;
 return t;
}
function box(parent,w,h,d,m,x=0,y=0,z=0){
 const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;
}
function cylinder(parent,rTop,rBottom,h,mat,x,y,z,n=8){
 const o=new T.Mesh(new T.CylinderGeometry(rTop,rBottom,h,n),mat);
 o.position.set(x,y,z);parent.add(o);return o;
}
function ball(parent,r,m,x,y,z){
 const o=new T.Mesh(new T.IcosahedronGeometry(r,1),m);o.position.set(x,y,z);parent.add(o);return o;
}
function rod(parent,a,b,r,mat,n=8){
 const A=new T.Vector3(...a),B=new T.Vector3(...b);
 const diff=B.clone().sub(A);
 const o=new T.Mesh(new T.CylinderGeometry(r,r,diff.length(),n),mat);
 o.position.copy(A.clone().add(B).multiplyScalar(.5));
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),diff.normalize());
 parent.add(o);return o;
}
function ramp(parent,a,b,width,mat){
 const A=new T.Vector3(...a),B=new T.Vector3(...b);
 const d=B.clone().sub(A),o=new T.Mesh(new T.BoxGeometry(width,.10,d.length()),mat);
 o.position.copy(A.clone().add(B).multiplyScalar(.5));
 o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());
 parent.add(o);return o;
}
function polygon(parent,points,scale,y,mat){
 const shape=new T.Shape();
 for(let i=0;i<points.length;i++){
   const x=(points[i][0]-50)*scale,z=(points[i][1]-50)*scale;
   if(i===0)shape.moveTo(x,-z);else shape.lineTo(x,-z);
 }
 shape.closePath();
 const geo=new T.ShapeGeometry(shape);
 const mesh=new T.Mesh(geo,mat);mesh.rotation.x=-Math.PI/2;mesh.position.y=y;
 mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function world(point,s){return {x:(point[0]-50)*s,z:(point[1]-50)*s}}
function point(poly,u,v){const [a,b,c,d]=poly;return [
 a[0]*(1-u)*(1-v)+b[0]*u*(1-v)+c[0]*u*v+d[0]*(1-u)*v,
 a[1]*(1-u)*(1-v)+b[1]*u*(1-v)+c[1]*u*v+d[1]*(1-u)*v
]}
function bench(group,decor){
 box(group,2.30,.20,.60,PALETTE.wood,0,.55,0);
 box(group,2.30,.75,.16,PALETTE.wood,0,1.05,-.29);
 for(const x of [-.9,.9]){
   box(group,.12,.60,.12,PALETTE.steel,x,.3,0);
   box(group,.11,.56,.12,PALETTE.steel,x,.79,-.28);
 }
 if(decor)for(let j=-2;j<=2;j++)box(group,.028,.02,.56,PALETTE.woodDark,j*.37,.67,0);
}
function planter(group,decor){
 box(group,1.08,.73,1.08,PALETTE.earth,0,.40,0);
 box(group,.95,.05,.95,PALETTE.woodDark,0,.795,0);
 cylinder(group,.075,.10,1.1,PALETTE.woodDark,0,1.36,0);
 ball(group,.55,PALETTE.green,-.18,1.98,0);
 ball(group,.46,PALETTE.greenLight,.24,2.15,.12);
 if(decor){
   ball(group,.34,PALETTE.green,.30,1.80,-.30);
   ball(group,.24,PALETTE.greenLight,-.52,1.75,.21);
 }
}
function swings(group){
 const w=3.25,railY=3.45;
 for(const x of [-w/2,w/2]){
   rod(group,[x-.40,.12,-1],[x,railY,0],.105,PALETTE.steel);
   rod(group,[x+.40,.12,1],[x,railY,0],.105,PALETTE.steel);
 }
 rod(group,[-w/2,railY,0],[w/2,railY,0],.12,PALETTE.blue);
 for(const x of [-.83,.83]){
   const seatY=.85;
   for(const off of [-.43,.43])rod(group,[x+off,railY-.08,0],[x+off,seatY+.05,.2],.027,PALETTE.steel);
   box(group,1.02,.16,.48,PALETTE.coral,x,seatY,.20);
   for(const off of [-.43,.43])box(group,.08,.09,.5,PALETTE.black,x+off,seatY,.20);
 }
}
function climber(group,details){
 for(const x of [-1.34,1.34])for(const z of [-1.13,1.13])
   rod(group,[x,.2,z],[x,3.54,z],.12,PALETTE.steel);
 box(group,3.12,.19,2.52,PALETTE.wood,0,1.96,0);
 // Broad shallow canopy and colourful identifying panels.
 box(group,3.45,.16,2.82,PALETTE.gold,0,3.63,0);
 for(const x of [-1.36,1.36])box(group,.14,1.05,2.52,PALETTE.teal,x,2.65,0);
 box(group,2.85,.62,.12,PALETTE.coral,0,2.48,-1.11);
 // Open climbing frame, ladder at front, low slide with side edging.
 for(let i=0;i<6;i++){
   const y=.46+i*.29;
   rod(group,[-1.10,y,-2.03],[.04,y,-2.03],.045,PALETTE.wood);
 }
 rod(group,[-1.15,.18,-2.03],[-1.15,2.01,-2.03],.06,PALETTE.steel);
 rod(group,[.08,.18,-2.03],[.08,2.01,-2.03],.06,PALETTE.steel);
 ramp(group,[1.2,1.88,1.16],[2.90,.30,3.70],1.12,PALETTE.gold);
 rod(group,[.63,1.9,1.15],[2.32,.32,3.70],.065,PALETTE.coral);
 rod(group,[1.76,1.9,1.15],[3.45,.32,3.70],.065,PALETTE.coral);
 if(details){
   // Small colored activity panels on the fictional frame.
   for(let i=0;i<5;i++){
     const m=[PALETTE.coral,PALETTE.teal,PALETTE.blue][i%3];
     box(group,.30,.32,.07,m,-.92+i*.45,2.44,-1.20);
   }
 }
}
function seesaw(group){
 cylinder(group,.18,.36,.85,PALETTE.steel,0,.54,0);
 const beam=box(group,4.0,.19,.33,PALETTE.coral,0,1.1,0);
 beam.rotation.z=.11;
 for(const side of [-1,1]){
   box(group,.57,.19,.45,PALETTE.wood,side*1.7,1.1+side*.18,0);
   rod(group,[side*1.36,1.2+side*.18,-.22],[side*1.36,1.68+side*.18,-.22],.05,PALETTE.steel);
 }
}
function picnic(group){
 box(group,2.9,.18,1.18,PALETTE.wood,0,.88,0);
 for(const x of [-.95,.95])box(group,.14,.83,.14,PALETTE.steel,x,.45,0);
 for(const side of [-1,1]){
   box(group,2.8,.18,.48,PALETTE.wood,0,.48,side*.88);
   for(const x of [-.97,.97])box(group,.13,.44,.12,PALETTE.steel,x,.24,side*.88);
 }
}
function nook(group,detail){
 box(group,3.2,.20,1.25,PALETTE.wood,0,.56,0);
 box(group,3.2,.68,.15,PALETTE.wood,0,1.01,-.56);
 for(const x of [-1.15,1.15])box(group,.15,.56,.12,PALETTE.steel,x,.29,0);
 if(detail){
  for(let i=0;i<3;i++){
    box(group,.43,.16,.43,[PALETTE.teal,PALETTE.coral,PALETTE.gold][i],-1.0+i,.74,-.35);
  }
 }
}
function createCanopy(parent,zonePoly,scale,details){
 const corners=zonePoly.map(p=>world(p,scale));
 const frame=new T.Group();frame.name='Covered shade pavilion';parent.add(frame);
 const heights=[4.2,4.5,3.9,4.1];
 for(let i=0;i<4;i++){
   const c=corners[i],h=heights[i];
   rod(frame,[c.x,.20,c.z],[c.x,h,c.z],.12,PALETTE.steel);
   box(frame,.44,.17,.44,PALETTE.earth,c.x,.22,c.z);
 }
 const mid=corners.reduce((a,v)=>({x:a.x+v.x/4,z:a.z+v.z/4}),{x:0,z:0});
 // Panel sails: triangulated between the four posts and raised center.
 const vertices=[];
 for(let i=0;i<4;i++){
   const j=(i+1)%4,a=corners[i],b=corners[j];
   const high=5.0,base=vertices.length/3;
   vertices.push(a.x,heights[i],a.z,b.x,heights[j],b.z,mid.x,high,mid.z);
 }
 const index=[];for(let i=0;i<4;i++){const j=i*3;index.push(j,j+1,j+2)}
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setIndex(index);g.computeVertexNormals();
 const roof=new T.Mesh(g,PALETTE.canopy);roof.name='Tension fabric canopy';frame.add(roof);
 for(let i=0;i<4;i++){
   const j=(i+1)%4,a=corners[i],b=corners[j];
   rod(frame,[a.x,heights[i],a.z],[b.x,heights[j],b.z],.055,PALETTE.steel);
   if(details)rod(frame,[a.x,heights[i],a.z],[mid.x,5,mid.z],.035,PALETTE.woodDark);
 }
 return frame;
}
export function buildCampusRecreation(scene,site,{scale=1.38,initial='Balanced'}={}){
 const plan=planRecreationZones(site,scale),validation=validateRecreationPlan(plan);
 if(!validation.valid)throw Error('Invalid recreation scene: '+validation.errors.join('; '));
 const root=new T.Group();root.name='CAMPUS_RECREATION_PHASE_5';
 const essential=new T.Group(),decor=new T.Group(),micro=new T.Group();
 essential.name='Major playground equipment';decor.name='Recreation furniture and planting';micro.name='Small decorations';
 root.add(essential,decor,micro);scene.add(root);
 const rubberTexture=makeTexture();
 const ground=new T.MeshStandardMaterial({color:0xeef4ef,map:rubberTexture,roughness:.93,side:T.DoubleSide});
 const open=plan.zones[0],covered=plan.zones[1];
 const openFloor=polygon(essential,open.poly,scale,.23,ground);
 const coverFloor=polygon(essential,covered.poly,scale,.23,PALETTE.gravel);
 coverFloor.name='Covered recreation paving';
 openFloor.name='Rubber playground flooring';

 // Batches of modular rubber tiles add visual scale without high draw calls.
 const tiles=[];
 for(let i=0;i<9;i++)for(let j=0;j<3;j++){
   const u=(i+.52)/9,v=(j+.52)/3;
   const c=world(point(open.poly,u,v),scale);tiles.push([c.x,.257,c.z,i,j]);
 }
 const tileMat=[PALETTE.teal,PALETTE.coral,PALETTE.gold];
 const geom=new T.BoxGeometry(1.10,.045,1.10);
 const tilesMesh=[];
 for(let group=0;group<3;group++){
   const positions=tiles.filter(t=>(t[3]+t[4])%3===group);
   const inst=new T.InstancedMesh(geom,tileMat[group],positions.length);
   const dummy=new T.Object3D();
   positions.forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix)});
   inst.instanceMatrix.needsUpdate=true;inst.name='Soft safety tile markers';micro.add(inst);tilesMesh.push(inst);
 }
 const created={};
 for(const zone of plan.zones){
  for(const item of zone.features){
   const w=world(item.point,scale);
   const parent=['swings','climber','seesaw'].includes(item.type)?essential:decor;
   const obj=new T.Group();obj.position.set(w.x,0,w.z);obj.name=item.id;parent.add(obj);
   created[item.id]=obj;
   if(item.type==='swings')swings(obj);
   if(item.type==='climber')climber(obj,false);
   if(item.type==='seesaw')seesaw(obj);
   if(item.type==='bench')bench(obj,true);
   if(item.type==='picnic')picnic(obj);
   if(item.type==='nook')nook(obj,true);
   if(item.type==='planter')planter(obj,true);
  }
 }
 // Oversailing cover is an independent module, preserving abstract zone geometry.
 const canopy=createCanopy(essential,covered.poly,scale,true);
 // Decorative play paths: a small dotted stepping-stone walk, not an access path.
 for(let i=0;i<7;i++){
   const c=world(point(open.poly,.12+i*.11,.78-.07*Math.sin(i)),scale);
   const stone=new T.Mesh(new T.CylinderGeometry(.32,.32,.065,10),PALETTE.gravel);
   stone.position.set(c.x,.29,c.z);micro.add(stone);
 }
 // Corner ground-planters for covered area, inside the fictional polygon.
 for(const u of [.07,.94]){
   const c=world(point(covered.poly,u,.16),scale);
   const group=new T.Group();group.position.set(c.x,0,c.z);micro.add(group);
   box(group,.85,.56,.85,PALETTE.earth,0,.38,0);
   ball(group,.5,PALETTE.green,0,1.03,0);
   ball(group,.38,PALETTE.greenLight,.27,1.24,.15);
 }
 // Motif banner on the covered playground (fictional brand, not real school signage).
 const banner=new T.Group();banner.name='Community shade banner';micro.add(banner);
 const [aa,bb]=[covered.poly[0],covered.poly[1]].map(p=>world(p,scale));
 const mx=(aa.x+bb.x)/2,mz=(aa.z+bb.z)/2;
 box(banner,2.65,.46,.085,PALETTE.coral,mx,3.72,mz);
 let active='Balanced';
 function setQuality(profile){
   if(!['Performance','Balanced','Detailed'].includes(profile))throw Error('Bad recreation profile: '+profile);
   active=profile;
   decor.visible=profile!=='Performance';
   micro.visible=profile==='Detailed';
   ground.map=profile==='Performance'?null:rubberTexture;
   ground.needsUpdate=true;
   return {profile,detailObjects:plan.zones.reduce((n,z)=>n+z.features.length,0)};
 }
 setQuality(initial);
 const metrics={stage:'5',zones:2,features:validation.featureCount,
  canopyPanels:4,playStructures:3,shadePavilions:1,
  safetyTileInstances:tiles.length,levels:3};
 return {root,essential,decor,micro,plan,metrics,
  setQuality,getQuality:()=>active,
  dispose(){
    const geoms=new Set();
    root.traverse(o=>{if(o.geometry)geoms.add(o.geometry)});
    geoms.forEach(g=>g.dispose());
    ground.dispose();rubberTexture.dispose();
    scene.remove(root);
  }
 };
}
