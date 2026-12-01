/**
 * Original campus entrance v0.3 geometry ported into Three.js.
 * Source: campus-entrance-v03.html (same geometry/material recipes).
 * Only the front doorway and overlapping interior volume are altered
 * so that the existing lobby can connect to the forecourt.
 * Fictional, non-combat school-inspired architecture.
 */
import * as T from './vendor/three.module.js';
export function createCampusOriginalExterior(scene){
const atlas=document.createElement('canvas');atlas.width=atlas.height=2048;const ctx=atlas.getContext('2d');let seed=587920;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}const colors=['#eee6da','#c9a78b','#af6254','#514943','#39656a','#9d9c96','#737878','#d6a127','#f0ede3','#775944','#537644','#6b533c','#aea8a1','#737170','#52565b','#eee8dd'];
function tile(i,paint){const a=i%4*512,b=Math.floor(i/4)*512;ctx.save();ctx.translate(a,b);ctx.beginPath();ctx.rect(3,3,506,506);ctx.clip();ctx.fillStyle=colors[i];ctx.fillRect(0,0,512,512);paint?.();ctx.restore();}
function speckles(amount){for(let j=0;j<amount;j++){let v=Math.floor(rand()*255),al=.015+rand()*.09;ctx.fillStyle=rand()<.5?`rgba(255,255,255,${al})`:`rgba(27,25,22,${al})`;ctx.fillRect(rand()*512,rand()*512,.4+rand()*2.5,.4+rand()*2.5)}}
tile(0,()=>speckles(6500));tile(1,()=>speckles(5700));
tile(2,()=>{ctx.fillStyle='#d5c4b1';ctx.fillRect(0,0,512,512);for(let y=0;y<512;y+=27){let row=Math.floor(y/27);for(let x=-55+(row%2)*51;x<550;x+=102){let c=Math.floor(rand()*24)-12;ctx.fillStyle=`rgb(${174+c},${94+c*.53},${79+c*.38})`;ctx.fillRect(x+1,y+1,100,25);ctx.fillStyle='#f7d1ad19';ctx.fillRect(x+6,y+2,60,3)}}speckles(4400)});
tile(3,()=>{ctx.fillStyle='#494a48';ctx.fillRect(0,0,512,512);speckles(800)});
tile(4,()=>{let g=ctx.createLinearGradient(0,0,512,450);g.addColorStop(0,'#244956');g.addColorStop(.37,'#517e81');g.addColorStop(.54,'#244c59');g.addColorStop(.89,'#638b83');g.addColorStop(1,'#2d5967');ctx.fillStyle=g;ctx.fillRect(0,0,512,512);ctx.fillStyle='#d6e3d71b';ctx.fillRect(100,0,18,512);ctx.fillRect(250,0,8,512);ctx.fillRect(385,0,18,512);speckles(220)});
tile(5,()=>{ctx.fillStyle='#656866';ctx.fillRect(0,0,512,512);for(let y=0;y<512;y+=27){for(let x=-50+(Math.floor(y/27)%2)*42;x<560;x+=84){let g=137+Math.floor(rand()*25);ctx.fillStyle=`rgb(${g},${g-1},${g-4})`;ctx.fillRect(x+1,y+1,82,25);ctx.fillStyle='#ffffff0b';ctx.fillRect(x+3,y+2,80,1)}}speckles(5500)});
tile(6,()=>speckles(18000));tile(7,()=>speckles(2500));tile(8,()=>speckles(2500));tile(9,()=>speckles(10000));
tile(10,()=>{speckles(21000);for(let i=0;i<5600;i++){ctx.fillStyle=i%3===0?'#9bb26780':i%3===1?'#345d3680':'#48723780';let r=1+rand()*6;ctx.beginPath();ctx.arc(rand()*512,rand()*512,r,0,7);ctx.fill()}});
tile(11,()=>{for(let i=0;i<1200;i++){ctx.fillStyle=i%2?'#3f312633':'#b49a7633';ctx.fillRect(rand()*512,rand()*512,1+rand()*4,rand()*85)}speckles(1300)});
tile(12,()=>speckles(10000));tile(13,()=>speckles(5600));tile(14,()=>speckles(1200));
tile(15,()=>{ctx.fillStyle='#f4f0e9';ctx.fillRect(0,0,512,512);ctx.fillStyle='#812d35';ctx.textAlign='center';ctx.font='bold 63px Georgia,serif';ctx.fillText('credence',256,246);ctx.fillStyle='#777675';ctx.font='bold 37px Georgia,serif';ctx.fillText('high school',256,305);ctx.fillStyle='#a13e46';ctx.beginPath();ctx.arc(256,115,28,0,6.3);ctx.fill();ctx.fillStyle='#f4f0e9';ctx.beginPath();ctx.arc(262,111,12,0,6.3);ctx.fill()});

