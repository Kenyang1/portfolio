// The seven machines, modelled from Kenyang's class projects. Each exposes set(q) for the replay and `hands` for driving it yourself.
// Units: the turntable is 5.7 across; y is up; +z faces the default camera.
import * as T from './robot-playground-three.module.min.js';
import {dissolvable} from './robot-playground-stage.mjs';
import {lab,alienFaces,alienLed,alienWave,waterLcd,readLevel,waterTank} from './robot-playground-data.mjs';

const {PI,sin,cos,hypot,atan2,acos,abs,min,max,sqrt,round,floor}=Math;
const clamp=(x,a,b)=>min(b,max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),UP=V(0,1,0);
const approach=(a,b,d)=>a+clamp(b-a,-d,d);

// ── shapes
function rb(w,h,d,r=.02,s=3){ // rounded box
 r=min(r,w/2.01,h/2.01,d/2.01);const n=2*s+1,g=new T.BoxGeometry(1,1,1,n,n,n).toNonIndexed(),P=g.attributes.position,N=g.attributes.normal,half=.5/n,p=V(),b=V(w/2-r,h/2-r,d/2-r);
 for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i);const q=p.clone();q.x-=Math.sign(p.x)*half;q.y-=Math.sign(p.y)*half;q.z-=Math.sign(p.z)*half;
  // corner directions, taken from the cell nearest each corner
  const k=c=>abs(c)<1e-6?0:c;const u=V(k(q.x),k(q.y),k(q.z));const m=max(abs(p.x),abs(p.y),abs(p.z));
  const dir=V();for(const a of ['x','y','z']){const inner=.5-1/n*s;dir[a]=abs(p[a])<=inner+1e-6?0:Math.sign(p[a])*(abs(p[a])-inner)/(.5-inner);}
  // squash the cube corner onto a sphere octant
  const t=V(dir.x*sqrt(max(0,1-dir.y**2/2-dir.z**2/2+dir.y**2*dir.z**2/3)),dir.y*sqrt(max(0,1-dir.z**2/2-dir.x**2/2+dir.z**2*dir.x**2/3)),dir.z*sqrt(max(0,1-dir.x**2/2-dir.y**2/2+dir.x**2*dir.y**2/3)));
  if(t.lengthSq()>0)t.normalize();
  P.setXYZ(i,Math.sign(p.x)*b.x*(abs(p.x)>1e-6?min(1,abs(p.x)/(.5-1/n*s)):0)+t.x*r,Math.sign(p.y)*b.y*(abs(p.y)>1e-6?min(1,abs(p.y)/(.5-1/n*s)):0)+t.y*r,Math.sign(p.z)*b.z*(abs(p.z)>1e-6?min(1,abs(p.z)/(.5-1/n*s)):0)+t.z*r);
  N.setXYZ(i,t.x,t.y,t.z);}
 return g;}
const cy=(r,h,r2=r,s=48)=>new T.CylinderGeometry(r2,r,h,s);
const sph=(r,s=32)=>new T.SphereGeometry(r,s,s>>1);
const tor=(R,r,s=64)=>new T.TorusGeometry(R,r,10,s);
const lathe=(pts,s=64)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),s);
const tube=(pts,r=.012,n=36)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),n,r,7,false);
/** Cylinder with softened rims, along Y. */
function pill(r,h,b=.02,s=48){b=min(b,r*.9,h*.45);const p=[[0,-h/2]];for(let i=0;i<=4;i++){const a=i/4*PI/2;p.push([r-b+sin(a)*b,-h/2+b-cos(a)*b]);}for(let i=0;i<=4;i++){const a=i/4*PI/2;p.push([r-b+cos(a)*b,h/2-b+sin(a)*b]);}p.push([0,h/2]);return lathe(p,s);}
function poly(pts,r){const s=new T.Shape(),n=pts.length;for(let i=0;i<n;i++){const p=pts[i],a=pts[(i+n-1)%n],b=pts[(i+1)%n],la=hypot(a[0]-p[0],a[1]-p[1]),lb=hypot(b[0]-p[0],b[1]-p[1]),k=min(r,la/2,lb/2);
  const A=[p[0]+(a[0]-p[0])/la*k,p[1]+(a[1]-p[1])/la*k],B=[p[0]+(b[0]-p[0])/lb*k,p[1]+(b[1]-p[1])/lb*k];i?s.lineTo(...A):s.moveTo(...A);s.quadraticCurveTo(p[0],p[1],...B);}s.closePath();return s;}
const hole=(s,x,y,r)=>{const h=new T.Path();h.absarc(x,y,r,0,PI*2,true);s.holes.push(h);return s;};
function ext(shape,depth,b=.012,seg=20){const g=new T.ExtrudeGeometry(shape,{depth:max(.001,depth-2*b),bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:3,curveSegments:seg});g.translate(0,0,-depth/2+b);return g;}
/** A link casting: two bosses joined by a waist, lying along +Z, thickness along X. */
function link(L,r1,r2,w,b=.05){const s=new T.Shape(),a=Math.asin((r1-r2)/L);s.absarc(0,0,r1,PI/2+a*0+0,PI*1.5,false);s.quadraticCurveTo(L*.5,-min(r1,r2)*.74,L,-r2);s.absarc(L,0,r2,-PI/2,PI/2,false);s.quadraticCurveTo(L*.5,min(r1,r2)*.74,0,r1);const g=ext(s,w,b,28);g.rotateY(-PI/2);return g;}

// ── assembly: collects shapes per moving part, then merges them by material
class Kit{
 constructor(palette,view){
  this.group=new T.Group();this.nodes=[];this.cut={at:{value:2},hot:{value:new T.Color('#fff')}};this.m={};this.palette=palette;this.view=view;this.root=this.node();this.frame=new T.Matrix4();
 }
 node(parent=this.group){const g=new T.Group();g.userData.bag=[];parent.add(g);this.nodes.push(g);return g;}
 mat(name,color,o={}){const {glow,grain,grainColor,basic,...rest}=o;
  const m=basic?new T.MeshBasicMaterial({color,...rest}):new T.MeshPhysicalMaterial({color,roughness:.5,metalness:0,...rest});
  Object.assign(m.userData,{glow,grain,grainColor});this.m[name]=dissolvable(m,this.cut);return m;}
 add(node,geo,mat,p=[0,0,0],r=[0,0,0],s=1){
  const g=geo.index?geo.toNonIndexed():geo.clone(),M=new T.Matrix4().compose(V(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),Array.isArray(s)?V(...s):V(s,s,s)).premultiply(this.frame);
  g.applyMatrix4(M);node.userData.bag.push([typeof mat==='string'?this.m[mat]:mat,g]);return this;}
 at(p,ry=0,fn){const o=this.frame;this.frame=o.clone().multiply(new T.Matrix4().compose(V(...p),new T.Quaternion().setFromAxisAngle(UP,ry),V(1,1,1)));fn();this.frame=o;}
 done(){for(const n of this.nodes){const by=new Map();for(const [m,g] of n.userData.bag){if(!by.has(m))by.set(m,[]);by.get(m).push(g);}n.userData.bag=null;n.userData.meshes=[];
   for(const [m,gs] of by){const c=gs.reduce((a,g)=>a+g.attributes.position.count,0),out=new T.BufferGeometry();
    for(const [k,z] of [['position',3],['normal',3],['uv',2]]){const A=new Float32Array(c*z);let o=0;for(const g of gs){if(g.attributes[k])A.set(g.attributes[k].array,o);o+=g.attributes.position.count*z;}out.setAttribute(k,new T.BufferAttribute(A,z));}
    gs.forEach(g=>g.dispose());const o=new T.Mesh(out,m);o.castShadow=!m.transparent&&!m.userData.noShadow;o.receiveShadow=!m.isMeshBasicMaterial;n.add(o);n.userData.meshes.push(o);}}return this;}
 common(){ // shared finishes
  this.mat('steel','#c3ccd2',{metalness:1,roughness:.27});this.mat('dark','#23282e',{metalness:.7,roughness:.42});this.mat('black','#0e1013',{roughness:.55,metalness:.1});
  this.mat('rubber','#141518',{roughness:.86});this.mat('white','#eceae4',{roughness:.42});this.mat('gold','#d9a441',{metalness:1,roughness:.3});return this;}
}
/** Small canvas display used for the OLED, the LCD and the LED matrix. */
class Screen{
 constructor(kit,name,w,h,{gain=1.5,...o}={}){this.c=document.createElement('canvas');this.c.width=w;this.c.height=h;this.x=this.c.getContext('2d');this.t=new T.CanvasTexture(this.c);this.t.colorSpace=T.SRGBColorSpace;this.t.anisotropy=4;this.key=null;
  this.m=kit.mat(name,'#fff',{basic:true,map:this.t,glow:.5,...o});this.m.color.multiplyScalar(gain);}
 draw(key,fn){if(key===this.key)return;this.key=key;fn(this.x,this.c.width,this.c.height);this.t.needsUpdate=true;}
}
const onPlane=(ray,y)=>{const t=(y-ray.origin.y)/ray.direction.y;return t>0?ray.origin.clone().addScaledVector(ray.direction,t):null;};
const title=s=>String(s).replace(/[_-]/g,' ').toLowerCase().replace(/^./,c=>c.toUpperCase());
const DECK=.22;

