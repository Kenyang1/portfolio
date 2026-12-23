// Wires the machines, the stage and the controls together.
import {lab,sample} from './robot-playground-data.mjs';

const $=id=>document.getElementById(id),root=document.documentElement;
const order=['delta','abb','coin','scrabble','car','alien','water'];
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const git='https://github.com/Kenyang1/';
const text={
 delta:{name:'Linear Delta',tab:'Linear Delta',line:'Three sliders work out one circle.',about:'I programmed three Arduino-driven carriages to move together. For every point, the sketch solves how high each one has to sit so the pen stays level and the circle comes out round.',method:'The circle and carriage heights come from my Arduino sketch: a 50 mm radius in 100 segments, with 216 mm rods. The frame and the pen are illustrative, and the timing is for viewing.'},
 abb:{name:'ABB Palletizing',tab:'Palletizing',line:'Find a box, turn it, stack it.',about:'My RAPID program finds a box with a camera, picks it up with suction, turns it in the air and stacks four boxes into two columns and two layers.',method:'The sequence and stacking spots come from my RAPID exercise. The box positions are sample detections, the space between the two areas is shortened, and the joint motion is illustrative.'},
 coin:{name:'ABB Coin Sorting',tab:'Coin sorting',line:'Name the coin, pick the cup.',about:'A camera tells a quarter from a dime, a nickel and a penny. The arm lifts each one and drops it in the matching cup.',method:'The four cup positions come from my RAPID code. The coin positions are samples, the coins are drawn at twice their size so you can see them, and the joint motion is illustrative.'},
 scrabble:{name:'ABB Letter Tiles',tab:'Letter tiles',line:'Spelling SNHU, SETA and AERO.',about:'The camera reads each letter and its angle. The arm straightens the tile on the way over and spells SNHU, SETA and AERO on the board.',method:'The board anchors and the word layout come from my RAPID code. Where the tiles start, the space between the areas and the joint motion are illustrative.'},
 car:{name:'Arduino Robot Car',tab:'Robot car',line:'Drives until something is in the way.',about:'An Arduino Mega sketch that takes Bluetooth commands, reads a Pixy2 camera, a range sensor and wheel encoders, and shows what it is doing on a small OLED screen.',method:'Modeled from photos of my car. The readings are samples that show the controller’s logic, not recordings from the car. In Take control, the steering is a simple stand-in.'},
 alien:{name:'Alien Communicator',tab:'Alien communicator',line:'Says hello without words.',about:'My EG-110 project. A sensor checks how close you are and lights red, yellow or green. Three buttons put a face or an arrow on the LED matrix, and a servo waves the hand.',method:'The distances, LED patterns and hand range come from my sketch. The visitor and the button presses are samples, the wave is sped up, and the wiring is illustrative.',link:['Read the sketch on GitHub',git+'Arduino-Alien-Communication-Device/blob/main/AlienCommunicator.ino']},
 water:{name:'Water Tracker',tab:'Water tracker',line:'Measures water with sound.',about:'An engineering class project nicknamed HydroHomie. A sensor on the rim times an echo off the water, and the sketch turns that distance into liters on a 16×2 screen.',method:'The 24.3 cm tank height, 12 cm radius, volume formula and one-second updates come from my sketch. The water levels are samples, and the tank, jug and wiring are illustrative.',link:['Read the sketch on GitHub',git+'WaterMeasurementSystem/blob/main/HydroSystem/HydroSystem.ino']}
};
let stage=null,kits=null,pal=null,active=null,kit=null,cursor=0,playing=false,speed=1,hands=false,last=0,shown={},dirty=3;
const made={},len=n=>lab[n].frames.at(-1).t;
const put=(id,s)=>{if(shown[id]!==s){shown[id]=s;$(id).textContent=s;}};
const title=s=>String(s).replace(/[_-]/g,' ').toLowerCase().replace(/^./,c=>c.toUpperCase());

