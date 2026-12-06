import * as THREE from 'three';
import { disposeObjectTree } from './resource-utils.js';
import { getRaceResult, formatRaceTime } from './race-results.js';
import { getFrameDeltaSeconds } from './frame-time.js';
import { advanceRivalProgress } from './rival-progress.js';
import { getFollowCameraPose } from './camera-follow.js';
import './style.css';

const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
tg?.setHeaderColor?.('#0756a5');
tg?.setBackgroundColor?.('#078fe9');

let soundEnabled=true;
let audioContext=null;
function playTone(frequency=440,duration=.09,wave='sine',volume=.045){
  if(!soundEnabled)return;
  try{
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtx)return;
    audioContext??=new AudioCtx();
    if(audioContext.state==='suspended') audioContext.resume();
    const oscillator=audioContext.createOscillator();
    const gain=audioContext.createGain();
    oscillator.type=wave;
    oscillator.frequency.setValueAtTime(frequency,audioContext.currentTime);
    gain.gain.setValueAtTime(volume,audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);
    oscillator.connect(gain); gain.connect(audioContext.destination);
    oscillator.start(); oscillator.stop(audioContext.currentTime+duration);
  }catch{}
}

const mount = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#25b9f4');
scene.fog = new THREE.Fog('#25b9f4', 22, 68);

const camera = new THREE.PerspectiveCamera(52, 1, .1, 100);
camera.position.set(0, 5.2, 10.5);
camera.lookAt(0, 1, -5);

const renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xc9f2ff, 0x34659b, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(-5, 11, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const material = (color, roughness=.68) => new THREE.MeshStandardMaterial({ color, roughness });
const mats = {
  floor: material('#168fe5'), lane: material('#f4fbff'), trim: material('#b8e9ff'),
  blue: material('#0878ff'), red: material('#ff3d58'), gold: material('#ffd43b'),
  purple: material('#8c42ed'), dark: material('#17365c'), white: material('#ffffff'),
  green: material('#38d66b'), orange: material('#ff8c28')
};

const floor = new THREE.Mesh(new THREE.BoxGeometry(8, .38, 90), mats.floor);
floor.position.set(0, -.34, -35);
floor.receiveShadow = true;
scene.add(floor);

for (let x of [-2.7, 0, 2.7]) {
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(.045, .025, 88), mats.trim);
  stripe.position.set(x, -.13, -35);
  scene.add(stripe);
}
for (let z=4; z>-78; z-=4) {
  const dash = new THREE.Mesh(new THREE.BoxGeometry(.11,.025,1.3), mats.lane);
  dash.position.set(0,-.13,z);
  scene.add(dash);
}
const sideRails = [-4.05,4.05].map(x => {
  const rail = new THREE.Mesh(new THREE.BoxGeometry(.25,.55,90), mats.purple);
  rail.position.set(x,-.05,-35); rail.castShadow=true; scene.add(rail); return rail;
});

