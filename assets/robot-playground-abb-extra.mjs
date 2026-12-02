// Source-derived visualization only. Vision values and display timing are representative.
const offset=([x,y,z],h)=>[x,y,z+h];
const pick=(x,y,z)=>[x-1.52,y+.38,z-.01];
const [S,U,A]=[[-813.422,63.4357,2.72868],[-754.253,65.2927,3.43675],[-811.677,.758052,2.80946]];
const rows=[1,1,1,1,2,3,4,4,4,4],cols=[1,2,3,4,1,1,1,2,3,4];
const tileVision=[[-86,-87,18],[-29,-82,-31],[31,-84,75],[84,-65,-49],[-92,-30,101],[-40,-25,-92],[36,-26,13],[91,-12,42],[-73,35,-19],[38,38,65]];
const tileSlots=cols.map((c,i)=>[S[0]+(c-1)*(U[0]-S[0])/3+(rows[i]-1)*(A[0]-S[0])/3,S[1]+(c-1)*(U[1]-S[1])/3+(rows[i]-1)*(A[1]-S[1])/3,3.80946]);
export const scrabbleSpec={name:'ABB · Scrabble',partKind:'tile',partNames:['S','N','H','U','E','T','A','E','R','O'],boxHeight:4,boxCount:10,columns:4,rows:4,gridRows:rows,gridCols:cols,approachHeight:25,liftHeight:29,placeAngle:0,homeTCP:[-380,72,140],pickSites:tileVision.map(([x,y])=>pick(x,y,2)),detections:tileVision,slots:tileSlots,notes:'Source placement grid and calibrated board anchors; camera detections, arm interpolation, and timing are illustrative.'};
function baseToCamera([x,y,z]){
 const origin=[-328.212,629.549,23.2887],q=[0.00715661,2.89897e-6,7.11999e-6,.999974];
 const norm=Math.hypot(...q),w=q[0]/norm,v=q.slice(1).map(a=>-a/norm),p=[x-origin[0],y-origin[1],z-origin[2]];
 const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
 const t=cross(v,p).map(a=>a*2),c=cross(v,t);
 return p.map((a,i)=>a+w*t[i]+c[i]);
}
const coinVision=[[-72,-59,0],[-30,54,0],[31,-50,0],[72,58,0]];
export const coinSpec={name:'ABB · Coin sorting',partKind:'coin',partNames:['Quarter','Dime','Nickel','Penny'],boxHeight:2,boxCount:4,columns:4,rows:1,approachHeight:25,liftHeight:25,placeAngle:null,homeTCP:baseToCamera([64.35,430.13,269.67]),pickSites:coinVision.map(([x,y])=>pick(x,y,0)),detections:coinVision,slots:[[198.93,491.84,176.06],[134.24,509.12,204.31],[64.25,510.86,204.31],[-21.22,510.85,204.31]].map(baseToCamera),notes:'One sample detection for each denomination. Cup target points come from source; camera detections and joint timing are illustrative.'};
const wrap=a=>((a+180)%360+360)%360-180;
function sequence(spec){
 const isCoin=spec.partKind==='coin';
 const frames=[{t:0,tcp:[...spec.homeTCP],part:0,phase:'ready',grip:false,yaw:-spec.detections[0][2],toolYaw:0,placed:0}];
 let t=0;
 const step=(tcp,dt,phase,part,grip,yaw,toolYaw,placed)=>{
  const prev=frames.at(-1),count=Math.ceil(dt*20);
  for(let j=1;j<=count;j++){
   const u=j/count,s=phase==='transfer'||phase==='approach'?u*u*(3-2*u):u;
   frames.push({t:t+u*dt,tcp:j===count?[...tcp]:tcp.map((v,k)=>prev.tcp[k]+(v-prev.tcp[k])*s),phase,part,grip,yaw:prev.part===part?prev.yaw+(yaw-prev.yaw)*s:yaw,toolYaw:prev.toolYaw+(toolYaw-prev.toolYaw)*s,placed});
  }
  t+=dt;
 };
 for(let i=0;i<spec.boxCount;i++){
  const from=spec.pickSites[i],to=spec.slots[i],start=-spec.detections[i][2],turn=isCoin?0:wrap(spec.placeAngle-start);
  step(offset(from,spec.approachHeight),.7,'approach',i,false,start,0,i);
  step(from,.35,'lower-to-pick',i,false,start,0,i);
  step(from,isCoin?.15:.25,'suction-on',i,true,start,0,i);
  step(offset(from,spec.liftHeight),.35,'lift',i,true,start,0,i);
  step(isCoin?to:offset(to,spec.liftHeight),.9,'transfer',i,true,start+turn,turn,i);
  if(!isCoin)step(to,.35,'lower-to-place',i,true,start+turn,turn,i);
  step(to,isCoin?.1:.2,'release',i,false,isCoin?0:spec.placeAngle,turn,i+1);
  if(!isCoin)step(offset(to,spec.approachHeight),.34,'retreat',i,false,spec.placeAngle,turn,i+1);
 }
 return frames;
}
export const coinFrames=sequence(coinSpec);
export const scrabbleFrames=sequence(scrabbleSpec);