// ── what the page says
function readout(rows){
 const key=rows.join('|');if(shown.rows===key)return;shown.rows=key;const box=$('read');
 if(box.children.length!==rows.length)box.replaceChildren(...rows.map(()=>{const d=document.createElement('div');d.append(document.createElement('dt'),document.createElement('dd'));return d;}));
 rows.forEach(([a,b],i)=>{const [t,d]=box.children[i].children;if(t.textContent!==a)t.textContent=a;if(d.textContent!==b)d.textContent=b;});
}
/** Works without 3D too: every step of the replay is still readable. */
function plainRead(n,q){
 if(n==='delta')return [['Tool X',q.platform[0].toFixed(1)+' mm'],['Tool Y',q.platform[1].toFixed(1)+' mm']];
 if(q.tcp)return [['Placed',q.placed+' of '+lab[n].spec.pickSites.length]];
 if(n==='car')return [['Range',q.range==null?'–':Math.round(q.range)+' cm']];
 if(n==='alien')return [['Distance',Math.round(q.distance)+' cm']];
 return [['Water level',q.level.toFixed(1)+' cm']];
}
function pose(){
 const q=sample(active,cursor);kit?.set(q);const v=cursor/len(active);
 $('scrub').value=Math.round(v*1000);$('scrub').style.setProperty('--v',v*100+'%');$('scrub').setAttribute('aria-valuetext',cursor.toFixed(1)+' of '+len(active).toFixed(1)+' seconds, '+title(q.phase));
 $('ring').style.strokeDashoffset=100-v*100;
 put('line',cursor===0&&!playing?text[active].line:kit?kit.note(q):q.detail||title(q.phase)+'.');readout(kit?kit.read(q):plainRead(active,q));dirty=3;
}
function play(on){playing=on;$('play').classList.toggle('on',on);$('play').setAttribute('aria-label',on?'Pause':'Play');if(on&&cursor>=len(active))cursor=0;pose();}

// ── choosing a machine
function choose(n,o={}){
 if(n===active)return;const first=!active;active=n;cursor=0;const t=text[n];
 for(const b of $('machines').children){const on=b.dataset.m===n;b.setAttribute('aria-current',String(on));if(on&&$('machines').scrollWidth>$('machines').clientWidth)$('machines').scrollTo({left:b.offsetLeft-$('machines').clientWidth/2+b.offsetWidth/2,behavior:first||calm.matches?'auto':'smooth'});}
 put('name',t.name);$('stage').setAttribute('aria-label','3D view of the '+t.name);if(!first)$('live').textContent=t.name;
 if(pal){const [c,e,w]=pal[n];root.style.setProperty('--core',c);root.style.setProperty('--edge',e);root.style.setProperty('--wall',w);document.querySelector('meta[name=theme-color]').content=w;}
 if(stage){try{kit=made[n]||(made[n]=kits[n]());stage.setMachine(kit,calm.matches);}catch(e){console.error(e);}}
 if(!first&&!o.silent)try{history.replaceState(null,'','#'+n);}catch{}
 still(n);clearTimeout(choose.t);setHands(hands&&!!kit,true);
 // let the dust settle, then run it
 if(!hands){play(false);if(!calm.matches&&(!stage||ready))choose.t=setTimeout(()=>{if(!hands&&!playing&&cursor===0)play(true);},stage?2700:600);}
}
function setHands(on,force){
 if(on===hands&&!force)return;hands=on;$('watch').setAttribute('aria-pressed',String(!on));$('drive').setAttribute('aria-pressed',String(on));$('replay').hidden=on;$('hands').hidden=!on;$('stage').classList.toggle('touch',on);
 if(!on){if(!force)play(true);return;}
 playing=false;clearTimeout(choose.t);const h=kit.hands;h.start();if(!['alien','water'].includes(active))stage.rig.el1=Math.max(stage.rig.el1,active==='car'?.42:.5);put('hint',h.hint);
 const bar=$('handbar');bar.replaceChildren(...h.buttons.map(([s,f])=>{const b=document.createElement('button');b.textContent=s;b.onclick=()=>{f();click();};return b;}));
 slider=null;if(h.slider){const l=document.createElement('label'),i=document.createElement('input'),s=document.createElement('span');s.textContent=h.slider.label;Object.assign(i,{type:'range',id:'hand-range',min:h.slider.min,max:h.slider.max,step:h.slider.step||1});i.value=h.slider.get();i.oninput=()=>h.slider.set(+i.value);l.append(s,i);bar.prepend(l);slider=i;}
}
let slider=null;