function box(parent, size, color, pos) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), color);
  mesh.position.set(...pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function makeRunner(color, accentColor='#ffffff', style=0) {
  const root = new THREE.Group();
  const suit = material(color,.48);
  const suitLight = material(color,.34);
  const skin = material('#ffd1ad',.72);
  const hairMat = material('#24334d',.82);
  const dark = material('#17243c',.66);
  const shoe = material('#f7fbff',.32);
  const sole = material('#263b59',.55);
  const eyeWhite = material('#ffffff',.3);
  const accent = material(accentColor,.38);

  // Rounded sporty body with a bright front panel and collar.
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.34,.58,7,16), suit);
  torso.position.y=1.02; torso.castShadow=true; root.add(torso);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(.36,.34,.075), suitLight);
  chest.position.set(0,1.08,.285); chest.castShadow=true; root.add(chest);
  const zipper = new THREE.Mesh(new THREE.BoxGeometry(.025,.43,.025), eyeWhite);
  zipper.position.set(0,1.08,.333); root.add(zipper);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.17,.045,8,18), suitLight);
  collar.position.set(0,1.39,0); collar.rotation.x=Math.PI/2; root.add(collar);
  const chestBadge=new THREE.Mesh(new THREE.CircleGeometry(.105,18),accent);
  chestBadge.position.set(style===1?-.19:.19,1.12,.333); root.add(chestBadge);
  const badgeDot=new THREE.Mesh(new THREE.CircleGeometry(.035,12),eyeWhite);
  badgeDot.position.set(style===1?-.19:.19,1.12,.338); root.add(badgeDot);
  if(style===1){
    const headband=new THREE.Mesh(new THREE.TorusGeometry(.292,.035,7,24),accent);
    headband.position.set(0,1.79,0); headband.rotation.x=Math.PI/2; root.add(headband);
  } else if(style===2){
    const cap=new THREE.Mesh(new THREE.SphereGeometry(.31,18,12,0,Math.PI*2,0,Math.PI*.42),accent);
    cap.position.set(0,1.84,-.015); root.add(cap);
    const brim=new THREE.Mesh(new THREE.BoxGeometry(.36,.045,.22),accent);
    brim.position.set(0,1.82,.22); root.add(brim);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.17,12), skin);
  neck.position.y=1.43; root.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.3,24,18), skin);
  head.scale.set(1,1.08,.94); head.position.y=1.7; head.castShadow=true; root.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.315,22,16,0,Math.PI*2,0,Math.PI*.53), hairMat);
  hair.position.set(0,1.81,-.015); hair.castShadow=true; root.add(hair);
  const fringe = new THREE.Mesh(new THREE.SphereGeometry(.19,16,12), hairMat);
  fringe.scale.set(1,.48,.5); fringe.position.set(0,1.91,.235); root.add(fringe);

  for(const side of [-1,1]){
    const ear=new THREE.Mesh(new THREE.SphereGeometry(.065,12,10),skin);
    ear.position.set(side*.295,1.68,0); root.add(ear);
    const eyeSocket=new THREE.Mesh(new THREE.SphereGeometry(.067,12,10),eyeWhite);
    eyeSocket.scale.set(1,.82,.35); eyeSocket.position.set(side*.105,1.72,.265); root.add(eyeSocket);
    const pupil=new THREE.Mesh(new THREE.SphereGeometry(.032,10,8),dark);
    pupil.position.set(side*.105,1.715,.29); root.add(pupil);
    const brow=new THREE.Mesh(new THREE.BoxGeometry(.105,.025,.035),hairMat);
    brow.position.set(side*.105,1.805,.27); root.add(brow);
  }
  const smile=new THREE.Mesh(new THREE.TorusGeometry(.065,.012,6,14,Math.PI),dark);
  smile.position.set(0,1.61,.282); smile.rotation.z=Math.PI; root.add(smile);

  const arms=[], forearms=[], legs=[], shins=[];
  for (const side of [-1,1]) {
    const armPivot=new THREE.Group();
    armPivot.position.set(side*.39,1.29,0);
    root.add(armPivot);
    const upperArm=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.28,6,12),suit);
    upperArm.position.y=-.19; upperArm.castShadow=true; armPivot.add(upperArm);
    const wristBand=new THREE.Mesh(new THREE.TorusGeometry(.087,.025,6,14),accent);
    wristBand.position.y=-.285; wristBand.rotation.x=Math.PI/2; armPivot.add(wristBand);
    const elbow=new THREE.Mesh(new THREE.SphereGeometry(.095,12,10),suitLight);
    elbow.position.y=-.39; armPivot.add(elbow);
    const forearmPivot=new THREE.Group();
    forearmPivot.position.y=-.39;
    armPivot.add(forearmPivot);
    const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.22,5,10),suitLight);
    forearm.position.y=-.13; forearm.castShadow=true; forearmPivot.add(forearm);
    const hand=new THREE.Mesh(new THREE.SphereGeometry(.095,12,10),skin);
    hand.position.y=-.30; forearmPivot.add(hand);
    arms.push(armPivot);
    forearms.push(forearmPivot);

    const legPivot=new THREE.Group();
    legPivot.position.set(side*.19,.65,0);
    root.add(legPivot);
    const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.25,6,12),dark);
    thigh.position.y=-.17; thigh.castShadow=true; legPivot.add(thigh);
    const knee=new THREE.Mesh(new THREE.SphereGeometry(.115,12,10),dark);
    knee.position.y=-.34; legPivot.add(knee);
    const shinPivot=new THREE.Group();
    shinPivot.position.y=-.34;
    legPivot.add(shinPivot);
    const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.24,5,10),dark);
    shin.position.y=-.15; shin.castShadow=true; shinPivot.add(shin);
    const shoeBase=new THREE.Mesh(new THREE.BoxGeometry(.27,.12,.43),sole);
    shoeBase.position.set(0,-.32,.105); shoeBase.castShadow=true; shinPivot.add(shoeBase);
    const sneaker=new THREE.Mesh(new THREE.BoxGeometry(.26,.13,.4),shoe);
    sneaker.position.set(0,-.27,.12); sneaker.castShadow=true; shinPivot.add(sneaker);
    const shoeStripe=new THREE.Mesh(new THREE.BoxGeometry(.19,.025,.025),suit);
    shoeStripe.position.set(0,-.23,.325); shinPivot.add(shoeStripe);
    legs.push(legPivot);
    shins.push(shinPivot);
  }
  return {root,arms,forearms,legs,shins,limbs:[...arms,...legs],head,torso};
}
const playerRig=makeRunner('#0878ff');
const player=playerRig.root;
player.position.set(0,0,3.2);
scene.add(player);

function updateFollowCamera(dt=0,snap=false){
  const pose=getFollowCameraPose(player.position);
  if(snap){
    camera.position.set(pose.cameraX,pose.cameraY,pose.cameraZ);
  } else {
    camera.position.x=THREE.MathUtils.damp(camera.position.x,pose.cameraX,8,dt);
    camera.position.y=THREE.MathUtils.damp(camera.position.y,pose.cameraY,8,dt);
    camera.position.z=THREE.MathUtils.damp(camera.position.z,pose.cameraZ,8,dt);
  }
  camera.lookAt(pose.targetX,pose.targetY,pose.targetZ);
}

