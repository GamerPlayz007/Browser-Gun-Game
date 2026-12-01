/**
 * Campus Commons outdoor forecourt.
 * Deliberately fictional, non-combat architecture inspired by reference aesthetics;
 * it is not a geographically accurate model of a real school.
 * Positive Z continues through the atrium's glazed entrance (z=23.8).
 */
import * as T from './vendor/three.module.js';

export function createCampusForecourt(scene) {
  const floorY = 0;
  const mat = (hex, rough=.83, metalness=.01)=>new T.MeshStandardMaterial({color:hex,roughness:rough,metalness});
  const cream=mat('#e3d8c6'), pale=mat('#efe8dc'), ivory=mat('#f6f0e4'),
        ochre=mat('#c6a27c'), brick=mat('#a45b4a'), brickDark=mat('#754436'),
        curb=mat('#d5aa3b'), paving=mat('#aea9a0'), road=mat('#8e938f'),
        roadline=new T.MeshBasicMaterial({color:0xf4f1e5}), green=mat('#51745a'),
        metal=mat('#677b7c',.4,.65), ink=mat('#324446'), white=mat('#f6f5ef'),
        tail=mat('#b3534a'), yellow=mat('#ddb45e'), base=mat('#98928c');
  const windowGlass=new T.MeshPhysicalMaterial({color:0x45686d,transparent:true,opacity:.75,roughness:.2,metalness:.15,depthWrite:false});
  const doorGlass=new T.MeshPhysicalMaterial({color:0x80c6c4,transparent:true,opacity:.36,roughness:.08,metalness:.12,depthWrite:false,side:T.DoubleSide});
  const allMeshes = [];
  function add(geo,m,x,y,z,parent=scene){
    const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;
  }
  const cube=(x,y,z,w,h,d,m,parent)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,parent);
  // Procedural concrete paver/brick pattern, keeping all textures self-contained.
  function tex(painter,w=512,h=512){
    const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
    painter(g,w,h);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
  }
  let seed=45;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  const pavers=tex((c,w,h)=>{
    c.fillStyle='#a8a6a1';c.fillRect(0,0,w,h);
    const px=32,py=24;
    for(let r=0;r<=Math.ceil(h/py);r++)
      for(let col=-1;col<Math.ceil(w/px)+1;col++){
        const x=col*px+((r%2)*px/2),y=r*py;
        const v=Math.floor(rng()*15);c.fillStyle='rgb('+(165+v)+','+(164+v)+','+(158+v)+')';
        c.fillRect(x+1,y+1,px-2,py-2);
        c.fillStyle='rgba(255,255,255,.08)';c.fillRect(x+2,y+2,px-4,2);
      }
  });pavers.repeat.set(8,10);
  const paverMat=new T.MeshStandardMaterial({map:pavers,roughness:1});
  const bricks=tex((c,w,h)=>{
    c.fillStyle='#b69d8a';c.fillRect(0,0,w,h);
    const bw=62,bh=25;
    for(let r=0;r<h/bh;r++) for(let i=-1;i<w/bw+1;i++){
      const off=(r%2)*bw/2,x=i*bw+off,y=r*bh,shade=rng()*32;
      c.fillStyle='rgb('+Math.floor(147+shade)+','+Math.floor(72+shade*.7)+','+Math.floor(60+shade*.7)+')';
      c.fillRect(x+2,y+2,bw-4,bh-4);
      if(rng()>.5){c.fillStyle='#4d363117';c.fillRect(x+4,y+bh/2,bw-8,1)}
    }
  });bricks.repeat.set(2,2);
  const brickMaterial=new T.MeshStandardMaterial({map:bricks,roughness:.95});
  // Outdoor plaza and softer surrounding edge: door remains at same y=0.
  cube(0,-.25,56,93,.47,68,paverMat);
  cube(0,-.33,57,23,.17,63,road);
  cube(-28,-.29,48,22,.12,45,paverMat);
  cube(28,-.29,48,22,.12,45,paverMat);
  // Feature entry elevation: wide brick central volume and cream left/right wings.
  for(const x of [-14.65,14.65]){
    cube(x,6.9,24.27,12.5,13.8,.95,ivory);
    // Raised cream pilasters and roof band echo reference imagery.
    cube(x,13.7,24.72,13.8,.38,1.25,pale);
    cube(x+Math.sign(x)*5.6,7.2,24.8,.48,14.3,1.4,ivory);
  }
  // Brick-and-glass facade above the main entrance, avoids blocking ground-level doorway.
  cube(0,10.6,24.42,16.3,6.4,1.1,brickMaterial);
  cube(0,13.65,24.76,17,.33,1.5,ivory);
  // Facade windows with dark deep frames; no exact real school measurements.
  function windowAt(x,y,z,w=1.68,h=1.55,front=true) {
    const surround=cube(x,y,z,w+.24,h+.25,.19,brickDark);
    cube(x,y,z+.105,w,h,.035,windowGlass);
    cube(x,y,z+.17,.06,h,.06,metal);
    cube(x,y,z+.18,w,.042,.07,metal);
    cube(x,y-h*.51,z+.16,w+.24,.12,.12,ivory);
    return surround;
  }
  for(const x of [-17.8,-14.4,-11.2,11.2,14.4,17.8]){
    for(const y of [3.1,7.4,10.75])windowAt(x,y,24.87,1.85,1.5);
  }
  for(const x of [-5.7,-3.4,0,3.4,5.7])windowAt(x,10.5,25.11,1.45,1.4);
  // Entrance eyebrow and glass lobby portal; accessible center route.
  cube(0,5.8,27.25,15.6,.42,6.0,ivory);
  cube(0,5.53,30.02,14.6,.16,.38,pale);
  cube(-6.5,2.7,27.2,.35,5.25,.35,ivory);
  cube(6.5,2.7,27.2,.35,5.25,.35,ivory);
  cube(0,5.65,29.92,11.3,.5,.18,pale);
  // A generic plaque; not a copy of institutional signage.
  function sign(words,w=768,h=160){
    return tex((c,W,H)=>{
      c.fillStyle='#efe9df';c.fillRect(0,0,W,H);
      c.font='bold 61px Georgia';c.textAlign='center';c.fillStyle='#704d45';c.fillText(words,W/2,H*.65,W-35);
      c.fillStyle='#b67e67';c.fillRect(0,H-8,W,8);
    },w,h);
  }
  const brand=new T.MeshBasicMaterial({map:sign('CAMPUS COMMONS'),side:T.DoubleSide});
  const brandPlane=add(new T.PlaneGeometry(8.8,1.52),brand,0,6.75,25.4);brandPlane.material.depthWrite=false;
  // Accessibly level pathway deliberately continues through two sliding glass leaves.
  cube(0,.035,29.7,5.2,.075,12,ivory);
  for(const x of [-7.3,7.3])for(let step=0;step<3;step++){
    cube(x,.085+step*.06,28.5+step*.95,4.1,.17+step*.12,.93,paverMat);
  }
  cube(-1.43,3,23.94,.085,5.5,.13,metal);
  cube(1.43,3,23.94,.085,5.5,.13,metal);
  cube(0,5.78,23.94,2.85,.13,.2,metal);
  const doorL=new T.Group(),doorR=new T.Group();
  scene.add(doorL,doorR);
  for(const [g,sgn] of [[doorL,-1],[doorR,1]]){
    cube(0,2.75,0,1.25,5.3,.055,doorGlass,g);
    cube(0,5.39,0,1.25,.075,.07,metal,g);
    cube(0,.11,0,1.25,.09,.075,metal,g);
    cube(sgn*.62,2.75,0,.055,5.25,.07,metal,g);
    cube(-sgn*.62,2.75,0,.04,5.25,.06,metal,g);
    cube(-sgn*.35,2.35,.075,.055,.75,.09,metal,g);
  }
  doorL.position.set(-.67,0,24.045);doorR.position.set(.67,0,24.045);
  // Recessed alternate glazing and a vertical ochre volume beside the forecourt.
  cube(-23.4,6.6,34.1,4.9,13.2,18.7,ochre);
  cube(-20.85,6.7,29.5,.25,11,7.3,metal);
  for(const z of [27.5,30,32.5])cube(-20.7,6.2,z,.1,8.5,2.05,windowGlass);
  cube(-28.4,7.1,46,8.7,14.2,36,ochre);
  cube(28,6.6,48,11,13.2,46,cream);
  cube(28,13.1,48,11.5,.5,46.3,ivory);
  // Long wing visible along an original campus-style driveway.
  const sideGlass=new T.MeshStandardMaterial({color:0x4c7672,roughness:.23,metalness:.24});
  for(let z=30;z<70;z+=3.25)for(let y of [3.5,7.3,10.75]){
    cube(22.36,y,z,.23,1.45,1.75,ink);
    cube(22.21,y,z,.12,1.29,1.58,sideGlass);
    cube(22.12,y-.02,z,.04,.045,1.7,metal);
  }
  cube(21.85,1.5,48,.35,2.8,46,cream);
  cube(22.0,13.05,48,.58,.43,46,ivory);
  // Low boundary and planting frame the forecourt, not a precise site perimeter.
  cube(-38,1.3,75,1.1,2.6,32,ochre);
  cube(39,1.3,75,1.1,2.6,32,ochre);
  cube(0,1.2,91,82,2.4,.7,ochre);
  // Parking bays and roadway strips: use instanced meshes to reduce draw calls.
  function batchBox(samples,geo,material){
    const ins=new T.InstancedMesh(geo,material,samples.length);
    const o=new T.Object3D();
    samples.forEach((a,i)=>{o.position.set(...a.pos);o.rotation.set(0,a.ry||0,0);o.scale.set(...(a.scale||[1,1,1]));o.updateMatrix();ins.setMatrixAt(i,o.matrix)});
    ins.instanceMatrix.needsUpdate=true;scene.add(ins);return ins;
  }
  const paint=[],stop=[],numbers=[];
  for(const side of [-1,1]){
    for(let i=0;i<9;i++){
      const z=38+i*4.9,center=side*18.5;
      paint.push({pos:[center,.055,z],scale:[10,.015,.095]});
      paint.push({pos:[side*13.5,.055,z+2.45],scale:[.10,.014,4.8]});
      stop.push({pos:[side*24,.13,z+1.7],scale:[3,.28,.30]});
    }
  }
  for(let z=43;z<87;z+=6.5){
    paint.push({pos:[-.2,.05,z],scale:[.13,.012,2.3]});
    paint.push({pos:[.2,.05,z],scale:[.13,.012,2.3]});
  }
  batchBox(paint,new T.BoxGeometry(1,1,1),roadline);
  batchBox(stop,new T.BoxGeometry(1,1,1),yellow);
  // Curb strips.
  cube(-12.8,.13,62,.22,.25,49,curb);
  cube(12.8,.13,62,.22,.25,49,curb);
  cube(-34,.12,66,.24,.22,42,curb);
  cube(34,.12,66,.24,.22,42,curb);
  // Planters / foliage.
  const trunk=mat('#715f45'),leaf1=mat('#507e4c'),leaf2=mat('#668d57'),leaf3=mat('#819e68'),soil=mat('#675e4d');
  function tree(x,z,h=4.6){
    cube(x,.27,z,3,.5,3,ochre);
    cube(x,.55,z,2.68,.08,2.68,soil);
    const t=add(new T.CylinderGeometry(.16,.27,h*.53,7),trunk,x,h*.28+.45,z);
    for(let j=0;j<7;j++){
      const a=j*2.399,zx=x+Math.sin(a)*(.75+(j%2)*.43),
            zz=z+Math.cos(a)*(.75+(j%2)*.43),high=h*.75+(j%3)*.23;
      const crown=add(new T.IcosahedronGeometry(.78+(j%3)*.2,1),[leaf1,leaf2,leaf3][j%3],zx,high,zz);
      crown.scale.y=.75;
    }
    return t;
  }
  for(let z=36;z<=83;z+=8.8){tree(-34,z,4.5);tree(35,z,4.7)}
  for(const [x,z] of [[-16,34],[16,35],[-16,84],[16,82]])tree(x,z,3.3);
  // Street lamps, modest site-scale objects.
  const lampHead=mat('#626c6a',.4,.55);
  for(const x of [-30,30])for(const z of [42,64,84]){
    add(new T.CylinderGeometry(.08,.12,7.4,8),lampHead,x,3.7,z);
    cube(x,7.35,z+.48,1.15,.16,.55,lampHead);
    cube(x,7.24,z+.52,1.01,.025,.38,ivory);
  }
  // Parked cars are fictional simple models for spatial recognition, not accurately identified vehicles.
  const carPaint=[mat('#627a8a',.34,.47),mat('#c3c4bf',.38,.49),mat('#7c443f',.3,.55),mat('#3b4348',.3,.45)];
  function car(x,z,idx=0,angle=0){
    const g=new T.Group();g.position.set(x,.18,z);g.rotation.y=angle;scene.add(g);
    cube(0,.63,0,2.0,.65,4.45,carPaint[idx%4],g);
    cube(0,1.15,-.18,1.85,.52,2.55,carPaint[idx%4],g);
    cube(0,1.2,-.4,1.87,.43,1.8,windowGlass,g);
    for(const xx of [-1.06,1.06])for(const zz of [-1.48,1.48]){
      const wheel=add(new T.CylinderGeometry(.42,.42,.21,12),ink,xx,.37,zz,g);wheel.rotation.z=Math.PI/2;
      const rim=add(new T.CylinderGeometry(.23,.23,.22,10),metal,xx*1.11,.37,zz,g);rim.rotation.z=Math.PI/2;
    }
    cube(0,.62,2.24,1.5,.18,.06,tail,g);
    cube(0,.62,-2.24,1.5,.18,.06,ivory,g);
  }
  for(const [i,x,z] of [[0,-19,43],[1,-19,63],[2,19,54],[3,19,74]])car(x,z,i,i%2?Math.PI:.12);
  // Ambient sunlight above the outdoors.
  const outdoor=new T.DirectionalLight(0xfff2d9,.75);outdoor.position.set(-33,34,80);scene.add(outdoor);
  let aperture=0;
  function tick(dt,player){
    const near=player && Math.abs(player.x)<4.3 && Math.abs(player.z-24)<5;
    aperture+=(Number(near)-aperture)*Math.min(1,dt*4.2);
    doorL.position.x=-.67-1.28*aperture;
    doorR.position.x=.67+1.28*aperture;
    return aperture;
  }
  function region(pos){return pos.z>25?'ENTRANCE PLAZA':'ATRIUM LOBBY'}
  return {tick,region,doors:[doorL,doorR]};
}
