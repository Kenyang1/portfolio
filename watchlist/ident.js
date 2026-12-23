'use strict';
/* A single camera and timeline, from the folded mark to its individual light fibers. */
window.WatchlistIdent = (() => {
 const duration=2850, clamp=x=>Math.min(1,Math.max(0,x)), unit=(t,a,b)=>clamp((t-a)/(b-a));
 const smooth=(t,a,b)=>{const p=unit(t,a,b);return p*p*(3-2*p)};
 const mix=(a,b,p)=>a+(b-a)*p;
 const random=n=>{const x=Math.sin(n*12.9898+19.176)*43758.5453;return x-Math.floor(x)};
 const colors=[[237,17,40],[250,27,57],[250,69,36],[253,119,50],[226,26,111],[164,51,181],[99,53,201],[46,94,217],[31,143,231]];
 const strands=Array.from({length:139},(_,i)=>({x:-50+33*i/138,w:.11+random(i*3+8)*.40,lag:random(i*3+9)*.085,glow:random(i*3+10),color:colors[Math.floor(random(i*3+11)*colors.length)]}));
 function path(c,coordinates){
  c.beginPath();coordinates.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 }
 function shape(c,coordinates,stops,grad,a,x,y,w,h){
  if(a<=0)return;
  c.save();path(c,coordinates);c.clip();c.globalAlpha=a;c.fillStyle=gradient(c,grad,stops);c.fillRect(x,y,w,h);c.restore();
 }
 function gradient(c,coordinates,stops){
  const g=c.createLinearGradient(...coordinates);for(const [p,color] of stops)g.addColorStop(p,color);return g;
 }
 function frame(canvas,elapsed){
  const c=canvas.getContext('2d',{alpha:false});if(!c)return;
  const w=canvas.width,h=canvas.height,t=clamp(elapsed/duration);
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle='#000';c.fillRect(0,0,w,h);
  if(t===0||t===1)return;
  const phase=smooth(t,.52,.94);
  const dolly=Math.exp(4.65*phase);
  const normal=Math.min(h*.31,w*.43)/155;
  const s=normal*dolly, shift=smooth(t,.47,.77);
  const cx=w/2+s*mix(1,33,shift),cy=h/2;
  const colorMix=smooth(t,.64,.96);
  const peel=smooth(t,.51,.825), fade=1-smooth(t,.86,1);
  const stem=smooth(t,.015,.26);const opening=smooth(t,.13,.335),lower=smooth(t,.19,.36);
  c.setTransform(s,0,0,s,cx,cy);
  const bodyFade=1-smooth(t,.56,.75);
  const top=[[-48,-74],[-17,-79],[-17,73],[-50,80]];
  shape(c,[[-32,-7],[43,68],[11,76],[-47,22]],
    [[0,'#5f0009'],[.22,'#9f0010'],[.53,'#d70b20'],[1,'#f72e37']],
    [-25,0,35,68],bodyFade*lower,-48,-14,Math.max(1,93*lower),100);
  shape(c,[[-44,0],[16,-77],[49,-72],[-18,28]],
    [[0,'#890009'],[.36,'#d7081f'],[.7,'#ed1b2d'],[1,'#fc383c']],
    [-38,9,47,-60],bodyFade*opening,-46,-80,Math.max(1,96*opening),111);
  const end=-75+157*stem;
  shape(c,top,[[0,'#70000a'],[.13,'#a60312'],[.45,'#f5212c'],[.82,'#df081b'],[1,'#920010']],
    [-50,0,-17,0],bodyFade,-51,-80,36,Math.max(0,end+80));
  shape(c,top,[[0,'#fff1e8'],[.2,'#ff9c84'],[.65,'#fc3340'],[1,'#cc0015']],
    [-50,0,-17,0],bodyFade*.42,-49.1,-78,.68,Math.max(0,end+78));
  if(t>.33){
   const minX=-cx/s-2,maxX=(w-cx)/s+2;
   for(const f of strands){
    const p=smooth(t,.47+f.lag,.87+f.lag);
    const x=f.x+(f.x+33)*p*.44;
    const shear=(f.x+33)*p*.18;
    if(x+Math.abs(shear)<minX||x-Math.abs(shear)>maxX)continue;
    const y0=mix(-75+(f.x+50)*-.125,-275-f.glow*170,peel);
    const y1=mix(79-(f.x+50)*.16,270+f.glow*170,peel);
    const a=fade*(.11+f.glow*.76)*smooth(t,.33+f.lag,.79);
    const tint=unit(colorMix+f.lag*.4,0,1);
    const r=Math.round(mix(232,f.color[0],tint)),g=Math.round(mix(20,f.color[1],tint)),b=Math.round(mix(37,f.color[2],tint));
    const beamWidth=f.w*(1+p*2.3), effectiveWidth=Math.max(beamWidth,.63/s);
    c.globalAlpha=a;
    c.fillStyle='rgb('+r+','+g+','+b+')';
    path(c,[[x+shear,y0],[x+effectiveWidth+shear,y0],[x+effectiveWidth-shear,y1],[x-shear,y1]]);c.fill();
   }
  }
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
  const rim=c.createRadialGradient(w*.5,h*.5,Math.min(w,h)*.11,w*.5,h*.5,Math.hypot(w,h)*.54);
  rim.addColorStop(0,'rgba(0,0,0,0)');rim.addColorStop(1,'rgba(0,0,0,.59)');
  c.fillStyle=rim;c.fillRect(0,0,w,h);
 }
 function start(canvas,done){
  let raf=0,anchor=null,cancelled=false;
  function tick(now){
   if(cancelled)return;
   anchor??=now;
   const rect=canvas.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,1.75,1500/Math.max(rect.width,rect.height,1));
   const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   const time=now-anchor;
   frame(canvas,time);
   if(time<duration){raf=requestAnimationFrame(tick)}else done();
  }
  raf=requestAnimationFrame(tick);
  return ()=>{cancelled=true;cancelAnimationFrame(raf)};
 }
 return {start,frame,duration};
})();