const laneX=[-2.65,0,2.65];
const rivals=[makeRunner('#ff3d58','#fff0a6',1),makeRunner('#ffd02f','#ff6b35',2)];
rivals[0].root.position.set(laneX[0],0,1.2);
rivals[1].root.position.set(laneX[2],0,1.2);
rivals.forEach(r=>scene.add(r.root));
const PLAYER_FINISH_PROGRESS=78.2;
const RIVAL_FINISH_PROGRESS=76.2;
const rivalBrains=rivals.map((rig,i)=>({
  progress:0,
  lane:i===0?0:2,
  speed:i===0?7.8:7.15,
  think:0,
  stun:0,
  hitCooldown:0,
  jump:0,
  duck:0,
  finished:false
}));
function obstacleIsDangerous(o){
  // Moving hazards can change phase before a runner reaches them.
  // Treat every obstacle as a route hazard so rivals plan ahead, not react late.
  return true;
}
function rivalLaneIsClear(candidate, rivalZ){
  return !obstacles.some(o=>
    o.lane===candidate &&
    Math.abs(o.group.position.z-rivalZ)<3.1 &&
    obstacleIsDangerous(o)
  );
}
function updateRivals(dt,time){
  rivalBrains.forEach((brain,i)=>{
    const rig=rivals[i];
    if(brain.finished) return;
    brain.hitCooldown=Math.max(0,brain.hitCooldown-dt);
    if(brain.stun>0){
      brain.stun=Math.max(0,brain.stun-dt);
    } else {
      brain.progress=advanceRivalProgress(brain.progress,dt,brain.speed,RIVAL_FINISH_PROGRESS).progress;
      const rivalZ=1.2-brain.progress;
      brain.think-=dt;
      if(brain.think<=0){
        // Select the nearest hazard in this rival's current lane.
        // Obstacles in other lanes must not hide a real threat directly ahead.
        const upcoming=obstacles
          .filter(o=>o.lane===brain.lane && o.group.position.z<rivalZ+.2 && o.group.position.z>rivalZ-4.1)
          .sort((a,b)=>Math.abs(a.group.position.z-rivalZ)-Math.abs(b.group.position.z-rivalZ))[0];
        if(upcoming && upcoming.lane===brain.lane && obstacleIsDangerous(upcoming)){
          const gap=rivalZ-upcoming.group.position.z;
          if((upcoming.type==='hurdle' || upcoming.type==='spinner' || upcoming.type==='duck') && gap<3.15){
            if((upcoming.type==='hurdle' || upcoming.type==='spinner') && brain.jump<=0 && brain.duck<=0) brain.jump=.72;
            else if(upcoming.type==='duck' && brain.duck<=0 && brain.jump<=0) brain.duck=.82;
          } else {
            const options=[0,1,2]
              .filter(candidate=>candidate!==brain.lane && rivalLaneIsClear(candidate,upcoming.group.position.z))
              .sort((a,b)=>Math.abs(a-brain.lane)-Math.abs(b-brain.lane));
            if(options.length) brain.lane=options[0];
            else brain.stun=.38;
          }
        }
        brain.think=.18+((i+1)*.07);
      }
    }
    brain.jump=Math.max(0,brain.jump-dt);
    brain.duck=Math.max(0,brain.duck-dt);
    const targetX=laneX[brain.lane];
    rig.root.position.x=THREE.MathUtils.damp(rig.root.position.x,targetX,7,dt);
    rig.root.position.z=1.2-brain.progress;
    const rivalJump=brain.jump>0?Math.sin((.72-brain.jump)/.72*Math.PI)*.82:0;
    rig.root.position.y=brain.stun>0?0:rivalJump+(brain.duck>0?-.2:Math.abs(Math.sin(time*.018+i))*0.055);
    rig.root.scale.y=brain.duck>0?.68:1;
    rig.root.rotation.z=brain.stun>0?(i===0?-.48:.48):THREE.MathUtils.damp(rig.root.rotation.z,0,8,dt);
    rig.arms.forEach((limb,j)=>{
      limb.rotation.x=brain.stun>0?-.3:brain.jump>0?-.95:brain.duck>0?1.05:Math.sin(time*.018+j*Math.PI+i)*.78;
    });
    rig.legs.forEach((limb,j)=>{
      limb.rotation.x=brain.stun>0?0:brain.jump>0?-.35:brain.duck>0?-.25:Math.sin(time*.018+j*Math.PI+Math.PI+i)*.88;
    });
    rig.head.rotation.x=brain.stun>0?-.18:Math.sin(time*.018+i)*.035;
    if(brain.progress>=RIVAL_FINISH_PROGRESS && !brain.finished){
      brain.finished=true;
      registerFinish('rival-'+i,time);
    }
  });
}

