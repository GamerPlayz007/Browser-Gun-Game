/**
 * Campus Commons Phase 3 — self-contained, procedural PBR material library.
 * No remote textures, downloaded assets, third-party images or exact school
 * architectural data. One shared texture set per material family, reused
 * across all InstancedMesh batches to keep the school-laptop GPU budget low.
 */
import * as T from './vendor/three.module.js';
export const MATERIAL_PROFILES=Object.freeze(['Performance','Balanced','Detailed']);
export const MATERIAL_FAMILIES=Object.freeze(['plaster','brick','concrete','roof','metal','pavers']);
const SIZE=256;
function clamp(v){return Math.max(0,Math.min(255,v))}
function hash(x,y,seed){
  let v=Math.imul(x+143,374761393)^Math.imul(y+71,668265263)^Math.imul(seed+19,1442695041);
  v=Math.imul(v^(v>>>13),1274126177);v^=v>>>16;
  return (v>>>0)/4294967295;
}
function createSurfacePixels(family,size){
 const albedo=new Uint8ClampedArray(size*size*4);
 const height=new Uint8ClampedArray(size*size);
 const rough=new Uint8ClampedArray(size*size*4);
 const mix=(a,b,t)=>a+(b-a)*t;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=y*size+x,k=i*4;
   const grain=hash(x>>1,y>>1,13)-.5;
   const fine=hash(x,y,71)-.5;
   let rgb=[238,233,225],h=128,r=225;
   if(family==='plaster'){
     const variation=grain*18+fine*12;
     rgb=[239+variation,234+variation,223+variation*.8];
     h=128+grain*25+fine*17;r=230+fine*17;
   }else if(family==='brick'){
     // Running bond and mortar are mathematically periodic across the texture.
     const bw=64,bh=32,row=Math.floor(y/bh),offset=(row%2)*bw/2;
     const inX=((x+offset)%bw+bw)%bw,inY=y%bh;
     const seam=inX<3 || inY<3;
     const brickIndex=Math.floor((x+offset)/bw);
     const tint=(hash(brickIndex,row,17)-.5)*35+grain*12+fine*7;
     if(seam){rgb=[198+grain*5,180+grain*6,166+grain*6];h=72;r=248}
     else{rgb=[183+tint,107+tint*.67,93+tint*.58];h=170+grain*10+fine*12;r=211+fine*22}
   }else if(family==='concrete'){
     const grainBig=hash(x>>4,y>>4,13)-.5;
     const speck=hash(x,y,411);
     const grit=(grainBig*15+grain*12+fine*10)-(speck>.991?47:0);
     rgb=[199+grit,197+grit,190+grit];h=132+grain*19+fine*11;r=231+fine*22;
   }else if(family==='roof'){
     const speck=hash(x>>2,y>>2,357)-.5;
     const roughspeck=hash(x,y,223)-.5;
     rgb=[185+speck*17+roughspeck*9,198+speck*13+roughspeck*7,199+speck*12+roughspeck*7];
     h=128+speck*26+roughspeck*16;r=222+roughspeck*19;
   }else if(family==='pavers'){
     const bw=44,bh=26,row=Math.floor(y/bh),off=(row%2)*bw/2;
     const inX=(x+off)%bw,inY=y%bh;
     const joint=inX<2 || inY<2;
     const tileTint=(hash(Math.floor((x+off)/bw),row,211)-.5)*20;
     if(joint){rgb=[120,126,128];h=85;r=247}
     else{rgb=[173+tileTint+grain*7,178+tileTint+grain*6,176+tileTint+grain*7];h=155+fine*13+grain*12;r=231+fine*11}
   }else if(family==='metal'){
     const scratches=hash(x>>2,y>>4,37)-.5;
     const line=(x%29===0?13:0);
     rgb=[193+grain*7+scratches*11+line,199+grain*7+scratches*10+line,197+grain*7+scratches*10+line];
     h=128+scratches*11;r=114+fine*16;
   }
   albedo[k]=clamp(rgb[0]);albedo[k+1]=clamp(rgb[1]);albedo[k+2]=clamp(rgb[2]);albedo[k+3]=255;
   height[i]=clamp(h);
   const rval=clamp(r);
   rough[k]=rval;rough[k+1]=rval;rough[k+2]=rval;rough[k+3]=255;
 }
 return {albedo,height,rough};
}
function toCanvas(pixels,n){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
 const c=canvas.getContext('2d',{willReadFrequently:false});
 const image=c.createImageData(n,n);image.data.set(pixels);c.putImageData(image,0,0);
 return canvas;
}
function normalPixels(heights,n){
 const out=new Uint8ClampedArray(n*n*4);
 const H=(x,y)=>heights[(((y+n)%n)*n+(x+n)%n)];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const dx=(H(x+1,y)-H(x-1,y))/255;
   const dy=(H(x,y+1)-H(x,y-1))/255;
   const strength=familyNormalIntensity;
   // Consistent tangent-space normal encoding, Z always positive.
   let vx=-dx*strength,vy=-dy*strength,vz=1;
   const len=Math.hypot(vx,vy,vz);
   const i=(y*n+x)*4;
   out[i]=clamp(128+127*vx/len);out[i+1]=clamp(128+127*vy/len);
   out[i+2]=clamp(128+127*vz/len);out[i+3]=255;
 }
 return out;
}
const familyNormalIntensity=3;
function makeTexture(pixels,n,srgb){
 const tx=new T.CanvasTexture(toCanvas(pixels,n));
 tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.minFilter=T.LinearMipmapLinearFilter;
 tx.magFilter=T.LinearFilter;tx.generateMipmaps=true;tx.anisotropy=4;
 if(srgb)tx.colorSpace=T.SRGBColorSpace;
 return tx;
}
function textureSet(family,n){
 const {albedo,height,rough}=createSurfacePixels(family,n);
 return {map:makeTexture(albedo,n,true),
         roughnessMap:makeTexture(rough,n,false),
         normalMap:makeTexture(normalPixels(height,n),n,false)};
}
const familyTargets=Object.freeze({
 plaster:['stucco','cream','ivory','warm','awning','windowBand','sandBand','plasterShade','shadeFin','ridgeCap','sill'],
 brick:['brick','brickDeep','brickStrap'],
 concrete:['roofShade','shadowWell'],
 roof:['roof','roofBand'],
 metal:['trim','bronze'],
 pavers:['paving','parking','street']
});
// Same quality controller works for both architectural meshes and ground materials.
export function attachCampusSiteMaterials(site,opts={}){
  return attachCampusMaterials({
    paving:site.concrete,parking:site.parking,street:site.street,
    stucco:site.path,roof:site.roof
  },opts);
}
export function attachCampusMaterials(style,opts={}){
 const textures={};const baseline=new Map();const unique=new Set();
 for(const key of Object.keys(style)){
   const material=style[key];if(!material || !material.isMaterial)continue;
   unique.add(material);
   baseline.set(material,{
     color:material.color?.clone(),map:material.map||null,
     roughnessMap:material.roughnessMap||null,normalMap:material.normalMap||null,
     metalness:material.metalness,roughness:material.roughness,
     normalScale:material.normalScale?.clone()
   });
 }
 let profile='Performance';
 function apply(next){
   if(!MATERIAL_PROFILES.includes(next))throw Error('Unknown material profile '+next);
   profile=next;
   const textured=next!=='Performance',normal=next==='Detailed';
   for(const [family,keys] of Object.entries(familyTargets)){
     // Don't allocate texture families not used by the supplied material set.
     if(!keys.some(key=>style[key]))continue;
     if(textured && !textures[family])textures[family]=textureSet(family,opts.size??SIZE);
     const tx=textures[family]||null;
     for(const key of keys){
       const m=style[key];if(!m)continue;
       const old=baseline.get(m);
       if(textured){
         m.map=tx.map;m.roughnessMap=tx.roughnessMap;
         m.normalMap=normal?tx.normalMap:null;
         // Coloured brick maps hold the brick colour; neutral materials retain
         // their original palette with the light texture multiplying the tint.
         if(family==='brick')m.color.set(0xffffff);
         else if(old?.color)m.color.copy(old.color);
         if(m.normalScale)m.normalScale.set(.23,.23);
       }else{
         m.map=old.map;m.roughnessMap=old.roughnessMap;m.normalMap=old.normalMap;
         if(old.color)m.color.copy(old.color);
         if(m.normalScale && old.normalScale)m.normalScale.copy(old.normalScale);
       }
       m.needsUpdate=true;
     }
   }
   // Physically inspired, not physically measured glazing; no environment map required.
   for(const key of ['glass','greenGlass']){
     const m=style[key];if(!m)continue;
     m.roughness=next==='Detailed'?.16:.27;
     m.metalness=next==='Detailed'?.3:.17;
     m.needsUpdate=true;
   }
   return {profile,textureFamilies:Object.keys(textures).length,
     normalMaps:normal?Object.keys(textures).length:0,
     materialCount:unique.size};
 }
 const first=opts.initial??'Balanced';apply(first);
 function dispose(){
   apply('Performance');
   for(const p of Object.values(textures))for(const map of Object.values(p))map.dispose();
 }
 return {setProfile:apply,getProfile:()=>profile,dispose,getTextureCount:()=>Object.keys(textures).length*3};
}