const texture=new T.CanvasTexture(atlas);
texture.flipY=false;
texture.colorSpace=T.SRGBColorSpace;
texture.anisotropy=4;
const P=[],N=[],UV=[],M=[],C=[];const W={cream:0,sand:1,brick:2,frame:3,glass:4,pave:5,asphalt:6,yellow:7,white:8,soil:9,leaf:10,wood:11,concrete:12,stone:13,metal:14,logo:15};
const add=(point,norm,uv,m,t)=>{P.push(...point);N.push(...norm);UV.push(...uv);M.push(m);C.push(...t)};
function q(a,b,c,d,mat=0,tint=[1,1,1],us=1,vs=1){let u=[0,0,us,0,us,vs,0,vs];let ab=a.map((v,i)=>b[i]-v),ac=a.map((v,i)=>c[i]-v);let norm=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];let k=Math.hypot(...norm)||1;norm=norm.map(v=>v/k);for(let idx of [0,1,2,0,2,3])add([a,b,c,d][idx],norm,u.slice(idx*2,idx*2+2),mat,tint)}
function box(x,y,z,sx,sy,sz,mat=0,us=1,vs=1,tint=[1,1,1],yaw=0){let dx=sx*.5,dy=sy*.5,dz=sz*.5;const tr=([a,b,c])=>[x+a*Math.cos(yaw)+c*Math.sin(yaw),y+b,z-a*Math.sin(yaw)+c*Math.cos(yaw)];const a=tr([-dx,-dy,-dz]),b=tr([dx,-dy,-dz]),c=tr([dx,dy,-dz]),d=tr([-dx,dy,-dz]),e=tr([-dx,-dy,dz]),f=tr([dx,-dy,dz]),g=tr([dx,dy,dz]),h=tr([-dx,dy,dz]);q(e,f,g,h,mat,tint,us,vs);q(b,a,d,c,mat,tint,us,vs);q(a,e,h,d,mat,tint,us,vs);q(f,b,c,g,mat,tint,us,vs);q(d,h,g,c,mat,tint,us,vs);q(a,b,f,e,mat,tint,us,vs);}
function plane(x,y,z,w,d,mat=5,scale=1){box(x,y,z,w,.05,d,mat,w/scale,d/scale)}
function cyl(x,y,z,r,h,mat,segments=10,top=r,tint=[1,1,1]){let hi=y+h/2,lo=y-h/2;for(let i=0;i<segments;i++){let a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2;let p=[x+Math.cos(a)*r,lo,z+Math.sin(a)*r],o=[x+Math.cos(b)*r,lo,z+Math.sin(b)*r],j=[x+Math.cos(b)*top,hi,z+Math.sin(b)*top],k=[x+Math.cos(a)*top,hi,z+Math.sin(a)*top];q(p,o,j,k,mat,tint,1/segments,h/3);q([x,hi,z],k,j,[x,hi,z],mat,tint);}}
function sphere(x,y,z,rx,ry,rz,mat=10,tint=[1,1,1]){let seg=9,rows=5;for(let r=0;r<rows;r++){let t0=r/rows*Math.PI,t1=(r+1)/rows*Math.PI;for(let i=0;i<seg;i++){let a=i/seg*6.28318,b=(i+1)/seg*6.28318;let po=(t,A)=>[x+rx*Math.sin(t)*Math.cos(A),y+ry*Math.cos(t),z+rz*Math.sin(t)*Math.sin(A)];q(po(t0,a),po(t0,b),po(t1,b),po(t1,a),mat,tint,1,1)}}}
function plant(x,z,variant=0,scale=1){box(x,.11,z,2.1*scale,.22,2.2*scale,W.yellow);box(x,.22,z,1.92*scale,.08,1.94*scale,W.soil);cyl(x,1.55*scale,z,.13*scale,2.8*scale,W.wood,8,.08*scale);let seed2=variant+11;for(let i=0;i<7;i++){let a=i*2.4+seed2,z2=Math.sin(a)*.67*scale,x2=Math.cos(a)*.64*scale;sphere(x+x2,3.0*scale+(i%3)*.25*scale,z+z2,1.05*scale,.86*scale,.94*scale,W.leaf,[.81+(i%3)*.05,.89+(i%2)*.07,.76+(i%4)*.04])}}
function shrub(x,z,r=.8){sphere(x,.6,z,r,.58,r,W.leaf,[.76,.9,.66])}
function streetlight(x,z,r=0){cyl(x,3.65,z,.075,7.3,W.metal,10);box(x+.45,7.27,z,.85,.08,.1,W.metal,1,1,[1,1,1],r);box(x+.85,7.16,z,.65,.1,.34,W.concrete)}
// V0.3: strong reference-derived architectural vocabulary, but a deliberately fictional site footprint.
// Reference study: prominent ochre feature wall, thin glazing grid, three levels of narrow windows,
// salmon-red recessed-brick facade and broad interlocking-stone parking landscape.
plane(0,-.17,5,240,225,W.asphalt,8);
plane(0,-.055,14,162,133,W.pave,3.2);
// Large unobstructed foreground: parking and road perspective matter much more than ornamental props.
plane(0,-.020,37,142,79,W.pave,3.2);
plane(-4,.012,1,85,10,W.asphalt,7);
// Three-level teaching wing; broad cream facade, white roofline, red masonry central bay.
// Preserve the facade's upper cream mass, but leave an open center passage at ground level.
box(-3,10.65,-31.76,77,10.1,.55,W.cream,4,1.7);
box(-23.75,2.8,-31.76,35.5,5.6,.55,W.cream,2,1);
box(22.75,2.8,-31.76,25.5,5.6,.55,W.cream,2,1);
box(-3,15.78,-31.76,78,.35,.7,W.concrete);
box(-3,15.45,-31.64,77,.30,.9,W.white);
// Stair tower: separate vertical white reveal and narrow glazed slot.
box(-36,8.05,-31.48,4.6,16.15,1.35,W.concrete);
box(-36,8.1,-30.73,1.14,12.1,.13,W.frame);
box(-36,8.1,-30.65,.90,11.95,.14,W.glass);
box(-34.7,16.95,-32.15,2.3,2.2,3,W.white);
// Central brick elevation set forward of the cream wall, stepped at upper storey.
// Preserve the original brick entrance elevation, but carve a ground-floor passage.
box(2.7,7.98,-31.49,34.4,4.45,.70,W.brick,6,3);
box(-10.25,2.8,-31.49,8.5,5.6,.7,W.brick,3,2);
box(14.95,2.8,-31.49,9.9,5.6,.7,W.brick,3,2);
box(3.0,10.32,-31.44,35,.38,.92,W.concrete);
// Cream third-floor strip in front; dark bronze-green window grid.
box(-3,13.18,-31.56,77,4.65,.16,W.cream);
function windowFront(x,y,z,w=2.58,h=2.22){
  box(x,y,z,w+.47,h+.37,.18,W.sand);
  box(x,y,z+.12,w+.22,h+.16,.11,W.frame);
  box(x,y,z+.19,w,h,.075,W.glass,.8,.85);
  box(x,y,z+.247,.067,h,.078,W.frame);
  box(x,y-.16*h,z+.255,w,.065,.055,W.frame);
  box(x,y-h*.5-.14,z+.27,w+.58,.13,.25,W.concrete);
  box(x,y+h*.5+.14,z+.24,w+.30,.075,.21,W.sand);
}
// A recognisable rhythm instead of random windows.
for(let x=-32;x<=31;x+=6.4)windowFront(x,12.83,-31.38,2.62,1.96);
for(let x of [-30,-23,-16,-9,-1,7,15,23,30]) windowFront(x,7.83,-31.01,2.65,2.12);
for(let x of [-30,-23,-16,20,27,33])windowFront(x,2.45,-31.01,2.7,2.28);
// Entrance vestibule with distinct glazed grid; nonfunctional, purely scenic for this social-world concept.
box(-5.88,2.55,-30.92,.15,5.07,.18,W.frame);box(9.88,2.55,-30.92,.15,5.07,.18,W.frame);
// Actual glass leaves are made separately and slide open near the player.
for(let i of [-4,4])box(2+i*1.89,2.55,-30.64,.092,4.9,.16,W.frame);
// No horizontal mullions across the playable entrance.
// Prominent, broad floating canopy and bilingual-ish visual brand strip, but custom signage graphic.
box(2,5.14,-28.25,19.9,.42,6.55,W.concrete);
box(2,4.99,-28.22,19.6,.11,6.25,W.white);
box(2,5.08,-24.99,18.85,.88,.11,W.logo);
box(2,4.58,-24.89,19.9,.085,.12,W.stone);
// Walkway + steps + low cream parapets create recognisable entrance silhouette.
box(-11,.38,-26.3,8,.76,9.7,W.concrete,5,2);
box(15,.38,-26.3,8,.76,9.7,W.concrete,5,2);
for(let i=0;i<5;i++){box(-10,.09+i*.085,-20.45-i*.70,8,.12,.74,W.concrete,6,1);box(14,.09+i*.085,-20.45-i*.70,8,.12,.74,W.concrete,6,1)}
box(-17.7,.66,-27.1,10.8,1.25,.50,W.sand);
box(18.25,.66,-26.8,11.4,1.25,.48,W.sand);
// Secondary pavilion and ochre landmark: tall uninterrupted beige wall and narrow window grid.
// Geometry deliberately abstracts the real wall arrangement, not reproducing a precise campus footprint.
box(47.5,10.0,-39.7,22.6,20.0,28,W.sand,3,2);
box(40.4,11.50,-25.52,10.0,13.85,.27,W.frame);
for(let j=0;j<4;j++)box(36.7+j*2.48,11.5,-25.30,2.26,13.6,.095,W.glass,.45,1.6);
for(let yy of [6.9,10.3,13.7,17.15])box(40.4,yy,-25.13,9.84,.11,.14,W.frame);
// Deep vertical fins separating glazed section from ochre monolithic volume.
box(35.25,11.0,-25.24,.42,16.55,.65,W.sand);
box(45.7,11,-25.23,.55,16.55,.65,W.sand);
// Tall feature billboard attached to a blank warm wall. This is a visual reference accent only.
box(55.50,12.00,-24.55,.18,10.0,11.2,W.sand);
box(55.65,12.0,-24.55,.10,5.1,6.6,W.logo);
// Dramatic shaded facade return, roof cap and lower window band.
box(58.83,10.2,-39.0,.42,20.4,29,W.sand);
box(47.5,20.18,-39.7,22.95,.38,29,W.concrete);
for(let y of [3.7,8.8])for(let z of [-52,-46,-40,-34]){
  box(35.89,y,z,.14,2.45,2.50,W.frame);
  box(35.78,y,z,.12,2.25,2.26,W.glass);
  box(35.69,y,z,.13,2.25,.055,W.frame);
}
// Fictional extended wing: unmistakable distant horizontal window rhythm.
box(-58,7.1,-57,48,14.2,18,W.cream,4,2);
box(-58,14.38,-57,48.5,.25,18,W.white);
for(let x=-80;x<=-37;x+=5.8){windowFront(x,11.0,-47.86,1.8,1.65);windowFront(x,5.3,-47.86,1.8,1.75)}
// Grey stone paving with unusually crisp white painted lane/parking guides.
for(let x=-60;x<=58;x+=6.2){
  // foreground stalls, originally arranged here as a fictional comparison area
  box(x,.046,49.5,.10,.045,19,W.white);
}
box(0,.047,59.2,124,.052,.14,W.white);
box(0,.047,39.9,124,.052,.14,W.white);
for(let x=-58;x<=58;x+=6.2)box(x+1.15,.16,56.2,3.6,.29,.48,W.yellow);
// Lower-angle parking bay in forecourt; lane edge, stop blocks and yellow kerb.
box(0,.078,20.7,103,.16,.24,W.yellow);
for(let x=-35;x<=24;x+=7.3){box(x,.048,25.2,.09,.042,10.2,W.white);box(x+.5,.14,29.0,3.6,.25,.43,W.yellow)}
// Wide low wall enclosing fictional social plaza, no gate/security details.
box(0,1.22,84,150,2.45,.72,W.sand);
box(-76,1.19,34,.73,2.36,105,W.sand);
box(75.6,1.19,34,.75,2.36,105,W.sand);
box(0,.015,82,150,2.6,W.soil,6);
// Landscape at back and small central islands, rather than random ornamental benches.
for(let x=-66;x<=66;x+=11){plant(x,80,Math.floor(x),.96);shrub(x+3,79.6,.72)}
for(let x of [-48,-30,28,52])plant(x,13.5,x,.78);
box(18,.10,35,12,.18,4.1,W.yellow);
box(18,.21,35,11.5,.12,3.7,W.soil);
for(let x of [14,20]){plant(x,35,x,.82);shrub(x+1.8,36,.68)}
for(let x of [-69,69])for(let z of [8,31,65])streetlight(x,z);
for(let x of [-38,-32]){cyl(x,5.2,-16,.06,10.4,W.metal,9);box(x+.5,9.1,-16,1.5,1.02,.05,x===-38?W.white:W.yellow)}
// Non-specific silhouettes of cars help scale; not real positions or models.
function car(x,z,col=0){let body=[[.72,.76,.78],[.62,.32,.32],[.28,.37,.49],[.88,.87,.83]][col%4];box(x,.72,z,1.99,.70,4.42,W.metal,1,1,body);box(x,1.21,z-.20,1.70,.61,2.29,W.frame,1,1,[.68,.86,.88]);for(let dx of [-.91,.91])for(let dz of [-1.48,1.39])cyl(x+dx,.41,z+dz,.31,.18,W.metal,12,.3,[.24,.25,.26]);box(x,.68,z+2.22,1.57,.13,.05,W.yellow)}
car(-39,62,0);car(-31,62,3);car(-23,62,2);car(40,63,1);car(48,63,0);
// Out-of-bounds low-detail skyline blocks are intentionally fictional.
for(let k=0;k<7;k++){let x=-92+k*30;box(x,7,-104,20,14,9,W.sand,1,1,[.92,.94,.96]);for(let j=-2;j<=2;j++)box(x+j*3,8.2,-99.35,1.3,3.3,.10,W.glass)}

