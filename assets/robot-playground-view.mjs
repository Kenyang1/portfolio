import * as T from './robot-playground-three.module.min.js';
const $=x=>document.getElementById(x);
const stage=$('stage');
const [original,extra]=await Promise.all([import('./robot-playground-motion.mjs'),import('./robot-playground-abb-extra.mjs')].map(p=>p.catch(e=>{console.error(e);return null;})));
const motion={...original,...extra};
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});}
catch{ $('fallback').hidden=false; }
const scene=new T.Scene();const camera=new T.PerspectiveCamera(39,1,.05,120);
scene.add(new T.HemisphereLight(0xe5fcff,0x526764,2.15));
const light=new T.DirectionalLight(0xfff1d3,2.2);light.position.set(-4,9,6);scene.add(light);
const blue=new T.DirectionalLight(0xafdaff,1.7);blue.position.set(5,3,-5);scene.add(blue);
const C={metal:0x35434a,rail:0x203039,light:0xa1b3ba,orange:0xe87924,orangeDark:0xac480f,green:0x8df2bf,base:0x4c6267,ink:0x152630};
const M=(color,roughness=.47,metalness=.09)=>new T.MeshStandardMaterial({color,roughness,metalness});
const m={rail:M(C.rail,.37,.52),edge:M(C.metal),steel:M(C.light,.28,.58),orange:M(C.orange,.38,.22),orangeDark:M(C.orangeDark),rubber:M(C.ink),mint:M(C.green),desk:M(0x9a7048,.8),pad:M(0x3c6174),box:M(0xdab77a),lcd:new T.MeshStandardMaterial({color:0x3367ba,emissive:0x264dac,emissiveIntensity:.95}),plate:new T.MeshPhysicalMaterial({color:0xd2dfe5,transparent:true,opacity:.58,roughness:.22,metalness:.1})};
const boxGeo=new T.BoxGeometry(1,1,1),tubeGeo=new T.CylinderGeometry(1,1,1,12),ballGeo=new T.SphereGeometry(1,18,12);
const up=new T.Vector3(0,1,0),v=(x,y,z)=>new T.Vector3(x,y,z),between=(a,b)=>a.clone().add(b).multiplyScalar(.5);
function mesh(g,mat,parent){const o=new T.Mesh(g,mat);parent.add(o);return o;}
function box(parent,mat,x,y,z,at){const b=mesh(boxGeo,mat,parent);b.scale.set(x,y,z);b.position.copy(at);return b;}
function ball(parent,mat,size,at){const b=mesh(ballGeo,mat,parent);b.scale.set(...(Array.isArray(size)?size:[size,size,size]));b.position.copy(at);return b;}
function rod(parent,mat){return mesh(tubeGeo,mat,parent);}
function setRod(o,a,b,r){
 const dir=b.clone().sub(a);o.position.copy(between(a,b));o.scale.set(r,Math.max(.0001,dir.length()),r);
 if(dir.lengthSq()>.00001)o.quaternion.setFromUnitVectors(up,dir.normalize());
}
function cyl(parent,mat,r,h,p){const o=rod(parent,mat);o.position.copy(p);o.scale.set(r,h,r);return o;}
function plate(parent,mat,pts,y,thick=.055){
 const shape=new T.Shape();pts.forEach((p,i)=>i?shape.lineTo(p.x,-p.z):shape.moveTo(p.x,-p.z));shape.closePath();
 const o=mesh(new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false}),mat,parent);
 o.rotation.x=-Math.PI/2;o.position.y=y;return o;
}
const floor=new T.GridHelper(24,48,0x3c646b,0x2d464c);floor.position.y=-.22;floor.material.transparent=true;floor.material.opacity=.47;scene.add(floor);
let active='delta',model,spec,frames=[],duration=0,cursor=0,playing=false,lastTime,needsDraw=true;
let angle=.76,elev=.48,dist=1,drag=null;
const parsedPhase=s=>String(s||'Ready').replace(/[_-]/g,' ').replace(/^./,x=>x.toUpperCase());
const modes=['delta','abb','coin','scrabble'];
const meta={
 delta:{title:'Linear Delta',summary:'Three vertical carriages move paired linkages so the platform traces a circle.',method:'Circle and carriage positions derived from the Arduino sketch. Frame and pen are illustrative.',metrics:['TOOL X','TOOL Y']},
 abb:{title:'ABB arm',summary:'A suction tool moves four parts from the camera area to two columns with two layers.',method:'Pick sequence and taught slots come from the RAPID exercise. Pickup coordinates are examples and joint poses are illustrative.',metrics:['PARTS PLACED','TOOL YAW']},
 coin:{title:'ABB coin sorting',summary:'The suction cup picks sample coins and drops them in denomination-specific bins.',method:'This replay illustrates the lab’s camera-based classification. Coin detections are examples; joint poses are not controller telemetry.',metrics:['COINS SORTED','CURRENT COIN']},
 scrabble:{title:'ABB Scrabble tiles',summary:'The suction cup lifts letter tiles and places them in the layout from the class exercise.',method:'The layout follows the exercise data. Tile spread, robot body and interpolated joint poses are illustrative.',metrics:['TILES PLACED','CURRENT TILE']},

};
const fmt=n=>String(Math.floor(n/60))+':'+String(Math.floor(n%60)).padStart(2,'0');
function sample(t){
 let low=0,high=frames.length-1;
 while(high-low>1){const n=(high+low)>>1;if(frames[n].t<=t)low=n;else high=n;}
 const a=frames[low],b=frames[high],p=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t||1)));
 const mix=(a,b)=>a+(b-a)*p;
 const blend=(x,y)=>x.map((q,i)=>mix(q,y[i]));
 const step=p>=.999999?b:a;
 if(active==='delta')return {...step,platform:blend(a.platform,b.platform),carriages:a.carriages.map((r,i)=>blend(r,b.carriages[i])),index:p>=.999999?high:low};
 return {...step,t,tcp:blend(a.tcp,b.tcp),yaw:mix(a.yaw||0,b.yaw||0)};
}
function getDelta(spec,rows){
 const g=new T.Group();scene.add(g);const scale=.012;
 const zOf=d=>d*scale+5.62, p=(a)=>v(a[0]*scale,zOf(a[2]),-a[1]*scale);
 const railXY=spec.railXY.map(a=>p([...a.slice(0,2),0]));
 const joints=spec.platformJointXY.map(a=>v(a[0]*scale,0,-a[1]*scale));
 const outer=railXY.map(a=>a.clone().multiplyScalar(1.15));let rods=[],cars=[],ends=[];
 for(let k=0;k<3;k++){
  const a=railXY[k];const col=m.rail;
  box(g,col,.23,5.48,.23,v(a.x,2.82,a.z));
  const groove=box(g,m.steel,.035,5.22,.035,v(a.x*.94,2.83,a.z*.94));
  groove.rotation.y=k*2.094;
  const foot=cyl(g,m.edge,.23,.13,v(a.x,.18,a.z));
  const car=box(g,m.steel,.30,.23,.29,v(a.x,3,a.z));cars.push(car);
  ends.push([ball(g,m.edge,.062,v(0,0,0)),ball(g,m.edge,.062,v(0,0,0))]);
  rods.push([rod(g,m.edge),rod(g,m.edge)]);
 }
 for(let k=0;k<3;k++){
  const a=outer[k],b=outer[(k+1)%3];
  for(const y of [.29,5.52]){
   const span=a.distanceTo(b),r=box(g,m.rail,span,.15,.18,v((a.x+b.x)/2,y,(a.z+b.z)/2));r.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);
  }
 }
 const base=plate(g,m.edge,outer,.16,.10);
 const surface=zOf(spec.heightZ)-.22;
 const board=box(g,M(0x465e61,.6),2.14,.055,2.14,v(0,surface-.038,0));
 for(const x of [-.83,.83])for(const z of [-.83,.83])box(g,m.edge,.075,surface-.33,.075,v(x,(surface+.23)/2,z));
 const table=box(g,m.desk,4.22,.18,3.45,v(0,.015,0));
 const electronics=box(g,M(0x267449),.72,.075,.43,v(.55,.40,.63));
 const lcd=box(g,m.lcd,.47,.042,.17,v(.55,.46,.68));for(let j=0;j<7;j++)box(g,m.steel,.028,.05,.048,v(.29+j*.076,.459,.46));
 const platform=plate(g,m.plate,joints,0,.065),pen=cyl(g,m.steel,.036,.29,v(0,0,0)),tip=cyl(g,m.mint,.032,.07,v(0,0,0));
 const trailGeom=new T.BufferGeometry(),trailData=new Float32Array(rows.length*3);
 rows.forEach((q,i)=>{const w=p(q.platform);trailData.set([w.x,surface+.01,w.z],i*3);});
 trailGeom.setAttribute('position',new T.BufferAttribute(trailData,3));trailGeom.setDrawRange(0,0);
 const trail=new T.Line(trailGeom,new T.LineBasicMaterial({color:0x8affcf,depthTest:true}));trail.frustumCulled=false;g.add(trail);
 const trailStart=0; // includes radial entry and return moves commanded by the sketch
 return {g,target:v(0,2.72,0),radius:10.7,set(q){
  const t=p(q.platform);platform.position.copy(t);pen.position.copy(t).add(v(0,-.075,0));tip.position.copy(t).add(v(0,-.227,0));
  for(let k=0;k<3;k++){
   const car=p(q.carriages[k]);cars[k].position.copy(car);
   const joint=t.clone().add(joints[k]);const tangent=v(-railXY[k].z,0,railXY[k].x).normalize().multiplyScalar(.081);
   for(let h=0;h<2;h++){
    const f=h===0?1:-1;const j=joint.clone().addScaledVector(tangent,f),c=car.clone().addScaledVector(tangent,f);
    setRod(rods[k][h],c,j,.028);ends[k][h].position.copy(j);
   }
  }
  trailGeom.setDrawRange(trailStart,Math.max(0,q.index-trailStart+1));
 }};
}
function getAbb(spec,rows){
 const g=new T.Group();scene.add(g);
 const valid=rows.map(r=>r.tcp);const mid=(j)=>(Math.min(...valid.map(a=>a[j]))+Math.max(...valid.map(a=>a[j])))/2;
 const cx=mid(0),cy=mid(1);
 const scale=.006;
 const p=a=>v((a[0]-cx)*scale,(a[2]||0)*scale,-(a[1]-cy)*scale);
 const kind=spec.partKind||'box', isCoin=kind==='coin', isTile=kind==='tile';
 const baseXZ=v(.22,0,-1.93);
 const shoulder=v(baseXZ.x,1.05,baseXZ.z);
 box(g,m.desk,6.72,.21,4.90,v(0,-.112,0));
 const lower=cyl(g,m.orangeDark,.55,.24,baseXZ.clone().add(v(0,.115,0)));
 const rot=cyl(g,m.orange,.40,.30,baseXZ.clone().add(v(0,.33,0)));
 const body=box(g,m.orange,.57,.65,.54,baseXZ.clone().add(v(0,.63,0)));
 const sj=ball(g,m.orange,.39,shoulder);
 // Photo reference: the googly eye stickers are on the large round shoulder housing, not the wrist.
 const disk=ball(g,m.orangeDark,[.285,.28,.095],v(0,0,0));
 const eyeRig=new T.Group();g.add(eyeRig);
 const shell=M(0xf7f3e8,.30,.02), pupilMat=M(0x141419,.30,.06), eyes=[];
 for(let i=0;i<2;i++){
  const side=2*i-1, x=side*.106, y=i===0?.028:.035;
  ball(eyeRig,m.steel,[.101,.111,.033],v(x,y,0));
  ball(eyeRig,shell,[.092,.102,.041],v(x,y,.017));
  const pupil=ball(eyeRig,pupilMat,[.041,.044,.028],v(x,y-.022,.056));
  eyes.push({pupil,x,y});
 }

 const armA=rod(g,m.orange),armB=rod(g,m.orange),elbow=ball(g,m.orange,.27,v(0,0,0));
 const cover=ball(g,m.orangeDark,.215,v(0,0,0)),bolt=cyl(g,m.steel,.11,.08,v(0,0,0));
 const wrist=ball(g,m.orangeDark,.16,v(0,0,0)),wristTube=rod(g,m.steel);
 const cup=cyl(g,m.rubber,.102,.042,v(0,0,0));
 const hose=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xac514d,transparent:true,opacity:.86}));g.add(hose);
 const sites=spec.pickSites.map(x=>p(Array.isArray(x)?x:x.position||x.xyz||x.tcp));
 const slots=spec.slots.map(x=>p(Array.isArray(x)?x:x.position||x.xyz||x.tcp));
 const w=.22,l=.34,h=spec.boxHeight*scale;
 const topTextures=[];
 const swatches=[0xb8c4ce,0xd3d6d5,0xd89565,0x9eaab5];
 const coinMats=swatches.map(c=>M(c,.26,.53));
 const tileMat=M(0xffdaa3,.54,.0), tileGap=(spec.boardSpacing || 20.3)*scale;
 function tileMark(part,name,size,y){
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=96;
  const ctx=canvas.getContext('2d');ctx.font='bold 62px system-ui';ctx.fillStyle='#3e261c';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,48,50);
  const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace;topTextures.push(tx);
  const mark=mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}),part);mark.rotation.x=-Math.PI/2;mark.position.y=y;
 }
 function itemSize(i){return isCoin ? [.085,.064,.076,.069][i%4] : Math.min(.27,tileGap*.88);}
 const parts=sites.map((s,i)=>{
  const part=new T.Group();g.add(part);
  const size=itemSize(i);
  if(isCoin){
   cyl(part,coinMats[i%4],size,Math.max(h,.019),v(0,0,0));
   cyl(part,m.steel,size*.78,.006,v(0,Math.max(h,.019)*.52,0));
  }else if(isTile){
   box(part,tileMat,size,Math.max(h,.031),size,v(0,0,0));
   tileMark(part,spec.partNames?.[i]||'?',size*.93,Math.max(h,.031)*.55);
  }else{
   box(part,m.box,w,h,l,v(0,0,0));
   box(part,M(0x674838),w*.72,.008,l*.09,v(0,h*.506,0));
  }
  return part;
 });
 if(isCoin){
  const binsMat=M(0x315263,.56), accent=M(0x92c9c0,.5);
  const done=new Set();
  for(const s of slots){
   const key=s.x.toFixed(1)+','+s.z.toFixed(1);if(done.has(key))continue;done.add(key);
   const lip=Math.max(.11,s.y-.04);
   cyl(g,m.edge,.101,lip-.03,s.clone().setY((lip-.03)/2));
   cyl(g,binsMat,.155,.035,s.clone().setY(lip-.035));
   const trim=mesh(new T.TorusGeometry(.147,.011,6,24),accent,g);trim.rotation.x=-Math.PI/2;trim.position.copy(s).setY(lip);
  }
 }else if(isTile){
  const cols=spec.boardOrigin||spec.gridRows?.length ? 15 : 0;
  if(cols){
   const basis=spec.boardSteps||[[19.723,.619],[.582,-20.893]];
   const xvec=v(basis[0][0]*scale,0,-basis[0][1]*scale),zvec=v(basis[1][0]*scale,0,-basis[1][1]*scale);
   const origin=spec.boardOrigin ? p(spec.boardOrigin) : slots[0].clone()
     .addScaledVector(xvec,-(spec.gridCols[0]-1)).addScaledVector(zvec,-(spec.gridRows[0]-1));
   const colors=[0x708d80,0xa9554d,0xa17275,0x4e7a8f,0x7f97a0].map(c=>M(c,.76,.04));
   for(let r=0;r<15;r++)for(let c=0;c<15;c++){
    let j=0;
    if((r%7===0&&c%7===0)&&(r!==7||c!==7))j=1;
    else if(r===c||r+c===14)j=2;
    else if(([1,5,9,13].includes(r)&&[1,5,9,13].includes(c)))j=3;
    else if((r===0||r===14||r===3||r===11)&&(c===3||c===11))j=4;
    const at=origin.clone().addScaledVector(xvec,c).addScaledVector(zvec,r).setY(.004);
    const cell=box(g,colors[j],tileGap*.91,.012,tileGap*.91,at);
    cell.rotation.y=-Math.atan2(xvec.z,xvec.x);
   }
  }else{
   const colors=[M(0x526b67),M(0x836255),M(0x426b83)];
   for(const [i,s] of slots.entries())box(g,colors[i%3],tileGap*.96,.013,tileGap*.96,s.clone().setY(.004));
  }
 }else{
  for(const site of sites)box(g,m.pad,.52,.016,.61,site.clone().setY(.006));
  for(const s of slots.slice(0,2)){
   box(g,M(0x6c7775),.55,.038,.65,s.clone().setY(.014));
   const rail=box(g,m.steel,.6,.012,.035,s.clone().setY(.042));rail.position.z+=.31;
  }
 }
 for(const x of [-1,1])for(const z of [-1,1])cyl(g,m.steel,.053,.055,baseXZ.clone().add(v(x*.33,.242,z*.33)));
 const elbowPos=(a,b)=>{
  const d=b.clone().sub(a),len=d.length(),u=d.clone().normalize(),L=2.32;
  const perpendicular=v(0,1,0).addScaledVector(u,-u.y).normalize();
  return between(a,b).addScaledVector(perpendicular,Math.sqrt(Math.max(.15,L*L-len*len*.25)));
 };
 return {g,target:v(0,1.2,0),radius:10,dispose(){for(const t of topTextures)t.dispose();},set(q){
  const tip=p(q.tcp),wr=tip.clone().add(v(0,.34,0)),ep=elbowPos(shoulder,wr);
  const at=between(shoulder,ep);const sideways=v(wr.z-baseXZ.z,0,-(wr.x-baseXZ.x)).normalize();
  body.rotation.y=Math.atan2(wr.x-baseXZ.x,wr.z-baseXZ.z);
  const stickerYaw=.63+.20*Math.sin(body.rotation.y);
  const normal=v(Math.sin(stickerYaw),0,Math.cos(stickerYaw));
  disk.position.copy(shoulder).addScaledVector(normal,.305);disk.rotation.y=stickerYaw;
  eyeRig.position.copy(shoulder).addScaledVector(normal,.392);eyeRig.rotation.y=stickerYaw;
  const t=q.t||0;
  for(let i=0;i<eyes.length;i++){
   const {pupil,x,y}=eyes[i];
   pupil.position.set(x+.012*Math.sin(t*8+i*1.7),y-.026+.008*Math.sin(t*6+i*2.2),.056);
  }

  setRod(armA,shoulder,ep,.26);setRod(armB,ep,wr,.205);
  elbow.position.copy(ep);cover.position.copy(ep).addScaledVector(sideways,.17);bolt.position.copy(ep).addScaledVector(sideways,.31);bolt.quaternion.setFromUnitVectors(up,sideways);wrist.position.copy(wr);
  setRod(wristTube,wr,tip,.067);cup.position.copy(tip).add(v(0,.02,0));
  const hosePoints=new T.CatmullRomCurve3([shoulder.clone().add(v(0,.25,0)),at.clone().add(v(0,.47,0)),ep.clone().add(v(0,.35,0)),wr.clone().add(v(0,.12,0))]).getPoints(14);
  const next=new T.BufferGeometry().setFromPoints(hosePoints);hose.geometry.dispose();hose.geometry=next;
  for(let i=0;i<parts.length;i++){
   const index=i<q.placed?i:-1, part=parts[i];
   if(index>=0){
    part.position.copy(slots[i]);if(kind==='box')part.position.y-=h*.5;else if(isCoin)part.position.y=Math.max(.11,slots[i].y-.04)+.008;else part.position.y=Math.max(.019,h*.5);
    part.rotation.y=-(spec.placeYaws?.[i]??spec.placeAngle??(isTile?0:90))*Math.PI/180;
   }else if(q.grip&&(q.part===i)){
    part.position.copy(tip).add(v(0,-h*.5,0));part.rotation.y=-(q.yaw||0)*Math.PI/180;
   }else{
    part.position.copy(sites[i]).setY(isCoin?Math.max(.010,h*.5):isTile?Math.max(.016,h*.5):h*.5);part.rotation.y=(spec.detections?.[i]?.[2]||0)*Math.PI/180;
   }
  }
 }};
}
function text(id,s){const n=$(id);if(n.textContent!==s)n.textContent=s;}
function drive(){
 if(!frames.length)return;
 const q=sample(cursor);model?.set(q);
 $('scrub').value=Math.round(cursor/duration*1000)||0;
 $('scrub').setAttribute('aria-valuetext',fmt(cursor)+' of '+fmt(duration)+' · '+parsedPhase(q.phase));
 text('clock',fmt(cursor)+' / '+fmt(duration));text('phase',parsedPhase(q.phase));text('scene-status',playing?'REPLAY IN MOTION':'REPLAY READY');
 if(active==='delta'){
  text('metric1',q.platform[0].toFixed(1)+' mm');text('metric2',q.platform[1].toFixed(1)+' mm');
  text('phase-extra','Tool Z: '+q.platform[2].toFixed(1)+' mm · 3 carriages');
 }else{
  text('metric1',q.placed+' / '+spec.pickSites.length);
  const name=spec.partNames?.[q.part];
  text('metric2',active==='abb'?Math.round(q.yaw||0)+'°':(name||'–'));
  text('phase-extra',q.grip?(name?'Suction holding '+name:'Suction holding a part'):'Suction released');
 }
 needsDraw=true;
}
function setPlaying(flag){playing=flag;lastTime=undefined;text('toggle-text',flag?'Pause':'Play');text('toggle-icon',flag?'Ⅱ':'▶');$('toggle').setAttribute('aria-label',flag?'Pause':'Play');drive();}
function activate(name){
 active=name;for(const n of modes)$(n).setAttribute('aria-pressed',String(n===name));
 const d=meta[name];
 text('mode-label',({delta:'01 / DELTA',abb:'02 / ABB PALLET',coin:'03 / ABB COINS',scrabble:'04 / ABB TILES'})[name]);text('robot-title',d.title);text('robot-summary',d.summary);
 text('method',d.method);text('metric1-name',d.metrics[0]);text('metric2-name',d.metrics[1]);
 if(model){scene.remove(model.g);model.dispose?.();model.g.traverse(o=>{ if(o.geometry&&![boxGeo,tubeGeo,ballGeo].includes(o.geometry))o.geometry.dispose(); });}
 spec=motion[name+'Spec'];frames=motion[name+'Frames']||[]; duration=frames.at(-1)?.t||0;cursor=0;
 model=null;
 if(renderer&&frames.length){try{model=name==='delta'?getDelta(spec,frames):getAbb(spec,frames);}catch(e){console.error(e);}}
 if(!model){$('fallback').hidden=false;$('fallback').innerHTML=frames.length ? '<strong>3D graphics aren’t available here.</strong><p>You can still scrub through the replay and read each step.</p>' : '<strong>Replay data couldn’t load.</strong><p>Reload the page to try again.</p>';}else $('fallback').hidden=true;
 angle=name==='delta'?.72:.70;elev=name==='delta'?.37:.48;dist=1;
 setPlaying(false);needsDraw=true;
}
if(renderer){
 renderer.setPixelRatio(Math.min(1.65,window.devicePixelRatio||1));stage.prepend(renderer.domElement);
 const cv=renderer.domElement;cv.setAttribute('aria-label','3D robot model');cv.setAttribute('role','img');cv.tabIndex=0;cv.setAttribute('aria-description','Use arrow keys to orbit and plus or minus to zoom.');
 cv.addEventListener('keydown',e=>{const k=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_'].includes(k))return;e.preventDefault();if(k==='ArrowLeft')angle-=.16;if(k==='ArrowRight')angle+=.16;if(k==='ArrowUp')elev=Math.min(1.28,elev+.1);if(k==='ArrowDown')elev=Math.max(.13,elev-.1);if(k==='+'||k==='=')dist=Math.max(.60,dist-.1);if(k==='-'||k==='_')dist=Math.min(1.55,dist+.1);needsDraw=true;});
 cv.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);});
 cv.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  angle-=(e.clientX-drag.x)*.009;elev=Math.max(.13,Math.min(1.28,elev+(e.clientY-drag.y)*.007));
  drag={id:drag.id,x:e.clientX,y:e.clientY};needsDraw=true;
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,()=>{drag=null;});
 cv.addEventListener('wheel',e=>{e.preventDefault();dist=Math.max(.60,Math.min(1.55,dist*Math.exp(e.deltaY*.001)));needsDraw=true;},{passive:false});
 function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();needsDraw=true;
 }
 new ResizeObserver(resize).observe(stage);resize();
}
function draw(){
 if(!renderer||!model)return;
 let r=model.radius*dist*Math.max(1,.97/camera.aspect);
 let target=model.target;
 camera.position.set(target.x+Math.sin(angle)*Math.cos(elev)*r,target.y+Math.sin(elev)*r,target.z+Math.cos(angle)*Math.cos(elev)*r);
 camera.lookAt(target);renderer.render(scene,camera);
}
function loop(now){
 requestAnimationFrame(loop);
 if(playing){if(lastTime!==undefined){cursor=Math.min(duration,cursor+(now-lastTime)/1000*Number($('speed').value));if(cursor>=duration)setPlaying(false);else drive();}if(playing)lastTime=now;}
 if(needsDraw){needsDraw=false;draw();}
}
for(const n of modes)$(n).addEventListener('click',()=>activate(n));
$('toggle').addEventListener('click',()=>{if(!frames.length)return;if(!playing&&cursor>=duration)cursor=0;setPlaying(!playing);});
$('restart').addEventListener('click',()=>{cursor=0;setPlaying(false);drive();});
$('scrub').addEventListener('input',e=>{cursor=Number(e.currentTarget.value)/1000*duration;setPlaying(false);});
for(const [id,d] of [['rotate-left',-1],['rotate-right',1]])$(id).addEventListener('click',()=>{angle+=d*.35;needsDraw=true;});
$('reset-camera').addEventListener('click',()=>{angle=active==='delta'?.72:.70;elev=active==='delta'?.37:.48;dist=1;needsDraw=true;});
const initial=location.hash.slice(1);activate(modes.includes(initial)?initial:'delta');
requestAnimationFrame(loop);