const obstacles=[];
function addObstacle(type,z,lane,phase=0) {
  const group=new THREE.Group();
  group.position.set(laneX[lane],0,z);
  if(type==='swing') {
    const pivot=new THREE.Group(); pivot.position.y=1.3; group.add(pivot);
    box(pivot,[2.8,.34,.42],mats.gold,[0,0,0]);
    for(const x of [-1.25,1.25]) {
      const cap=new THREE.Mesh(new THREE.SphereGeometry(.23,12,10),mats.red);
      cap.position.x=x; pivot.add(cap);
    }
    obstacles.push({group,pivot,type,lane,phase,halfX:1.55,halfZ:.55});
  } else if(type==='crusher') {
    const head=box(group,[2.25,.35,1.1],mats.red,[0,2.25,0]);
    box(group,[.28,1.8,.28],mats.dark,[0,1.2,0]);
    obstacles.push({group,head,type,lane,phase,halfX:1.25,halfZ:.7});
  } else if(type==='slider') {
    const wall=box(group,[1.55,1.35,.55],mats.green,[0,.82,0]);
    obstacles.push({group,wall,type,lane,phase,halfX:.9,halfZ:.55});
  } else if(type==='hurdle') {
    box(group,[2.15,.42,.48],mats.orange,[0,.38,0]);
    for(const x of [-.92,.92]) box(group,[.18,.85,.2],mats.dark,[x,.42,0]);
    obstacles.push({group,type,lane,phase,halfX:1.12,halfZ:.52});
  } else if(type==='duck') {
    box(group,[2.25,.28,.5],mats.purple,[0,1.38,0]);
    for(const x of [-1.02,1.02]) box(group,[.18,1.5,.2],mats.dark,[x,.75,0]);
    obstacles.push({group,type,lane,phase,halfX:1.18,halfZ:.55});
  } else if(type==='spinner') {
    const pivot=new THREE.Group(); pivot.position.y=.78; group.add(pivot);
    box(pivot,[2.65,.22,.34],mats.orange,[0,0,0]);
    for(const x of [-1.18,1.18]) {
      const cap=new THREE.Mesh(new THREE.SphereGeometry(.18,12,10),mats.gold);
      cap.position.x=x; pivot.add(cap);
    }
    obstacles.push({group,pivot,type,lane,phase,halfX:1.48,halfZ:.58});
  }
  const warningColor=type==='hurdle'?'#ffb347':type==='duck'?'#b58cff':type==='slider'?'#62f0b2':type==='spinner'?'#ff8b45':'#ffe36e';
  const warning=new THREE.Mesh(new THREE.TorusGeometry(.48,.035,6,24),new THREE.MeshStandardMaterial({color:warningColor,emissive:warningColor,emissiveIntensity:.35,transparent:true,opacity:.72}));
  warning.rotation.x=Math.PI/2; warning.position.set(0,.055,.48); warning.userData.baseColor=warningColor; group.add(warning);
  obstacles[obstacles.length-1].warning=warning;
  scene.add(group);
}
let levelSpeed=1;
const levelThemes=[
  {sky:'#25b9f4',floor:'#168fe5',trim:'#b8e9ff',rail:'#8c42ed',hazard:'#ff3d58',slider:'#38d66b',accent:'#ffd43b'},
  {sky:'#29265f',floor:'#3c3b9c',trim:'#a8b5ff',rail:'#ff4f9a',hazard:'#ff657a',slider:'#48e0c2',accent:'#ffe66d'},
  {sky:'#ffad75',floor:'#d85b82',trim:'#ffe1ad',rail:'#713a9e',hazard:'#85345f',slider:'#f8d44c',accent:'#fff0a6'},
  {sky:'#56c98a',floor:'#167d70',trim:'#b6f2bb',rail:'#254e78',hazard:'#f15b48',slider:'#ffd166',accent:'#f9f871'},
  {sky:'#7b54d8',floor:'#49349b',trim:'#f2d5ff',rail:'#e65fbc',hazard:'#ff6384',slider:'#4de1d2',accent:'#ffe66d'}
];
function applyLevelTheme(levelNumber){
  const theme=levelThemes[Math.floor((levelNumber-1)/5)%levelThemes.length];
  scene.background.set(theme.sky);
  scene.fog.color.set(theme.sky);
  mats.floor.color.set(theme.floor);
  mats.trim.color.set(theme.trim);
  mats.purple.color.set(theme.rail);
  mats.red.color.set(theme.hazard);
  mats.green.color.set(theme.slider);
  mats.gold.color.set(theme.accent);
  tg?.setHeaderColor?.(theme.floor);
  tg?.setBackgroundColor?.(theme.sky);
}
function randomForLevel(seed){
  let state=(seed*9301+49297)%233280;
  return ()=>{ state=(state*9301+49297)%233280; return state/233280; };
}
const trackDecorations=[];
function buildTrackDecorations(levelNumber){
  trackDecorations.forEach(group=>{
    scene.remove(group);
    group.traverse(node=>{if(node.geometry) node.geometry.dispose();});
  });
  trackDecorations.length=0;
  const flagMat=mats.gold;
  const poleMat=mats.white;
  const baseMat=mats.purple;
  for(let i=0;i<12;i++){
    const z=-8-i*6.1;
    for(const side of [-1,1]){
      const group=new THREE.Group();
      group.position.set(side*5.05,0,z);
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.075,.11,2.7,10),poleMat);
      pole.position.y=1.35; pole.castShadow=true; group.add(pole);
      const flag=new THREE.Mesh(new THREE.BoxGeometry(.78,.42,.08),flagMat);
      flag.position.set(-side*.38,2.32,0); flag.rotation.z=side*.08; flag.castShadow=true; group.add(flag);
      const base=new THREE.Mesh(new THREE.CylinderGeometry(.34,.42,.22,12),baseMat);
      base.position.y=.11; base.castShadow=true; group.add(base);
      group.userData.flag=flag;
      group.userData.phase=i*.7+side;
      scene.add(group); trackDecorations.push(group);
    }
  }
  for(let i=0;i<4;i++){
    const hoop=new THREE.Mesh(new THREE.TorusGeometry(4.05,.075,8,64),i%2?mats.white:flagMat);
    hoop.position.set(0,2.15,-13-i*18);
    hoop.userData.hoop=true;
    hoop.userData.phase=i*1.4;
    scene.add(hoop); trackDecorations.push(hoop);
  }
  for(let i=0;i<8;i++){
    for(const side of [-1,1]){
      const pylon=new THREE.Group();
      pylon.position.set(side*4.65,0,-10-i*9.2);
      const stem=new THREE.Mesh(new THREE.CylinderGeometry(.16,.27,1.35,8),baseMat);
      stem.position.y=.68; stem.castShadow=true; pylon.add(stem);
      const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.34),flagMat);
      crystal.position.y=1.52; crystal.castShadow=true; pylon.add(crystal);
      pylon.userData.crystal=crystal;
      pylon.userData.phase=i*.8+side;
      scene.add(pylon); trackDecorations.push(pylon);
    }
  }
}
function buildLevel(levelNumber){
  applyLevelTheme(levelNumber);
  buildTrackDecorations(levelNumber);
  const sharedObstacleMaterials=new Set(Object.values(mats));
  obstacles.forEach(o=>{
    disposeObjectTree(o.group,sharedObstacleMaterials);
    scene.remove(o.group);
  });
  obstacles.length=0;
  const tier=levelNumber<5?'EASY':levelNumber<10?'MEDIUM':'HARD';
  const count=Math.min(28,16+Math.floor(Math.max(0,levelNumber-1)*.42));
  const random=randomForLevel(levelNumber);
  const types=levelNumber<3?['swing','crusher']:levelNumber<6?['swing','crusher','slider','hurdle']:levelNumber<8?['swing','crusher','slider','hurdle','duck']:['swing','crusher','slider','hurdle','duck','spinner'];
  let safeLane=1, previousType='';
  const spacing=64/(count-1);
  for(let i=0;i<count;i++){
    // Plan a continuous safe route: the open lane can move by only one lane per row.
    const reachableLanes=[safeLane];
    if(safeLane>0) reachableLanes.push(safeLane-1);
    if(safeLane<2) reachableLanes.push(safeLane+1);
    safeLane=reachableLanes[Math.floor(random()*reachableLanes.length)];
    const blockedLanes=[0,1,2].filter(candidate=>candidate!==safeLane);
    const firstLane=blockedLanes[Math.floor(random()*blockedLanes.length)];
    let type=types[Math.floor(random()*types.length)];
    if(type===previousType && types.length>1) type=types[(types.indexOf(type)+1+Math.floor(random()*(types.length-1)))%types.length];
    const rowZ=-5-i*spacing;
    addObstacle(type,rowZ,firstLane,random()*Math.PI*2);
    // Harder levels may block the second lane, but never the planned safe lane.
    if(levelNumber>=4 && i>1 && random()<(levelNumber>=12 ? .32 : .22)){
      const comboLane=blockedLanes.find(candidate=>candidate!==firstLane);
      const comboTypes=types.filter(candidate=>candidate!==type);
      const comboType=comboTypes[Math.floor(random()*comboTypes.length)];
      addObstacle(comboType,rowZ,comboLane,random()*Math.PI*2);
    }
    previousType=type;
  }
  levelSpeed=1+Math.min(levelNumber-1,24)*.035;
  level.textContent='УРОВЕНЬ '+levelNumber+' · '+tier;
}


