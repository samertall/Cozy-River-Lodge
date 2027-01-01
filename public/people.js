// A family and a Viking living in the lodge. Each one repeats an own little day: walking, sitting, playing, laughing.
// Spots belong to a piece of furniture, so they move along with it; routes are found on the live walk map.
import {GLTFLoader} from './lib/GLTFLoader.js';
export default async function(c){
const {T,S,A,R,cam,P,PROBE,free,floorZ,snap,cv}=c,V3=T.Vector3,ED=c.ED,$=i=>document.getElementById(i),TAU=Math.PI*2;
const unzip=async f=>{const r=await fetch(f);if(!r.ok)throw Error(f+' '+r.status);const s=atob((await r.json()).gzip_base64),a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i);return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
let PR;const [pr0,FIT]=await Promise.all([c.grid(),fetch('people/fit.json').then(r=>r.json())]);
PR=pr0;c.onLight.push(Object.assign(g=>{PR=g},{time:pr0.time}));const NH=36*24*6,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],wrap=a=>a-TAU*Math.round(a/TAU),ease=t=>t*t*(3-2*t);
function gridAt(o,x,y,z,l){                                             // six light colors around a point (same grid as the furniture editor)
 if(x>-.1&&x<17.9&&y>0&&y<12&&z>-1){const fx=Math.min(34.99,Math.max(0,(x-.15)*2)),fy=Math.min(22.99,Math.max(0,(y-.2)*2)),H=l?[3.5,4.3,5.2]:[.5,1.3,2.2],k=z<H[1]?0:1,a=Math.min(1,Math.max(0,(z-H[k])/(H[k+1]-H[k]))),i=fx|0,j=fy|0,u=fx-i,v=fy-j;
  for(let q=0;q<8;q++){const w=(q&1?u:1-u)*(q&2?v:1-v)*(q&4?a:1-a);if(!w)continue;const n=(((l?3:0)+k+(q>>2&1))*24+j+(q>>1&1))*36+i+(q&1);for(let t=0;t<18;t++)o[t]+=PR[n*18+t]*w}}
 else{const fx=Math.min(22.99,Math.max(0,(x+12)/2)),fy=Math.min(30.99,Math.max(0,(y+24)/2)),i=fx|0,j=fy|0,u=fx-i,v=fy-j;for(let q=0;q<4;q++){const w=(q&1?u:1-u)*(q&2?v:1-v),n=NH+(j+(q>>1))*24+i+(q&1);for(let t=0;t<18;t++)o[t]+=PR[n*18+t]*w}}}