/** A glowing line laid on a surface. */
class Ink{
 constructor(kit,y,w=.022,cap=2600){this.cap=cap;this.w=w;this.y=y;this.n=0;this.pos=new Float32Array(cap*6);const g=this.g=new T.BufferGeometry(),ix=new Uint16Array((cap-1)*6);
  for(let i=0;i<cap-1;i++){const a=i*2;ix.set([a,a+2,a+1,a+1,a+2,a+3],i*6);}g.setAttribute('position',new T.BufferAttribute(this.pos,3));g.setIndex(new T.BufferAttribute(ix,1));g.setDrawRange(0,0);
  this.m=dissolvable(new T.MeshBasicMaterial({color:'#fff',side:T.DoubleSide}),kit.cut);this.o=new T.Mesh(g,this.m);this.o.frustumCulled=false;kit.root.add(this.o);this.px=[];this.pz=[];}
 push(x,z){if(this.n>=this.cap)return false;const i=this.n++;this.px[i]=x;this.pz[i]=z;this.seg(i);if(i)this.seg(i-1);this.show(this.n);return true;}
 seg(i){const a=max(0,i-1),b=min(this.n-1,i+1);let dx=this.px[b]-this.px[a],dz=this.pz[b]-this.pz[a];const l=hypot(dx,dz)||1;dx*=this.w/l/2;dz*=this.w/l/2;this.pos.set([this.px[i]-dz,this.y,this.pz[i]+dx,this.px[i]+dz,this.y,this.pz[i]-dx],i*6);this.g.attributes.position.needsUpdate=true;}
 show(n){this.g.setDrawRange(0,max(0,n-1)*6);}
 clear(){this.n=0;this.show(0);}
}

// ── 1. linear delta
function delta(){
 const {spec,frames}=lab.delta,S=.0092,Y0=3.62,k=new Kit({core:'#ffe3cf',edge:'#ff7f5c',wall:'#1230a8',box:[3.05,3.05,3.05,3.0]},{az:.42,el:.12,dist:10.7,ty:1.92,halfW:2.05}).common();
 k.mat('ano','#1b2026',{metalness:.85,roughness:.36});k.mat('plate','#d3d8dc',{metalness:.95,roughness:.34});k.mat('coral','#ff5d3d',{roughness:.34,clearcoat:.8,glow:.1});k.mat('carbon','#121417',{roughness:.3,metalness:.2,clearcoat:1,clearcoatRoughness:.15});
 k.mat('bed','#071226',{roughness:.3,metalness:.0,envMapIntensity:.6});k.mat('tip','#ffd7c2',{basic:true,glow:1}).color.multiplyScalar(4);k.mat('pcb','#0f6b4c',{roughness:.45});
 const r=k.root,xy=spec.railXY.map(([x,y])=>[x*S,-y*S]),jt=spec.platformJointXY.map(([x,y])=>V(x*S,0,-y*S)),tri=f=>xy.map(([x,z])=>[x*f,-z*f]);
 // frame plates
 const lower=ext(poly(tri(1.62),.34),.09,.02);lower.rotateX(-PI/2);k.add(r,lower,'plate',[0,.045,0]);
 const top=poly(tri(1.55),.34),cut=poly(tri(.92),.26);top.holes.push(new T.Path(cut.getPoints(24).reverse()));const tg=ext(top,.1,.02);tg.rotateX(-PI/2);k.add(r,tg,'plate',[0,3.56,0]);
 // rails
 const prof=new T.Shape([[-.1,-.1],[-.03,-.1],[-.03,-.06],[.03,-.06],[.03,-.1],[.1,-.1],[.1,-.03],[.06,-.03],[.06,.03],[.1,.03],[.1,.1],[.03,.1],[.03,.06],[-.03,.06],[-.03,.1],[-.1,.1],[-.1,.03],[-.06,.03],[-.06,-.03],[-.1,-.03]].map(p=>new T.Vector2(...p)));
 const tan=[],colors=['coral','steel','gold'];
 xy.forEach(([x,z],i)=>{const a=atan2(-x,-z);tan.push(V(cos(a),0,-sin(a)));k.at([x,0,z],a,()=>{
  const e=ext(prof,3.42,.004,1);e.rotateX(-PI/2);k.add(r,e,'ano',[0,1.8,-.2]);
  k.add(r,rb(.07,3.2,.035,.008,1),'steel',[0,1.8,-.082]);for(const s of [-1,1])k.add(r,rb(.012,3.25,.03,.004,1),'rubber',[s*.13,1.82,-.17]);
  k.add(r,rb(.34,.34,.3,.035),'black',[0,.30,-.47]);k.add(r,rb(.345,.05,.305,.02),'steel',[0,.44,-.47]);k.add(r,rb(.345,.05,.305,.02),'steel',[0,.16,-.47]);
  k.add(r,pill(.12,.07,.012),colors[i],[0,3.7,-.2]);k.add(r,cy(.03,.12),'steel',[0,3.74,-.2]);
  for(const s of [-1,1])k.add(r,pill(.028,.03,.006,18),'steel',[s*.2,3.625,-.2]);
  k.add(r,rb(.3,.1,.26,.02),'ano',[0,.13,-.2]);k.add(r,rb(.3,.1,.26,.02),'ano',[0,3.47,-.2]);});});
 // bed with a scribed target
 k.add(r,pill(.82,.05,.012,96),'bed',[0,.085,0]);k.add(r,tor(.82,.014,96),'steel',[0,.1,0],[PI/2,0,0]);
 k.mat('scribe','#5c7fc4',{basic:true,glow:.2});for(const q of [.23,.46,.69])k.add(r,new T.RingGeometry(q-.0025,q+.0025,96),'scribe',[0,.1112,0],[-PI/2,0,0]);
 for(const a of [0,PI/2])k.add(r,new T.PlaneGeometry(1.5,.004),'scribe',[0,.1112,0],[-PI/2,0,a]);
 // controller
 k.at([0,.09,1.02],0,()=>{k.add(r,rb(.62,.04,.3,.01),'pcb',[0,.03,0]);k.add(r,rb(.2,.05,.09,.01),'black',[-.1,.07,0]);k.add(r,rb(.1,.07,.1,.01),'steel',[.24,.08,.05]);for(let i=0;i<3;i++)k.add(r,rb(.07,.05,.07,.01),'coral',[.02+i*.09,.075,-.08]);});
 // carriages, rods, platform
 const cars=xy.map(([x,z],i)=>{const n=k.node();const a=atan2(-x,-z);k.at([0,0,0],a,()=>{k.add(n,rb(.32,.34,.09,.025),'plate',[0,0,-.055]);k.add(n,rb(.32,.075,.092,.02),colors[i],[0,.105,-.054]);k.add(n,rb(.34,.09,.09,.02),'dark',[0,-.02,-.02]);
   for(const s of [-1,1]){k.add(n,sph(.045),'steel',[s*.15,0,0]);for(const u of [-.12,.12])k.add(n,pill(.016,.02,.004,14),'steel',[s*.11,u,-.004],[PI/2,0,0]);}});return n;});
 const L=spec.rodLength*S,rods=[];for(let i=0;i<6;i++){const n=k.node();k.add(n,cy(.0225,L-.12,.0225,20),'carbon');for(const s of [-1,1]){k.add(n,cy(.034,.11,.022,20),'steel',[0,s*(L/2-.07),0],[s>0?0:PI,0,0]);k.add(n,sph(.04,20),'dark',[0,s*L/2,0]);}rods.push(n);}
 const plat=k.node(),hex=[];jt.forEach((j,i)=>{for(const s of (i===0?[-1,1]:i===1?[-1,1]:[-1,1]))hex.push(j.clone().addScaledVector(tan[i],s*.17).multiplyScalar(1.12));});hex.sort((a,b)=>atan2(a.z,a.x)-atan2(b.z,b.x));
 const hs=poly(hex.map(h=>[h.x,-h.z]).reverse(),.06);hole(hs,.16,0,.05);hole(hs,-.16,0,.05);const hg=ext(hs,.05,.01);hg.rotateX(-PI/2);k.add(plat,hg,'plate');k.add(plat,pill(.13,.1,.02),'coral',[0,.05,0]);
 jt.forEach((j,i)=>{for(const s of [-1,1]){const p=j.clone().addScaledVector(tan[i],s*.15);k.add(plat,sph(.04,20),'steel',[p.x,0,p.z]);}});
 k.add(plat,lathe([[0,-.31],[.008,-.31],[.03,-.24],[.05,-.2],[.05,.0],[.06,.02],[.06,.2],[.04,.24],[0,.24]],32),'steel');k.add(plat,sph(.017,16),'tip',[0,-.303,0]);
 const ink=new Ink(k,.114,.026);ink.m.color.set('#ff9a76').multiplyScalar(3.2);k.done();
 const pt=p=>V(p[0]*S,Y0+p[2]*S,-p[1]*S);
 function pose(p,heights){const c=pt(p);plat.position.copy(c);heights.forEach((h,i)=>{const y=Y0+h*S;cars[i].position.set(xy[i][0],y,xy[i][1]);for(let s=0;s<2;s++){const o=tan[i].clone().multiplyScalar((s?1:-1)*.15),a=V(xy[i][0],y,xy[i][1]).add(o),b=c.clone().add(jt[i]).add(o),n=rods[i*2+s];n.position.copy(a).add(b).multiplyScalar(.5);n.quaternion.setFromUnitVectors(UP,a.sub(b).normalize());}});}
 // same closed-form solve as the sketch: how high each carriage must sit for a tool position
 const solve=(x,y)=>spec.railXY.map(([rx,ry],j)=>{const [sx,sy]=spec.platformJointXY[j],d=spec.rodLength**2-(x+sx-rx)**2-(y+sy-ry)**2,h=sqrt(max(0,d));return spec.heightZ+h>0?spec.heightZ-h:spec.heightZ+h;});
 let tool=[0,0],goal=[0,0],pen=false;
 function load(){ink.clear();frames.forEach(f=>ink.push(f.platform[0]*S,-f.platform[1]*S));}
 load();
 return Object.assign(k,{
  set(q){if(ink.hand){ink.hand=false;load();}pose(q.platform,solve(q.platform[0],q.platform[1]));ink.show(q.index+1);},
  read:q=>[['Tool X',q.platform[0].toFixed(1)+' mm'],['Tool Y',q.platform[1].toFixed(1)+' mm']],
  note:q=>({center:'The tool waits at the center.','lead-in':'Moving out to the 50 mm radius.',circle:'Tracing one circle in 100 short segments.',return:'Back to center along the same line.'})[q.phase]||title(q.phase),
  hands:{hint:'Drag across the bed. Three carriages solve for every point.',buttons:[['Clear drawing',()=>{ink.clear();}],['Draw a star',()=>{ink.clear();k.auto=[...Array(6)].map((_,i)=>{const a=PI/2+i*PI*4/5;return [48*cos(a),48*sin(a)];});}]],
   start(){ink.hand=true;ink.clear();tool=[0,0];goal=[0,0];k.auto=null;pen=false;},
   down(ray){const p=onPlane(ray,DECK+.11);if(!p||hypot(p.x,p.z)>1.0)return false;k.auto=null;pen=true;this.move(ray);return true;},
   move(ray){const p=onPlane(ray,DECK+.11);if(!p)return;let x=p.x/S,y=-p.z/S;const l=hypot(x,y),f=l>72?72/l:1;goal=[x*f,y*f];},up(){},
   tick(dt){if(k.auto?.length){pen=true;goal=k.auto[0];if(hypot(tool[0]-goal[0],tool[1]-goal[1])<.4)k.auto.shift();}
    const dx=goal[0]-tool[0],dy=goal[1]-tool[1],l=hypot(dx,dy),v=min(l,(k.auto?90:260)*dt);if(l>.05){const n=max(1,Math.ceil(v/2));for(let i=1;i<=n;i++){const x=tool[0]+dx/l*v*i/n,y=tool[1]+dy/l*v*i/n;if(pen&&!ink.push(x*S,-y*S))ink.clear();}tool=[tool[0]+dx/l*v,tool[1]+dy/l*v];}
    const h=solve(...tool);pose([tool[0],tool[1],spec.heightZ],h);this.speed=l>.05?min(1,v/dt/200):0;
    return {phase:l>.05?'Drawing':'Holding position',note:'Carriages at '+h.map(x=>round(x)).join(', ')+' mm.',read:[['Tool X',tool[0].toFixed(1)+' mm'],['Tool Y',tool[1].toFixed(1)+' mm']]};}}
 });
}