const finish = new THREE.Group();
const finishLights=[];
box(finish,[7,.22,.35],mats.white,[0,3.2,0]).position.y=3.2;
for (const x of [-3.35,3.35]) box(finish,[.24,6,.24],mats.gold,[x,2.9,0]);
for(let i=0;i<8;i++) box(finish,[.85,.85,.08],i%2?mats.dark:mats.white,[-2.975+(i%4)*1.7,3.65,0]);
for(let i=0;i<5;i++){
  const glow=new THREE.Mesh(new THREE.SphereGeometry(.12,12,10),new THREE.MeshStandardMaterial({color:'#fff4a8',emissive:'#ffcf45',emissiveIntensity:1.2}));
  glow.position.set(-2.5+i*1.25,4.35,.18); finish.add(glow); finishLights.push(glow);
}
finish.position.z=-75;
scene.add(finish);

for(let i=0;i<18;i++){
  const cloud=new THREE.Mesh(new THREE.SphereGeometry(.45+Math.random()*.55,12,10),mats.white);
  cloud.position.set((Math.random()-.5)*18,4+Math.random()*5,-Math.random()*85);
  scene.add(cloud);
}

let running=false, paused=false, progress=0, lane=1, isHolding=false, last=0, finished=false, falling=false, fallTime=0;
let swipeStartX=null, swipeStartY=null;
const finishOrder=[];
let raceStartedAt=0;
function registerFinish(runnerId,timestamp){
  if(finishOrder.some(entry=>entry.runnerId===runnerId)) return;
  finishOrder.push({runnerId,timeMs:Math.max(0,timestamp-raceStartedAt)});
}
let jumpTime=0, duckTime=0, cameraShake=0;
const menu=document.querySelector('#menu');
const result=document.querySelector('#result');
const status=document.querySelector('#status');
const distanceLabel=document.querySelector('#distance');
const level=document.querySelector('#level');
const coins=document.querySelector('#coins');
const bestLabel=document.querySelector('#best');
const winsLabel=document.querySelector('#wins');
function readSave(){
  try { return JSON.parse(localStorage.getItem('funRaceSave')||'{}'); }
  catch { return {}; }
}
function writeSave(data){
  try { localStorage.setItem('funRaceSave',JSON.stringify(data)); } catch {}
}
const save=readSave();
let best=Number(save.best)||0;
let wins=Number(save.wins)||0;
let currentLevel=Math.max(1,Math.floor(Number(save.currentLevel)||1));
let selectedLevel=currentLevel;
coins.textContent=String(Number(save.coins)||1250);
bestLabel.textContent=String(best);
winsLabel.textContent=String(wins);
level.textContent='УРОВЕНЬ '+currentLevel+' · '+(currentLevel<5?'EASY':currentLevel<10?'MEDIUM':'HARD');

function resize(){
  const w=mount.clientWidth, h=mount.clientHeight;
  camera.aspect=w/h; camera.updateProjectionMatrix(); renderer.setSize(w,h,false);
}
new ResizeObserver(resize).observe(mount); resize();

function start(){
  paused=false;
  document.querySelector('#pause-screen').classList.add('hidden');
  document.querySelector('#pause').classList.remove('hidden');
  document.querySelector('#pause').textContent='Ⅱ';
  selectedLevel=Math.max(1,Math.min(selectedLevel,currentLevel));
  progress=0; lane=1; isHolding=false; finished=false; falling=false; fallTime=0;
  finishOrder.length=0; raceStartedAt=performance.now();
  distanceLabel.textContent='0%';
  jumpTime=0; duckTime=0; cameraShake=0; player.scale.set(1,1,1);
  player.position.set(0,0,3.2); player.rotation.set(0,0,0);
  playerRig.arms.forEach(p=>p.rotation.set(0,0,0));
  playerRig.legs.forEach(p=>p.rotation.set(0,0,0));
  playerRig.shins.forEach(p=>p.rotation.set(0,0,0));
  playerRig.forearms.forEach(p=>p.rotation.set(0,0,0));
  playerRig.head.rotation.set(0,0,0);
  playerRig.torso.rotation.set(0,0,0);
  updateFollowCamera(0,true);
  buildLevel(selectedLevel);
  obstacles.forEach(o=>{
    o.group.visible=true; o.group.position.y=0;
    if(o.pivot) o.pivot.rotation.set(0,0,0);
    if(o.wall) o.wall.position.x=0;
    if(o.head) o.head.position.y=2.25;
  });
  rivalBrains.forEach((brain,i)=>{
    brain.progress=0;
    brain.lane=i===0?0:2;
    brain.think=.25+i*.12;
    brain.stun=0;
    brain.hitCooldown=0;
    brain.jump=0;
    brain.duck=0;
    brain.finished=false;
    rivals[i].root.scale.set(1,1,1);
    rivals[i].root.position.set(laneX[brain.lane],0,1.2);
    rivals[i].root.rotation.set(0,0,0);
  });
  running=true; paused=false; menu.classList.add('hidden'); result.classList.add('hidden'); document.querySelector('#level-select').classList.add('hidden');
  playTone(620,.12,'triangle',.035);
  status.textContent='ДЕРЖИ, ЧТОБЫ БЕЖАТЬ';
  document.querySelector('#again').textContent='ПОВТОРИТЬ';
  tg?.HapticFeedback?.impactOccurred?.('medium');
}
const levelSelect=document.querySelector('#level-select');
const levelGrid=document.querySelector('#level-grid');
function renderLevelGrid(){
  levelGrid.replaceChildren();
  document.querySelector('#unlocked-count').textContent=String(currentLevel);
  const maxVisible=Math.max(20,Math.min(60,Math.ceil(currentLevel/10)*10+10));
  for(let n=1;n<=maxVisible;n++){
    const unlocked=n<=currentLevel;
    const card=document.createElement('button');
    card.type='button';
    card.className='level-card '+(unlocked?'unlocked':'locked')+(n===selectedLevel?' current':'');
    card.disabled=!unlocked;
    const number=document.createElement('strong');
    number.textContent=String(n);
    const caption=document.createElement('span');
    caption.textContent=n===currentLevel?'ТЕКУЩИЙ':unlocked?'ОТКРЫТ':'ЗАКРЫТ';
    card.append(number,caption);
    if(!unlocked){const lock=document.createElement('span');lock.className='lock';lock.textContent='🔒';card.append(lock);}
    card.addEventListener('click',()=>{
      selectedLevel=n;
      level.textContent='УРОВЕНЬ '+selectedLevel;
      levelSelect.classList.add('hidden');
      menu.classList.remove('hidden');
      tg?.HapticFeedback?.selectionChanged?.();
    });
    levelGrid.append(card);
  }
}
document.querySelector('#open-levels').addEventListener('click',()=>{
  renderLevelGrid();
  menu.classList.add('hidden');
  levelSelect.classList.remove('hidden');
});
document.querySelector('#close-levels').addEventListener('click',()=>{
  levelSelect.classList.add('hidden');
  menu.classList.remove('hidden');
});
document.querySelector('#play').addEventListener('click',start);
document.querySelector('#again').addEventListener('click',start);
document.querySelector('#sound-toggle').addEventListener('click',()=>{
  soundEnabled=!soundEnabled;
  const button=document.querySelector('#sound-toggle');
  button.textContent=soundEnabled?'🔊':'🔇';
  button.setAttribute('aria-label',soundEnabled?'Выключить звук':'Включить звук');
  if(soundEnabled) playTone(520,.08,'sine',.035);
});
document.querySelector('#pause').addEventListener('click',()=>{
  if(!running || falling)return;
  paused=!paused;
  isHolding=false;
  pointerUp();
  document.querySelector('#pause-screen').classList.toggle('hidden',!paused);
  document.querySelector('#pause').textContent=paused?'▶':'Ⅱ';
  status.textContent=paused?'ПАУЗА':'ГОТОВ?';
});
document.querySelector('#resume').addEventListener('click',()=>{
  paused=false;
  document.querySelector('#pause-screen').classList.add('hidden');
  document.querySelector('#pause').textContent='Ⅱ';
});
document.querySelector('#exit-run').addEventListener('click',()=>{
  running=false; paused=false; isHolding=false; pointerUp();
  document.querySelector('#pause-screen').classList.add('hidden');
  document.querySelector('#pause').classList.add('hidden');
  menu.classList.remove('hidden');
  status.textContent='ГОТОВ?';
});