/* ---------- furniture ---------- */
const home={};for(const d of S.pieces)if(d){const b=d.b;home[d.id]={x:(b[0]+b[3])/2,y:(b[1]+b[4])/2,z:b[2],l:b[2]>2.6?1:0,yaw:0,off:false}}
const pc=id=>ED()?.by[id]||home[id];
/* spot in a piece: u,v from its centre as built, a = direction faced */
const at=(id,u,v,a,z)=>{const q=pc(id);if(!q||q.off)return null;const k=Math.cos(q.yaw),s=Math.sin(q.yaw);return{x:q.x+u*k-v*s,y:q.y+u*s+v*k,yaw:a+q.yaw,l:q.l,z}};
/* ---------- finding the way ---------- */
const indoors=(x,y)=>x>-.2&&x<18&&y>-.1&&y<12.1;
function route(p,gx,gy){const l=p.l,r=p.out?.2:.1,ok=(x,y)=>free(x,y,l)&&!(p.out&&indoors(x,y));let sx=p.x,sy=p.y;
 const fit=(x,y)=>{if(ok(x,y))return[x,y];for(let d=.05;d<1.2;d+=.05)for(let i=0;i<16;i++){const a=x+d*Math.cos(i*TAU/16),b=y+d*Math.sin(i*TAU/16);if(ok(a,b))return[a,b]}return null};
 const s=fit(sx,sy),g=fit(gx,gy);if(!s||!g)return null;const m=p.out?14:5,x0=Math.min(s[0],g[0])-m,y0=Math.min(s[1],g[1])-m,W=Math.ceil((Math.max(s[0],g[0])+m-x0)/r),H=Math.ceil((Math.max(s[1],g[1])+m-y0)/r),N=W*H,G=new Float32Array(N).fill(1e9),F=new Int32Array(N).fill(-1),D=new Uint8Array(N),C=new Uint8Array(N),
  I=(x,y)=>Math.round((y-y0)/r)*W+Math.round((x-x0)/r),X=i=>x0+(i%W)*r,Y=i=>y0+(i/W|0)*r,cost=i=>{if(C[i])return C[i];const x=X(i),y=Y(i);let k=1;if(!ok(x,y))k=255;else for(const[a,b]of[[.18,0],[-.18,0],[0,.18],[0,-.18]])if(!free(x+a,y+b,l))k+=2;return C[i]=k};
 const a=I(...s),b=I(...g),hp=[[0,a]],push=e=>{let i=hp.push(e)-1;while(i){const q=i-1>>1;if(hp[q][0]<=e[0])break;hp[i]=hp[q];i=q}hp[i]=e},pop=()=>{const t=hp[0],e=hp.pop();if(hp.length){let i=0;for(;;){let q=2*i+1;if(q>=hp.length)break;if(q+1<hp.length&&hp[q+1][0]<hp[q][0])q++;if(hp[q][0]>=e[0])break;hp[i]=hp[q];i=q}hp[i]=e}return t},h=i=>Math.hypot(X(i)-g[0],Y(i)-g[1])/r;
 C[a]=C[b]=1;G[a]=0;let n=0;while(hp.length&&n++<1.5e5){const i=pop()[1];if(D[i])continue;D[i]=1;if(i===b)break;const cx=i%W,cy=i/W|0,z=floorZ(X(i),Y(i),l);
  for(let q=0;q<8;q++){const dx=[1,-1,0,0,1,1,-1,-1][q],dy=[0,0,1,-1,1,-1,1,-1][q],u=cx+dx,v=cy+dy;if(u<0||v<0||u>=W||v>=H)continue;const j=v*W+u,k=cost(j);if(k>200||D[j])continue;if(q>3&&(cost(cy*W+u)>200||cost(v*W+cx)>200))continue;if(Math.abs(floorZ(X(j),Y(j),l)-z)>r*1.3+.2)continue;const w=G[i]+(q>3?1.414:1)*k;if(w<G[j]){G[j]=w;F[j]=i;push([w+h(j),j])}}}
 if(!D[b])return null;const w=[];for(let i=b;i>=0;i=F[i])w.push([X(i),Y(i)]);w.reverse();w[w.length-1]=g;
 const see=(p0,p1)=>{const d=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),n=Math.ceil(d/.06);for(let i=1;i<n;i++){const x=p0[0]+(p1[0]-p0[0])*i/n,y=p0[1]+(p1[1]-p0[1])*i/n;if(!ok(x,y)||C[I(x,y)]>3)return false}return true};
 const o=[w[0]];for(let i=0;i<w.length-1;){let j=Math.min(w.length-1,i+60);while(j>i+1&&!see(w[i],w[j]))j--;o.push(w[j]);i=j}return o}
/* ---------- bodies ---------- */
const L=new GLTFLoader,list=[],by={},sh=(()=>{const k=new OffscreenCanvas(64,64),g=k.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'rgba(0,0,0,.62)');q.addColorStop(.45,'rgba(0,0,0,.36)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,64,64);const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;return t})();
const lit=(m,p)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,{pC:{value:p.cube}});s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 pC[6];')
  .replace('#include <lights_fragment_maps>',`vec3 wN=inverseTransformDirection(geometryNormal,viewMatrix);vec3 w2=wN*wN;vec3 L=w2.x*(wN.x>0.?pC[0]:pC[1])+w2.y*(wN.y>0.?pC[2]:pC[3])+w2.z*(wN.z>0.?pC[4]:pC[5]);irradiance+=L*PI;radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*clamp(dot(L,vec3(.3,.6,.1))*1.4,0.,.7);`)};m.customProgramCacheKey=()=>'person'};