// ── sound, off until asked for: a low room tone and servos that follow the motion
let audio=null;
function sound(on){
 if(on&&!audio){const A=new (window.AudioContext||window.webkitAudioContext)(),out=A.createGain();out.gain.value=0;out.connect(A.destination);
  const lp=A.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;lp.connect(out);for(const [f,g] of [[55,.10],[82.6,.06],[110.4,.035]]){const o=A.createOscillator(),v=A.createGain();o.type='triangle';o.frequency.value=f;v.gain.value=g;o.connect(v).connect(lp);o.start();}
  const mo=A.createOscillator(),mf=A.createBiquadFilter(),mg=A.createGain();mo.type='sawtooth';mf.type='bandpass';mf.Q.value=5;mg.gain.value=0;mo.connect(mf).connect(mg).connect(out);mo.start();
  const n=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const ns=A.createBufferSource(),nf=A.createBiquadFilter(),ng=A.createGain();ns.buffer=n;ns.loop=true;nf.type='bandpass';nf.frequency.value=900;nf.Q.value=.7;ng.gain.value=0;ns.connect(nf).connect(ng).connect(out);ns.start();audio={A,out,mo,mf,mg,ng,nf};}
 if(audio){if(on)audio.A.resume().catch(()=>{});audio.out.gain.setTargetAtTime(on?.55:0,audio.A.currentTime,.25);audio.on=on;}
}
function click(f=1200){if(!audio?.on)return;const {A,out}=audio,o=A.createOscillator(),g=A.createGain(),t=A.currentTime;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.4,t+.07);g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.0001,t+.1);o.connect(g).connect(out);o.start(t);o.stop(t+.12);}
let was=null,grip=null;
function hum(dt){
 if(!audio?.on)return;let v=0,w=0;if(hands){v=kit.hands.speed||0;w=kit.hands.water||0;}
 else if(playing){const a=sample(active,cursor),k=active==='delta'?a.platform:a.tcp||[a.z??(a.phase==='HAPPY'?cursor*60:0),0,0];if(was&&was.n===active)v=Math.min(1,Math.hypot(k[0]-was.k[0],k[1]-was.k[1],k[2]-was.k[2])/dt/(active==='car'?.8:active==='delta'?60:700));was={n:active,k};w=a.phase==='FILLING'?1:0;if(a.grip!==grip&&a.tcp){grip=a.grip;click(grip?700:1500);}}
 const t=audio.A.currentTime,m=stage&&stage.morph<1?Math.sin(Math.PI*stage.morph):0;audio.mo.frequency.setTargetAtTime(90+v*150,t,.05);audio.mf.frequency.setTargetAtTime(420+v*900,t,.05);audio.mg.gain.setTargetAtTime(v*.10,t,.05);audio.nf.frequency.setTargetAtTime(w?1100:300+m*1500,t,.1);audio.ng.gain.setTargetAtTime(w*.10+m*.16,t,.08);
}

// ── pointer: drag turns the table, two fingers zoom, taps make waves; in Take control the machine gets first say
function pointers(cv){
 const live=new Map();let mode=null,moved=0,pinch=0,start=0;
 const at=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);live.set(e.pointerId,at(e));cv.focus({preventScroll:true});
  if(live.size===2){if(mode==='hand')kit.hands.up();mode='pinch';const [a,b]=[...live.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);return;}
  moved=0;start=performance.now();mode='orbit';stage.held=true;stage.rig.vAz=stage.rig.vEl=0;
  if(hands&&stage.morph>=1){const g=kit.hands.down(stage.ray(...at(e)));if(g){mode=g==='tap'?'tapped':'hand';if(g==='tap')click();}}
  cv.classList.toggle('grab',mode==='orbit');dirty=3;});
 cv.addEventListener('pointermove',e=>{const p=live.get(e.pointerId);if(!p)return;const q=at(e),dx=q[0]-p[0],dy=q[1]-p[1];live.set(e.pointerId,q);moved+=Math.abs(dx)+Math.abs(dy);dirty=3;const r=stage.rig;
  if(mode==='pinch'&&live.size===2){const [a,b]=[...live.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);r.zoom1*=pinch/Math.max(1,d);pinch=d;}
  else if(mode==='hand')kit.hands.move(stage.ray(...q));
  else if(mode==='orbit'){const k=5.2/Math.min(stage.w,1100);r.az1-=dx*k;r.el1+=dy*k*.75;const dt=Math.max(.008,(e.timeStamp-(cv._t||0))/1000);cv._t=e.timeStamp;r.vAz=-dx*k/dt*.5;r.vEl=dy*k*.75/dt*.35;}});
 const end=e=>{if(!live.delete(e.pointerId))return;if(live.size)return;stage.held=false;cv.classList.remove('grab');if(performance.now()-(cv._t?performance.now()-(e.timeStamp-cv._t):0)<0||e.timeStamp-(cv._t||0)>90)stage.rig.vAz=stage.rig.vEl=0;
  if(mode==='hand')kit.hands.up();else if(mode==='orbit'&&moved<9&&performance.now()-start<450&&e.type==='pointerup')tap(at(e));mode=null;dirty=3;};
 for(const t of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(t,end);
 cv.addEventListener('wheel',e=>{e.preventDefault();stage.rig.zoom1*=Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0016);dirty=3;},{passive:false});
}
function tap(p){
 const ray=stage.ray(...p),d=ray.direction,o=ray.origin;click(520);
 const t=(.2-o.y)/d.y,x=o.x+d.x*t,z=o.z+d.z*t;
 if(t>0&&Math.hypot(x,z)>2.9){const u=-o.y/d.y;stage.ripple(o.x+d.x*u,o.z+d.z*u,1);return;}
 // through the machine: a pressure wave, and rings leaving the turntable
 const s=-(o.x*d.x+o.z*d.z)/(d.x*d.x+d.z*d.z);stage.shock({x:o.x+d.x*s,y:Math.max(.4,Math.min(3.8,o.y+d.y*s)),z:o.z+d.z*s});stage.ripple(0,0,1.4);
}