function changeLane(delta){
  if(!running || paused)return;
  lane=THREE.MathUtils.clamp(lane+delta,0,2);
  tg?.HapticFeedback?.selectionChanged?.();
}
function triggerJump(){
  if(!running || paused || falling || jumpTime>0 || duckTime>0)return;
  jumpTime=.72;
  playTone(560,.11,'sine',.04);
  tg?.HapticFeedback?.impactOccurred?.('light');
}
function triggerDuck(){
  if(!running || paused || falling || jumpTime>0 || duckTime>0)return;
  duckTime=.72;
  playTone(260,.1,'triangle',.035);
  tg?.HapticFeedback?.impactOccurred?.('light');
}
function pointerDown(e){
  if(!running || paused)return;
  isHolding=true; swipeStartX=e.clientX; swipeStartY=e.clientY;
  renderer.domElement.setPointerCapture?.(e.pointerId);
}
function pointerMove(e){
  if(!running || paused || swipeStartX===null || swipeStartY===null)return;
  const dx=e.clientX-swipeStartX, dy=e.clientY-swipeStartY;
  if(Math.abs(dx)>28 && Math.abs(dx)>Math.abs(dy)*1.15){
    changeLane(dx>0?1:-1);
    swipeStartX=e.clientX; swipeStartY=e.clientY;
  } else if(Math.abs(dy)>34 && Math.abs(dy)>Math.abs(dx)*1.15){
    if(dy<0) triggerJump(); else triggerDuck();
    swipeStartX=e.clientX; swipeStartY=e.clientY;
  }
}
function pointerUp(){isHolding=false;swipeStartX=null;swipeStartY=null;}
renderer.domElement.addEventListener('pointerdown',pointerDown);
renderer.domElement.addEventListener('pointermove',pointerMove);
renderer.domElement.addEventListener('pointerup',pointerUp);
renderer.domElement.addEventListener('pointercancel',pointerUp);
window.addEventListener('blur', pointerUp);
renderer.domElement.addEventListener('lostpointercapture', pointerUp);
window.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') changeLane(-1);
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') changeLane(1);
  if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') triggerJump();
  if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') triggerDuck();
  if (e.code === 'Space' && running && !paused) { e.preventDefault(); isHolding = true; }
});
window.addEventListener('keyup', e => {
  if (e.code === 'Space') isHolding = false;
});

function crash(){
  if(falling || !running) return;
  playTone(105,.32,'sawtooth',.055);
  falling=true; fallTime=0; isHolding=false; cameraShake=.48;
  spawnBurst(new THREE.Vector3(player.position.x,.85,player.position.z),18,['#fff2a6','#ff536b','#55dfff','#ffffff'],2.8);
  status.textContent='УПАЛ!';
  tg?.HapticFeedback?.notificationOccurred?.('error');
}

const celebrationParticles=[];
function spawnBurst(origin,count,colors,force=4){
  for(let i=0;i<count;i++){
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(.045+Math.random()*.05,7,6),material(colors[i%colors.length],.45));
    mesh.position.copy(origin);
    mesh.userData.velocity=new THREE.Vector3((Math.random()-.5)*force,1+Math.random()*force,(Math.random()-.5)*force);
    mesh.userData.life=.75+Math.random()*1.1;
    scene.add(mesh); celebrationParticles.push(mesh);
  }
}
function burstCelebration(){
  spawnBurst(new THREE.Vector3(player.position.x,1.35,player.position.z-.2),42,['#ffe45e','#ffffff','#ff4f79','#39e6c2','#8c62ff'],5);
}
function updateCelebration(dt){
  for(let i=celebrationParticles.length-1;i>=0;i--){
    const p=celebrationParticles[i]; p.userData.life-=dt;
    p.userData.velocity.y-=7*dt; p.position.addScaledVector(p.userData.velocity,dt);
    p.rotation.x+=dt*5; p.rotation.y+=dt*7;
    if(p.userData.life<=0){scene.remove(p);p.geometry.dispose();p.material.dispose();celebrationParticles.splice(i,1);}
  }
}