const roomOf=p=>p.x>0&&p.x<17.8&&p.y>0&&p.y<7.71?'great':'out';
async function add(n,o){const q=await L.parseAsync(await unzip(`people/${n}.json`),''),g=new T.Group,t=new T.Group;t.rotation.x=Math.PI/2;t.scale.setScalar(o.s);t.add(q.scene);g.add(t);
 const p={n,g,t,l:0,x:0,y:0,z:0,yaw:0,lift:0,laugh:0,laughT:0,smile:.55,look:0,lookYaw:0,cube:Array.from({length:6},()=>new V3),room:'',bones:{},acts:{},cur:null,w:{},wait:0,fit:FIT[n],ph:Math.random()*9,...o};
 q.scene.traverse(m=>{if(m.isBone)p.bones[m.name]=m;if(m.isMesh){m.frustumCulled=false;const a=[m.material].flat();for(const k of a){k.metalness=0;if(k.map)k.map.anisotropy=4;if(k.normalMap)k.normalScale.set(.8,.8);if(k.transparent&&!/glass/i.test(k.name)){k.transparent=false;k.alphaTest=.5}lit(k,p);(p.mats??=[]).push(k)}p.sk??=m.skeleton}});
 p.mixer=new T.AnimationMixer(q.scene);for(const k in p.fit){const a=q.animations.find(a=>a.name===k)||q.animations.find(a=>a.name.startsWith(k));if(a){p.acts[k]=p.mixer.clipAction(a);p.w[k]=0}}
 /* smile: how the face bones move, in their own axes */
 const rest={};p.sk.bones.forEach((b,i)=>rest[b.name]=new T.Quaternion().setFromRotationMatrix(p.sk.boneInverses[i].clone().invert()));p.face=[];
 const E={mouthCornerL:[.4,.9,-.4],mouthCornerR:[-.4,.9,-.4],cheekL:[0,.5,.1],cheekR:[0,.5,.1],browInnerL:[0,.2,0],browInnerR:[0,.2,0]};if(n==='dad'){Object.assign(E,{browInnerL:[0,-.42,0],browInnerR:[0,-.42,0],browOuterL:[0,.55,0],browOuterR:[0,.55,0],mouthCornerL:[1.1,1.7,-.8],mouthCornerR:[-1.1,1.7,-.8],cheekL:[.1,.8,.2],cheekR:[-.1,.8,.2],lipLower:[0,-.35,0],lipUpper:[0,-.3,0]})}
 for(const k in E){const b=p.bones[k];if(b&&rest[b.parent.name])p.face.push([b,b.position.clone(),new V3(...E[k]).multiplyScalar(.01*(n==='kid'?.62:1)).applyQuaternion(rest[b.parent.name].clone().invert())])}
 if(p.bones.jaw)p.jaw=[p.bones.jaw,p.bones.jaw.quaternion.clone(),new V3(1,0,0).applyQuaternion(rest.jaw.clone().invert())];
 p.sd=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:sh,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));p.sd.renderOrder=3;p.sd.scale.set(.85*o.r,.62*o.r,1);
 list.push(p);by[n]=p;return p}
