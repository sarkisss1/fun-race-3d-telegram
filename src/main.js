import * as THREE from 'three';
import './style.css';

const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
tg?.setHeaderColor?.('#0756a5');
tg?.setBackgroundColor?.('#078fe9');

const mount = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#25b9f4');
scene.fog = new THREE.Fog('#25b9f4', 17, 58);
const camera = new THREE.PerspectiveCamera(54, 1, .1, 100);
camera.position.set(0, 5.3, 10.5);
camera.lookAt(0, 0, -4);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xbdeeff, 0x3972ad, 2.1));
const sun = new THREE.DirectionalLight(0xffffff, 2.3);
sun.position.set(-4, 10, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);

const mat = (color, roughness=.72) => new THREE.MeshStandardMaterial({color,roughness});
const blue = mat('#087ee8'), white = mat('#ffffff'), yellow = mat('#ffd43b'), red = mat('#f33e55'), green = mat('#34d66b'), purple = mat('#8c42ed');
const floor = new THREE.Mesh(new THREE.BoxGeometry(8,.35,55), mat('#168fe5'));
floor.position.set(0,-.35,-18); floor.receiveShadow=true; scene.add(floor);
for(let z=5;z>-48;z-=5){
  const stripe=new THREE.Mesh(new THREE.BoxGeometry(7.7,.025,2.4),mat(z%10===0?'#f7fbff':'#c6ecff'));
  stripe.position.set(0,-.16,z);scene.add(stripe);
}
const water = new THREE.Mesh(new THREE.PlaneGeometry(200,200),mat('#05a9ed'));
water.rotation.x=-Math.PI/2;water.position.y=-.65;water.position.z=-15;scene.add(water);

function block(x,y,z,sx,sy,sz,color){
 const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),color);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;
}
function makeRunner(color){
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.62,5,10),mat(color));body.position.y=.85;body.castShadow=true;g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.32,18,14),mat(color));head.position.y=1.55;head.castShadow=true;g.add(head);
 const face=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),mat('#172c49'));face.position.set(.13,1.59,.285);g.add(face);
 for(const x of [-.2,.2]){
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.42,4,8),mat(color));leg.position.set(x,.28,0);leg.castShadow=true;g.add(leg);
 }
 return g;
}
const player=makeRunner('#0878ff');player.position.set(0,0,3.2);scene.add(player);
const rivals=[[-1.45,'#ff3d58'],[1.45,'#ffce32']].map(([x,c])=>{const r=makeRunner(c);r.position.set(x,0,1.4);scene.add(r);return r});

// Colorful lanes and simple swinging-bar obstacles for the first playable prototype.
const swingers=[];
for(let i=0;i<5;i++){
 const z=-5-i*7;
 block(0,.35,z,7.8,.22,1.8,white);
 const postL=block(-3.2,1.25,z, .28,2.5,.28,purple);
 const postR=block(3.2,1.25,z, .28,2.5,.28,purple);
 const bar=block(0,1.7,z,5.9,.35,.45,i%2?red:yellow);
 bar.userData.baseZ=z; bar.userData.phase=i*1.3; swingers.push(bar);
}
const goal=block(0,2,-42,6,.22,.35,white);
for(let i=0;i<12;i++){
 const cloud=new THREE.Mesh(new THREE.SphereGeometry(.5+Math.random()*.6,12,10),mat('#e9f8ff'));
 cloud.position.set((Math.random()-.5)*18,4+Math.random()*5,-Math.random()*48);scene.add(cloud);
}

let running=false, progress=0, lane=0, last=0, finished=false, isHolding=false;
const menu=document.querySelector('#menu'),result=document.querySelector('#result');
const status=document.querySelector('#status'),level=document.querySelector('#level');
function resize(){const w=mount.clientWidth,h=mount.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(mount);resize();

function start(){progress=0;lane=0;isHolding=false;player.position.set(0,0,3.2);camera.position.set(0,5.3,10.5);running=true;finished=false;menu.classList.add('hidden');result.classList.add('hidden');status.textContent='ДЕРЖИ, ЧТОБЫ БЕЖАТЬ';level.textContent='УРОВЕНЬ 1';tg?.HapticFeedback?.impactOccurred?.('medium');}
document.querySelector('#play').addEventListener('click',start);
document.querySelector('#again').addEventListener('click',start);
function movePointer(e){if(!running)return;const rect=renderer.domElement.getBoundingClientRect();const x=(e.clientX-rect.left)/rect.width;lane=x<.34?-1:x>.66?1:0;}
renderer.domElement.addEventListener('pointerdown',e=>{if(!running)return;isHolding=true;movePointer(e);renderer.domElement.setPointerCapture?.(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(isHolding)movePointer(e);});
const releaseRun=()=>{isHolding=false;};
renderer.domElement.addEventListener('pointerup',releaseRun);
renderer.domElement.addEventListener('pointercancel',releaseRun);
window.addEventListener('blur',releaseRun);
function end(title,desc){running=false;finished=true;document.querySelector('#result-title').textContent=title;document.querySelector('#result-text').textContent=desc;result.classList.remove('hidden');tg?.HapticFeedback?.notificationOccurred?.('success');}

function animate(t){
 requestAnimationFrame(animate);const dt=Math.min((t-last)/1000||0,.04);last=t;
 swingers.forEach(b=>{b.rotation.z=Math.sin(t*.0015+b.userData.phase)*.24;});
 if(running){
  if(isHolding) progress+=dt*6.2;
  player.position.x=THREE.MathUtils.damp(player.position.x,lane*1.8,8,dt);
  player.position.z=3.2-progress;
  player.rotation.z=THREE.MathUtils.damp(player.rotation.z,-lane*.12,8,dt);
  player.children.forEach((part,i)=>{if(i>=2)part.rotation.x=(isHolding?Math.sin(t*.018+i)*.85:0);});
  rivals.forEach((r,i)=>{r.position.z=1.4-progress*(.88+i*.08);r.position.x=(i===0?-1.45:1.45)+Math.sin(t*.002+i)*.25;});
  camera.position.z=10.5-progress*.45;camera.position.x=THREE.MathUtils.damp(camera.position.x,player.position.x*.22,2,dt);camera.lookAt(player.position.x*.15,.3,player.position.z-7);
  const hit=isHolding && swingers.some(b=>Math.abs(player.position.z-b.position.z)<.65 && Math.abs(player.position.x)<2.45 && Math.abs(Math.sin(t*.0015+b.userData.phase))>.72);
  if(hit)end('ОЙ!','Попробуй ещё раз — ты справишься!');
  if(progress>42)end('ФИНИШ!','Отличный забег! Уровень пройден.');
 }
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);