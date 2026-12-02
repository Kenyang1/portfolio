/**
 * Offline visualization data for Kenyang Lual's Industrial Robotics labs.
 * Positions in mm; [x,y,z] is right-handed, XY horizontal, +Z up.
 * t is a playback second, not measured controller time.
 * No sockets, tool interfaces, GPIO, or live controller commands are used.
 */
const SQRT3 = Math.sqrt(3);
const deltaBase = 220;
const deltaPlatform = 60;
const radius = 50;
const heightZ = -347.65;
const rodLength = 216;
const circleSegments = 100;
const radialSegments = 20;
const stepsPerMm = 647 / 25.4;
const triangleXY = side => [[-side/2, -side*SQRT3/6], [side/2, -side*SQRT3/6], [0, side*SQRT3/3]];
const railXY = triangleXY(deltaBase);
const platformJointXY = triangleXY(deltaPlatform);

/**
 * Parsed from linear_delta_with_circle_final_project.ino, lines 64–89,
 * 382–409 and 490–530. Values are distinct from any earlier classroom
 * exercise's geometry. Model origin = the top carriage-home plane.
 */
export const deltaSpec = {
  name: 'Linear Delta · Circle trace',
  radius, heightZ, railXY, platformJointXY, rodLength,
  baseSide: deltaBase, platformSide: deltaPlatform,
  circleSegments, radialSegments, stepsPerMm,
  notes: 'Read-only geometric replay; not measured robot telemetry. Both radial moves are commanded by the source; the sketch has no pen-lift event.',
};

/** One model point. This geometry is algebraically identical to IPK_L1–3. */
function deltaPoint(x, y, phase, t) {
  const z = heightZ;
  const carriageHeights = railXY.map(([rx,ry],j) => {
    const [sx,sy] = platformJointXY[j];
    const dx=x+sx-rx, dy=y+sy-ry;
    const h2=rodLength**2-dx**2-dy**2;
    if (h2 < 0) throw new RangeError('Circle sample is geometrically unreachable');
    const h=Math.sqrt(h2);
    const L=z+h>0?z-h:z+h;
    if (L>=0) throw new RangeError('Circle sample is not below carriage home');
    return L;
  });
  return {
    t, phase, platform:[x,y,z],
    carriages:railXY.map(([rx,ry],j)=>[rx,ry,carriageHeights[j]]),
    carriageSteps:carriageHeights.map(h=>Math.sign(h)*Math.round(Math.abs(h*stepsPerMm))),
  };
}

export const deltaFrames = [deltaPoint(0,0,'center',0)];
for (let i=1;i<=radialSegments;i++) {
  deltaFrames.push(deltaPoint(radius*i/radialSegments,0,'lead-in',1.5*i/radialSegments));
}
for (let i=1;i<=circleSegments;i++) {
  const a = Math.PI*2*i/circleSegments;
  deltaFrames.push(deltaPoint(radius*Math.cos(a),i===circleSegments?0:radius*Math.sin(a),'circle',1.5+7.5*i/circleSegments));
}
for (let i=1;i<=radialSegments;i++) {
  deltaFrames.push(deltaPoint(radius*(1-i/radialSegments),0,'return',9+1.5*i/radialSegments));
}

/**
 * ABB RAPID, Project 5_6 Palletizing Exercise ABB (1).txt:
 * parameters lines 40–167; work object origin line 193; taught points
 * lines 112–113; phase ordering and pose adjustments lines 459–561.
 * The camera work-object transform is deliberately not applied: these are
 * work-object coordinates, not model-base coordinates. Vision inputs below
 * are explicit synthetic samples (the camera returns one detection per image).
 */