/* ---------- moves: small scripts that run a bit every frame ---------- */
const play=(p,k,rate=1,from)=>{if(!p.acts[k])k='Idle_12';if(p.cur!==k||from!==undefined){p.cur=k;const a=p.acts[k];if(!p.w[k]||from!==undefined)a.reset().play();if(from!==undefined)a.time=from}p.acts[k].timeScale=rate};
const speed=(p,k)=>p.fit[k].v*p.s;
function*act(p,k,sec,o={}){play(p,k,o.rate||1,o.from??0);const n=sec||p.acts[p.cur].getClip().duration;p.laughT=o.laugh||0;p.look=o.look?1:0;for(let t=0;t<n;)t+=yield;p.laughT=0;p.look=0}
function*turn(p,a){let d=wrap(a-p.yaw);if(Math.abs(d)<.12)return;play(p,'Walking',.7);while(Math.abs(d=wrap(a-p.yaw))>.04){const dt=yield;p.yaw+=Math.sign(d)*Math.min(Math.abs(d),dt*3.2)}}
function*idle(p,sec,look=1){play(p,'Idle_12');p.look=look;for(let t=0;t<sec;)t+=yield;p.look=0}
function blocked(p,dx,dy){const f=(x,y,l,r)=>{if(l!==p.l)return false;const u=x-p.x,v=y-p.y,d=Math.hypot(u,v);return d<r&&(u*dx+v*dy)>d*.35};if(f(P.x,P.y,P.l,.95))return true;for(const q of list)if(q!==p&&list.indexOf(q)<list.indexOf(p)&&q.g.visible&&f(q.x,q.y,q.l,.8))return true;return false}
function*walk(p,x,y,run){const w=route(p,x,y);if(!w)return false;const k=run?'Running':'Walking',v=speed(p,k)*(run?p.runRate||1:p.walkRate||1),rate=run?p.runRate||1:p.walkRate||1;let i=1,vel=0,stop=0;p.x=w[0][0]+(p.x-w[0][0]);
 if(w.length<2)return true;const a0=Math.atan2(w[1][0]-p.x,-(w[1][1]-p.y));if(Math.abs(wrap(a0-p.yaw))>1)yield*turn(p,a0);
 while(i<w.length){const dt=yield,e=w[i],last=i===w.length-1,dx=e[0]-p.x,dy=e[1]-p.y,d=Math.hypot(dx,dy);if(d<(last?.05:run?.3:.1)){i++;continue}
  const a=wrap(Math.atan2(dx,-dy)-p.yaw);p.yaw+=Math.sign(a)*Math.min(Math.abs(a),dt*(run?4.2:3.4));
  if(stop<4&&blocked(p,dx/d,dy/d)){stop+=dt;vel=Math.max(0,vel-dt*4);play(p,'Idle_12');p.look=1;continue}p.look=0;if(!blocked(p,dx/d,dy/d))stop=0;
  const to=v*(last?Math.min(1,.35+d/.6):1)*Math.max(.25,Math.cos(Math.min(1.4,Math.abs(a))));vel+=Math.max(-dt*4,Math.min(dt*(run?5:3),to-vel));play(p,k,rate*Math.max(.45,vel/v));const m=Math.min(d,vel*dt);p.x+=dx/d*m;p.y+=dy/d*m}
 return true}
/* sit down in f = {x,y,yaw,z: top of the seat}, run what happens there, stand up again */
function*sit(p,id,f,first,body){const q=f();if(!q)return false;const ax=Math.sin(q.yaw),ay=-Math.cos(q.yaw),r=.42*(p.n==='kid'?1:1.05);if(!(yield*walk(p,q.x+ax*(r+.12),q.y+ay*(r+.12))))return false;yield*turn(p,q.yaw);
 const x0=p.x,y0=p.y,z0=floorZ(p.x,p.y,p.l),up=q.z+z0-0;const lift=k=>q.z+p.butt-p.fit[k].hip[2]*p.s;p.sat=true;play(p,first);const l1=lift(first);
 for(let t=0;t<1;){t=Math.min(1,t+(yield)/1.25);const e=ease(t);p.x=x0+(q.x-x0)*e;p.y=y0+(q.y-y0)*e;p.lift=l1*e;p.yaw=q.yaw}
 p.seat=lift;for(const it=body(p);;){const s=it.next(yield);if(s.done)break;const n=f();if(!n||Math.hypot(n.x-q.x,n.y-q.y)>.05)break}          // the seat was moved away: get up
 p.seat=null;const l2=p.lift;play(p,'Idle_12');p.look=0;p.laughT=0;for(let t=0;t<1;){t=Math.min(1,t+(yield)/1.2);const e=ease(t);p.x=q.x+(x0-q.x)*e;p.y=q.y+(y0-q.y)*e;p.lift=l2*(1-e)}p.lift=0;p.sat=false;return true}
function*go(p,s,...rest){if(s&&(yield*walk(p,s.x,s.y))){yield*turn(p,s.yaw);for(const r of rest)yield*r()}else yield*idle(p,3)}
/* ---------- the days ---------- */
function*dad(p){for(;;){
 yield*sit(p,'leather_sofa_1',()=>at('leather_sofa_1',-.12,0,-Math.PI/2,.50),'Sitting_Answering_Questions',function*(p){yield*act(p,'Sitting_Answering_Questions',9.6,{laugh:.5});yield*act(p,'Sit_Cheer_with_Left_Hand',5.3,{laugh:.9});yield*act(p,'Sitting_Answering_Questions',9.6,{laugh:.25});yield*act(p,'Sit_and_Doze_Off',17);yield*act(p,'Sit_Cheer_with_Left_Hand',2.6,{laugh:.8})});
 yield*go(p,at('coffee_bar_1',.1,.62,Math.PI),()=>idle(p,5,0),()=>act(p,'Stand_and_Chat',5.1));
 yield*go(p,at('grill_1',-.05,-.95,Math.PI),()=>idle(p,7,0));
 yield*go(p,{x:10.4,y:11.1,yaw:Math.PI},()=>idle(p,6),()=>act(p,'Wave_One_Hand'))}}
