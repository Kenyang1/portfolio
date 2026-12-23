// The light installation: a glowing aperture, a still water floor, a turntable, and the dust the machines are made of.
import * as T from './robot-playground-three.module.min.js';

export const DECK=.22;              // height of the turntable's top above the water
const WALL=9;                       // distance from the centre to the wall that holds the aperture
const NODES=64;                     // most moving parts any one machine may have
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};

const NOISE=`
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

/** Lets a material dissolve from the top down. `cut` is shared by every material of one machine. */
export function dissolvable(mat,cut){
 mat.onBeforeCompile=s=>{
  s.uniforms.uCut=cut.at;s.uniforms.uHot=cut.hot;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCW;')
   .replace('#include <project_vertex>','#include <project_vertex>\nvCW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCW;uniform float uCut;uniform vec3 uHot;'+NOISE)
   .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
 float cutEdge=0.;
 if(uCut<1.9){float cf=vCW.y*.21+(vn(vCW*4.5)*.6+vn(vCW*13.)*.4-.5)*.55+.12;if(cf>uCut)discard;cutEdge=1.-smoothstep(0.,.075,uCut-cf);}`)
   .replace('#include <opaque_fragment>','outgoingLight+=uHot*cutEdge*3.;\n#include <opaque_fragment>');
 };
 mat.customProgramCacheKey=()=>'cut';
 return mat;
}

const FULL='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

