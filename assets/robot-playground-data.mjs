// Lab data for the Robot Playground: every replay's keyframes plus the rules from the original sketches.
// Nothing here talks to hardware. Delta and ABB data live in the two motion modules, unchanged.
import {deltaSpec,deltaFrames,abbSpec,abbFrames} from './robot-playground-motion.mjs';
import {coinSpec,coinFrames,scrabbleSpec,scrabbleFrames} from './robot-playground-abb-extra.mjs';

const carFrames = [
 [0,-1.85,'WAIT g',null,'Waiting for a Bluetooth start command.'],
 [1.35,-1.85,'DRIVE',60,'A sample Bluetooth start command puts the sketch into DRIVE.'],
 [4.5,.55,'SCAN',24,'The sample range crosses the sketch’s obstacle threshold. The motors stop and the sensors sweep.'],
 [7,.55,'SCAN',24,'Waiting for an accepted barcode or the scan timeout.'],
 [10,.55,'STOP',24,'With no accepted barcode, the sketch eventually halts. The timeout is shortened in this replay.']
].map(([t,z,phase,range,detail])=>({t,z,phase,range,detail}));
const alienFrames = [
 [0,250,null,'IDLE','No one is close. The sensor reads over 200 cm, so the green LED is on.'],
 [1.2,250,null,'APPROACH','A visitor walks toward the device. The sensor pings every 300 ms.'],
 [2.6,150,null,'NEAR','Between 100 and 200 cm the sketch switches to the yellow LED.'],
 [3.6,150,null,'APPROACH','The visitor keeps coming closer.'],
 [4.6,70,null,'CLOSE','Inside 100 cm the red LED turns on.'],
 [5.6,70,'smile','HAPPY','Button 1 puts a smiley face on the 8×8 matrix and waves the hand between 100° and 140°.'],
 [8.6,70,'sad','SAD','Button 2 swaps the matrix to the sad face.'],
 [10.4,70,'arrow','ARROW','Button 3 shows the arrow.'],
 [12.2,70,'arrow','LEAVE','The visitor walks away. The last pattern stays on the matrix.'],
 [14.4,240,'arrow','IDLE','Past 200 cm the green LED is back on.'],
 [15.6,240,'arrow','IDLE','Past 200 cm the green LED is back on.']
].map(([t,distance,face,phase,detail])=>({t,distance,face,phase,detail}));
export const alienFaces={smile:[0x3C,0x42,0xA5,0x81,0xA5,0x99,0x42,0x3C],sad:[0x3C,0x42,0xA5,0x81,0x99,0xA5,0x42,0x3C],arrow:[0x08,0x1C,0xFE,0xFF,0xFF,0xFE,0x1C,0x08]};
export const alienLed=d=>d<100?'RED':d<=200?'YELLOW':'GREEN';
export const alienWave=q=>q.phase==='HAPPY'?100+40*(.5-.5*Math.cos((q.t-5.6)*Math.PI*2/1.5)):100;

const waterFrames = [
 [0,0,'WELCOME','The sketch shows its welcome message for 2 seconds, then clears the LCD.'],
 [2,0,'EMPTY','The sensor faces down from the rim. An empty tank reads 24 cm, and rounding the distance down leaves 0.14 L on the screen.'],
 [4,0,'FILLING','Water pours in. The distance drops as the surface rises.'],
 [10,18,'FULL','Volume is 3.14 × 12² × water height ÷ 1000, so the 12 cm radius tank holds about 8.3 L here.'],
 [12,18,'HOLD','The level holds. The LCD and the Serial Monitor both update once a second.'],
 [14,18,'DRAINING','Water is poured out. The distance grows and the volume falls.'],
 [19,9,'DONE','About half the water is left.'],
 [21,9,'DONE','About half the water is left.']
].map(([t,level,phase,detail])=>({t,level,phase,detail}));
export const waterTank=24.3,waterRadius=12;
function waterLevelAt(t){
 const f=waterFrames;let i=0;while(i<f.length-2&&f[i+1].t<=t)i++;
 const a=f[i],b=f[i+1],p=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t||1)));return a.level+(b.level-a.level)*p;
}
// Same steps as measureDistance() and calculateVolume(): whole-cm distance, height clamped at 0, 3.14 for pi.
export function waterReading(t){
 const distance=Math.floor(waterTank-waterLevelAt(Math.floor(t))+1e-9);
 const height=Math.max(0,waterTank-distance);
 return {distance,volume:3.14*waterRadius*waterRadius*height/1000};
}
export const waterLcd=q=>q.phase==='WELCOME'?['HydroHomie Water','']:(r=>['Dist: '+r.distance+' cm','Vol: '+r.volume.toFixed(2)+' L'])(waterReading(q.t));

// Live version of the same math, for the hands-on tank.
export function readLevel(level){
 const distance=Math.floor(waterTank-level+1e-9),height=Math.max(0,waterTank-distance);
 return {distance,volume:3.14*waterRadius*waterRadius*height/1000};
}
export const lab={
 delta:{spec:deltaSpec,frames:deltaFrames},abb:{spec:abbSpec,frames:abbFrames},
 coin:{spec:coinSpec,frames:coinFrames},scrabble:{spec:scrabbleSpec,frames:scrabbleFrames},
 car:{frames:carFrames},alien:{frames:alienFrames},water:{frames:waterFrames}
};
const mix=(a,b,p)=>a+(b-a)*p, blend=(x,y,p)=>x.map((q,i)=>mix(q,y[i],p));
/** Interpolated state of one machine at playback second t. */
export function sample(name,t){
 const f=lab[name].frames;let lo=0,hi=f.length-1;
 while(hi-lo>1){const n=(hi+lo)>>1;if(f[n].t<=t)lo=n;else hi=n;}
 const a=f[lo],b=f[hi],p=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t||1))),step=p>=.999999?b:a;
 if(name==='alien')return {...step,t,distance:mix(a.distance,b.distance,p)};
 if(name==='water')return {...step,t,level:mix(a.level,b.level,p)};
 if(name==='car')return {...step,t,z:mix(a.z,b.z,p),range:step.phase==='DRIVE'?mix(a.range??60,b.range??60,p):step.range};
 if(name==='delta')return {...step,t,platform:blend(a.platform,b.platform,p),index:p>=.999999?hi:lo};
 return {...step,t,tcp:blend(a.tcp,b.tcp,p),yaw:mix(a.yaw||0,b.yaw||0,p),toolYaw:mix(a.toolYaw||0,b.toolYaw||0,p)};
}
