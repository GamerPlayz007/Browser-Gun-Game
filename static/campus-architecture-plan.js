/**
 * Campus Commons Phase 2 — abstract facade layout planner.
 * Uses user-supplied *schematic* zone polygons, NOT surveyed school plans.
 * The windows and cladding are deliberately invented for a fictional
 * non-combat social world, not copied from actual building openings.
 */
export const ARCH_BUILDINGS = Object.freeze([
  {key:"southSchool",name:"South wing",heightKey:"southSchool",accent:"brick",bayWidth:3.65},
  {key:"eastSchool",name:"East wing",heightKey:"eastSchool",accent:"cream",bayWidth:3.75},
  {key:"connectingSchool",name:"Link building",heightKey:"connectingSchool",accent:"glass",bayWidth:3.35},
  {key:"mainSchool",name:"Main block",heightKey:"mainSchool",accent:"brick",bayWidth:3.55}
]);
export const PHASE2_LIMITS = Object.freeze({minWindowWidth:1.4,maxBaysPerWall:24,maxWindowCount:260,facadeMargin:1.05});
export function signedArea(poly){
  let area=0;
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    area+=a[0]*b[1]-b[0]*a[1];
  }
  return area*.5;
}
function insidePoly(x,z,poly){
  let ok=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const xi=poly[i][0],zi=poly[i][1],xj=poly[j][0],zj=poly[j][1];
    if((zi>z)!==(zj>z) && x<(xj-xi)*(z-zi)/(zj-zi)+xi)ok=!ok;
  }
  return ok;
}
function edgeDefinition(a,b,centroid,scale){
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  const dx=(b[0]-a[0])*scale,dz=(b[1]-a[1])*scale;
  const length=Math.hypot(dx,dz);
  if(length<.01)return null;
  const alongX=dx/length,alongZ=dz/length;
  let nx=-alongZ,nz=alongX;
  const towardX=(x-centroid[0]),towardZ=(z-centroid[1]);
  if(nx*towardX+nz*towardZ<0){nx=-nx;nz=-nz}
  return {x,z,length,alongX,alongZ,nx,nz,yaw:Math.atan2(nx,nz)};
}
export function planCampusArchitecture(plan, options={}){
  const scale=options.scale??1.38;
  const maxWindows=options.maxWindows??PHASE2_LIMITS.maxWindowCount;
  const buildings=[];
  let totalWindows=0;
  for(const def of ARCH_BUILDINGS){
    const polygon=plan[def.key];
    const height=plan.buildingHeightUnits[def.heightKey];
    if(!Array.isArray(polygon)||polygon.length<3||!(height>3))throw new Error("Invalid architecture footprint: "+def.key);
    const centroid=polygon.reduce((acc,v)=>[acc[0]+v[0]/polygon.length,acc[1]+v[1]/polygon.length],[0,0]);
    const floors=Math.max(1,Math.min(3,Math.round(height/3.0)));
    const edges=[];
    for(let i=0;i<polygon.length;i++){
      const a=polygon[i],b=polygon[(i+1)%polygon.length];
      const edge=edgeDefinition(a,b,centroid,scale);
      if(!edge)continue;
      // Suppress windows on edges that face another solid conceptual wing.
      const testX=edge.x+edge.nx*(.8/scale),testZ=edge.z+edge.nz*(.8/scale);
      const exposed=!ARCH_BUILDINGS.some(other=>other.key!==def.key&&insidePoly(testX,testZ,plan[other.key]));
      const bayCount=Math.max(0,Math.min(PHASE2_LIMITS.maxBaysPerWall,Math.floor((edge.length-PHASE2_LIMITS.facadeMargin*2)/def.bayWidth)));
      const windows=[];
      if(exposed && bayCount>0){
        const step=(edge.length-PHASE2_LIMITS.facadeMargin*2)/bayCount;
        const west=-edge.length*.5+PHASE2_LIMITS.facadeMargin;
        for(let f=0;f<floors;f++){
          const y=1.77+f*2.65;
          if(y+1.0>height-.32)continue;
          for(let bay=0;bay<bayCount;bay++){
            if(totalWindows>=maxWindows)break;
            const t=west+(bay+.5)*step;
            const normX=(edge.x-50)*scale+edge.alongX*t;
            const normZ=(edge.z-50)*scale+edge.alongZ*t;
            const width=Math.min(2.1,step-.38);
            if(width<PHASE2_LIMITS.minWindowWidth)continue;
            windows.push({x:normX,z:normZ,y,width,height:1.43,floor:f,bay,accent: def.accent,
              nx:edge.nx,nz:edge.nz,yaw:edge.yaw});
            totalWindows++;
          }
        }
      }
      edges.push({...edge,exposed,bayCount,floors,windows});
    }
    buildings.push({...def,polygon,height,centroid,floors,edges,
      windowCount:edges.reduce((n,e)=>n+e.windows.length,0)});
  }
  return {buildings,totalWindows,facadeEdges:buildings.reduce((n,b)=>n+b.edges.length,0),
    exposedEdges:buildings.reduce((n,b)=>n+b.edges.filter(e=>e.exposed).length,0),
    isSchematic:true,combatEnabled:false};
}
export function validateCampusArchitecture(layout){
  const errors=[];
  if(layout.totalWindows<40 || layout.totalWindows>PHASE2_LIMITS.maxWindowCount)errors.push("Unreasonable window count");
  for(const b of layout.buildings){
    if(!(b.height>3)&&b.windowCount===0)errors.push("Missing building "+b.key);
    for(const e of b.edges){
      if(!Number.isFinite(e.yaw)||!Number.isFinite(e.length))errors.push("Bad edge in "+b.key);
      for(const w of e.windows){
        if(!(w.width>=PHASE2_LIMITS.minWindowWidth&&w.y>0&&w.y+w.height*.5<b.height))
          errors.push("Out-of-bounds window in "+b.key);
      }
    }
  }
  return {valid:!errors.length,errors,windowCount:layout.totalWindows,
    buildings:layout.buildings.length,facadeEdges:layout.facadeEdges};
}