// ── 2-4. ABB arm: palletizing, coins, tiles
function arm(kind){
 const {spec}=lab[kind],box=kind==='abb',coin=kind==='coin',tile=kind==='scrabble';
 const pal=box?{core:'#e2fff6',edge:'#37d3c0',wall:'#07636b',box:[2.75,3.35,.5,3.0]}:coin?{core:'#fff0bd',edge:'#f4a622',wall:'#8a0f33',box:[4.3,2.1,2.1,3.15]}:{core:'#ffeaf1',edge:'#ff8db2',wall:'#a5341c',box:[3.3,3.3,.12,2.95]};
 const k=new Kit(pal,{az:box?-.34:coin?.28:-.3,el:box?.155:coin?.15:.34,dist:tile?8.7:9.2,ty:tile?.95:1.35,halfW:tile?2.75:2.6}).common();
 k.mat('orange','#f2590d',{roughness:.33,clearcoat:1,clearcoatRoughness:.12,metalness:.05});k.mat('cast','#33383e',{metalness:.55,roughness:.5});k.mat('eye','#fbfaf5',{roughness:.12,clearcoat:1});k.mat('pupil','#060607',{roughness:.08,clearcoat:1});
 k.mat('lamp','#ffffff',{basic:true,glow:1});k.mat('hose','#1a1c20',{roughness:.6,clearcoat:.3});
 const lamp=k.m.lamp,r=k.root,B=V(0,0,tile?-1.5:box?-1.35:-1.42),H=1.0,L=1.45,TOOL=.44;
 // where lab millimetres land on the turntable
 const s=box?.0072:coin?.0058:.0076;let map;
 if(coin)map=([x,y,z])=>V((x+229)*s,z*s,-(y-55)*s);
 else{const a=box?(x,y)=>[1.2+x*s,-(y-28)*s]:(x,y)=>[1.42+x*s,.2-y*s],b=box?(x,y)=>[-1.25+(x+898.7)*s,.12-(y-301)*s]:(x,y)=>[-2.14+(x+813.4)*s,-.9-(y-63.4)*s],e=box?-840:-740;
  map=([x,y,z])=>{const u=smooth(-130,e,x),[ax,az]=a(max(x,-130),y),[bx,bz]=b(min(x,e),y);return V(lerp(ax,bx,u),z*s+(tile?.02:0),lerp(az,bz,u));};}
 // pedestal
 k.at([B.x,0,B.z],0,()=>{k.add(r,rb(1.0,.07,1.0,.03),'cast',[0,.035,0]);for(const x of [-1,1])for(const z of [-1,1])k.add(r,pill(.045,.05,.01,6),'steel',[x*.41,.09,z*.41]);
  k.add(r,lathe([[0,.07],[.42,.07],[.42,.12],[.36,.18],[.33,.36],[.36,.42],[.36,.46],[0,.46]]),'orange');k.add(r,lathe([[0,.46],[.345,.46],[.345,.5],[0,.5]]),'steel');k.add(r,rb(.2,.16,.16,.02),'cast',[.28,.26,-.26],[0,.8,0]);});
 // turret with the shoulder housing
 const turret=k.node();turret.position.copy(B);
 k.add(turret,lathe([[0,.5],[.36,.5],[.38,.54],[.36,.66],[.27,.78],[0,.78]]),'orange');k.add(turret,rb(.46,.5,.42,.1,4),'orange',[0,.82,-.03]);
 k.add(turret,pill(.33,.6,.06,56),'orange',[0,H,0],[0,0,PI/2]);for(const e of [-1,1]){k.add(turret,pill(.27,.05,.015,56),'cast',[e*.315,H,0],[0,0,PI/2]);}
 k.add(turret,rb(.3,.34,.3,.05),'cast',[0,.86,-.33]);for(let i=0;i<5;i++)k.add(turret,rb(.31,.014,.31,.005,1),'black',[0,.76+i*.05,-.335]);
 // googly eyes, as on the lab robot's shoulder: one pair on each side, so they always face someone
 const pupils=[];for(const e of [-1,1])for(const z of [-1,1]){k.add(turret,sph(.105,28),'eye',[e*.345,H+.02,z*.118],[0,0,0],[.36,1,1]);k.add(turret,tor(.105,.008,40),'steel',[e*.343,H+.02,z*.118],[0,PI/2,0]);
  const n=k.node(turret);n.userData.o=[e*.383,H+.02,z*.118];k.add(n,sph(.048,20),'pupil',[0,0,0],[0,0,0],[.22,1,1]);pupils.push(n);}
 const upper=k.node(turret);upper.position.set(0,H,0);k.add(upper,link(L,.27,.235,.34,.06),'orange');for(const e of [-1,1]){k.add(upper,pill(.18,.03,.01,48),'cast',[e*.178,0,L],[0,0,PI/2]);k.add(upper,pill(.03,.05,.01,6),'steel',[e*.19,0,L],[0,0,PI/2]);const pg=rb(.02,.13,L*.46,.01,1);k.add(upper,pg,'cast',[e*.166,0,L*.5]);}
 k.add(upper,tube([[.2,.05,.1],[.27,.2,.45],[.27,.24,L*.65],[.2,.1,L]],.03),'hose');
 const fore=k.node(turret);k.add(fore,pill(.235,.44,.05,56),'orange',[0,0,0],[0,0,PI/2]);k.add(fore,rb(.3,.3,.42,.07,4),'orange',[0,.03,-.18]);k.add(fore,pill(.12,.2,.03),'cast',[0,.03,-.45],[PI/2,0,0]);
 k.add(fore,lathe([[0,0],[.21,0],[.205,.2],[.15,.42],[.128,.9],[.14,1.0],[.14,1.16],[0,1.16]],56),'orange',[0,0,0],[PI/2,0,0]);k.add(fore,lathe([[.143,0],[.15,.01],[.15,.05],[.143,.06]],56),'cast',[0,0,1.0],[PI/2,0,0]);
 for(const e of [-1,1])k.add(fore,rb(.075,.2,.42,.034),'orange',[e*.115,0,1.31]);k.add(fore,tube([[.14,.15,-.1],[.17,.28,.35],[.13,.22,.85],[.08,.17,1.15],[.03,.19,1.42]],.025),'hose');
 const wrist=k.node(turret);k.add(wrist,pill(.12,.18,.02),'cast',[0,0,0],[0,0,PI/2]);k.add(wrist,pill(.1,.16,.02),'cast',[0,-.09,0]);k.add(wrist,pill(.125,.035,.01),'steel',[0,-.185,0]);
 k.add(wrist,lathe([[.09,-.225],[.102,-.22],[.102,-.2],[.09,-.195]],48),'lamp');k.add(wrist,cy(.035,.1),'steel',[0,-.26,0]);k.add(wrist,rb(.2,.03,.07,.01),'dark',[0,-.215,0]);
 k.add(wrist,lathe([[0,-.3],[.045,-.3],[.05,-.32],[.075,-.335],[.05,-.35],[.08,-.37],[.055,-.385],[.09,-.43],[.095,-TOOL],[.07,-.43],[0,-.4]],40),'rubber');
 function pose(tip,yaw){const w=tip.clone();w.y+=TOOL;const dx=w.x-B.x,dz=w.z-B.z,th=atan2(dx,dz),rr=hypot(dx,dz),v=w.y-H,D=clamp(hypot(rr,v),.5,2*L-.004),phi=atan2(v,rr),g=acos(D/(2*L)),e1=phi+g,e2=phi-g;
  turret.rotation.y=th;upper.rotation.x=-e1;fore.position.set(0,H+L*sin(e1),L*cos(e1));fore.rotation.x=-e2;wrist.position.set(0,v+H,rr);wrist.rotation.y=yaw-th;}
 const eyes=(t,look)=>pupils.forEach((n,i)=>{const [x,y,z]=n.userData.o;n.position.set(x,y-.03+.012*sin(t*6+i*2.2),z+.03*sin(t*8+i*1.7)*look);});
 // the work: pick sites, destinations, parts
 const sites=spec.pickSites.map(map),slots=spec.slots.map(map),half=box?.115:coin?.014:.029;
 const parts=[],colorsOf=['#ffd27a','#7ad7ff','#ff9a5c','#b7ff8c'];
 const letters=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return {c,x,t};})();
 const glyph=(n,ch,i,w,h,p,rot,m='ink')=>{const g=new T.PlaneGeometry(w,h),u=g.attributes.uv,cx=i%4,cyy=floor(i/4);for(let j=0;j<4;j++)u.setXY(j,(cx+u.getX(j))/4,1-(cyy+1-u.getY(j))/4);k.add(n,g,m,p,rot);};
 letters.x.clearRect(0,0,512,512);letters.x.textAlign='center';letters.x.textBaseline='middle';const names=tile?spec.partNames:coin?['25¢','10¢','5¢','1¢']:[];
 letters.x.fillStyle=tile?'#3a1a12':'#fff3cf';letters.x.font=(tile?'800 92px':'700 56px')+' "Playground Sans",system-ui,sans-serif';names.forEach((c,i)=>letters.x.fillText(c,(i%4)*128+64,floor(i/4)*128+68));
 k.mat('ink','#fff',{basic:!tile,map:letters.t,transparent:true,depthWrite:false,grain:0,polygonOffset:true,polygonOffsetFactor:-2});
 if(box){k.mat('card','#c98f55',{roughness:.82});k.mat('tape','#efe0c2',{roughness:.35,clearcoat:.4});k.mat('pad','#0c4b50',{roughness:.7});k.mat('line','#8ff5e4',{basic:true,glow:.6});
  k.add(r,rb(1.12,.012,1.98,.006,1),'pad',[1.2,.007,.0]);const fr=new T.Shape([[-.5,-.95],[.5,-.95],[.5,.95],[-.5,.95]].map(p=>new T.Vector2(...p)));fr.holes.push(new T.Path([[-.49,-.94],[-.49,.94],[.49,.94],[.49,-.94]].map(p=>new T.Vector2(...p))));k.add(r,new T.ShapeGeometry(fr),'line',[1.2,.0142,0],[-PI/2,0,0]);
  k.mat('wood','#8a5a33',{roughness:.8});for(let i=0;i<5;i++)k.add(r,rb(1.06,.02,.15,.006,1),'wood',[-1.24,.012,-.24+i*.18]);
  spec.pickSites.forEach(()=>{const n=k.node();k.add(n,rb(.27,.23,.42,.012),'card',[0,0,0]);k.add(n,rb(.062,.232,.422,.008,1),'tape',[0,.0006,0]);k.add(n,rb(.11,.003,.075,.001,1),'white',[.07,.1155,.12]);parts.push(n);});}
 if(coin){k.mat('felt','#5b0d24',{roughness:.95});k.mat('cup','#fff1cf',{transparent:true,opacity:.2,roughness:.06,metalness:.1,side:T.DoubleSide,depthWrite:false,grain:.5});k.mat('penny','#b5622f',{metalness:1,roughness:.3});k.mat('nickel','#aeb2b4',{metalness:1,roughness:.34});k.mat('dime','#d5dbe0',{metalness:1,roughness:.2});k.mat('quarter','#c2c8cd',{metalness:1,roughness:.26});
  k.add(r,rb(1.25,.014,1.15,.006,1),'felt',[1.34,.008,.32]);
  const rad=[.145,.107,.127,.114],met=['quarter','dime','nickel','penny'];
  slots.forEach((q,i)=>{k.at([q.x,0,q.z],0,()=>{const y=q.y-.42;k.add(r,pill(.24,.04,.012),'dark',[0,.02,0]);k.add(r,cy(.035,y,.035,24),'steel',[0,y/2,0]);k.add(r,pill(.17,.03,.01),'gold',[0,y,0]);k.add(r,lathe([[.13,0],[.15,.02],[.19,.36],[.196,.36],[.156,.01]],56),'cup',[0,y+.01,0]);k.add(r,tor(.193,.009,56),'gold',[0,y+.37,0],[PI/2,0,0]);k.add(r,rb(.2,.12,.02,.01),'felt',[0,y+.19,.185]);glyph(r,'',i,.2,.2,[0,y+.187,.197],[0,0,0]);});});
  spec.pickSites.forEach((_,i)=>{const n=k.node(),R=rad[i];k.add(n,lathe([[0,-.012],[R-.006,-.012],[R,-.007],[R,.007],[R-.006,.012],[R-.016,.012],[R-.02,.007],[0,.007]],64),met[i]);k.add(n,tor(R*.55,.0035,40),met[i],[0,.008,0],[PI/2,0,0]);k.add(n,sph(R*.3,20),met[i],[0,.006,0],[0,0,0],[1,.09,1.2]);parts.push(n);});}
 if(tile){k.mat('board','#7e2716',{roughness:.6});k.mat('cell','#f1c7a4',{roughness:.7});k.mat('hot','#e8486f',{roughness:.6});k.mat('cool','#2f9c95',{roughness:.6});k.mat('mid','#f0a24a',{roughness:.6});k.mat('tile','#ffe9c4',{roughness:.38,clearcoat:.5});
  const u=slots[1].clone().sub(slots[0]),w=slots[5].clone().sub(slots[0]).multiplyScalar(.5),o=slots[0].clone().setY(0),mid=o.clone().addScaledVector(u,7).addScaledVector(w,7),rot=-atan2(u.z,u.x),g=u.length();
  k.add(r,rb(g*15.9,.034,g*15.9,.015),'board',[mid.x,.006,mid.z],[0,rot,0]);
  for(let a=0;a<15;a++)for(let b=0;b<15;b++){const p=o.clone().addScaledVector(u,b).addScaledVector(w,a),da=abs(a-7),db=abs(b-7),m=(da===7||da===0)&&(db===7||db===0)?'hot':da===db?'mid':(da+db)%4===3&&max(da,db)%2===1?'cool':'cell';k.add(r,rb(g*.93,.01,g*.93,.004,1),m,[p.x,.025,p.z],[0,rot,0]);}
  spec.pickSites.forEach((_,i)=>{const n=k.node();k.add(n,rb(.142,.056,.142,.016),'tile');glyph(n,'',i,.13,.13,[0,.0292,0],[-PI/2,0,0]);parts.push(n);});}
 k.done();
 const rest=i=>({p:sites[i].clone().setY(half+(coin?.014:tile?.0:.014)),a:(spec.detections[i][2]||0)*PI/180});
 const placed=i=>({p:coin?slots[i].clone().setY(slots[i].y-.385+.028*0):slots[i].clone().setY(tile?.056:slots[i].y-half+.012),a:-(spec.placeAngle??0)*PI/180});
 const put=(i,q)=>{parts[i].position.copy(q.p);parts[i].rotation.set(0,q.a,0);};
 const setLamp=g=>lamp.color.set(g?'#7dffb0':pal.core).multiplyScalar(g?4:1.6);
 // hands-on state
 let tip,goal,held=-1,state=[],plan=[],yaw=0;const home=map(spec.homeTCP),hover=coin?.55:tile?.42:.72;
 const under=(x,z,skip)=>{let top=box?.014:coin?.014:.03;state.forEach((q,i)=>{if(i!==skip&&abs(q.p.x-x)<(box?.22:.11)&&abs(q.p.z-z)<(box?.3:.11))top=max(top,q.p.y+half);});return top;};
 /** What a tap is pointing at: a loose part first, then (while carrying) a cup, else a spot on the turntable. */
 const aim=ray=>{let best=null,d=9;const c=V();state.forEach((q,i)=>{if(i===held)return;c.copy(q.p);c.y+=DECK;const e=ray.distanceToPoint(c)/(box?.27:.2);if(e<1&&e<d){d=e;best={part:i};}});
  if(coin&&held>=0){best=null;slots.forEach((q,i)=>{c.copy(q);c.y+=DECK-.2;const e=ray.distanceToPoint(c)/.3;if(e<1&&e<d+1){d=e-1;best={cup:i};}});}
  if(best)return best;const p=onPlane(ray,DECK+.02);return p&&hypot(p.x,p.z)<2.75&&!(p.z<B.z+.35&&abs(p.x)<.6)?{p}:null;};
 const reach=p=>{const dx=p.x-B.x,dz=p.z-B.z,l=hypot(dx,dz),f=clamp(l,.75,2.62)/l;p.x=B.x+dx*f;p.z=B.z+dz*f;const e=hypot(p.x,p.z);if(e>2.5){p.x*=2.5/e;p.z*=2.5/e;}return p;};
 function act(a){const up=(p,y)=>p.clone().setY(max(hover,y));
  if(held<0){if(a.part==null){if(a.p)plan=[{p:reach(a.p).setY(hover)}];return;}const i=a.part,q=state[i],h=q.p.y+half+.3;plan=[{p:up(q.p,h)},{p:q.p.clone().setY(q.p.y+half),do:()=>{held=i;}},{p:up(q.p,h+.12)}];return;}
  const i=held;if(a.cup!=null){const t=slots[a.cup];plan=[{p:t.clone().setY(t.y+.3)},{p:t.clone(),do:()=>{state[i]={p:t.clone().setY(t.y-.385+.024*state.filter((q,k)=>k!==i&&hypot(q.p.x-t.x,q.p.z-t.z)<.1).length),a:0};held=-1;}},{p:t.clone().setY(t.y+.3)}];return;}
  const p=a.part!=null?state[a.part].p.clone():reach(a.p),y=under(p.x,p.z,i)+half;plan=[{p:up(p,y+half+.35)},{p:p.clone().setY(y+half),do:()=>{state[i]={p:p.clone().setY(y),a:a.turn??state[i].a};held=-1;}},{p:up(p,y+half+.3)}];}
 const next=()=>{if(plan.length>1)return;if(held>=0){if(coin)act({cup:held});else act({p:slots[held].clone(),turn:placed(held).a});}else{const i=state.findIndex((q,i)=>hypot(q.p.x-sites[i].x,q.p.z-sites[i].z)<.02);if(i>=0)act({part:i});}};
 return Object.assign(k,{
  set(q){const tp=map(q.tcp);pose(tp,-(q.toolYaw||0)*PI/180);eyes(q.t||0,1);setLamp(q.grip);
   parts.forEach((n,i)=>{if(i<q.placed)put(i,placed(i));else if(q.grip&&q.part===i){n.position.copy(tp);n.position.y-=half;n.rotation.set(0,-(q.yaw||0)*PI/180,0);}else put(i,rest(i));});},
  read:q=>box?[['Placed',q.placed+' of '+parts.length],['Box angle',round(q.yaw||0)+'°']]:[[coin?'Sorted':'Placed',q.placed+' of '+parts.length],[coin?'Coin':'Tile',spec.partNames[q.part]||'–']],
  note:q=>{const n=spec.partNames?.[q.part],o=box?'box '+(q.part+1):coin?'the '+n?.toLowerCase():'tile '+n;return ({ready:'Waiting for the first detection.',approach:'Moving above '+o+'.','lower-to-pick':'Lowering onto '+o+'.','suction-on':'Suction on. '+title(o)+' is held.',lift:'Lifting clear.',transfer:coin?'Carrying it to its cup.':'Carrying it across, turning to line it up.','lower-to-place':'Lowering into place.',release:'Suction off.',retreat:'Backing away.'})[q.phase]||title(q.phase);},
  hands:{hint:`Tap a ${box?'box':coin?'coin':'tile'} to pick it up. Tap ${coin?'a cup':'a spot'} to set it down.`,buttons:[['Next one',next],['Reset',()=>{k.hands.start();}]],
   start(){tip=home.clone();plan=[{p:reach(V(.6,0,.5)).setY(hover)}];held=-1;yaw=0;state=parts.map((_,i)=>rest(i));},
   down(ray){const a=aim(ray);if(!a)return false;act(a);return 'tap';},move(){},up(){},
   tick(dt,t){let moving=0;if(plan.length){const g=plan[0].p,d=g.clone().sub(tip),l=d.length(),v=min(l,max(.35,min(3.4,l*4.5))*dt);moving=min(1,v/dt/2.5);if(l>1e-4){
      // swing around the base, not through it
      const a0=atan2(tip.x-B.x,tip.z-B.z),r0=hypot(tip.x-B.x,tip.z-B.z),a1=atan2(g.x-B.x,g.z-B.z),r1=hypot(g.x-B.x,g.z-B.z),f=v/l,a=a0+(a1-a0)*f,rr=r0+(r1-r0)*f;tip.set(B.x+sin(a)*rr,lerp(tip.y,g.y,f),B.z+cos(a)*rr);}
     if(l<.006){tip.copy(g);plan.shift().do?.();}}
    pose(tip,yaw);eyes(t,moving);setLamp(held>=0);state.forEach((q,i)=>{if(i===held){parts[i].position.copy(tip);parts[i].position.y-=half;parts[i].rotation.set(0,q.a,0);}else put(i,q);});this.speed=moving;
    const n=held>=0?(spec.partNames?.[held]||'box '+(held+1)):null;return {phase:moving>.02?(n?'Carrying':'Reaching'):n?'Holding '+(tile?'tile '+n:n.toLowerCase()):'Ready',note:n?'Suction on. Tap a spot to set it down.':'Suction off.',read:[['Suction',n?'On':'Off'],['Reach',round(hypot(tip.x-B.x,tip.z-B.z)/s)+' mm']]};}}
 });
}