function*kid(p){for(;;){
 yield*sit(p,'leather_loveseat_1',()=>at('leather_loveseat_1',0,.29,Math.PI,.52),'Sit_Cheer_with_Left_Hand',function*(p){for(let i=0;i<2;i++){yield*act(p,'Sitting_Answering_Questions',9.6,{laugh:.4});yield*act(p,'Sit_Cheer_with_Left_Hand',5.3,{laugh:.8});yield*act(p,'Sit_Thumbs_Up_Right',3.8)}});
 const run=[[9.2,6.6],[10.3,6.3],[11.3,2.3],[8.9,2.7]];for(const[x,y]of run)yield*walk(p,x,y,true);yield*idle(p,3);yield*act(p,'Wave_One_Hand',0,{look:1});
 yield*go(p,at('connect_4_1',0,.62,0),()=>idle(p,6,0),()=>act(p,'Wave_One_Hand',0,{laugh:.9}));
 yield*walk(p,10.6,9.0,true);yield*idle(p,2.5)}}
/* foosball: one clock for both players */
const F={t:0,phase:'play',win:'girl',round:0,ball:null,bt:0,a:[0,0],b:[0,0]};
const place=n=>n==='boy'?at('foosball_table_1',.086,.95,0):at('foosball_table_1',-.086,-.95,Math.PI);
function*player(p){let s=place(p.n)||{x:p.n==='boy'?12.9:12.7,y:p.n==='boy'?10.7:8.8,yaw:p.n==='boy'?0:Math.PI,l:1};p.l=1;p.x=s.x;p.y=s.y;p.yaw=s.yaw;let mine=-1;const other=p.n==='boy'?'girl':'boy';
 for(;;){const s=place(p.n);if(!s){yield*act(p,p.n==='boy'?'Talk_with_Right_Hand_Open':'Talk_with_Hands_Open');yield*idle(p,3);continue}
  if(Math.hypot(s.x-p.x,s.y-p.y)>.3)yield*walk(p,s.x,s.y);yield*turn(p,s.yaw);p.x=s.x;p.y=s.y;p.yaw=s.yaw;
  if(F.phase==='play'){play(p,'Foosball',1);while(F.phase==='play'){const n=place(p.n);if(!n)break;p.x=n.x;p.y=n.y;p.yaw=n.yaw;yield}mine=F.round;continue}
  if(mine===F.round){mine=-1;const w=F.win===p.n;
   if(w)yield*(p.n==='girl'?act(p,'Victory_Fist_Pump',3,{laugh:.7}):act(p,'Wave_One_Hand',3.4,{laugh:1}));else yield*(p.n==='boy'?act(p,'Shrug',2.4,{laugh:.4}):act(p,'Look_Around_Dumbfounded',3.2,{laugh:.3}));
   yield*act(p,p.n==='boy'?'Talk_with_Right_Hand_Open':pick(['Talk_with_Hands_Open','Talk_with_Left_Hand_on_Hip']),4.5,{laugh:.95});
   if(p.n==='boy'&&F.round%2){yield*go(p,{x:10.3,y:11.2,yaw:Math.PI},()=>idle(p,5),()=>act(p,'Wave_One_Hand',0,{look:1}));F.back=true}else yield*idle(p,2)}
  else yield*idle(p,.5)}}
function game(dt){F.t+=dt;if(F.phase==='play'&&F.t>26){F.phase='rest';F.t=0;F.win=pick(['girl','boy']);F.back=!(F.round%2)}else if(F.phase==='rest'&&F.t>13&&(F.back||F.t>70)){const b=by.boy,s=place('boy');if(!s||!b||Math.hypot(b.x-s.x,b.y-s.y)<.35){F.phase='play';F.t=0;F.round++}}
 const q=at('foosball_table_1',0,0,0),m=F.ball;m.visible=!!q&&F.phase==='play'&&shown;if(!m.visible)return;F.bt-=dt;if(F.bt<=0){F.a=F.b;F.b=[rnd(-.62,.62),rnd(-.3,.3)];F.d=F.bt=rnd(.22,.8)}const e=1-Math.max(0,F.bt)/F.d,u=F.a[0]+(F.b[0]-F.a[0])*e,v=F.a[1]+(F.b[1]-F.a[1])*e,s=at('foosball_table_1',u,v,0);m.position.set(s.x,s.y,3.03+.732)}