const keepPos=[],keepNormal=[],keepUV=[],keepMaterial=[],keepTint=[];
for(let i=0;i<P.length/3;i++){
  keepPos.push(P[i*3]-2,P[i*3+1],P[i*3+2]+54.56);
  keepNormal.push(N[i*3],N[i*3+1],N[i*3+2]);
  keepUV.push(UV[i*2],UV[i*2+1]);
  keepMaterial.push(M[i]);
  keepTint.push(C[i*3],C[i*3+1],C[i*3+2]);
}
const meshGeometry=new T.BufferGeometry();
meshGeometry.setAttribute('position',new T.Float32BufferAttribute(keepPos,3));
meshGeometry.setAttribute('normal',new T.Float32BufferAttribute(keepNormal,3));
meshGeometry.setAttribute('uv',new T.Float32BufferAttribute(keepUV,2));
meshGeometry.setAttribute('materialId',new T.Float32BufferAttribute(keepMaterial,1));
meshGeometry.setAttribute('tint',new T.Float32BufferAttribute(keepTint,3));
meshGeometry.computeBoundingSphere();
const vertexShader=`attribute vec3 tint;
attribute float materialId;
varying vec3 vNorm,vTint,vWorld;
varying vec2 vUV;
varying float vMat,vDist;
void main(){
vec4 w=modelMatrix*vec4(position,1.);
vNorm=normalize(mat3(modelMatrix)*normal);
vTint=tint;vWorld=w.xyz;vUV=uv;
vMat=materialId;vDist=distance(cameraPosition,w.xyz);
gl_Position=projectionMatrix*viewMatrix*w;
}`;
const fragmentShader=`precision highp float;
uniform sampler2D atlas;
uniform vec3 sunDirection;
varying vec3 vNorm,vTint,vWorld;
varying vec2 vUV;
varying float vMat,vDist;
void main(){
float mt=floor(vMat+.5);
float col=mod(mt,4.);
float row=floor(mt/4.);
vec2 u=fract(vUV);u=clamp(u,.008,.992);
vec2 tileUV=(vec2(col,row)+u)/4.;
vec3 albedo=texture2D(atlas,tileUV).rgb*vTint;
vec3 N=normalize(vNorm);
float nd=max(dot(N,normalize(sunDirection)),0.);
float shade=.70+.35*nd;
float topLight=clamp(N.y*.15+.08,0.,.25);
vec3 lit=albedo*(shade+topLight);
if(mt>3.5 && mt<4.5){
  float reflect=pow(max(dot(reflect(-normalize(sunDirection),N),normalize(vec3(0.,.65,1.))),0.),15.);
  lit+=vec3(.09,.14,.16)*reflect;
}
float fog=clamp((vDist-85.)/155.,0.,.67);
vec3 fogColor=vec3(.68,.78,.84);
lit=mix(lit,fogColor,fog);
gl_FragColor=vec4(pow(max(lit,vec3(0.)),vec3(.89)),1.);
}`;
const geometryMaterial=new T.ShaderMaterial({
  vertexShader,fragmentShader,
  uniforms:{
    atlas:{value:texture},
    sunDirection:{value:new T.Vector3(-.33,.95,.49)}
  },
  side:T.DoubleSide
});
const outdoorMeshes=new T.Mesh(meshGeometry,geometryMaterial);
outdoorMeshes.frustumCulled=false;
outdoorMeshes.name='ORIGINAL_V03_EXTERIOR';
scene.add(outdoorMeshes);
// Only new geometry here: two sliding leaves in the original v0.3 doorway.
const metal=new T.MeshStandardMaterial({color:0x5c6968,metalness:.7,roughness:.34});
const clearGlass=new T.MeshPhysicalMaterial({color:0x89ccca,transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false,metalness:.12,roughness:.11});
const doors=[];
for(const side of [-1,1]){
  const pivot=new T.Group();
  const door=new T.Mesh(new T.BoxGeometry(1.43,4.9,.06),clearGlass);
  door.position.set(0,2.6,0);pivot.add(door);
  const edge=new T.Mesh(new T.BoxGeometry(.055,4.97,.075),metal);
  edge.position.set(side*.715,2.6,.0);pivot.add(edge);
  pivot.position.set(side*.765,0,23.94);
  scene.add(pivot);doors.push(pivot);
}
let aperture=0;
return {
  tick(dt,player){
    const near=player&&Math.abs(player.x)<5&&Math.abs(player.z-24)<5;
    aperture+=(Number(!!near)-aperture)*Math.min(1,dt*5);
    doors[0].position.x=-.765-aperture*1.48;
    doors[1].position.x=.765+aperture*1.48;
    return aperture;
  },
  region(pos){return pos.z>25?'ENTRANCE V0.3 · EXTERIOR':'ATRIUM LOBBY'},
  mesh:outdoorMeshes
};
}