// ── 5. Arduino robot car
function car(){
 const k=new Kit({core:'#fff3bf',edge:'#ff9d1c',wall:'#d1330f',box:[3.7,3.7,3.7,.55],rim:.9},{az:.98,el:.13,dist:8.3,ty:.95,halfW:2.55}).common();
 k.mat('blue','#0b5be0',{roughness:.42,clearcoat:.25,specularIntensity:.45});k.mat('deck2','#1f86ff',{roughness:.42,clearcoat:.25,specularIntensity:.45});k.mat('yellow','#ffc400',{roughness:.36,clearcoat:.5});k.mat('pcb','#0b6f63',{roughness:.45});k.mat('brass','#c99a3c',{metalness:1,roughness:.3});
 k.mat('red','#e0352b',{roughness:.5});k.mat('green','#2fbf62',{roughness:.5});k.mat('wire','#f4f1e8',{roughness:.5});k.mat('tail','#ff3a20',{basic:true,glow:1});k.mat('mesh','#5a6066',{metalness:.9,roughness:.55});k.mat('crate','#f7ead2',{roughness:.7});
 const r=k.root,body=k.node(),SC=1.3;body.scale.setScalar(SC);
 const plate=(w,l,rad)=>{const s=poly([[-w/2,-l/2],[w/2,-l/2],[w/2,l/2-.18],[w/2-.2,l/2],[-w/2+.2,l/2],[-w/2,l/2-.18]],rad);for(const x of [-1,1])for(const y of [-1,1])hole(s,x*(w/2-.1),y*(l/2-.26),.03);return s;};
 const p1=ext(plate(.92,1.56,.08),.05,.012);p1.rotateX(PI/2);k.add(body,p1,'blue',[0,.33,0]);const p2=ext(plate(.84,1.36,.08),.045,.012);p2.rotateX(PI/2);k.add(body,p2,'deck2',[0,.56,-.03]);
 for(const x of [-.34,.34])for(const z of [-.46,.4])k.add(body,cy(.026,.2,.026,6),'brass',[x,.445,z]);
 for(const x of [-1,1])for(const z of [-.48,.48]){k.add(body,rb(.17,.17,.34,.03),'yellow',[x*.33,.25,z*.86]);k.add(body,pill(.07,.14,.02,24),'steel',[x*.3,.25,z*.86-Math.sign(z)*.2],[PI/2,0,0]);}
 k.add(body,rb(.5,.13,.36,.03),'black',[0,.43,-.18]);for(const x of [-.12,.12])k.add(body,pill(.058,.33,.02,24),'red',[x,.45,-.18],[PI/2,0,0]);
 // electronics
 k.add(body,rb(.44,.03,.6,.01),'pcb',[-.12,.63,-.22]);k.add(body,rb(.13,.03,.3,.008),'black',[-.14,.66,-.22]);k.add(body,rb(.12,.1,.14,.012),'steel',[-.24,.69,-.52]);for(const x of [-.31,.07])k.add(body,rb(.035,.06,.5,.006,1),'black',[x,.67,-.2]);
 k.add(body,rb(.24,.03,.34,.01),'red',[.27,.63,-.3]);k.add(body,rb(.13,.12,.14,.01),'dark',[.27,.7,-.34]);for(let i=0;i<4;i++)k.add(body,rb(.133,.12,.012,.003,1),'black',[.27,.72,-.39+i*.03]);
 [['red',-.30],['black',-.24],['yellow',-.18],['green',-.12],['wire',-.06],['blue',.0]].forEach(([m,x],i)=>k.add(body,tube([[x,.69,-.02],[x-.04+.03*i,.95+.03*(i%3),.1],[x*.5+.05,.88,.3],[-.1+i*.035,.68,.46]],.0115),m));
 // camera on a mast
 k.add(body,cy(.018,.34,.018,16),'steel',[.2,.74,.2]);k.add(body,rb(.2,.16,.07,.025),'white',[.2,.95,.22]);k.add(body,lathe([[0,0],[.055,0],[.055,.05],[.04,.07],[0,.05]],32),'black',[.2,.95,.25],[PI/2,0,0]);
 const oled=new Screen(k,'oled',256,128,{gain:1.9,grainColor:'#7be4ff'});k.add(body,rb(.34,.2,.03,.012),'black',[-.2,.80,.16],[-.45,0,0]);k.add(body,new T.PlaneGeometry(.3,.15),'oled',[-.2,.807,.179],[-.45,0,0]);
 for(const x of [-.3,.3])k.add(body,pill(.035,.03,.01,20),'tail',[x,.36,-.785],[PI/2,0,0]);
 k.add(body,rb(.86,.1,.05,.02),'black',[0,.27,.77]);
 // wheels
 const wheels=[];for(const x of [-1,1])for(const z of [-.48,.48]){const n=k.node(body);n.position.set(x*.56,.235,z);const tr=lathe([[.15,-.085],[.205,-.095],[.228,-.075],[.235,0],[.228,.075],[.205,.095],[.15,.085]],56);k.add(n,tr,'rubber',[0,0,0],[0,0,PI/2]);
  for(let i=0;i<26;i++){const a=i/26*PI*2;k.add(n,rb(.17,.012,.022,.004,1),'rubber',[0,.234*cos(a),.234*sin(a)],[a,0,0]);}
  k.add(n,lathe([[.13,-.06],[.17,-.07],[.17,.07],[.13,.06]],48),'yellow',[0,0,0],[0,0,PI/2]);k.add(n,pill(.05,.16,.015,24),'yellow',[0,0,0],[0,0,PI/2]);for(let i=0;i<5;i++){const a=i/5*PI*2;k.add(n,rb(.05,.13,.045,.012),'yellow',[x*.03,.095*cos(a),.095*sin(a)],[a,0,0]);}k.add(n,pill(.018,.17,.005,6),'steel',[0,0,0],[0,0,PI/2]);wheels.push([n,x]);}
 // ultrasonic head: the car's face
 const head=k.node(body);head.position.set(0,.66,.6);k.add(head,rb(.12,.12,.1,.015),'blue',[0,-.05,-.04]);k.add(head,rb(.42,.2,.028,.012),'deck2',[0,.07,.03]);for(const x of [-.115,.115]){k.add(head,lathe([[0,0],[.082,0],[.082,.1],[.07,.105],[.066,.09],[0,.088]],40),'steel',[x,.07,.04],[PI/2,0,0]);k.add(head,cy(.064,.004,.064,32),'mesh',[x,.07,.133],[PI/2,0,0]);}
 // sound rings
 k.mat('sonar','#ffe58a',{basic:true,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide,grain:0}).color.multiplyScalar(2);const pings=[0,1,2].map(()=>{const n=k.node(body);const g=new T.RingGeometry(.965,1,40,1,PI/2-.42,.84);g.rotateX(PI/2);g.scale(1,1,1);k.add(n,g,'sonar');n.position.set(0,.73,.74);return n;});
 // obstacle with a barcode
 const crate=k.node();crate.position.set(0,0,2.18);k.add(crate,rb(.9,.62,.26,.03),'crate',[0,.31,0]);[.05,.02,.03,.06,.02,.04,.02,.05,.03].reduce((x,w,i)=>{k.add(crate,rb(w,.26,.004,.001,1),'black',[x+w/2,.34,-.131]);return x+w+.022;},-.25);k.add(crate,rb(.905,.05,.265,.01),'red',[0,.6,0]);
 // lane
 k.mat('lane','#ffb23e',{basic:true,glow:.4});for(const x of [-1.02,1.02])k.add(r,rb(.02,.006,4.2,.002,1),'lane',[x,.004,0]);
 k.done();
 const show=(phase,range,sweep,t,arr)=>{oled.draw(phase+round(range??-1),(x,w,h)=>{x.fillStyle='#02080c';x.fillRect(0,0,w,h);x.fillStyle='#8fe9ff';x.font='700 46px ui-monospace,monospace';x.textBaseline='middle';x.fillText(phase.split(' ')[0],14,38);x.font='600 40px ui-monospace,monospace';x.fillText(range==null?'-- cm':round(range)+' cm',14,92);});
  head.rotation.y=sweep;k.m.tail.color.set('#ff2a12').multiplyScalar(/STOP|SCAN/.test(phase)?4.5:.7);
  pings.forEach((n,i)=>{const u=(t*.9+i/3)%1;n.scale.setScalar(.15+u*(arr?1.0:.9));n.rotation.y=sweep;n.visible=!!arr;});k.m.sonar.opacity=.42;};
 let x,z,h,goal,dist=0,spin=[0,0],range=60,scan=0;
 const place=(px,pz,a)=>{body.position.set(px,0,pz);body.rotation.y=a;};
 const measure=()=>{ // distance from the nose to the crate, inside the sensor's cone
  const fx=sin(h),fz=cos(h),nx=x+fx*.98,nz=z+fz*.98,cx=clamp(nx,-.45,.45),cz=clamp(nz,2.05,2.31),dx=cx-nx,dz=cz-nz,d=hypot(dx,dz);return d<.02||(dx*fx+dz*fz)/d>.86?max(2,d*40+7):null;};
 return Object.assign(k,{
  set(q){place(0,q.z,0);wheels.forEach(([n])=>n.rotation.x=(q.z+1.85)/(.235*SC));show(q.phase,q.range,q.phase==='SCAN'?sin((q.t-4.5)*3.4)*.66:0,q.t,q.phase==='SCAN'||q.phase==='DRIVE');},
  read:q=>[['Range',q.range==null?'–':round(q.range)+' cm'],['Mode',q.phase==='WAIT g'?'Waiting':title(q.phase)]],note:q=>q.detail,
  hands:{hint:'Tap or drag on the turntable. The car drives to your finger and stops for the crate.',buttons:[['Send home',()=>{goal={x:0,z:-1.5};}]],
   start(){x=0;z=-1.5;h=0;goal=null;spin=[0,0];scan=0;},down(ray){const p=onPlane(ray,DECK);if(!p||hypot(p.x,p.z)>2.8)return false;this.move(ray);return true;},
   move(ray){const p=onPlane(ray,DECK);if(!p)return;const l=hypot(p.x,p.z),f=l>1.75?1.75/l:1;goal={x:p.x*f,z:p.z*f};},up(){},
   tick(dt,t){let v=0,w=0,phase='WAIT';range=measure();if(goal){const dx=goal.x-x,dz=goal.z-z,l=hypot(dx,dz);if(l<.07)goal=null;else{let a=atan2(dx,dz)-h;a=atan2(sin(a),cos(a));w=clamp(a*4,-2.6,2.6);v=max(0,cos(a))**3*min(1.5,.25+l*1.5);if(range!=null&&range<24&&abs(a)<.75){v=0;w=abs(a)<.2?0:w;phase='SCAN';}else phase='DRIVE';}}
    h+=w*dt;x+=sin(h)*v*dt;z+=cos(h)*v*dt;{const gap=(a,b)=>hypot(clamp(a,-.45,.45)-a,clamp(b,2.05,2.31)-b),n=gap(x,z);if(n<1.12&&n<gap(x-sin(h)*v*dt,z-cos(h)*v*dt)){x-=sin(h)*v*dt;z-=cos(h)*v*dt;v=0;phase='SCAN';}}place(x,z,h);spin[0]+=(v+w*.7)*dt;spin[1]+=(v-w*.7)*dt;wheels.forEach(([n,s])=>n.rotation.x=(s<0?spin[0]:spin[1])/(.235*SC));
    show(phase,range,phase==='SCAN'?sin(t*3.4)*.66:clamp(w*.18,-.4,.4),t,phase!=='WAIT');this.speed=min(1,(abs(v)+abs(w)*.4)/1.5);
    return {phase:phase==='WAIT'?'Ready':title(phase),note:phase==='SCAN'?'Something is inside 24 cm. Motors stop and the sensor sweeps.':phase==='DRIVE'?'Path is clear.':'Waiting for a command.',read:[['Range',range==null?'Clear':round(range)+' cm'],['Speed',round(v*18)+' cm/s']]};}}
 });
}

