/**
 * Campus Commons Phase 2 — modular building architecture.
 * Real Three.js geometry, not a rendered image or a flat backdrop.
 *
 * The exterior mass locations derive from the schematic user reference.
 * Individual window patterns, roof details, cladding and canopies are
 * fictional design elements for a peaceful campus social world.
 */
import * as T from './vendor/three.module.js';
import {planCampusArchitecture,validateCampusArchitecture} from './campus-architecture-plan.js';
import {attachCampusMaterials} from './campus-materials-v3.js';
const mat=(c,metalness=0,roughness=.84)=>new T.MeshStandardMaterial({color:c,metalness,roughness,side:T.DoubleSide});
const STYLE={
  stucco:mat('#e8e0d3'),cream:mat('#efe9dd'),ivory:mat('#f8f5eb'),
  warm:mat('#d2bba1'),brick:mat('#a75d4f'),brickDeep:mat('#8a5147'),
  darkRecess:mat('#314649'),glass:mat('#365d64',.26,.23),
  reflection:mat('#5d8e90',.38,.24),trim:mat('#6c6661',.35,.5),
  sill:mat('#dfdacf'),roof:mat('#bdcbd0'),roofBand:mat('#8699a0'),
  roofShade:mat('#9eadae'),awning:mat('#f3f0e7'),windowBand:mat('#e2d2c5'),
  sandBand:mat('#c9ad92'),plasterShade:mat('#d5cbbd'),bronze:mat('#896d51',.28,.51),
  shadeFin:mat('#ece2d3'),brickStrap:mat('#a05b50'),shadowWell:mat('#4b5554'),
  ridgeCap:mat('#fff9ed'),greenGlass:mat('#46767a',.22,.22),
  skylight:new T.MeshPhysicalMaterial({color:0xa5dce0,transparent:true,opacity:.72,roughness:.14,metalness:.22,side:T.DoubleSide,depthWrite:false})
};
function polyMesh(points,scale,height,material,base=0){
  const sh=new T.Shape();
  points.forEach((p,i)=>{
    const x=(p[0]-50)*scale,z=(p[1]-50)*scale;
    if(!i)sh.moveTo(x,-z);else sh.lineTo(x,-z);
  });
  sh.closePath();
  const geo=new T.ExtrudeGeometry(sh,{depth:height,bevelEnabled:false,curveSegments:1});
  geo.rotateX(-Math.PI/2);const mesh=new T.Mesh(geo,material);mesh.position.y=base;
  mesh.castShadow=false;mesh.receiveShadow=true;return mesh;
}
function origin(value,scale){return (value-50)*scale}
function makeTextSprite(label){
  const c=document.createElement('canvas');c.width=512;c.height=96;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#f6f2e7';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle='#533a34';ctx.font='bold 41px system-ui';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,48,490);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  const m=new T.SpriteMaterial({map:texture,depthWrite:false,transparent:true});
  return new T.Sprite(m);
}
function makeGroup(){const g=new T.Group();g.name='phase-2-collated';return g}
export function buildCampusArchitecture(scene,site,opts={}){
  const scale=opts.scale??1.38;
  const plan=planCampusArchitecture(site,{scale,maxWindows:260});
  const check=validateCampusArchitecture(plan);
  if(!check.valid)throw new Error('Phase 2 geometry invalid: '+check.errors.join('; '));
  const materials=attachCampusMaterials(STYLE,{initial:opts.materialProfile??'Balanced',size:opts.textureSize??256});
  const root=makeGroup();root.name='CAMPUS_ARCHITECTURE_PHASE_2';
  const shell=new T.Group(),detail=new T.Group();shell.name='Building shell';detail.name='Instanced facades and roofs';
  root.add(shell,detail);scene.add(root);
  const geometry=new T.BoxGeometry(1,1,1);
  const batches=new Map();
  const v=new T.Object3D();
  function put(kind,material,x,y,z,w,h,d,yaw=0){
    if(!(w>0&&h>0&&d>0))return;
    let bin=batches.get(kind);
    if(!bin){bin={material,parts:[]};batches.set(kind,bin)}
    bin.parts.push({x,y,z,w,h,d,yaw});
  }
  function edgePoint(edge,u,offset=0){
    const cx=origin(edge.x,scale),cz=origin(edge.z,scale);
    return {x:cx+edge.alongX*u+edge.nx*offset,z:cz+edge.alongZ*u+edge.nz*offset};
  }
  for(const b of plan.buildings){
    // Preserve phase-1 footprints and nominal heights: these are abstract masses.
    let facing=b.accent==='glass'?STYLE.ivory:(b.accent==='brick'?STYLE.cream:STYLE.stucco);
    shell.add(polyMesh(b.polygon,scale,b.height,facing,.09));
    shell.add(polyMesh(b.polygon,scale,.28,STYLE.roof,b.height+.09));
    const details=new T.Group();details.name=b.name+' — decor';detail.add(details);
    // Roof ridge/raised edge and thin white coping outline.
    for(const e of b.edges){
      const p=edgePoint(e,0);
      put('roof-parapet',STYLE.awning,p.x,b.height+.55,p.z,e.length+.1,.47,.22,e.yaw);
      put('roof-band',STYLE.roofBand,p.x,b.height+.28,p.z,e.length+.09,.16,.3,e.yaw);
      // A projecting cornice casts a readable shadow and finishes the silhouette.
      if(e.exposed){
        const crest=edgePoint(e,0,.22);
        put('roof-cornice',STYLE.ridgeCap,crest.x,b.height+.81,crest.z,e.length+.32,.14,.66,e.yaw);
        // Irregular stepped clerestory blocks give each wing a sculpted skyline.
        if(e.length>10){
          const steps=Math.min(8,Math.floor(e.length/7.2));
          for(let i=0;i<steps;i++){
            if(i%3===1)continue;
            const u=-e.length*.5+(i+.5)*e.length/steps;
            const q=edgePoint(e,u,.13);
            put('roof-upstands',STYLE.plasterShade,q.x,b.height+1.08,q.z,
                Math.min(3.5,e.length/steps*.64),.47,.42,e.yaw);
          }
        }
      }
      // Warm ground story: reddish brick accents echo the source photographs.
      if(e.exposed && e.length>7){
        const accentMaterial=b.accent==='glass'?STYLE.warm:STYLE.brick;
        put('ground-ribbon',accentMaterial,p.x,.53,p.z,e.length-.16,.88,.055,e.yaw);
      }
      // Each upper floor receives its own horizontal projected sunshade band.
      if(e.exposed)for(let f=1;f<b.floors;f++){
        const y=f*2.65+.23;
        if(y<b.height-.6){
          const off=edgePoint(e,0,.22);
          put('floor-lintel',STYLE.windowBand,off.x,y,off.z,e.length,.21,.34,e.yaw);
          put('recessed-horizontal-shadow',STYLE.plasterShade,p.x,y-.15,p.z,e.length,.055,.095,e.yaw);
        }
      }
      // Architectural pilasters divide the elevation into deliberate rhythm.
      if(e.exposed && e.length>7){
        const n=Math.min(16,Math.ceil(e.length/7));
        for(let i=0;i<=n;i++){
          const u=-e.length*.5+i*e.length/n;
          const q=edgePoint(e,u,.13);
          put('pilasters',STYLE.ivory,q.x,b.height/2+.09,q.z,.22,b.height,.26,e.yaw);
          // Slim projection catches light and makes the facade legible at distance.
          if(i%2===0 && b.key!=='connectingSchool'){
            const fin=edgePoint(e,u,.33);
            put('vertical-sun-fins',STYLE.shadeFin,fin.x,Math.min(b.height-1.1,4.7),fin.z,
                .13,Math.max(1.8,b.height-2.3),.46,e.yaw);
          }
        }
      }
      // Windows are recessed relative to an opaque facade, NOT openings in the actual school.
      for(const win of e.windows){
        const q=(offset,along=0)=>({x:win.x+e.nx*offset+e.alongX*along,z:win.z+e.nz*offset+e.alongZ*along});
        const recess=q(.092),glaze=q(.143),frame=q(.215),sill=q(.263);
        put('recess',STYLE.darkRecess,recess.x,win.y,recess.z,win.width+.24,win.height+.20,.07,win.yaw);
        put('glazing',STYLE.glass,glaze.x,win.y,glaze.z,win.width,win.height,.057,win.yaw);
        // A narrow gloss panel creates layered glass under daylight.
        const reflection=q(.177,-win.width*.22);
        put('reflections',STYLE.reflection,reflection.x,win.y,reflection.z,win.width*.14,win.height-.04,.03,win.yaw);
        for(const side of [-1,1]){
          let p=q(.224,side*(win.width*.5+.045));
          put('window-verticals',STYLE.trim,p.x,win.y,p.z,.075,win.height+.14,.10,win.yaw);
          p=q(.227);
          put('window-horizontals',STYLE.trim,p.x,win.y+side*(win.height*.5+.034),p.z,win.width+.15,.068,.09,win.yaw);
        }
        const mullion=q(.228);
        put('mullions',STYLE.trim,mullion.x,win.y,mullion.z,.052,win.height,.082,win.yaw);
        put('window-sill',STYLE.sill,sill.x,win.y-win.height/2-.14,sill.z,win.width+.27,.11,.29,win.yaw);
        const lintel=q(.255);
        put('eyebrow',STYLE.awning,lintel.x,win.y+win.height/2+.17,lintel.z,win.width+.30,.13,.33,win.yaw);
        // The shadow-pocket and two return walls make the recess genuinely 3D.
        const back=q(.068);
        put('window-shadow',STYLE.shadowWell,back.x,win.y+.02,back.z,
            win.width+.34,win.height+.30,.065,win.yaw);
        for(const side of [-1,1]){
          const reveal=q(.295,side*(win.width*.5+.122));
          put('window-reveal',STYLE.sandBand,reveal.x,win.y,reveal.z,
              .10,win.height+.18,.24,win.yaw);
        }
        // Compact horizontal sunshade, distinct from the window's structural lintel.
        if(b.key==='eastSchool' && win.floor>0){
          const shade=q(.36);
          put('sun-shelf',STYLE.ridgeCap,shade.x,win.y+win.height*.54+.24,shade.z,
              win.width+.46,.08,.52,win.yaw);
        }
      }
      // A few vertical red-brick ribbons change the silhouette without inventing a real doorway.
      if(e.exposed&&e.length>15 && b.accent!=='glass'){
        for(const phase of [-.32,.32]){
          const q=edgePoint(e,e.length*phase,.11);
          put('brick-piers',STYLE.brickDeep,q.x,b.height*.56,q.z,.62,b.height*.77,.20,e.yaw);
          const q2=edgePoint(e,e.length*phase,.24);
          put('brick-pier-highlight',STYLE.brickStrap,q2.x,b.height*.56,q2.z,
              .24,b.height*.77,.13,e.yaw);
        }
      }
    }
    // A low glass belt with deeper vertical frames differentiates the short link.
    if(b.key==='connectingSchool'){
      for(const e of b.edges){
        if(!e.exposed || e.length<4)continue;
        const p=edgePoint(e,0,.25);
        put('link-lower-glazing',STYLE.greenGlass,p.x,1.15,p.z,
            Math.max(1,e.length-.68),1.72,.14,e.yaw);
        for(let i=1;i<Math.ceil(e.length/3);i++){
          const q=edgePoint(e,-e.length*.5+i*3,.39);
          put('link-vertical-mullion',STYLE.bronze,q.x,1.22,q.z,.07,2.0,.17,e.yaw);
        }
        put('link-upper-awning',STYLE.ridgeCap,p.x,2.2,p.z,
            Math.max(1,e.length-.5),.16,.58,e.yaw);
      }
    }
    // Fictional glazed gathering-room motif on the central mass.
    // Skylight is decorative and fully above the solid roof: no school interior is mapped.
    if(b.key==='mainSchool'){
      const cx=origin(b.centroid[0],scale),cz=origin(b.centroid[1],scale),y=b.height+.48;
      const glass=new T.Mesh(new T.CircleGeometry(3.35,48),STYLE.skylight);
      glass.rotation.x=-Math.PI/2;glass.position.set(cx,y,cz);
      detail.add(glass);
      const ring=new T.Mesh(new T.TorusGeometry(3.47,.10,8,48),STYLE.roofBand);
      ring.rotation.x=Math.PI/2;ring.position.set(cx,y+.06,cz);detail.add(ring);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        const ray=new T.Mesh(new T.BoxGeometry(.075,.06,3.35),STYLE.roofBand);
        ray.position.set(cx+Math.sin(a)*1.67,y+.08,cz+Math.cos(a)*1.67);
        ray.rotation.y=a;detail.add(ray)
      }
    }
    // Rooftop box forms deliberately abstract, with a shallow screened enclosure.
    if(b.key==='southSchool'||b.key==='eastSchool'){
      const cx=origin(b.centroid[0],scale),cz=origin(b.centroid[1],scale);
      const v=new T.Mesh(new T.BoxGeometry(3.7,.68,2.4),STYLE.roofShade);
      v.position.set(cx,b.height+.66,cz);detail.add(v);
      const cap=new T.Mesh(new T.BoxGeometry(4.0,.13,2.7),STYLE.awning);
      cap.position.set(cx,b.height+1.04,cz);detail.add(cap);
      // Four screened vent slats add scale without mapping real rooftop equipment.
      for(let j=-1;j<=1;j++){
        put('roof-screen-slats',STYLE.bronze,cx+j*.68,b.height+.54,cz+1.32,.09,.75,.15,0);
      }
      if(b.key==='eastSchool'){
        // Broad, neutral-height mechanical housing set behind the parapet.
        const housing=new T.Mesh(new T.BoxGeometry(5.7,.8,3.1),STYLE.roofShade);
        housing.position.set(cx+3,b.height+.78,cz-2.4);detail.add(housing);
        const visor=new T.Mesh(new T.BoxGeometry(6.0,.14,3.3),STYLE.ridgeCap);
        visor.position.set(cx+3,b.height+1.25,cz-2.4);detail.add(visor);
      }
    }
  }
  const metrics={windows:plan.totalWindows,bayCount:plan.buildings.reduce((n,b)=>n+b.edges.reduce((v,e)=>v+e.bayCount,0),0),
    buildingCount:plan.buildings.length,edges:plan.facadeEdges,instancedBatches:0,instances:0,stage:'2B'};
  for(const [name,bin] of batches){
    const ins=new T.InstancedMesh(geometry,bin.material,bin.parts.length);
    ins.name='PHASE2_'+name;
    for(let i=0;i<bin.parts.length;i++){
      const p=bin.parts[i];
      v.position.set(p.x,p.y,p.z);v.rotation.set(0,p.yaw,0);v.scale.set(p.w,p.h,p.d);v.updateMatrix();
      ins.setMatrixAt(i,v.matrix);
    }
    ins.instanceMatrix.needsUpdate=true;ins.frustumCulled=false;detail.add(ins);
    metrics.instancedBatches++;metrics.instances+=bin.parts.length;
  }
  return {
    root,shell,detail,metrics,plan,
    setDetailed(value){detail.visible=!!value;return detail.visible},
    setMaterialProfile(profile){return materials.setProfile(profile)},
    getMaterialProfile(){return materials.getProfile()},
    getMaterialInfo(){return {profile:materials.getProfile(),textures:materials.getTextureCount()}},
    dispose(){
      root.traverse(o=>{
        if(!o.isMesh&&!o.isInstancedMesh)return;
        // The shared architecture materials are retained; dispose per-object geometries.
        if(o.geometry!==geometry)o.geometry?.dispose();
      });
      geometry.dispose();materials.dispose();scene.remove(root)
    }
  };
}