function end(title,desc,won=false,raceResult=null){
  if(!running)return;
  running=false; paused=false; finished=true; isHolding=false; falling=false;
  document.querySelector('#pause').classList.add('hidden');
  document.querySelector('#pause-screen').classList.add('hidden');
  document.querySelector('#result-title').textContent=raceResult
    ? (raceResult.place===1?'ПОБЕДА!':`ФИНИШ — ${raceResult.place} МЕСТО`)
    : title;
  document.querySelector('#result-text').textContent=raceResult
    ? `Место: ${raceResult.place} из 3. Время: ${formatRaceTime(raceResult.timeMs)}.`
    : desc;
  result.classList.remove('hidden');
  if(won){
    coins.textContent=String(Number(coins.textContent||0)+100);
    wins+=1;
    if(selectedLevel>=currentLevel) currentLevel+=1;
    selectedLevel=currentLevel;
    if(progress>best) best=Math.floor(progress);
    bestLabel.textContent=String(best);
    winsLabel.textContent=String(wins);
    level.textContent='УРОВЕНЬ '+currentLevel;
    renderLevelGrid();
    writeSave({best,wins,coins:Number(coins.textContent),currentLevel});
    document.querySelector('#again').textContent='СЛЕДУЮЩИЙ УРОВЕНЬ';
    document.querySelector('#result-text').textContent=(raceResult ? `Первое место! Время: ${formatRaceTime(raceResult.timeMs)}. ` : 'Уровень пройден! ')+ '+100 монет. Вперёд к следующему!';
    burstCelebration();
    playTone(660,.13,'triangle',.05); setTimeout(()=>playTone(880,.18,'triangle',.045),130);
    playerRig.arms.forEach((arm,i)=>{arm.rotation.x=-1.9;arm.rotation.z=(i===0?-.35:.35);});
    playerRig.forearms.forEach((arm)=>{arm.rotation.x=-.35;});
    playerRig.legs.forEach((leg,i)=>{leg.rotation.x=i===0?-.45:.35;});
    tg?.HapticFeedback?.notificationOccurred?.('success');
  }
  else tg?.HapticFeedback?.notificationOccurred?.('error');
}

function renderWithShake(dt){
  if(cameraShake<=0){renderer.render(scene,camera);return;}
  cameraShake=Math.max(0,cameraShake-dt*1.65);
  const amount=cameraShake*cameraShake;
  const offsetX=(Math.random()-.5)*amount;
  const offsetY=(Math.random()-.5)*amount*.72;
  camera.position.x+=offsetX;
  camera.position.y+=offsetY;
  renderer.render(scene,camera);
  camera.position.x-=offsetX;
  camera.position.y-=offsetY;
}

