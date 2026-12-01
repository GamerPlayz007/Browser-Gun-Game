/**
 * Campus Commons Phase 6: fictional, non-combat transport scene plan.
 * Positions are design choices within abstract diagram zones; these are NOT
 * measured parking layouts, operating bus routes, gate locations or access maps.
 */
export const TRANSPORT_PROFILE_NAMES=Object.freeze(['Performance','Balanced','Detailed']);
export const TRANSPORT_COLORS=Object.freeze(['#d8e0d9','#a7bec4','#d7b6a1','#8ca4b5','#d7d4bd']);
export const TRANSPORT_PLAN_VERSION='6.0-concept';
export function pointInZone(point,polygon){
 const x=point[0],z=point[1];let inside=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[i],b=polygon[j];
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }
 return inside;
}
export function makeTransportPlan(site,scale=1.38){
 if(!(scale>0) || !site?.frontParking || !site?.sideParking || !site?.bus)
   throw Error('Missing conceptual road-zone footprints');
 const buses=[],cars=[];
 for(let row=0;row<5;row++)for(let lane=0;lane<2;lane++){
   const center=[12.3+lane*7.8,40.5+row*7.15];
   buses.push({id:'bus-'+row+'-'+lane,point:center,yaw:lane===0?0:.055,color:row%2,
     // Dimensions are stylised virtual-game meters.
     width:2.2,length:5.8});
 }
 // Decorative, evenly spaced civilian cars on two schematic parking areas.
 for(let i=0;i<11;i++){
   cars.push({id:'front-car-'+i,area:'front',point:[15.5+i*5.2,92.1+(i%2)*.4],
    yaw:i%2?.04:-.03,color:i%TRANSPORT_COLORS.length,width:1.62,length:3.2});
 }
 for(let i=0;i<9;i++){
   cars.push({id:'side-car-'+i,area:'side',point:[91.3+(i%2)*.25,38+i*5.85],
    yaw:0,color:(i+2)%TRANSPORT_COLORS.length,width:1.62,length:3.2});
 }
 const paintedLines={
   front:Array.from({length:12},(_,i)=>[[13.2+i*5.2,88.3],[13.2+i*5.2,95.7]]),
   side:Array.from({length:10},(_,i)=>[[87.5,35+i*5.8],[95.5,35+i*5.8]]),
   bus:Array.from({length:6},(_,i)=>[[9.5,37+i*7.15],[23.8,37+i*7.15]])
 };
 const roads={
   front:{key:'frontParking',polygon:site.frontParking},
   side:{key:'sideParking',polygon:site.sideParking},
   bus:{key:'bus',polygon:site.bus}
 };
 return {scale,version:TRANSPORT_PLAN_VERSION,isSchematic:true,combatEnabled:false,
   roads,buses,cars,paintedLines,
   streetFixtures:[
     [12,86],[23,87],[65,87],[85,35],[85,62],[84,84],[25,41],[24,70]
   ],
   summary:{buses:buses.length,cars:cars.length,parkingAreas:2,roadAreas:3}
 };
}
export function validateTransportPlan(plan){
 const errors=[];
 if(!plan?.isSchematic||plan.combatEnabled!==false)errors.push('Must stay schematic and non-combat');
 if(plan?.summary?.roadAreas!==3||plan?.summary?.parkingAreas!==2)errors.push('Missing transport zones');
 const buses=plan?.buses??[],cars=plan?.cars??[];
 if(buses.length!==10||cars.length!==20)errors.push('Unexpected vehicle counts');
 const identifiers=new Set();
 for(const vehicle of [...buses,...cars]){
   if(identifiers.has(vehicle.id))errors.push('Duplicate vehicle '+vehicle.id);
   identifiers.add(vehicle.id);
   if(!vehicle.point.every(Number.isFinite)||!(vehicle.width>0&&vehicle.length>vehicle.width))errors.push('Invalid vehicle dimensions');
   const zone=vehicle.id.startsWith('bus-')?plan.roads.bus.polygon:
      vehicle.area==='front'?plan.roads.front.polygon:plan.roads.side.polygon;
   if(!pointInZone(vehicle.point,zone))errors.push('Vehicle outside schematic zone '+vehicle.id);
 }
 if(!Array.isArray(plan.streetFixtures)||plan.streetFixtures.length<4)errors.push('Missing environment fixtures');
 return {valid:errors.length===0,errors,buses:buses.length,cars:cars.length,
   paintedLines:Object.values(plan.paintedLines).reduce((sum,a)=>sum+a.length,0)};
}