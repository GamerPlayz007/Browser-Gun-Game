/**
 * Campus Commons / Phase 5 recreation concept.
 * Not a measured school plan. Coordinates are from the existing fictional,
 * non-combat, normalised 100 x 100 zone sketch.
 */
export const RECREATION_FEATURES = Object.freeze({
  open: [
    {id:'swing', type:'swings', u:.18, v:.44, radius:2.25},
    {id:'climber',type:'climber',u:.49,v:.43,radius:2.6},
    {id:'seesaw',type:'seesaw',u:.79,v:.52,radius:1.75},
    {id:'bench-north',type:'bench',u:.30,v:.12,radius:1.3},
    {id:'bench-south',type:'bench',u:.70,v:.86,radius:1.3},
    {id:'planter-a',type:'planter',u:.06,v:.16,radius:.8},
    {id:'planter-b',type:'planter',u:.94,v:.83,radius:.8}
  ],
  covered: [
    {id:'picnic-a',type:'picnic',u:.23,v:.49,radius:1.85},
    {id:'picnic-b',type:'picnic',u:.70,v:.48,radius:1.85},
    {id:'reading-nook',type:'nook',u:.47,v:.78,radius:1.5},
    {id:'shrub-1',type:'planter',u:.08,v:.16,radius:.7},
    {id:'shrub-2',type:'planter',u:.90,v:.83,radius:.7}
  ]
});
export function lerpPolygonQuad(poly,u,v){
 if(!Array.isArray(poly)||poly.length!==4)throw Error('Expected 4-corner conceptual zone');
 const [a,b,c,d]=poly;
 const t=(x,y,z,w)=>x*(1-u)*(1-v)+y*u*(1-v)+z*u*v+w*(1-u)*v;
 return [t(a[0],b[0],c[0],d[0]),t(a[1],b[1],c[1],d[1])];
}
export function planRecreationZones(site,scale=1.38){
 if(!(scale>0) || !site?.kids || !site?.coveredPlay)throw Error('Missing conceptual recreation footprints');
 const zones=[
  {id:'open',name:'Outdoor play area',poly:site.kids},
  {id:'covered',name:'Covered recreation',poly:site.coveredPlay}
 ];
 return {
  scale,isSchematic:true,combatEnabled:false,
  zones:zones.map(zone=>({
    ...zone,
    features:RECREATION_FEATURES[zone.id].map(p=>({
      ...p,point:lerpPolygonQuad(zone.poly,p.u,p.v)
    }))
  }))
 };
}
function pointInPolygon(point,polygon){
 let ok=false;const x=point[0],z=point[1];
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[i],b=polygon[j];
  if((a[1]>z)!==(b[1]>z) &&
     x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])ok=!ok;
 }
 return ok;
}
export function validateRecreationPlan(plan){
 const errors=[];
 if(!plan?.isSchematic || plan?.combatEnabled!==false)errors.push('Must be conceptual and non-combat');
 if(plan?.zones?.length!==2)errors.push('Need both recreation zones');
 const ids=new Set();
 for(const zone of plan?.zones||[]){
  if(zone.poly.length!==4)errors.push(zone.id+' not a quad');
  if(!zone.features.length)errors.push(zone.id+' empty');
  for(const feature of zone.features){
   if(ids.has(feature.id))errors.push('Duplicate feature '+feature.id);ids.add(feature.id);
   if(!(feature.u>0&&feature.u<1&&feature.v>0&&feature.v<1))errors.push('Invalid normalized point '+feature.id);
   if(!feature.point.every(Number.isFinite))errors.push('Non-finite point '+feature.id);
   if(!pointInPolygon(feature.point,zone.poly))errors.push('Feature outside conceptual polygon '+feature.id);
  }
 }
 return {valid:errors.length===0,errors,zoneCount:plan.zones.length,featureCount:ids.size};
}