const boxHeight = 32;
const PLACE_ANGLE = 90;
const ANGLE_SIGN = -1;
const COLS = 2;
const BOXES = 4;
const PICK_Z_OFFSET = -3;
const PLACE_Z_OFFSET = 1;
const APPROACH_EMPTY = 40;
const LIFT_CLEARANCE = 30;
const LOADED = boxHeight+LIFT_CLEARANCE;
const SLOT_EXTRA_GAP = 3;
const origin=[-1.52,0.38,-0.01];
const taughtSlots=[[-925.816,301.251,29.5218],[-874.66,301.618,30.8717]];
const detections = [[-40,-47,-29],[10,70,44],[49,-85,-76],[-11,141,18]];
const pickSites=detections.map(([x,y])=>[x+origin[0],y+origin[1],origin[2]+boxHeight+PICK_Z_OFFSET]);
const slotOffsetX=taughtSlots[1][0]-taughtSlots[0][0], slotOffsetY=taughtSlots[1][1]-taughtSlots[0][1];
const slotDistance=Math.hypot(slotOffsetX,slotOffsetY);
const slots=Array.from({length:BOXES},(_,i)=>{
  const col=i%COLS, layer=Math.floor(i/COLS);
  const [x,y,z]=taughtSlots[col];
  return [x+(col?SLOT_EXTRA_GAP*slotOffsetX/slotDistance:0),
    y+(col?SLOT_EXTRA_GAP*slotOffsetY/slotDistance:0),z+layer*boxHeight+PLACE_Z_OFFSET];
});

export const abbSpec = {
  name:'ABB · Vision-guided palletizing',
  boxHeight, boxCount:BOXES, columns:COLS, layers:BOXES/COLS,
  pickSites, slots, detections, taughtSlots, placeAngle:PLACE_ANGLE,
  homeTCP:[-490,132,165], frame:'camera work-object',
  notes:'Placement coordinates reproduce the taught RAPID targets; pick detections are illustrative. Browser joint interpolation and playback durations are explanatory, not ABB controller simulation or measured telemetry.',
};

const over=([x,y,z],dz)=>[x,y,z+dz];
const angle=n=>{
  const wrapped=((n+180)%360+360)%360-180;
  return wrapped===-180?180:wrapped;
};
const lerp=(a,b,u)=>a+(b-a)*u;
let time=0;
export const abbFrames=[{t:0,tcp:abbSpec.homeTCP,phase:'ready',part:0,grip:false,yaw:-detections[0][2],toolYaw:0,placed:0}];

function phaseTo(tcp,duration,phase,part,grip,yaw,toolYaw,placed) {
  const prev=abbFrames.at(-1);
  const count=Math.ceil(duration*20);
  for(let k=1;k<=count;k++){
    const u=k/count;
    const s=phase==='transfer' || phase==='approach' ? u*u*(3-2*u):u;
    abbFrames.push({
      t:time+u*duration,
      tcp:k===count?[...tcp]:tcp.map((x,i)=>lerp(prev.tcp[i],x,s)),
      phase,part,grip,yaw:prev.part===part?lerp(prev.yaw,yaw,s):yaw,
      toolYaw:lerp(prev.toolYaw,toolYaw,s),placed,
    });
  }
  time+=duration;
}

for(let i=0;i<BOXES;i++){
  const pick=pickSites[i], place=slots[i];
  const sensAngle=detections[i][2];
  const startYaw=ANGLE_SIGN*sensAngle;
  const turn=angle(PLACE_ANGLE-ANGLE_SIGN*sensAngle);
  phaseTo(over(pick,APPROACH_EMPTY),0.95,'approach',i,false,startYaw,0,i);
  phaseTo(pick,0.43,'lower-to-pick',i,false,startYaw,0,i);
  phaseTo(pick,0.50,'suction-on',i,true,startYaw,0,i);
  phaseTo(over(pick,LOADED),0.48,'lift',i,true,startYaw,0,i);
  phaseTo(over(place,LOADED),1.15,'transfer',i,true,startYaw+turn,turn,i);
  phaseTo(place,0.51,'lower-to-place',i,true,startYaw+turn,turn,i);
  phaseTo(place,0.40,'release',i,false,PLACE_ANGLE,turn,i+1);
  phaseTo(over(place,APPROACH_EMPTY),0.44,'retreat',i,false,PLACE_ANGLE,turn,i+1);
}