/* the Viking patrols the grounds */
const YARD=[[8.9,-6.5],[3.5,-8],[14.5,-7.5],[-3.5,2],[-3,12],[8.9,22.5],[2.4,22.4],[6.8,27.2],[2.5,32],[9.2,30],[12,34.5],[15.5,22.8],[20.5,12],[20.5,2],[7,37]];
function*viking(p){let k=0,runs=0;for(;;){const near=YARD.filter(q=>{const d=Math.hypot(q[0]-p.x,q[1]-p.y);return d>4&&d<26}),q=pick(near.length?near:YARD),run=k++%3===1;const ok=yield*walk(p,q[0],q[1],run);if(!ok){yield*idle(p,.6);continue}
 yield*idle(p,rnd(2,4.5));if(run||Math.random()<.4)yield*act(p,'Wave_One_Hand',0,{look:1})}}
/* ---------- every frame ---------- */
let shown=true;const q1=new T.Quaternion,q2=new T.Quaternion,UP=new V3(0,0,1),v1=new V3,tmp=new Float32Array(18),fr=new T.Frustum,mx=new T.Matrix4,sp=new T.Sphere(new V3,1.3);
function draw(p,dt){let sum=0;for(const k in p.w){const t=k===p.cur?1:0;p.w[k]+=(t-p.w[k])*Math.min(1,dt*(p.sat?4:7));if(p.w[k]<.004&&!t)p.w[k]=0;sum+=p.w[k]}
 let hx=0,hy=0,lo=0,hz=0;for(const k in p.w){const w=p.w[k]/sum,a=p.acts[k];if(!w){if(a.isRunning())a.stop();continue}if(!a.isRunning())a.play();a.setEffectiveWeight(w);const f=p.fit[k];hx+=w*f.hip[0];hy+=w*f.hip[1];lo+=w*f.lo;hz+=w*f.hip[2]}
 if(p.seat){p.lift=0;for(const k in p.w)p.lift+=p.w[k]/sum*p.seat(k)}
 if(p.play&&p.cur==='Foosball'){hx*=1-p.w.Foosball;hy*=1-p.w.Foosball}
 p.t.position.set(-hx*p.s,-hy*p.s,-lo*p.s*(p.seat?0:1));const z=floorZ(p.x,p.y,p.l);p.z+=(z-p.z)*Math.min(1,dt*10);if(Math.abs(z-p.z)>1)p.z=z;p.g.position.set(p.x,p.y,p.z+p.lift);p.g.rotation.z=p.yaw;
 const dist=Math.hypot(P.x-p.x,P.y-p.y,P.z-p.z);sp.center.set(p.x,p.y,p.z+.9);const see=dist<75&&fr.intersectsSphere(sp);p.g.visible=p.sd.visible=see;if(!see)return;
 p.mixer.update(dt*0+p.skip);p.skip=0;p.laugh+=(p.laughT-p.laugh)*Math.min(1,dt*3);const tm=performance.now()/1000+p.ph,L=p.laugh*(.55+.45*Math.sin(tm*1.7)),sm=Math.min(1,p.smile+L*.45);
 for(const[b,o,d]of p.face)b.position.copy(o).addScaledVector(d,sm);if(p.jaw){const[b,q,a]=p.jaw;b.quaternion.copy(q).multiply(q1.setFromAxisAngle(a,(.02+L*(.10+.05*Math.sin(tm*26)))))}
 if(L>.02){const s=Math.sin(tm*26)*.022*L;for(const k of['Spine','Spine01','LeftShoulder','RightShoulder'])if(p.bones[k])p.bones[k].rotateX(k[0]==='S'?s-.02*L:s*1.4)}
 /* eyes follow a visitor who comes close */
 const near=p.look&&dist<4.5&&P.l===p.l,a=near?Math.max(-.95,Math.min(.95,wrap(Math.atan2(P.x-p.x,-(P.y-p.y))-p.yaw))):0;p.lookYaw+=((Math.abs(wrap(Math.atan2(P.x-p.x,-(P.y-p.y))-p.yaw))<1.9?a:0)-p.lookYaw)*Math.min(1,dt*3.5);
 if(Math.abs(p.lookYaw)>.01){p.g.updateMatrixWorld(true);for(const[k,w]of[['neck',.4],['Head',.6]]){const b=p.bones[k];if(!b)continue;b.parent.getWorldQuaternion(q1);q2.copy(q1).invert().multiply(new T.Quaternion().setFromAxisAngle(UP,p.lookYaw*w)).multiply(q1);b.quaternion.premultiply(q2);b.updateMatrixWorld(true)}}
 const r=roomOf(p);if(r!==p.room){p.room=r;for(const m of p.mats)m.envMap=PROBE[r].env}
 tmp.fill(0);gridAt(tmp,p.x,p.y,p.z+1,p.l);const f=p.lit?Math.min(1,dt*5):1;p.lit=true;for(let i=0;i<6;i++){v1.set(tmp[i*3],tmp[i*3+1],tmp[i*3+2]);p.cube[i].lerp(v1,f)}
 const s=p.sd,e=.25,gx=(floorZ(p.x+e,p.y,p.l)-floorZ(p.x-e,p.y,p.l))/(2*e),gy=(floorZ(p.x,p.y+e,p.l)-floorZ(p.x,p.y-e,p.l))/(2*e);s.visible=!p.seat&&Math.abs(gx)+Math.abs(gy)<1;s.position.set(p.x,p.y,z+.014);v1.set(-gx,-gy,1).normalize();s.quaternion.setFromUnitVectors(UP,v1);s.material.opacity=1-Math.min(1,Math.max(0,p.lift)*2.5)}