// ── 6. alien communicator
function alien(){
 const k=new Kit({core:'#f3ffd0',edge:'#a4e022',wall:'#3b0f7d',box:[4.5,1.75,1.75,3.55]},{az:.24,el:.11,dist:10.9,ty:2.02,halfW:1.9}).common();
 k.mat('shell','#c9ced2',{metalness:.45,roughness:.38,clearcoat:.3});k.mat('duct','#9aa2a8',{metalness:.75,roughness:.5});k.mat('red','#c51f33',{roughness:.4,clearcoat:.5});k.mat('glove','#15171b',{roughness:.62,clearcoat:.25});k.mat('board','#f1efe6',{roughness:.5});k.mat('pcb','#0d5f58',{roughness:.45});
 for(const [n,c] of [['w1','#287bc0'],['w2','#db4934'],['w3','#3ac1a0'],['w4','#e3a72e'],['w5','#6c409f']])k.mat(n,c,{roughness:.5});
 const r=k.root,dev=k.node();dev.position.set(-.35,.12,-.75);
 k.add(r,pill(.95,.12,.03,96),'dark',[-.35,.06,-.75]);k.add(r,pill(.7,.04,.015,96),'steel',[-.35,.135,-.75]);
 const o=[[-.62,.14],[.62,.14],[.7,.24],[.7,1.72],[.95,1.86],[.95,2.86],[.86,2.97],[-.86,2.97],[-.95,2.86],[-.95,1.86],[-.7,1.72],[-.7,.24]];
 k.add(dev,ext(poly(o,.09),.14,.035),'shell',[0,0,.26]);
 const wall=poly(o,.09),inn=poly(o.map(([x,y])=>[x*.93,lerp(1.55,y,.95)]),.07);wall.holes.push(new T.Path(inn.getPoints(12).reverse()));k.add(dev,ext(wall,.46,.015),'shell',[0,0,-.02]);
 for(const [x,y,w,h,a] of [[-.66,2.42,.4,.7,-.08],[.68,2.44,.36,.76,.05],[-.47,.62,.38,.7,-.03],[.47,.66,.36,.72,.03],[0,.34,1.14,.24,0]])k.add(dev,rb(w,h,.01,.004,1),'duct',[x,y,.336],[0,0,a]);
 k.add(dev,rb(.16,1.1,.36,.04),'red',[1.0,2.28,.02]);
 const mx=new Screen(k,'matrix',256,256,{gain:2.4,glow:.9,grainColor:'#ff2040'});k.add(dev,rb(.8,.8,.05,.03),'black',[0,2.44,.35]);k.add(dev,new T.PlaneGeometry(.7,.7),'matrix',[0,2.44,.3765]);
 const LED={GREEN:'#2bff6a',YELLOW:'#ffc21a',RED:'#ff2436'},leds={};Object.entries(LED).forEach(([n,c],i)=>{leds[n]=k.mat('led'+n,c,{basic:true,glow:.6});k.add(dev,tor(.066,.012,32),'steel',[0,1.86-i*.17,.335]);k.add(dev,sph(.055,24),'led'+n,[0,1.86-i*.17,.335],[0,0,0],[1,1,.7]);});
 const buttons=[],bp=[];for(let i=0;i<3;i++){const n=k.node(dev);const x=0,y=1.28-i*.29;n.position.set(x,y,.36);k.add(dev,pill(.115,.03,.01,40),'steel',[x,y,.335],[PI/2,0,0]);k.add(n,pill(.088,.07,.02,40),i===0?'w4':i===1?'w1':'w3',[0,0,0],[PI/2,0,0]);buttons.push(n);bp.push(V(x-.35,y+.12+DECK,.36-.75));}
 // open back: breadboards, the board and its wiring
 for(const [x,y] of [[-.16,2.34],[-.05,1.0]]){k.add(dev,rb(.98,.88,.08,.015),'board',[x,y,-.12]);for(let i=0;i<10;i++)k.add(dev,rb(.86,.008,.004,.001,1),'dark',[x,y-.36+i*.08,-.162]);}k.add(dev,rb(.36,1.3,.05,.015),'pcb',[.6,2.2,-.15]);k.add(dev,rb(.16,.36,.05,.01),'black',[.6,2.15,-.19]);k.add(dev,rb(.14,.14,.12,.01),'steel',[.6,2.78,-.2]);
 ['w1','w2','w3','w4','w5','w1','w2'].forEach((m,i)=>k.add(dev,tube([[.55+(i%2)*.1,1.75+i*.12,-.2],[.35-i*.1,2.05+i*.05,-.42-(i%3)*.08],[-.5+i*.11,1.95-i*.13,-.4],[-.4+i*.1,1.2-i*.05,-.18]],.016),m));
 // the waving hand
 const hand=k.node(dev);hand.position.set(0,2.95,.05);k.add(hand,pill(.12,.26,.03,32),'steel',[0,.1,0]);k.add(hand,pill(.2,.12,.04,32),'glove',[0,.22,0],[0,0,0],[1,1,.6]);k.add(hand,sph(.34,32),'glove',[0,.52,0],[0,0,0],[1,.95,.36]);
 for(const [x,y,a,l] of [[-.37,.55,1.0,.42],[-.22,.86,.28,.56],[-.03,.92,.03,.64],[.15,.88,-.2,.56],[.3,.76,-.48,.44]])k.add(hand,new T.CapsuleGeometry(.073,l-.146,8,20),'glove',[x,y,0],[0,0,a]);
 // the distance bands from the sketch, drawn to scale on the table
 const C=[-.35,-.75],cm=.0105,dir=.98;for(const [n,d] of [['RED',100],['YELLOW',200],['GREEN',250]]){const R=d*cm;const g=new T.RingGeometry(R-.018,R+.018,72,1,-PI/2-.2,1.55);k.mat('band'+n,LED[n],{basic:true,glow:.5}).color.multiplyScalar(.9);k.add(r,g,'band'+n,[C[0],.006,C[1]],[-PI/2,0,PI/2*0]);}
 // the visitor
 k.mat('suit','#7bd829',{roughness:.3,clearcoat:.8});k.mat('eye','#050807',{roughness:.06,clearcoat:1});const guest=k.node();k.add(guest,lathe([[0,0],[.2,0],[.21,.03],[.13,.12],[.1,.3],[.12,.42],[.06,.5],[0,.5]],40),'suit');k.add(guest,sph(.2,36),'suit',[0,.66,0],[0,0,0],[1.02,1.0,.92]);for(const x of [-.085,.085])k.add(guest,sph(.066,24),'eye',[x,.655,.145],[.1,x*3,x*4],[.75,1.15,.5]);for(const x of [-1,1]){k.add(guest,cy(.01,.2,.01,10),'suit',[x*.08,.9,0],[0,0,-x*.35]);k.add(guest,sph(.035,18),'bandGREEN',[x*.115,1.0,0]);}
 k.mat('echo','#eaffc0',{basic:true,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide,grain:0});const echo=[0,1].map(()=>{const n=k.node();n.position.set(C[0],.012,C[1]);const g=new T.RingGeometry(.985,1,60,1,-PI/2+dir-.45,.9);g.rotateX(-PI/2);k.add(n,g,'echo');return n;});
 k.done();
 function show(d,face,wave,pressed,t){
  const on=alienLed(d);for(const n in leds)leds[n].color.set(LED[n]).multiplyScalar(n===on?2.1:.10);for(const n in LED)k.m['band'+n].color.set(LED[n]).multiplyScalar(n===on?2.4:.7);
  mx.draw(face||'off',(x,w)=>{x.fillStyle='#0a0506';x.fillRect(0,0,w,w);const rows=face?alienFaces[face]:null,s=w/8;for(let i=0;i<64;i++){const lit=rows&&((rows[i>>3]>>(7-(i&7)))&1);x.fillStyle=lit?'#ff1f3d':'#2a1015';x.beginPath();x.arc((i%8+.5)*s,((i>>3)+.5)*s,s*.4,0,7);x.fill();if(lit){x.fillStyle='#ff8b98';x.beginPath();x.arc((i%8+.5)*s,((i>>3)+.5)*s,s*.16,0,7);x.fill();}}});
  hand.rotation.z=-(wave-100)*PI/180*.9;buttons.forEach((b,i)=>b.position.z=i===pressed?.335:.36);
  const R=d*cm;guest.position.set(C[0]+sin(dir)*R,abs(sin(t*3))*.0,C[1]+cos(dir)*R);guest.rotation.y=dir+PI+.0;guest.rotation.z=0;
  echo.forEach((n,i)=>n.scale.setScalar(max(.05,((t*.8+i*.5)%1)*R)));}
 // the visitor should look at the device but still show its face: turn it three-quarters
 let d,face,goal,since=9,press=-1;const names=['smile','sad','arrow'],say=i=>{face=names[i];press=i;since=0;};
 return Object.assign(k,{
  set(q){show(q.distance,q.face,alienWave(q),(q.t%1)<.3?({HAPPY:0,SAD:1,ARROW:2})[q.phase]??-1:-1,q.t);guest.rotation.y=.35;},
  read:q=>[['Distance',round(q.distance)+' cm'],['Light',title(alienLed(q.distance))]],note:q=>q.detail,
  hands:{hint:'Drag the visitor closer. Press the three buttons on the device to make a face.',buttons:[['Smile',()=>say(0)],['Sad',()=>say(1)],['Arrow',()=>say(2)]],slider:{label:'Visitor distance',min:35,max:250,get:()=>goal,set:v=>goal=v,unit:' cm'},
   start(){d=goal=230;face=null;since=9;press=-1;},down(ray){for(let i=0;i<3;i++)if(ray.distanceToPoint(bp[i])<.13){say(i);return 'tap';}const g=guest.position.clone();g.y+=DECK+.45;if(ray.distanceToPoint(g)<.5){return true;}return false;},
   move(ray){const p=onPlane(ray,DECK+.3);if(!p)return;const a=(p.x-C[0])*sin(dir)+(p.z-C[1])*cos(dir);goal=clamp(a/cm,35,250);},up(){},
   tick(dt,t){const o=d;d=approach(d,goal,260*dt);since+=dt;const wave=face==='smile'&&since<4?100+40*(.5-.5*cos(since*PI*2/1.2)):100;show(d,face,wave,since<.22?press:-1,t);guest.rotation.y=.35;guest.position.y=abs(sin(t*9))*.05*min(1,abs(d-o)*2);this.speed=wave!==100?.4:0;
    const c=alienLed(d);return {phase:title(c)+' light',note:c==='RED'?'Closer than 100 cm.':c==='YELLOW'?'Between 100 and 200 cm.':'More than 200 cm away.',read:[['Distance',round(d)+' cm'],['Face',face?title(face):'None']]};}}
 });
}

