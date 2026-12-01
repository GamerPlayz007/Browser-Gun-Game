/**
 * CAMPUS COMMONS — Phase 1 site-zone contract.
 * Concept-only coordinates inferred from the supplied schematic, NOT surveyed dimensions.
 * Coordinates are normalized on a 100×100 planning canvas (north is negative Z).
 * No internal routes, emergency layouts or restricted-space information.
 *
 * These footprints are the single source of truth for the 3D blockout.
 * They are deliberately stylised for a social, non-combat game environment.
 */
export const SITE_PLAN_V1 = Object.freeze({
  schema: "campus-commons-site-v1",
  coordinateSystem: "normalized-plan-100",
  source: "user-provided illustrated exterior site plan",
  metricScaleVerified: false,
  north: "-z",
  site: [[8,5],[90,5],[96,32],[96,89],[72,98],[11,98],[4,87]],
  pool: [[25,11],[38,12],[37,23],[23,21]],
  poolWater: [[26,12],[37,13],[36,21],[25,20]],
  court: [[23,25],[39,27],[37,39],[21,37]],
  bus: [[9,35],[25,37],[23,75],[17,86],[6,83]],
  fieldTrack: {center:[52.2,40.4],outerRadius:15.4,totalLength:47.4,fieldRadius:10.5,fieldLength:39.5},
  kids: [[36,59],[62,61],[59,72],[34,69]],
  coveredPlay: [[34,72],[59,73],[59,80],[33,79]],
  southSchool: [[25,77],[60,77],[61,86],[24,86],[21,83]],
  eastSchool: [[68,37],[81,39],[81,48],[78,48],[78,65],[79,75],[61,75],[63,60]],
  connectingSchool: [[60,75],[73,75],[73,86],[61,86]],
  mainSchool: [[73,73],[84,73],[84,89],[73,89]],
  frontParking: [[9,84],[75,84],[83,90],[77,97],[18,97],[7,92]],
  sideParking: [[87,31],[96,32],[96,91],[86,94]],
  buildingHeightUnits: Object.freeze({
    southSchool: 6.5,
    eastSchool: 9.2,
    connectingSchool: 5.6,
    mainSchool: 7.5
  }),
  areas: Object.freeze({
    pool: {name:"Pool zone",focus:[31,15],description:"Pool mass and water plane"},
    court: {name:"Covered court",focus:[29,28],description:"Roofed sports court mass"},
    bus: {name:"Bus yard",focus:[17,61],description:"Concept bus area"},
    field: {name:"Football field & track",focus:[53,42],description:"Oval track and central sports pitch"},
    kids: {name:"Play areas",focus:[49,68],description:"Open and covered play"},
    buildings: {name:"School wings",focus:[72,66],description:"Four simplified building masses"},
    parking: {name:"Parking & drop-off",focus:[46,90],description:"Front and side parking masses"}
  })
});
export function validateCampusPlan(plan=SITE_PLAN_V1) {
  const names=["site","pool","poolWater","court","bus","kids","coveredPlay","southSchool","eastSchool","connectingSchool","mainSchool","frontParking","sideParking"];
  const errors=[];
  for(const name of names){
    const polygon=plan[name];
    if(!Array.isArray(polygon)||polygon.length<3){errors.push(name+": invalid polygon");continue;}
    for(const p of polygon)if(!Array.isArray(p)||p.length!==2||!p.every(v=>Number.isFinite(v)&&v>=0&&v<=100))errors.push(name+": invalid coordinate");
    const area=polygon.reduce((a,p,i)=>{const q=polygon[(i+1)%polygon.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2;
    if(Math.abs(area)<.01)errors.push(name+": zero area");
  }
  const track=plan.fieldTrack;
  if(!(track?.outerRadius>track?.fieldRadius&&track?.totalLength>2*track?.outerRadius))errors.push("track: invalid dimensions");
  return {valid:errors.length===0,errors,polygonCount:names.length};
}