const DAY={dad,kid,boy:player,girl:player,viking};
function begin(p,x,y,l){p.x=x;p.y=y;p.l=l;p.z=floorZ(x,y,l);p.run=DAY[p.n](p);play(p,'Idle_12');p.run.next();p.skip=0;A.add(p.g,p.sd)}
let ready=0;const api={list,by,F,route,get shown(){return shown},
 show(v){shown=v;for(const p of list){p.g.visible=v;p.sd.visible=v}if(F.ball&&!v)F.ball.visible=false},
 near:(x,y,z)=>shown&&list.some(p=>Math.hypot(p.x-x,p.y-y)<1.35&&Math.abs(p.z-z)<1.2),
 tick(dt){const hide=!shown||document.body.classList.contains('editing');if(hide){if(!api.hid)for(const p of list){p.g.visible=p.sd.visible=false;F.ball&&(F.ball.visible=false)}api.hid=true;return}api.hid=false;
  fr.setFromProjectionMatrix(mx.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));if(by.boy&&by.girl)game(dt);for(const p of list){p.skip+=dt;try{if(p.run.next(dt).done)p.run=DAY[p.n](p)}catch(e){console.error(p.n,e);p.run=function*(){for(;;)yield*idle(p,5)}();p.run.next()}draw(p,dt)}}};
F.ball=new T.Mesh(new T.SphereGeometry(.017,12,8),new T.MeshBasicMaterial({color:0xb9b4a8}));F.ball.visible=false;A.add(F.ball);
(async()=>{for(const[n,o,x,y,l]of[['dad',{s:1,r:1,butt:.115,smile:.8,walkRate:.85},9.2,5.9,0],['kid',{s:1.25,r:.8,butt:.095,smile:.35,runRate:1.05},7.6,2.8,0],['girl',{s:.88,r:.8,butt:.1,smile:.75,play:1},12.8,8.8,1],['boy',{s:.88,r:.8,butt:.1,smile:.75,play:1},13,10.7,1],['viking',{s:1.05,r:1.1,butt:.1,smile:0,out:true,runRate:.78,walkRate:.95},8.9,-6.5,0]]){
 try{const p=await add(n,o);p.room=roomOf({x,y});for(const m of p.mats)m.envMap=PROBE[l?'out':p.room].env;begin(p,x,y,l);p.g.visible=p.sd.visible=false;await R.compileAsync?.(p.g,cam,A)}catch(e){console.error('person',n,e)}}api.ready=true})();
return api}