// ── 7. water tracker
function water(){
 const k=new Kit({core:'#fbfeff',edge:'#74ccff',wall:'#0a4fd6',box:[2.0,3.6,2.0,3.2]},{az:-.2,el:.14,dist:9.3,ty:1.5,halfW:2.7}).common();
 const cm=.092,H=waterTank*cm,R=12*cm,X=-.62;
 k.mat('glass','#e8f8ff',{transparent:true,opacity:.16,roughness:.03,metalness:0,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.8,grain:.35});k.mat('sea','#0c7bff',{transparent:true,opacity:.58,roughness:.08,depthWrite:false,emissive:'#0850d8',emissiveIntensity:.35,grain:.8,glow:.15,side:T.DoubleSide});
 k.mat('top','#4db4ff',{roughness:.04,metalness:.15,transparent:true,opacity:.7,side:T.DoubleSide,emissive:'#1e7fff',emissiveIntensity:.35,glow:.4,specularIntensity:.55});k.mat('pcb','#0d6a8f',{roughness:.42});k.mat('green','#0e7a45',{roughness:.45});k.mat('board','#f3f2ec',{roughness:.5});k.mat('mesh','#5a6066',{metalness:.9,roughness:.55});
 for(const [n,c] of [['w1','#f54139'],['w2','#15181c'],['w3','#ffc642'],['w4','#2e7bff']])k.mat(n,c,{roughness:.45});
 const r=k.root;
 k.at([X,0,0],0,()=>{k.add(r,pill(R+.1,.07,.02,96),'dark',[0,.035,0]);k.add(r,cy(R+.018,H,R+.018,96).toNonIndexed(),'glass',[0,.07+H/2,0]);k.add(r,tor(R+.018,.022,120),'glass',[0,.07+H,0],[PI/2,0,0]);
  k.mat('mark','#ffffff',{basic:true,glow:.3});for(let i=1;i<=8;i++){const a=.62,l=i%2?.10:.2,y=.07+i*3*cm;const g=new T.CylinderGeometry(R+.026,R+.026,.01,24,1,true,a,l);k.add(r,g,'mark',[0,y,0]);}
  k.add(r,rb(2*R+.34,.05,.16,.02),'steel',[0,.07+H+.05,0]);for(const s of [-1,1])k.add(r,rb(.06,.16,.18,.015),'steel',[s*(R+.12),.07+H,0]);k.add(r,rb(.62,.05,.3,.015),'pcb',[0,.07+H+.1,0]);for(const s of [-.16,.16]){k.add(r,cy(.115,.13,.115,40),'steel',[s,.07+H-.02,0]);k.add(r,cy(.095,.01,.095,36),'mesh',[s,.07+H-.088,0]);}k.add(r,rb(.1,.05,.06,.008),'steel',[0,.07+H+.14,0]);});
 const col=k.node();col.position.set(X,.075,0);k.add(col,new T.CylinderGeometry(R-.01,R-.01,1,96,1,true),'sea',[0,.5,0]);k.add(col,new T.CircleGeometry(R-.01,64),'sea',[0,.002,0],[-PI/2,0,0]);
 // living surface
 const top=k.node();top.position.set(X,0,0);const disc=new T.RingGeometry(.001,R-.012,72,22);disc.rotateX(-PI/2);k.add(top,disc,'top');
 k.mat('ping','#dff4ff',{basic:true,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide,grain:0}).color.multiplyScalar(1.6);const pings=[0,1,2].map(()=>{const n=k.node();n.position.set(X,0,0);k.add(n,tor(1,.02,64),'ping',[0,0,0],[PI/2,0,0]);return n;});
 const jug=k.node();k.add(jug,lathe([[0,-.36],[.24,-.36],[.27,-.32],[.3,.26],[.34,.36],[.328,.36],[.288,.26],[.258,-.31],[0,-.34]],56),'glass');k.add(jug,lathe([[0,-.33],[.25,-.31],[.275,.1],[0,.1]],48),'sea');k.add(jug,tor(.17,.03,32),'glass',[-.42,0,0]);
 const jet=k.node();k.add(jet,cy(.028,1,.045,20),'top',[0,-.5,0]);
 // electronics and the readout
 k.at([1.45,0,-.62],-.25,()=>{k.add(r,rb(.95,.05,.68,.015),'pcb',[0,.045,0]);k.add(r,rb(.16,.12,.2,.012),'steel',[-.42,.11,.16]);k.add(r,rb(.18,.12,.24,.015),'black',[-.4,.11,-.2]);k.add(r,rb(.46,.05,.13,.01),'black',[.12,.09,.05]);for(const z of [-.29,.29])k.add(r,rb(.62,.09,.05,.006,1),'black',[.1,.1,z]);});
 k.at([1.45,0,1.05],-.38,()=>{k.add(r,rb(1.7,.06,.5,.03),'dark',[0,.03,-.05]);for(const x of [-.55,.55])k.add(r,rb(.05,.62,.05,.012),'steel',[x,.3,-.12],[-.16,0,0]);});
 const scr=new Screen(k,'lcd',1024,256,{gain:1.25,glow:.35,grainColor:'#b7f05a'}),stand=k.node();stand.position.set(1.45,.72,1.05);stand.rotation.set(-.16,-.38,0,'YXZ');k.add(stand,rb(1.72,.74,.05,.02),'green');k.add(stand,rb(1.56,.52,.09,.025),'black',[0,0,.04]);k.add(stand,new T.PlaneGeometry(1.4,.35),'lcd',[0,0,.0865]);for(const x of [-.79,.79])for(const y of [-.3,.3])k.add(stand,pill(.03,.03,.008,16),'gold',[x,y,.03],[PI/2,0,0]);
 ['w1','w2','w3','w4'].forEach((m,i)=>{k.add(r,tube([[X-.09+i*.06,.07+H+.13,-.12],[X+.5+i*.03,.07+H+.42-i*.03,-.5],[1.0+i*.05,1.5-i*.05,-.75],[1.25+i*.07,.35,-.72],[1.3+i*.07,.12,-.62]],.016,60),m);k.add(r,tube([[1.55+i*.06,.13,-.32],[1.75+i*.04,.42+i*.03,.1],[1.68+i*.04,.6,.6],[1.5+i*.05,.55,.9]],.016),m);});
 k.done();
 const P=top.userData.meshes[0].geometry.attributes.position,N=top.userData.meshes[0].geometry.attributes.normal,base=P.array.slice();
 const waves=(t,a)=>{const pour=.95;for(let i=0;i<P.count;i++){const x=base[i*3],z=base[i*3+2],r1=hypot(x-.74,z-.45),r2=hypot(x,z);const w=a*sin(r1*13-t*9)*Math.exp(-r1*.9),u=.007*sin(x*4+t*1.3)+.006*sin(z*5-t*1.7);P.array[i*3+1]=w+u;const c=a*13*cos(r1*13-t*9)*Math.exp(-r1*.9)/max(r1,.05);const nx=-(c*(x-.74)+.028*cos(x*4+t*1.3)),nz=-(c*(z-.45)+.03*cos(z*5-t*1.7)),l=hypot(nx,1,nz);N.array[i*3]=nx/l;N.array[i*3+1]=1/l;N.array[i*3+2]=nz/l;}P.needsUpdate=N.needsUpdate=true;};
 const lcd=rows=>scr.draw(rows.join('|'),(x,w,h)=>{x.fillStyle='#a8e04a';x.fillRect(0,0,w,h);x.fillStyle='#98d03f';for(let a=0;a<2;a++)for(let b=0;b<16;b++)x.fillRect(12+b*62.6,14+a*120,56,108);x.fillStyle='#12300a';x.font='700 86px ui-monospace,Menlo,Consolas,monospace';x.textAlign='center';x.textBaseline='middle';rows.forEach((s,a)=>[...s].slice(0,16).forEach((c,b)=>x.fillText(c,40+b*62.6,72+a*120)));});
 let amp=.01,clock=0;
 function show(level,rows,pour,t){const y=.075+max(.01,level*cm);col.scale.y=max(.01,level*cm);col.visible=level>.02;top.position.y=y;top.visible=level>.02;lcd(rows);amp=lerp(amp,pour?.03:.006,.06);waves(t,amp);
  jug.visible=jet.visible=pour;const Y=.07+H;if(pour){jug.position.set(X+R+.02,Y+.56,.45);jug.rotation.z=1.5;jet.position.set(X+R-.36,Y+.60,.45);jet.scale.y=Y+.60-y;}
  pings.forEach((n,i)=>{const u=(t*1.1+i/3)%1,b=Y-.1;n.position.y=lerp(b,y+.02,u);n.scale.setScalar(.08+u*.55*min(1,(b-y)/1.4+.25));n.visible=b-y>.12;});}
 let lv,goal,tick,seen;
 return Object.assign(k,{
  set(q){show(q.level,waterLcd(q),q.phase==='FILLING',q.t);},read:q=>{const a=readLevel(q.level);return [['Distance',a.distance+' cm'],['Volume',a.volume.toFixed(2)+' L']];},note:q=>q.detail,
  hands:{hint:'Drag up or down on the tank to change the water level.',buttons:[['Fill',()=>goal=20],['Empty',()=>goal=0]],slider:{label:'Water level',min:0,max:21,step:.1,get:()=>goal,set:v=>goal=v,unit:' cm'},
   start(){lv=0;goal=9;tick=9;seen=readLevel(0);},down(ray){this.n=V(ray.direction.x,0,ray.direction.z).normalize();const p=this.hit(ray);if(!p||p.y<DECK-.1||p.y>H+DECK+.6||V(p.x-X,0,p.z).length()>R+.1)return false;this.move(ray);return true;},
   hit(ray){return ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(this.n,V(X,1,0)),V());},move(ray){const p=this.hit(ray);if(p)goal=clamp((p.y-DECK-.075)/cm,0,21);},up(){},
   tick(dt,t){const up=goal>lv+.05;lv=approach(lv,goal,(up?6:8)*dt);tick+=dt;if(tick>=1){tick=0;seen=readLevel(lv);}show(lv,['Dist: '+seen.distance+' cm','Vol: '+seen.volume.toFixed(2)+' L'],up,t);this.speed=0;this.water=up?1:0;
    return {phase:up?'Filling':abs(goal-lv)>.05?'Draining':'Holding',note:'The display updates once a second, like the sketch.',read:[['Distance',seen.distance+' cm'],['Volume',seen.volume.toFixed(2)+' L']]};}}
 });
}

export const build={delta,abb:()=>arm('abb'),coin:()=>arm('coin'),scrabble:()=>arm('scrabble'),car,alien,water};
export const palettes={delta:['#ffe3cf','#ff7f5c','#1230a8'],abb:['#e2fff6','#37d3c0','#07636b'],coin:['#fff0bd','#f4a622','#8a0f33'],scrabble:['#ffeaf1','#ff8db2','#a5341c'],car:['#fff3bf','#ff9d1c','#d1330f'],alien:['#f3ffd0','#a4e022','#3b0f7d'],water:['#fbfeff','#74ccff','#0a4fd6']};
