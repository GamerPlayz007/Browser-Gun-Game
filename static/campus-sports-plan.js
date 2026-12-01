/**
 * Campus Commons — Phase 4 Sports Complex planning.
 * All coordinates are conceptual source-diagram units, not measurements.
 * Designed as a peaceful, non-combat sports/recreation area.
 */
export function sportsStadiumOutline(center,radius,totalLength,segments=32){
 if(!(radius>0 && totalLength>2*radius))throw Error("Invalid stadium parameters");
 const half=totalLength/2-radius, [cx,cz]=center, pts=[];
 for(let i=0;i<=segments;i++){
   const a=Math.PI+i*Math.PI/segments;
   pts.push([cx+Math.cos(a)*radius,cz-half+Math.sin(a)*radius]);
 }
 for(let i=0;i<=segments;i++){
   const a=i*Math.PI/segments;
   pts.push([cx+Math.cos(a)*radius,cz+half+Math.sin(a)*radius]);
 }
 return pts;
}
export function centroid2D(poly) {
 return poly.reduce((v,p)=>[v[0]+p[0]/poly.length,v[1]+p[1]/poly.length],[0,0]);
}
function edgeLength(a,b,s){return Math.hypot((a[0]-b[0])*s,(a[1]-b[1])*s)}
export function makeSportsPlan(site,scale=1.38) {
 if(!site?.fieldTrack||!site?.pool||!site?.court)throw Error("Sports footprints missing");
 const track=site.fieldTrack;
 const width=track.outerRadius*2,innerWidth=track.fieldRadius*2;
 const court=site.court, pool=site.pool,water=site.poolWater;
 const courtLength=edgeLength(court[0],court[1],scale);
 const courtWidth=edgeLength(court[0],court[3],scale);
 const courtYaw=-Math.atan2(court[1][1]-court[0][1],court[1][0]-court[0][0]);
 const pitchLength=track.fieldLength, pitchWidth=innerWidth;
 const stadiumTracks=[track.outerRadius-.23,track.outerRadius-1.47,track.outerRadius-2.71,track.outerRadius-3.95];
 return {
  scale,track,pitchLength,pitchWidth,
  outerTrack:sportsStadiumOutline(track.center,track.outerRadius,track.totalLength,44),
  innerTrack:sportsStadiumOutline(track.center,track.fieldRadius,track.fieldLength,44),
  laneOutlines:stadiumTracks.map(r=>sportsStadiumOutline(track.center,r,track.totalLength-2*(track.outerRadius-r),44)),
  fieldStripes:10,
  court:{polygon:court,center:centroid2D(court),length:courtLength,width:courtWidth,yaw:courtYaw},
  pool:{polygon:pool,water,center:centroid2D(pool),laneCount:4},
  isSurveyed:false,combatEnabled:false
 };
}
export function validateSportsPlan(p){
 const issues=[];
 if(p.isSurveyed!==false||p.combatEnabled!==false)issues.push("Must remain conceptual non-combat");
 if(p.outerTrack.length<50||p.innerTrack.length!==p.outerTrack.length)issues.push("Track must have closed consistent samples");
 if(p.laneOutlines.length!==4||p.laneOutlines.some(l=>l.length!==p.outerTrack.length))issues.push("Incomplete running lanes");
 if(!(p.pitchLength>p.pitchWidth&&p.pitchWidth>10))issues.push("Invalid field dimensions");
 if(!(p.court.length>10&&p.court.width>10))issues.push("Invalid covered court");
 if(p.pool.water.length!==4||p.pool.laneCount!==4)issues.push("Invalid pool water");
 const values=[p.scale,p.court.yaw,p.court.length,p.court.width,...p.court.center,...p.pool.center];
 if(values.some(v=>!Number.isFinite(v)))issues.push("Nonfinite sports geometry");
 return {valid:issues.length===0,issues,trackSegments:p.outerTrack.length-1,lanes:p.laneOutlines.length,
  poolLanes:p.pool.laneCount,courtSize:[p.court.length,p.court.width]};
}