// ── keyboard
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||$('sheet').open)return;const on=e.target,typing=on.matches?.('input'),btn=on.matches?.('button,a');
 if(/^[1-7]$/.test(e.key)){choose(order[e.key-1]);return;}
 if(typing)return;if(e.key===' '&&!btn){e.preventDefault();if(!hands){clearTimeout(choose.t);play(!playing);}return;}
 if(!stage)return;const r=stage.rig,k={ArrowLeft:()=>r.az1-=.22,ArrowRight:()=>r.az1+=.22,ArrowUp:()=>r.el1+=.12,ArrowDown:()=>r.el1-=.12,'+':()=>r.zoom1*=.88,'=':()=>r.zoom1*=.88,'-':()=>r.zoom1/=.88}[e.key];
 if(k&&!btn){e.preventDefault();k();dirty=3;}
});

// ── the loop. It lowers resolution by itself if the device can't keep up.
let slow=0,fast=0,frames=0,capped=false,ready=false;
function loop(now){
 requestAnimationFrame(loop);const raw=(now-last)/1000;last=now;if(!(raw>0))return;const dt=Math.min(.05,raw);
 if(playing&&!hands){cursor=Math.min(len(active),cursor+Math.min(.1,raw)*speed);if(cursor>=len(active)){play(false);if(!calm.matches){clearTimeout(choose.t);choose.t=setTimeout(()=>{if(!playing&&!hands){cursor=0;play(true);}},2600);}}else pose();}
 if(!stage||!ready)return;
 if(hands&&kit){const s=kit.hands.tick(dt,stage.time);put('line',s.phase+'. '+s.note);readout(s.read);if(slider&&document.activeElement!==slider)slider.value=kit.hands.slider.get();if(slider)slider.style.setProperty('--v',(slider.value-slider.min)/(slider.max-slider.min)*100+'%');}
 hum(dt);
 if(calm.matches&&!playing&&!hands&&dirty<=0)return;dirty--;
 stage.render(dt);
 if(++frames===3){$('stage').classList.add('on');}
 // very slow frames count for more; a quick machine earns full resolution and all the dust
 if(frames>12&&raw<2){if(raw>.030)slow+=Math.min(12,raw/.030);else slow=Math.max(0,slow-1.5);fast=raw<.0185?fast+1:Math.max(0,fast-6);
  if(slow>26){slow=fast=0;capped=true;if(stage.scale>.45){stage.scale*=.82;size();}else if(stage.detail>.25)stage.detail*=.7;}
  else if(fast>110&&!capped){fast=0;if(stage.scale<1){stage.scale=Math.min(1,stage.scale+.2);size();}stage.detail=Math.min(1,stage.detail+.2);if(stage.scale>=1&&stage.detail>=1)capped=true;}}
}
function size(){if(!stage)return;const w=innerWidth,h=innerHeight,narrow=w<900||h<=520;if(!w||!h)return;
 // keep the machine clear of the text: right of it on wide screens, above it on phones
 stage.resize(w,h,narrow?{x:h<=520&&w>600?.0:0,y:h<=520?-.03:-.085}:{x:.035,y:-.07});dirty=3;}