function animate(time){
  requestAnimationFrame(animate);
  const dt=getFrameDeltaSeconds(time,last); last=time;
  updateCelebration(dt);
  finishLights.forEach((light,i)=>{const pulse=1+Math.sin(time*.006+i*.8)*.22;light.scale.setScalar(pulse);});
  trackDecorations.forEach(item=>{
    if(item.userData.flag) item.userData.flag.rotation.z=Math.sin(time*.003+item.userData.phase)*.12;
    if(item.userData.hoop) item.rotation.z=Math.sin(time*.0018+item.userData.phase)*.035;
    if(item.userData.crystal){
      item.userData.crystal.rotation.y=time*.0015+item.userData.phase;
      item.userData.crystal.rotation.x=Math.sin(time*.0012+item.userData.phase)*.18;
    }
  });
  if(running && !paused){
    if(falling){
      fallTime+=dt;
      player.rotation.z=THREE.MathUtils.damp(player.rotation.z,1.25,9,dt);
      player.rotation.x=THREE.MathUtils.damp(player.rotation.x,-.55,7,dt);
      player.position.y=THREE.MathUtils.damp(player.position.y,-.18,7,dt);
      playerRig.limbs.forEach((limb,i)=>{
        const target=(i%2===0?1:-1)*1.45;
        limb.rotation.x=THREE.MathUtils.damp(limb.rotation.x,target,8,dt);
      });
      playerRig.torso.rotation.x=THREE.MathUtils.damp(playerRig.torso.rotation.x,-.42,7,dt);
      playerRig.head.rotation.x=THREE.MathUtils.damp(playerRig.head.rotation.x,.28,6,dt);
      updateFollowCamera(dt);
      if(fallTime>.9) end('ТЫ УПАЛ!','Попробуй ещё раз — выбери момент для пробежки.');
      renderWithShake(dt);
      return;
    }
    if(isHolding) progress+=dt*8.4;
    distanceLabel.textContent=Math.min(100,Math.floor(progress/PLAYER_FINISH_PROGRESS*100))+'%';
    jumpTime=Math.max(0,jumpTime-dt);
    duckTime=Math.max(0,duckTime-dt);
    status.textContent=jumpTime>0?'ПРЫЖОК!':duckTime>0?'ПРИСЕСТЬ!':isHolding?'БЕГИ!':'СТОП';
    player.position.z=3.2-progress;
    player.position.x=THREE.MathUtils.damp(player.position.x,laneX[lane],10,dt);
    player.rotation.z=THREE.MathUtils.damp(player.rotation.z,-(laneX[lane]-player.position.x)*.12,8,dt);
    playerRig.arms.forEach((limb,i)=>{ limb.rotation.x=isHolding?Math.sin(time*.018+i*Math.PI)*.85:0; });
    playerRig.legs.forEach((limb,i)=>{ limb.rotation.x=isHolding?Math.sin(time*.018+i*Math.PI+Math.PI)*.95:0; });
    playerRig.shins.forEach((limb,i)=>{ limb.rotation.x=isHolding?Math.max(0,Math.sin(time*.018+i*Math.PI))*.82:jumpTime>0?.25:0; });
    playerRig.forearms.forEach((limb,i)=>{ limb.rotation.x=isHolding?Math.sin(time*.018+i*Math.PI)*.28:duckTime>0?-.35:jumpTime>0?-.55:0; });
    playerRig.head.rotation.x=jumpTime>0?-.16:duckTime>0?.2:(isHolding?Math.sin(time*.018)*.045:0);
    playerRig.torso.rotation.x=jumpTime>0?-.12:duckTime>0?.22:(isHolding?-.045:0);
    const jumpLift=jumpTime>0?Math.sin((.72-jumpTime)/.72*Math.PI)*1.05:0;
    player.scale.y=duckTime>0?.58:1;
    player.position.y=jumpLift+(duckTime>0?-.3:(isHolding?Math.abs(Math.sin(time*.018))*.08:0));
    playerRig.arms.forEach(limb=>{
      if(duckTime>0) limb.rotation.x=1.15;
      if(jumpTime>0) limb.rotation.x=-.8;
    });

    updateRivals(dt,time);

    obstacles.forEach(o=>{
      const distance=Math.abs(player.position.z-o.group.position.z);
      const rivalDistance=Math.min(...rivals.map(r=>Math.abs(r.root.position.z-o.group.position.z)));
      if((distance<12 || rivalDistance<12) && Math.min(distance,rivalDistance)>.1){
        if(o.type==='swing') o.pivot.rotation.z=Math.sin(time*.003*levelSpeed+o.phase)*.85;
        if(o.type==='spinner') o.pivot.rotation.z=Math.sin(time*.0042*levelSpeed+o.phase)*1.12;
        if(o.type==='crusher') {
          const drop=Math.max(0,Math.sin(time*.0022*levelSpeed+o.phase));
          o.head.position.y=2.25-drop*1.72;
        }
        if(o.type==='slider') o.wall.position.x=Math.sin(time*.0021*levelSpeed+o.phase)*1.12;
      }
      if(o.warning){
        const near=distance<5.5 && Math.abs(player.position.x-o.group.position.x)<1.65;
        const pulse=1+Math.sin(time*(near?.021:.009)+o.phase)*(near?.25:.12);
        o.warning.scale.set(pulse,pulse,pulse);
        const active=(o.type==='swing'||o.type==='spinner')?Math.abs(o.pivot.rotation.z)>.3:
          o.type==='crusher'?o.head.position.y<1.38:
          o.type==='slider'?Math.abs(o.wall.position.x)<.62:
          o.type==='hurdle'?jumpTime<.16:
          o.type==='duck'?duckTime<.16:false;
        const color=near&&active?'#ff405d':o.warning.userData.baseColor;
        o.warning.material.color.set(color);
        o.warning.material.emissive.set(color);
        o.warning.material.emissiveIntensity=near&&active?1.05:.35;
        o.warning.material.opacity=near?.55+Math.abs(Math.sin(time*.018+o.phase))*.4:.42;
      }
      const localX=player.position.x-o.group.position.x;
      const overlapsX=Math.abs(localX)<(o.halfX||1)+.38;
      const overlapsZ=distance<(o.halfZ||.55)+.34;
      if(overlapsX && overlapsZ){
        const jumping=player.position.y>.58;
        const ducking=duckTime>.16 && player.scale.y<.8;
        let hit=false;
        if(o.type==='swing'){
          // The beam sweeps at torso height; a clear jump or duck avoids it.
          hit=Math.abs(o.pivot.rotation.z)>.3 && !jumping && !ducking;
        } else if(o.type==='spinner'){
          // The low rotating bar is cleared by jumping over it.
          hit=Math.abs(o.pivot.rotation.z)>.3 && !jumping;
        } else if(o.type==='crusher'){
          // The descending crusher blocks the upper body; crouch beneath it.
          // Jumping raises the runner into the obstacle instead of clearing it.
          hit=o.head.position.y<1.38 && !ducking;
        } else if(o.type==='slider'){
          // The sliding wall blocks the lane vertically; jump does not clear it.
          // Its horizontal collision width follows the actual 1.55-unit wall.
          hit=Math.abs(localX-o.wall.position.x)<1.12;
        } else if(o.type==='hurdle'){
          hit=!jumping;
        } else if(o.type==='duck'){
          hit=!ducking;
        }
        if(hit) crash();
      }

      // Rivals use the same obstacle bounds and dodge rules as the player.
      rivalBrains.forEach((brain,i)=>{
        if(brain.finished || brain.stun>0 || brain.hitCooldown>0) return;
        const rival=rivals[i].root;
        const rivalLocalX=rival.position.x-o.group.position.x;
        const rivalOverlapsX=Math.abs(rivalLocalX)<(o.halfX||1)+.38;
        const rivalOverlapsZ=Math.abs(rival.position.z-o.group.position.z)<(o.halfZ||.55)+.34;
        if(!rivalOverlapsX || !rivalOverlapsZ) return;
        const rivalJumping=rival.position.y>.58;
        const rivalDucking=brain.duck>.16 && rival.scale.y<.8;
        let rivalHit=false;
        if(o.type==='swing') rivalHit=Math.abs(o.pivot.rotation.z)>.3 && !rivalJumping && !rivalDucking;
        else if(o.type==='spinner') rivalHit=Math.abs(o.pivot.rotation.z)>.3 && !rivalJumping;
        else if(o.type==='crusher') rivalHit=o.head.position.y<1.38 && !rivalDucking;
        else if(o.type==='slider') rivalHit=Math.abs(rivalLocalX-o.wall.position.x)<1.12;
        else if(o.type==='hurdle') rivalHit=!rivalJumping;
        else if(o.type==='duck') rivalHit=!rivalDucking;
        if(rivalHit){
          brain.stun=.82;
          brain.hitCooldown=1.15;
          brain.progress=Math.max(0,brain.progress-.45);
          brain.jump=0;
          brain.duck=0;
          spawnBurst(new THREE.Vector3(rival.position.x,.8,rival.position.z),10,['#ffffff','#ffcf45','#ff536b'],1.8);
        }
      });
    });
    updateFollowCamera(dt);
    if(progress>=PLAYER_FINISH_PROGRESS){
      registerFinish('player',time);
      const raceResult=getRaceResult(finishOrder,'player');
      end('ФИНИШ!','Отличный забег! Ты прошёл уровень.',raceResult?.place===1,raceResult);
    }
    if(player.position.y>.01)player.rotation.x=Math.sin(time*.018)*.035;
  }
  renderWithShake(dt);
}
requestAnimationFrame(animate);