export class Stage{
 constructor(canvas,{phone=false,calm=false,low=false}={}){
  this.phone=phone;this.calm=calm;this.canvas=canvas;
  const r=this.r=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
  r.toneMapping=T.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false;
  this.count=phone?44000:120000;this.scale=phone?1:low?.5:.8;this.detail=low?.35:phone?1:.6;this.time=0;
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(30,1,.3,90);this.mirror=new T.PerspectiveCamera();
  this.rig={az:0,el:.12,dist:11,yaw:0,ty:1.9,zoom:1,az1:0,el1:.12,dist1:11,ty1:1.9,zoom1:1,vAz:0,vEl:0,halfW:2.4};
  this.pal=null;this.palA=null;this.palB=null;this.model=null;this.old=null;this.morph=1;this.dust=0;this.dust1=0;
  this.lights();this.wall();this.water();this.deck();this.motes();this.cloud();this.post();
  this.pmrem=new T.PMREMGenerator(r);this.envs=new Map();
 }
 lights(){
  this.key=new T.DirectionalLight(0xffffff,3);const s=this.key.shadow;
  s.mapSize.setScalar(this.phone?1024:2048);Object.assign(s.camera,{left:-4,right:4,top:5,bottom:-4,near:2,far:24});s.bias=-.0004;s.normalBias=.022;s.radius=5;
  this.key.castShadow=true;this.rim=new T.DirectionalLight(0xffffff,3);this.fill=new T.HemisphereLight(0xffffff,0x000000,.35);
  this.scene.add(this.key,this.key.target,this.rim,this.rim.target,this.fill);
 }
 wall(){
  this.wu={uF:{value:new T.Vector3(0,0,-1)},uR:{value:new T.Vector3(1,0,0)},uD:{value:WALL},uBox:{value:new T.Vector4(3,3,3,3)},
   uCore:{value:new T.Color()},uEdge:{value:new T.Color()},uWall:{value:new T.Color()},uT:{value:0},uPulse:{value:0}};
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:this.wu,
   vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:`varying vec3 vW;uniform vec3 uF,uR,uCore,uEdge,uWall;uniform float uD,uT,uPulse;uniform vec4 uBox;
   void main(){
    vec3 rd=normalize(vW-cameraPosition);float f=dot(rd,uF),z=dot(cameraPosition,uF);
    float d=30.;vec2 q=vec2(0.);
    if(f>.015){vec3 P=cameraPosition+rd*((uD-z)/f);q=vec2(dot(P,uR),P.y-uBox.w);
     vec2 b=abs(q)-uBox.xy+uBox.z;d=length(max(b,0.))+min(max(b.x,b.y),0.)-uBox.z;}
    float aa=max(fwidth(d),.004);
    // the opening: depthless, brightest off-centre, a slow breath running through it
    float depth=clamp(-d/min(uBox.x,uBox.y),0.,1.);
    float br=.5+.5*sin(uT*.23+q.y*.35);
    vec3 inside=mix(uEdge,uCore,smoothstep(0.,.95,depth*(.85+.25*br)+.18*clamp(q.y/uBox.y,-1.,1.)))*(1.02+.12*depth+uPulse*.35);
    float o=max(d,0.);
    vec3 wall=uWall*(.035+.95*exp(-o*.62)+.36*exp(-o*.2))+uEdge*(.42*exp(-o*3.2)+.07*exp(-o*.7))*(1.+uPulse);
    wall*=.72+.28*smoothstep(0.,3.,q.y+uBox.w);
    gl_FragColor=vec4(mix(wall,inside,1.-smoothstep(-aa,aa,d)),1.);
   }`});
  const o=new T.Mesh(new T.SphereGeometry(45,48,24),m);o.renderOrder=-10;o.frustumCulled=false;this.scene.add(o);
 }
 water(){
  this.refl=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  this.fu={uRefl:{value:this.refl.texture},uTM:{value:new T.Matrix4()},uF:this.wu.uF,uR:this.wu.uR,uD:this.wu.uD,uT:this.wu.uT,uWall:this.wu.uWall,
   uRip:{value:Array.from({length:6},()=>new T.Vector4(0,0,-99,0))},uCore:this.wu.uCore};
  this.ripI=0;
  const m=new T.MeshStandardMaterial({color:0x04060a,roughness:.75,metalness:0,envMapIntensity:.15});
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,this.fu);
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFW;varying vec4 vRC;uniform mat4 uTM;')
    .replace('#include <project_vertex>','#include <project_vertex>\nvFW=(modelMatrix*vec4(transformed,1.)).xyz;vRC=uTM*vec4(vFW,1.);');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vFW;varying vec4 vRC;uniform sampler2D uRefl;uniform vec3 uF,uR,uWall,uCore;uniform float uD,uT;uniform vec4 uRip[6];
   vec2 swell(vec2 p){vec2 g=vec2(0.);float a=1.,k=1.1;
    for(int i=0;i<5;i++){float t=float(i)*2.4+.6;vec2 d=vec2(cos(t),sin(t));g+=d*a*cos(dot(p,d)*k+uT*(.35+.22*float(i))+float(i)*1.7);k*=1.73;a*=.74;}return g;}`)
    .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(dot(vFW,uF)>uD)discard;')
    .replace('#include <opaque_fragment>',`
   vec2 N=swell(vFW.xz)*.0045;float ring=0.;
   for(int i=0;i<6;i++){vec4 q=uRip[i];float age=uT-q.z;if(age<0.||age>7.)continue;
    vec2 v=vFW.xz-q.xy;float r=length(v)+.001,x=r-age*1.5;float w=q.w*exp(-x*x*3.2)*exp(-age*.75)*smoothstep(0.,.25,age+.05);
    N+=v/r*cos(x*13.)*w*.05;ring+=w*pow(max(.5+.5*cos(x*13.),0.),5.);}
   vec3 V=normalize(cameraPosition-vFW);float vy=max(V.y,.02),far=length(cameraPosition-vFW);
   vec2 uvR=vRC.xy/vRC.w+vec2(dot(N,uR.xz),-dot(N,uF.xz)*2.2);
   float jit=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;vec3 rf=vec3(0.);float lod=1.7+1.6*smoothstep(6.,20.,far),sm=.006+.05*vy;
   for(int i=-3;i<=3;i++){float k=float(i);rf+=textureLod(uRefl,uvR+vec2(0.,(k+jit)*sm*.34),lod).rgb*exp(-k*k*.18);}
   rf/=4.02;
   float fr=mix(.34,.96,pow(max(1.-vy,0.),2.4));
   outgoingLight=rf*fr+uWall*.010+uCore*ring*.12;
   outgoingLight*=1.-smoothstep(14.,30.,length(vFW.xz))*.8;
   #include <opaque_fragment>`);
  };
  const g=new T.CircleGeometry(42,64);g.rotateX(-Math.PI/2);
  this.floor=new T.Mesh(g,m);this.floor.receiveShadow=true;this.scene.add(this.floor);
 }
 deck(){
  const g=new T.Group(),pts=[[0,DECK],[2.74,DECK],[2.80,DECK-.012],[2.835,DECK-.05],[2.835,.105],[2.80,.09],[2.80,.066],[2.86,.05],[2.86,0]].map(a=>new T.Vector2(...a)).reverse();
  this.deckMat=new T.MeshPhysicalMaterial({color:0x23272d,metalness:.1,roughness:.52,specularIntensity:.4,envMapIntensity:.5});
  // turned-metal look: roughness runs in fine concentric rings
  this.deckMat.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDk;').replace('#include <begin_vertex>','#include <begin_vertex>\nvDk=position;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDk;').replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   float rr=length(vDk.xz),ff=clamp(1.-fwidth(rr)*60.,0.,1.);roughnessFactor+=ff*.045*sin(rr*210.)+.025*sin(rr*37.);`);
  };
  const o=new T.Mesh(new T.LatheGeometry(pts,160),this.deckMat);o.castShadow=o.receiveShadow=true;g.add(o);
  this.lipMat=new T.MeshBasicMaterial({color:0xffffff});
  const lip=new T.Mesh(new T.TorusGeometry(2.815,.011,8,200),this.lipMat);lip.rotation.x=Math.PI/2;lip.position.y=.078;g.add(lip);
  // graduations, like a rotary table
  const tick=new T.InstancedMesh(new T.BoxGeometry(1,.004,1),new T.MeshStandardMaterial({color:0xc9d0d6,metalness:.6,roughness:.4}),120),M=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);
  for(let i=0;i<120;i++){const a=i/120*Math.PI*2,big=i%10===0,l=big?.15:i%5===0?.1:.055,r=2.70-l/2;
   q.setFromAxisAngle(up,a);M.compose(new T.Vector3(Math.sin(a)*r,DECK+.001,Math.cos(a)*r),q,new T.Vector3(big?.014:.007,1,l));tick.setMatrixAt(i,M);}
  g.add(tick);this.scene.add(g);
 }
 motes(){
  const n=this.phone?500:1100,p=new Float32Array(n*3),s=new Float32Array(n);
  for(let i=0;i<n;i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*8;p.set([Math.cos(a)*r,Math.random()*6.5,Math.sin(a)*r],i*3);s[i]=Math.random();}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('aS',new T.BufferAttribute(s,1));
  this.mu={uT:this.wu.uT,uCore:this.wu.uCore,uPx:{value:1}};
  const o=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:this.mu,
   vertexShader:`attribute float aS;uniform float uT,uPx;varying float vA;
   void main(){vec3 p=position;float t=uT*(.05+.06*aS);p.y=mod(p.y+t*1.4,6.5);p.x+=sin(t*2.+aS*40.)*.5;p.z+=cos(t*1.7+aS*70.)*.5;
    vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float blur=1.-smoothstep(3.,9.,-m.z);
    gl_PointSize=uPx*(.012+.022*aS*aS+.09*blur)/-m.z;vA=(.32+.3*sin(uT*(.6+aS)+aS*50.))*smoothstep(0.,.7,p.y)*(1.-smoothstep(5.2,6.5,p.y))*mix(1.,.12,blur);}`,
   fragmentShader:'uniform vec3 uCore;varying float vA;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(uCore*vA*(1.-r)*.9,1.);}'}));
  o.frustumCulled=false;o.renderOrder=5;this.scene.add(o);
 }
 cloud(){
  const N=this.count,g=this.cg=new T.BufferGeometry(),rnd=new Float32Array(N*4);
  for(let i=0;i<rnd.length;i++)rnd[i]=Math.random();
  const seed={p:new Float32Array(N*4),n:new Int8Array(N*4),c:new Uint8Array(N*4)};
  for(let i=0;i<N;i++){const a=Math.random()*6.283,r=2.9+Math.pow(Math.random(),2)*4;seed.p.set([Math.cos(a)*r,Math.random()*.1,Math.sin(a)*r,0],i*4);seed.n[i*4+1]=127;seed.c.set([255,255,255,0],i*4);}
  this.seed={p:new T.BufferAttribute(seed.p,4),n:new T.BufferAttribute(seed.n,4,true),c:new T.BufferAttribute(seed.c,4,true)};
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));g.setAttribute('aR',new T.BufferAttribute(rnd,4));
  this.texA=this.nodeTex();this.texB=this.nodeTex();
  this.cu={uA:{value:this.texA},uB:{value:this.texB},uMorph:{value:0},uSolid:{value:1},uT:this.wu.uT,uPx:{value:1},uCore:this.wu.uCore,uEdge:this.wu.uEdge,
   uL:{value:new T.Vector3()},uF:this.wu.uF,uShock:{value:new T.Vector4(0,0,0,-99)},uCalm:{value:this.calm?0:1}};
  this.cm=new T.ShaderMaterial({transparent:true,depthWrite:true,uniforms:this.cu,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
   vertexShader:`attribute vec4 aPA,aPB,aNA,aNB,aCA,aCB,aR;uniform highp sampler2D uA,uB;
   uniform float uMorph,uSolid,uT,uPx,uCalm;uniform vec3 uCore,uEdge,uL,uF;uniform vec4 uShock;varying vec4 vC;
   mat4 M(highp sampler2D t,float n){int i=int(n+.5);return mat4(texelFetch(t,ivec2(0,i),0),texelFetch(t,ivec2(1,i),0),texelFetch(t,ivec2(2,i),0),texelFetch(t,ivec2(3,i),0));}
   vec3 flow(vec3 p,float t){return vec3(sin(p.y*1.9+t)+cos(p.z*1.3-t*.7),sin(p.z*1.7+t*.8)+cos(p.x*1.5+t),sin(p.x*2.1-t*.9)+cos(p.y*1.4+t*.6))*.5;}
   void main(){
    mat4 ma=M(uA,aPA.w),mb=M(uB,aPB.w);
    vec3 a=(ma*vec4(aPA.xyz,1.)).xyz,b=(mb*vec4(aPB.xyz,1.)).xyz;
    float d=.20*(1.-clamp(a.y*.24,0.,1.))+.20*aR.x,s=smoothstep(d,d+.6,uMorph),fly=sin(3.14159*s);
    vec3 n=normalize(mix(mat3(ma)*aNA.xyz,mat3(mb)*aNB.xyz,s)+1e-4);
    vec3 p=mix(a,b,s);
    // in flight: wound around the turntable, thrown outward, carried by a slow current
    float ang=fly*(.9+2.3*aR.y),c=cos(ang),sn=sin(ang);
    p.xz=mat2(c,sn,-sn,c)*p.xz*(1.+fly*(.15+.75*aR.z*aR.z));
    p.y+=fly*(aR.w-.25)*1.9;p+=flow(p*.8,uT*.9+aR.x*2.)*fly*.55;
    // at rest a few grains keep lifting off the surface
    float life=fract(uT*(.05+.05*aR.w)+aR.y*9.),loose=step(aR.z,mix(.10,.022,uSolid))*(1.-fly)*uCalm;
    p+=(n*.22+vec3(0.,.75,0.)+flow(p*1.3+aR.xyz*3.,uT*.4)*.28)*life*loose*life;
    p+=n*(.006+.01*(1.-uSolid)*sin(uT*1.3+aR.x*30.)*uCalm);
    // a tap sends a shell of pressure through the grains
    vec3 q=p-uShock.xyz;float qr=length(q)+.001,age=uT-uShock.w,wx=qr-age*4.2,w=exp(-wx*wx*5.)*exp(-age*1.4)*step(0.,age);
    p+=q/qr*w*.42+vec3(0.,w*.12,0.);
    float on=max(step(aR.x,mix(1.,.16,uSolid)),smoothstep(0.,.2,fly));
    float fade=mix(1.,sin(3.14159*life),loose)*mix(1.,mix(.0,1.,loose),uSolid*(1.-smoothstep(0.,.25,fly)));
    fade=max(fade,w*.9*step(aR.x,.5));
    vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
    vec3 V=normalize(cameraPosition-p);vec4 col=mix(aCA,aCB,s);vec3 base=col.rgb*col.rgb;
    float nl=max(dot(n,uL),0.),ed=max(1.-abs(dot(n,V)),0.),rim=ed*ed*(.35+.65*max(dot(n,uF),0.));
    base=max(base,vec3(.045));
    vec3 lit=base*(.30+1.7*nl)+uEdge*rim*.55+uCore*rim*rim*.5+base*col.a*2.6;
    lit=mix(lit,uCore*.95,loose*.85);lit=mix(lit,mix(uEdge,uCore,aR.y)*(.55+.9*aR.z),smoothstep(.0,.9,fly)*.5);
    lit+=uCore*(w*1.2+step(.985,aR.w)*(.6+.6*sin(uT*3.+aR.x*60.)));
    float sz=.0115+.010*aR.w*aR.w+.03*pow(aR.z,24.);sz*=1.+fly*(.05+1.1*step(.93,aR.y));
    float px=uPx*sz/-v.z;float al=clamp(px/1.25,.15,1.);
    gl_PointSize=max(px,1.25);if(on*fade<.02)gl_Position=vec4(2.,2.,2.,1.);
    vC=vec4(lit,al*fade);
   }`,
   fragmentShader:`varying vec4 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q),a=vC.a*(1.-smoothstep(.3,1.,r));if(a<.06)discard;gl_FragColor=vec4(vC.rgb*a,a);}`});
  this.points=new T.Points(g,this.cm);this.points.frustumCulled=false;this.points.renderOrder=3;this.scene.add(this.points);
  this.bind('A',this.seed);this.bind('B',this.seed);
  const I=new T.Matrix4();for(const t of [this.texA,this.texB])for(let i=0;i<NODES;i++)I.toArray(t.image.data,i*16);
 }
 nodeTex(){const t=new T.DataTexture(new Float32Array(NODES*16),4,NODES,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t;}
 bind(k,c){this.cg.setAttribute('aP'+k,c.p);this.cg.setAttribute('aN'+k,c.n);this.cg.setAttribute('aC'+k,c.c);}
 /** Scatter this.count grains over a machine's surface, evenly by area. */
 grains(model){
  if(model.cloud)return model.cloud;
  const tris=[];let sum=0;const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),e=new T.Vector3();
  model.nodes.forEach((node,ni)=>{for(const m of node.userData.meshes||[]){const P=m.geometry.attributes.position,w=m.material.userData.grain??1;if(!w)continue;
   for(let i=0;i<P.count;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1);c.fromBufferAttribute(P,i+2);sum+=b.sub(a).cross(c.sub(a)).length()*w;tris.push([sum,m,i,ni]);}}});
  const N=this.count,p=new Float32Array(N*4),n=new Int8Array(N*4),q=new Uint8Array(N*4),col=new T.Color();
  for(let k=0;k<N;k++){
   const x=Math.random()*sum;let lo=0,hi=tris.length-1;while(lo<hi){const m=(lo+hi)>>1;if(tris[m][0]<x)lo=m+1;else hi=m;}
   const [,m,i,ni]=tris[lo],P=m.geometry.attributes.position,Nn=m.geometry.attributes.normal;let u=Math.random(),v=Math.random();if(u+v>1){u=1-u;v=1-v;}
   a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1);c.fromBufferAttribute(P,i+2);e.copy(a).multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(c,v);
   p.set([e.x,e.y,e.z,ni],k*4);n.set([Nn.getX(i)*127,Nn.getY(i)*127,Nn.getZ(i)*127,0],k*4);
   const mm=m.material,f=.8+Math.random()*.35;col.set(mm.userData.grainColor??mm.color);const g=x=>Math.min(255,Math.sqrt(Math.max(.035,x*f))*255);
   q.set([g(col.r),g(col.g),g(col.b),(mm.userData.glow||0)*255],k*4);
  }
  return model.cloud={p:new T.BufferAttribute(p,4),n:new T.BufferAttribute(n,4,true),c:new T.BufferAttribute(q,4,true)};
 }
 writeNodes(model,tex){
  if(!model)return;const d=tex.image.data;
  model.nodes.forEach((o,i)=>{let vis=true;for(let p=o;p;p=p.parent)vis=vis&&p.visible!==false||p===model.group;
   o.matrixWorld.toArray(d,i*16);if(!vis){d.fill(0,i*16,i*16+15);d[i*16+13]=-40;d[i*16+15]=1;}});
  tex.needsUpdate=true;
 }
 envFor(p){
  if(this.envs.has(p))return this.envs.get(p);
  const s=new T.Scene(),B=(c,k,w,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,1,0);s.add(m);};
  s.background=new T.Color(p.wall).multiplyScalar(.10);
  B(p.core,1.9,9,7,0,2.5,-9);B(p.edge,1.5,13,10,0,2.5,-9.4);
  B('#ffffff',3.6,1.1,5.5,-5.5,6.5,2);B('#ffffff',1.5,3.4,.5,0,8,5);B(p.core,3,.8,6,8,2.5,2.5);B('#ffffff',1.7,.5,5,-8,2.5,1);B(p.wall,1.1,14,3,0,-3,0);
  const t=this.pmrem.fromScene(s,.025).texture;s.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});this.envs.set(p,t);return t;
 }
 post(){
  const H={type:T.HalfFloatType,depthBuffer:false};
  this.rt=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,samples:4});this.mips=Array.from({length:5},()=>new T.WebGLRenderTarget(8,8,H));
  this.fsc=new T.Scene();this.fcam=new T.Camera();this.quad=new T.Mesh(new T.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.fsc.add(this.quad);
  const S=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:FULL,fragmentShader:'varying vec2 vUv;'+f,depthTest:false,depthWrite:false});
  this.down=S({t:{value:null},px:{value:new T.Vector2()},first:{value:0}},`uniform sampler2D t;uniform vec2 px;uniform float first;
   vec3 s(float x,float y){return min(max(texture2D(t,vUv+px*vec2(x,y)).rgb,vec3(0.)),vec3(24.));}
   void main(){vec3 c=s(0.,0.)*.25+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125+(s(-2.,0.)+s(2.,0.)+s(0.,2.)+s(0.,-2.))*.0625;
    if(first>.5){float l=max(c.r,max(c.g,c.b));c*=.05+.95*smoothstep(1.05,2.2,l);}gl_FragColor=vec4(c,1.);}`);
  this.up=S({t:{value:null},px:{value:new T.Vector2()},k:{value:1}},`uniform sampler2D t;uniform vec2 px;uniform float k;
   vec3 s(float x,float y){return texture2D(t,vUv+px*vec2(x,y)).rgb;}
   void main(){vec3 c=s(0.,0.)*4.+(s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.);gl_FragColor=vec4(c*k/16.,1.);}`);
  Object.assign(this.up,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true});
  this.fin=S({t:{value:null},b:{value:null},uT:this.wu.uT,asp:{value:1},fade:{value:0},uWall:this.wu.uWall},`uniform sampler2D t,b;uniform float uT,asp,fade;uniform vec3 uWall;
   float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
   vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   void main(){vec2 q=vUv-.5;vec3 c=max(texture2D(t,vUv).rgb,vec3(0.))+max(texture2D(b,vUv).rgb,vec3(0.))*.30;
    q.x*=mix(1.,asp,.35);c*=1.-smoothstep(.32,1.02,length(q))*.55;
    c=mix(uWall*.25,c,fade);
    c=film(c*.80);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
    c+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.022;gl_FragColor=vec4(c,1.);}`);
 }
 /** Let the driver build shaders in the background, so slow desktops don't freeze on the first frame. */
 warm(model=this.model){const q=this.r;q.setRenderTarget(this.rt);const p=q.compileAsync(model===this.model?this.scene:model.group,this.camera,this.scene);q.setRenderTarget(null);return Promise.race([p,new Promise(r=>setTimeout(r,15000))]);}
 pass(mat,target){this.quad.material=mat;this.r.setRenderTarget(target);this.r.render(this.fsc,this.fcam);}
 resize(w,h,shift={x:0,y:0}){
  this.w=w;this.h=h;const cap=this.phone?1.6:Math.min(2,2400/Math.max(w,1)+.25),dpr=Math.min(devicePixelRatio||1,cap)*this.scale;
  this.r.setPixelRatio(dpr);this.r.setSize(w,h,false);const W=Math.max(2,Math.floor(w*dpr)),H=Math.max(2,Math.floor(h*dpr));this.W=W;this.H=H;
  this.rt.setSize(W,H);this.refl.setSize(Math.ceil(W*.5),Math.ceil(H*.5));
  this.mips.forEach((m,i)=>m.setSize(Math.max(2,W>>(i+1)),Math.max(2,H>>(i+1))));
  const c=this.camera;c.aspect=w/h;c.setViewOffset(w,h,-w*shift.x,-h*shift.y,w,h);c.updateProjectionMatrix();this.fin.uniforms.asp.value=w/h;
  this.fit();
 }
 /** Pull back until the turntable fits a narrow screen. */
 fit(){const c=this.camera;this.back=Math.max(1,(this.rig.halfW/(Math.tan(c.fov*Math.PI/360)*c.aspect))/10.6);}
 setMachine(m,quick=false){
  if(this.old)this.drop(this.old);
  const first=!this.model;this.old=this.model;this.model=m;this.scene.add(m.group);m.group.position.y=DECK;
  if(this.old){this.bind('A',this.old.cloud);this.writeNodes(this.old,this.texA);}else{this.bind('A',this.seed);}
  this.bind('B',this.grains(m));
  this.palA=this.pal?{...this.pal}:null;this.palB=m.palette;
  this.morph=quick?1:0;this.morphLen=first?2.6:2.5;this.envT=this.envFor(m.palette);
  if(quick||first){if(quick&&this.old){this.drop(this.old);this.old=null;}this.scene.environment=this.envT;}
  if(first)this.palA=null;
  const v=m.view,r=this.rig;r.az1=v.az+Math.round((r.az1-v.az)/6.2832)*6.2832;r.el1=v.el;r.dist1=v.dist;r.ty1=v.ty;r.zoom1=1;r.vAz=r.vEl=0;r.halfW=v.halfW||2.4;this.fit();
  if(first||quick){Object.assign(r,{az:r.az1,el:r.el1,dist:r.dist1,ty:r.ty1,zoom:1,yaw:r.az1});if(first&&!quick){r.az-=.5;r.dist*=1.25;}}
  this.tones(quick||first?1:0);
 }
 drop(m){this.scene.remove(m.group);}
 view(id){const v=this.model.view,r=this.rig,k=id==='front'?{az:0,el:.07}:id==='top'?{az:v.az,el:1.25}:v;
  r.az1=k.az+Math.round((r.az-k.az)/6.2832)*6.2832;r.el1=k.el;r.zoom1=1;r.vAz=r.vEl=0;}
 tones(t){
  const A=this.palA,B=this.palB,c=k=>{const x=new T.Color(B[k]);return A&&t<1?new T.Color(A[k]).lerp(x,t):x;};
  this.wu.uCore.value.copy(c('core'));this.wu.uEdge.value.copy(c('edge'));this.wu.uWall.value.copy(c('wall'));
  const s=B.box.map((x,i)=>A&&t<1?lerp(A.box[i],x,t):x);this.wu.uBox.value.set(...s);
  this.rim.color.copy(this.wu.uCore.value).lerp(this.wu.uEdge.value,.45);this.lipMat.color.copy(this.wu.uCore.value).lerp(this.wu.uEdge.value,.5).multiplyScalar(1.7);
  this.fill.color.copy(this.wu.uCore.value);this.fill.groundColor.copy(this.wu.uWall.value);
  this.key.color.set('#fff4e6');
  const hot=this.wu.uEdge.value;for(const m of [this.model,this.old])if(m)m.cut.hot.value.copy(hot);
  if(t>=1)this.pal=B;else this.pal={core:this.wu.uCore.value.clone(),edge:hot.clone(),wall:this.wu.uWall.value.clone(),box:s};
 }
 ripple(x,z,k=1){this.fu.uRip.value[this.ripI++%6].set(x,z,this.time,k);}
 shock(p){this.cu.uShock.value.set(p.x,p.y,p.z,this.time);this.pulse=Math.max(this.pulse||0,.5);}
 ray(px,py){const v=new T.Vector2(px/this.w*2-1,1-py/this.h*2),r=new T.Raycaster();r.setFromCamera(v,this.camera);return r.ray;}
 render(dt){
  this.time+=dt;const t=this.time,r=this.rig,ease=k=>1-Math.exp(-dt*k),calm=this.calm;
  // transformation
  if(this.morph<1){
   this.morph=Math.min(1,this.morph+(calm?1:dt/this.morphLen));const m=this.morph;
   if(this.old)this.old.cut.at.value=lerp(1.5,-.35,smooth(0,.36,m));
   this.model.cut.at.value=lerp(-.35,1.5,smooth(.62,1,m));
   this.model.group.visible=m>.55;if(this.old)this.old.group.visible=m<.42;
   this.tones(smooth(.12,.85,m));
   if(m>.5&&this.scene.environment!==this.envT)this.scene.environment=this.envT;
   if(m>=1){this.model.cut.at.value=2;if(this.old){this.old.cut.at.value=2;this.old.group.visible=true;this.drop(this.old);this.old=null;}this.bind('A',this.model.cloud);}
  }else{this.model.group.visible=true;this.model.cut.at.value=2;}
  const mid=Math.sin(Math.PI*this.morph);
  // solid metal <-> bare dust
  this.dust+=(this.dust1-this.dust)*(calm?1:ease(3.2));const du=this.dust;
  if(this.morph>=1&&du>.004){this.model.cut.at.value=lerp(1.45,-.35,smooth(.0,.92,du));if(du>.985)this.model.group.visible=false;}
  this.cu.uSolid.value=1-smooth(.02,.5,du);this.cu.uMorph.value=this.morph;
  const bare=du>.9||mid>.45;this.key.shadow.intensity=1-Math.max(smooth(.15,.6,mid),smooth(.3,.9,du));
  this.scene.environmentIntensity=.85*(1-.35*mid);
  // camera: the visitor turns the table, the light stays put and follows with a little lag
  if(!this.held){r.az1+=r.vAz*dt;r.el1+=r.vEl*dt;const k=Math.exp(-dt*2.8);r.vAz*=k;r.vEl*=k;}
  r.el1=clamp(r.el1,.02,1.36);r.zoom1=clamp(r.zoom1,.42,1.5);
  const e=calm?1:ease(this.held?16:5);r.az+=(r.az1-r.az)*e;r.el+=(r.el1-r.el)*e;r.zoom+=(r.zoom1-r.zoom)*e;
  const e2=calm?1:ease(2.2);r.dist+=(r.dist1-r.dist)*e2;r.ty+=(r.ty1-r.ty)*e2;const idle=calm?0:1,az=r.az+Math.sin(t*.13)*.05*idle;r.yaw+=(az-r.yaw)*(calm?1:ease(3.4));const el0=0,el=Math.max(.02,r.el+Math.sin(t*.19)*.008*idle),D=r.dist*r.zoom*this.back;
  const c=this.camera,ty=lerp(r.ty,r.ty*.8,smooth(.5,1.3,el));c.position.set(Math.sin(az)*Math.cos(el)*D,ty+Math.sin(el)*D,Math.cos(az)*Math.cos(el)*D);c.lookAt(0,ty,0);c.updateMatrixWorld();
  const y=r.yaw,F=this.wu.uF.value.set(-Math.sin(y),0,-Math.cos(y)),R=this.wu.uR.value.set(Math.cos(y),0,-Math.sin(y));
  // when the camera sits further than the wall allows (phones), push the wall back with it
  this.wu.uD.value=WALL*Math.max(1,this.back*.72);
  this.key.position.set(0,7.6,0).addScaledVector(F,-5.2).addScaledVector(R,-4.2);this.key.intensity=2.5;
  this.rim.position.set(0,5.2,0).addScaledVector(F,4.6).addScaledVector(R,6.4);this.rim.intensity=3.1*(this.palB.rim??1);
  this.cu.uL.value.copy(this.key.position).normalize();this.scene.environmentRotation.y=y;
  this.wu.uT.value=t;this.pulse=(this.pulse||0)*Math.exp(-dt*2.4);this.wu.uPulse.value=this.pulse+mid*.35;
  this.model.group.updateMatrixWorld(true);this.writeNodes(this.model,this.texB);
  if(this.old){this.old.group.updateMatrixWorld(true);this.writeNodes(this.old,this.texA);}else if(this.morph>=1)this.writeNodes(this.model,this.texA);
  const px=this.H/(2*Math.tan(c.fov*Math.PI/360));this.mu.uPx.value=px;this.cm.depthWrite=bare;
  this.fin.uniforms.fade.value=calm?1:smooth(0,1.3,t);
  // 1. the world seen from under the water
  const v=this.mirror,q=this.r;v.copy(c,false);v.position.set(c.position.x,-c.position.y,c.position.z);v.up.set(0,-1,0);
  const L=new T.Vector3(0,ty,0);v.lookAt(L.x,-L.y,L.z);v.updateMatrixWorld();v.projectionMatrix.copy(c.projectionMatrix);v.projectionMatrix.elements[8]*=-1;v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
  this.fu.uTM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
  this.floor.visible=false;this.cu.uPx.value=px*.75;this.cg.setDrawRange(0,this.count*this.detail>>1);q.shadowMap.needsUpdate=true;
  q.setRenderTarget(this.refl);q.render(this.scene,v);
  // 2. the scene
  this.floor.visible=true;this.cu.uPx.value=px*(this.phone?1.35:1);this.cg.setDrawRange(0,this.count*this.detail|0);q.setRenderTarget(this.rt);q.render(this.scene,c);
  // 3. glow and film
  let src=this.rt;this.mips.forEach((m,i)=>{this.down.uniforms.t.value=src.texture;this.down.uniforms.px.value.set(1/src.width,1/src.height);this.down.uniforms.first.value=i?0:1;this.pass(this.down,m);src=m;});
  q.autoClear=false;for(let i=4;i>0;i--){this.up.uniforms.t.value=this.mips[i].texture;this.up.uniforms.px.value.set(1/this.mips[i].width,1/this.mips[i].height);this.up.uniforms.k.value=.85;this.pass(this.up,this.mips[i-1]);}q.autoClear=true;
  this.fin.uniforms.t.value=this.rt.texture;this.fin.uniforms.b.value=this.mips[0].texture;this.pass(this.fin,null);
 }
}