// ── start
const tabs=order.map(n=>{const b=document.createElement('button');b.dataset.m=n;b.textContent=text[n].tab;b.onclick=()=>choose(n);return b;});$('machines').append(...tabs);
$('play').onclick=()=>{clearTimeout(choose.t);play(!playing);click();};
$('restart').onclick=()=>{clearTimeout(choose.t);cursor=0;play(true);};
$('scrub').oninput=e=>{clearTimeout(choose.t);cursor=e.target.value/1000*len(active);play(false);};
$('speed').onclick=()=>{speed=speed===1?2:speed===2?.5:1;$('speed').textContent=speed===.5?'0.5x':speed+'x';$('speed').setAttribute('aria-label','Speed, '+(speed===.5?'half':speed+' times'));};
$('watch').onclick=()=>setHands(false);$('drive').onclick=()=>{if(kit)setHands(true);};
$('dust').onclick=()=>{if(!stage)return;stage.dust1=stage.dust1?0:1;$('dust').setAttribute('aria-pressed',String(!!stage.dust1));click(900);dirty=60;};
$('sound').onclick=()=>{const on=$('sound').getAttribute('aria-pressed')!=='true';$('sound').setAttribute('aria-pressed',String(on));sound(on);};
$('about').onclick=()=>{const t=text[active];$('sheet-title').textContent=t.name;$('sheet-summary').textContent=t.about;$('sheet-method').textContent=t.method;$('sheet-link').replaceChildren();if(t.link){const a=document.createElement('a');a.textContent=t.link[0];a.href=t.link[1];a.target='_blank';a.rel='noopener noreferrer';$('sheet-link').append(a);}$('sheet').showModal();};
$('sheet').addEventListener('click',e=>{if(e.target===$('sheet')&&e.clientX<$('sheet').getBoundingClientRect().left)$('sheet').close();});
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{stage?.view(b.dataset.view);dirty=90;$('sheet').close();};
document.addEventListener('visibilitychange',()=>{if(audio?.on)document.hidden?audio.A.suspend():audio.A.resume();});

const params=new URLSearchParams(location.search),want=[location.hash.slice(1),params.get('lab')].find(n=>order.includes(n))||'delta';
addEventListener('hashchange',()=>{const n=location.hash.slice(1);if(order.includes(n))choose(n,{silent:true});});
const phone=matchMedia('(pointer: coarse)').matches&&Math.min(screen.width,screen.height)<900;
const low=(()=>{try{return sessionStorage.getItem('rp-low')==='1';}catch{return false;}})();
/** No 3D here: show a picture of each machine, keep the readable replay, and say what to do about it. */
function flat(why){
 console.warn('Robot Playground: 3D unavailable.',why);root.classList.add('flat');stage=null;kit=null;$('drive').parentElement.hidden=true;$('dust').hidden=$('sound').hidden=true;
 const m=String(why?.message||why),off=/webgl|context/i.test(m);$('no3d').hidden=false;$('no3d-why').textContent=off?'Your browser has 3D graphics turned off, so this is a picture. In Chrome or Edge, open Settings, then System, turn on graphics acceleration and restart the browser.':'The 3D view could not start on this computer, so this is a picture.';$('no3d-code').textContent='Detail: '+m.slice(0,140);still(active);
}
function still(n){if(n&&root.classList.contains('flat'))$('poster').style.backgroundImage='url(assets/robot-playground-still-'+n+'.webp)';}
try{
 if(params.get('flat')==='1')throw new Error('3D switched off by the address');
 const [{Stage},m]=await Promise.all([import('./robot-playground-stage.mjs'),import('./robot-playground-machines.mjs'),document.fonts?.load('800 40px "Playground Sans"').catch(()=>{})]);
 pal=m.palettes;kits=m.build;stage=new Stage($('stage'),{phone,calm:calm.matches,low});size();pointers($('stage'));
 stage.r.debug.onShaderError=(gl,program,v,f)=>{const e=(gl.getProgramInfoLog(program)||gl.getShaderInfoLog(f)||gl.getShaderInfoLog(v)||'').trim();console.error(e);setTimeout(()=>{if(stage){flat(new Error('shader: '+e));const a=active;active=null;choose(a);}});};
 $('stage').addEventListener('webglcontextlost',e=>{e.preventDefault();
  // the graphics driver gave up: come back once in a lighter mode, then settle for pictures
  if(!low){try{sessionStorage.setItem('rp-low','1');location.reload();return;}catch{}}
  flat(new Error('context lost'));const a=active;active=null;choose(a);});
}catch(e){flat(e);}
choose(want);addEventListener('resize',size);
if(stage){await stage.warm().catch(()=>{});ready=true;last=performance.now();dirty=3;if(!calm.matches&&!hands&&!playing&&cursor===0)choose.t=setTimeout(()=>{if(!hands&&!playing&&cursor===0)play(true);},2700);}
// build the rest while nobody is waiting, so switching is instant
if(stage){const rest=order.filter(n=>n!==want);const next=()=>{const n=rest.shift();if(!n)return;if(!made[n])try{made[n]=kits[n]();stage?.grains(made[n]);stage?.warm(made[n]).catch(()=>{});}catch(e){console.error(e);}setTimeout(next,500);};setTimeout(next,3600);}
requestAnimationFrame(loop);
