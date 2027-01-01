// Furniture editor: move, turn, recolor, copy, delete and add pieces. Loaded only when it is needed.
import {GLTFLoader} from './lib/GLTFLoader.js';
const $=i=>document.getElementById(i),KEY='lodge-layout-v1',RES=.05,BX=-8,BY=-3,MW=600,MH=780;
const SW=[['White','#ece8e0'],['Sand','#c8ad85'],['Mustard','#c9922c'],['Terracotta','#a8492b'],['Olive','#66703c'],['Teal','#2f7a78'],['Navy','#26395c'],['Charcoal','#34312f']];
// plain names for the materials a person may want to recolor
const PART={leather:'Leather',leatherd:'Leather',stitch:'Leather',cushcream:'Cushions',cushsand:'Cushions',eggcush:'Cushion',navy:'Pillows',sage:'Pillows',linen:'Pillows',denim:'Throw',mustard:'Throw',greythrow:'Throw',knitcream:'Throw',plaid:'Throw',fur:'Throw',stripe:'Bedding',quilt:'Bedding',sheet:'Bedding',towel:'Towels',grey:'Wood',dining:'Wood',bunk:'Wood',stool:'Wood',hickory:'Wood',acacia:'Wood',rustic:'Wood',teak:'Wood',espresso:'Wood',timber:'Wood',pine:'Wood',tubwood:'Wood',post:'Wood',granite:'Stone top',black:'Metal',blackmetal:'Metal',steel:'Steel',steeld:'Steel',chrome:'Metal',blackplastic:'Black parts',blackcloth:'Fabric',plasticw:'White parts',wicker:'Wicker',basket:'Basket',rug_living:'Rug',rug_bed1:'Rug',rug_bed2:'Rug',rug_bed3:'Rug',rug_loft:'Rug',rugout:'Rug',mat_brown:'Mat',curtain:'Fabric',curtblue:'Fabric',curtgrey:'Fabric',kayak:'Hull',pp:'Table top',adir_n:'Paint',adir_g:'Paint',adir_w:'Paint',adir_k:'Paint',adir_y:'Paint',c4red:'Board',c4blue:'Legs',c4green:'Rings',c4yellow:'Rings',canopy:'Roof',canopyu:'Roof',canopyl:'Roof',bluepipe:'Blue bars',whitepipe:'White bars',tealsw:'Swings',ceramic:'Ceramic',placemat:'Placemats',tubshell:'Shell',cover:'Cover',white:'White parts',trim:'White parts',greend:'Leaves',green:'Leaves',eucal:'Leaves'};
export default async function(c){
const {T,S,A,G,R,cam,cv,P,PROBE,EU,WM,NX,NY,free,inStair,floorZ,roomAt,snap,material,phone}=c,V3=T.Vector3,wait=()=>new Promise(r=>setTimeout(r)),rad=Math.PI/180;
const J=async f=>{const r=await fetch(f);if(!r.ok)throw Error(f+' '+r.status);return r};
const unzip=async f=>{const s=atob((await(await J(f)).json()).gzip_base64),a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i);return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
/* ---------- light: empty-room maps, light grid, walk map without furniture ---------- */
const LZ='great greatf bed1 bed2 bed3 loft bath1 bath2 bath3 deckL deckU deckLf terrain'.split(' ');
let PR;const [CAT,pr0,wb]=await Promise.all([J('furn/catalog.json').then(r=>r.json()),c.grid(),J('data/walk_e.png').then(r=>r.blob()),...LZ.map(async z=>{c.elm(z).value=await c.lmTex(z+'_e');c.eh(z).value=1})]);
PR=pr0;const NH=36*24*6;
const wm=await createImageBitmap(wb),oc=new OffscreenCanvas(NX,NY).getContext('2d',{willReadFrequently:true});oc.drawImage(wm,0,0);
const WE=oc.getImageData(0,0,NX,NY).data,W0=new Uint8ClampedArray(WM);                                    // W0: the walk map as built, WE: rooms without furniture, blue = fixed things
const raw=(x,y,l)=>{const i=Math.floor((x+14)/RES),j=Math.floor((y+26)/RES);if(i<0||j<0||i>=NX||j>=NY)return 1;const b=Math.round(WE[(j*NX+i)*4+2]/85);return l?b>>1:b&1};
const cube=new Float32Array(18);
function gridAt(o,x,y,z,l){                                                                              // six light colors around a point
 if(x>-.1&&x<17.9&&y>0&&y<12&&z>-1){const fx=Math.min(34.99,Math.max(0,(x-.15)*2)),fy=Math.min(22.99,Math.max(0,(y-.2)*2)),H=l?[3.5,4.3,5.2]:[.5,1.3,2.2],k=z<H[1]?0:1,a=Math.min(1,Math.max(0,(z-H[k])/(H[k+1]-H[k]))),i=fx|0,j=fy|0,u=fx-i,v=fy-j;
  for(let q=0;q<8;q++){const w=(q&1?u:1-u)*(q&2?v:1-v)*(q&4?a:1-a);if(!w)continue;const n=(((l?3:0)+k+(q>>2&1))*24+j+(q>>1&1))*36+i+(q&1);for(let t=0;t<18;t++)o[t]+=PR[n*18+t]*w}}
 else{const fx=Math.min(22.99,Math.max(0,(x+12)/2)),fy=Math.min(30.99,Math.max(0,(y+24)/2)),i=fx|0,j=fy|0,u=fx-i,v=fy-j;for(let q=0;q<4;q++){const w=(q&1?u:1-u)*(q&2?v:1-v),n=NH+(j+(q>>1))*24+i+(q&1);for(let t=0;t<18;t++)o[t]+=PR[n*18+t]*w}}}
function lightAt(p){cube.fill(0);const co=Math.cos(p.yaw),s=Math.sin(p.yaw),h=p.z+Math.min(1.1,Math.max(.35,p.h*.6));for(const[a,b]of[[0,0],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){const u=a*p.hx,v=b*p.hy;gridAt(cube,p.x+u*co-v*s,p.y+u*s+v*co,h,p.l)}for(let i=0;i<18;i++)cube[i]/=5;return cube}
const avg=o=>[0,1,2].map(k=>(o[k]+o[3+k]+o[6+k]+o[9+k]+o[12+k]*1.5+o[15+k]*.5)/6);
const roomOf=p=>{const{x,y,l}=p;if(x<0||x>17.8||y<0||y>7.71)return'out';if(l)return x<4.27?(y<3&&x<2.9?'bath3':y<3?'great':'bed3'):x>12.5?'loft':'great';return x<4.27?(y<3.2?'bath1':'bed1'):x>13.72?(y<3.2?'bath2':'bed2'):'great'};
/* ---------- pieces ---------- */
const list=[],by={};let ready=false;
const means={};function mean(t){if(!t?.image)return 1;return means[t.uuid]??=(()=>{const g=new OffscreenCanvas(32,32).getContext('2d',{willReadFrequently:true});g.drawImage(t.image,0,0,32,32);const d=g.getImageData(0,0,32,32).data;let a=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>99){a+=.2126*(d[i]/255)**2.2+.7152*(d[i+1]/255)**2.2+.0722*(d[i+2]/255)**2.2;n++}return Math.max(.01,a/(n||1))})()}
const lum=k=>.2126*k.r+.7152*k.g+.0722*k.b;
function base(o){const p={off:false,col:{},on:null,g:null,x:0,y:0,z:0,l:0,yaw:0,s:1,...o};list.push(p);by[p.id]=p;return p}
function groups(names,area){const m=new Map();names.forEach((n,i)=>{const d=S.mats[n];if(d.emit||d.glass||/^(tv|art|sign|mirror|screen|bulb)/.test(n)||!PART[n])return;const q=PART[n];if(!m.has(q))m.set(q,{name:q,mats:[],a:0});const g=m.get(q);g.mats.push(n);g.a+=area[i]});return[...m.values()].sort((a,b)=>b.a-a.a).filter((g,i,a)=>i<4&&g.a>a[0].a*.04)}
const areaOf=q=>{const X=q.me.geometry.attributes.position.array,I=q.me.geometry.index.array;let a=0;for(let i=q.s;i<q.s+q.n;i+=3){const u=I[i]*3,v=I[i+1]*3,w=I[i+2]*3,a1=X[v]-X[u],a2=X[v+1]-X[u+1],a3=X[v+2]-X[u+2],b1=X[w]-X[u],b2=X[w+1]-X[u+1],b3=X[w+2]-X[u+2];a+=Math.hypot(a2*b3-a3*b2,a3*b1-a1*b3,a1*b2-a2*b1)/2}return a};
S.pieces.forEach((d,i)=>{if(!d||!c.parts[i].length)return;const b=d.b,p=base({id:d.id,name:d.name,kind:d.kind,src:c.parts[i],b,x:(b[0]+b[3])/2,y:(b[1]+b[4])/2,z:b[2],l:b[2]>2.6?1:0,hx:(b[3]-b[0])/2,hy:(b[4]-b[1])/2,h:b[5]-b[2]});
 p.zoff=d.kind==='wall'||d.kind==='top'||d.kind==='fixed'?0:Math.min(.06,Math.max(-.12,p.z-floorZ(p.x,p.y,p.l)));p.groups=groups(p.src.map(q=>q.m),p.src.map(areaOf));if(d.name==='Paper stand'||/^paper/.test(d.id))p.groups.forEach(g=>{if(g.mats.includes('linen'))g.name='Paper'});p.home=[p.x,p.y,p.z,p.l,0]});
for(const p of list)if(p.kind==='top'){let a=1e9;for(const q of list)if(q.kind==='floor'&&q.l===p.l&&Math.abs(p.x-q.x)<q.hx+.05&&Math.abs(p.y-q.y)<q.hy+.05&&q.hx*q.hy<a){a=q.hx*q.hy;p.on=p.on0=q.id}}
/* one triangle visitor for both kinds of piece, in the piece's own frame (centre on the floor) */
function tris(p,f){const a=new V3,b=new V3,d=new V3;
 if(p.src)for(const q of p.src){const g=q.me.geometry,X=g.attributes.position.array,I=q.keep||g.index.array,o=q.keep?0:q.s,[hx,hy,,]=p.home0||p.home,hz=(p.home0||p.home)[2];for(let i=o;i<o+q.n;i+=3){const u=I[i]*3,v=I[i+1]*3,w=I[i+2]*3;f(a.set(X[u]-hx,X[u+1]-hy,X[u+2]-hz),b.set(X[v]-hx,X[v+1]-hy,X[v+2]-hz),d.set(X[w]-hx,X[w+1]-hy,X[w+2]-hz))}}
 else{p.g.updateMatrixWorld(true);const inv=p.g.matrixWorld.clone().invert(),M=new T.Matrix4;p.g.traverse(o=>{if(!o.isMesh)return;M.multiplyMatrices(inv,o.matrixWorld);const Q=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:Q.count,k=i=>I?I.getX(i):i;for(let i=0;i<n;i+=3)f(a.fromBufferAttribute(Q,k(i)).applyMatrix4(M),b.fromBufferAttribute(Q,k(i+1)).applyMatrix4(M),d.fromBufferAttribute(Q,k(i+2)).applyMatrix4(M))})}}
/* footprint: which floor cells it fills, for walls, walking and the contact shadow */
function foot(p){if(p.foot)return p.foot;const pad=5,w=Math.ceil(p.hx*2/RES)+2*pad+1,h=Math.ceil(p.hy*2/RES)+2*pad+1,H=new Float32Array(w*h).fill(9),body=new Uint8Array(w*h),walk=[],ox=-p.hx-pad*RES,oy=-p.hy-pad*RES,wk=new Uint8Array(w*h);
 tris(p,(a,b,d)=>{const L=Math.max(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),Math.hypot(d.x-a.x,d.y-a.y,d.z-a.z),Math.hypot(d.x-b.x,d.y-b.y,d.z-b.z)),n=Math.min(80,Math.ceil(L/.045)||1);
  for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const u=i/n,v=j/n,t=1-u-v,x=a.x*t+b.x*u+d.x*v,y=a.y*t+b.y*u+d.y*v,z=a.z*t+b.z*u+d.z*v,k=Math.floor((y-oy)/RES)*w+Math.floor((x-ox)/RES);if(k<0||k>=H.length)continue;if(z<H[k])H[k]=z;if(z>.10&&z<1.9)body[k]=1;if(z>.26&&z<1.72)wk[k]=1}});
 let sh=Float32Array.from(H,z=>z>8?0:.80*Math.exp(-Math.max(0,z)/.20));if(p.kind==='rug')sh.fill(0);
 for(let r=0;r<2;r++){const o=new Float32Array(sh.length);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let s=0;for(let q=-1;q<2;q++)for(let e=-1;e<2;e++)s+=sh[(y+q)*w+x+e];o[y*w+x]=s/9}sh=o}
 const cells=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const k=y*w+x,X=ox+(x+.5)*RES,Y=oy+(y+.5)*RES;if(wk[k])walk.push(X,Y);if(body[k]&&(p.hx<.2||p.hy<.2||body[k-1]&&body[k+1]&&body[k-w]&&body[k+w]))cells.push(X,Y)}   // the outermost ring may touch a wall
 return p.foot={w,h,ox,oy,sh,walk,cells}}
/* ---------- giving a piece its own mesh ---------- */
async function detach(p){if(p.g)return p.g;if(p.busy)return p.busy;return p.busy=(async()=>{foot(p);const g=new T.Group,gg=new T.Group;p.u={};
  for(const q of p.src){const src=q.me.geometry;if(!q.keep)q.keep=src.index.array.slice(q.s,q.s+q.n);if(!p.u[q.m]){const m0=q.me.material,cl=new T.Color(...S.mats[q.m].color);p.u[q.m]={eGain:{value:new V3(1,1,1)},eTint:{value:new T.Color(1,1,1)},eDye:{value:0},mean:Math.max(.004,mean(m0.map)*lum(cl))}}}
  p.room=roomOf(p);const mats=await Promise.all(p.src.map(q=>material(q.m,q.z,ed(p))));const o=p.home0||p.home;
  p.src.forEach((q,i)=>{const src=q.me.geometry,n=new T.BufferGeometry;for(const k in src.attributes)n.setAttribute(k,src.attributes[k]);n.setIndex(new T.BufferAttribute(q.keep,1));n.boundingSphere=new T.Sphere(new V3(o[0],o[1],o[2]+p.h/2),Math.hypot(p.hx,p.hy,p.h/2)+.05);n.boundingBox=new T.Box3(new V3(o[0]-p.hx-.02,o[1]-p.hy-.02,o[2]-.02),new V3(o[0]+p.hx+.02,o[1]+p.hy+.02,o[2]+p.h+.02));
   const m=new T.Mesh(n,mats[i]);m.position.set(-o[0],-o[1],-o[2]);m.userData={p,m:q.m,z:q.z};(q.gl?gg:g).add(m)});
  if(!p.copy)for(const q of p.src){const I=q.me.geometry.index;I.array.fill(0,q.s,q.s+q.n);I.addUpdateRange(q.s,q.n);I.needsUpdate=true}
  p.g=g;p.gg=gg;A.add(g);G.add(gg);p.l0=avg(lightAt({...p,x:o[0],y:o[1],z:o[2],l:o[3],yaw:0}));put(p);return g})()}
const ed=p=>({id:p.id,room:p.room,u:p.u});
/* ---------- added furniture: lit from the light grid ---------- */
const loader=new GLTFLoader,GC={};
function litPatch(m,p,h){const u=p.u;m.onBeforeCompile=s=>{const pr=PROBE[p.room];Object.assign(s.uniforms,pr.u,{eC:{value:p.cube},eZ:u.eZ,eH:{value:h},eTint:m.userData.t.eTint,eDye:m.userData.t.eDye});
  s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform vec3 eC[6];uniform float eZ,eH;uniform vec3 eTint;uniform float eDye;')
   .replace('#include <color_fragment>','#include <color_fragment>\nif(eDye>0.)diffuseColor.rgb=eTint*clamp(pow(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))/eDye,.6),.3,1.5);')
   .replace('#include <lights_fragment_maps>',`vec3 wN=inverseTransformDirection(geometryNormal,viewMatrix);vec3 w2=wN*wN;vec3 L=w2.x*(wN.x>0.?eC[0]:eC[1])+w2.y*(wN.y>0.?eC[2]:eC[3])+w2.z*(wN.z>0.?eC[4]:eC[5]);
    float hh=clamp((vW.z-eZ)/.35,0.,1.);L*=mix(mix(.34,.62,clamp(wN.z*.5+.5,0.,1.)),1.,hh);irradiance+=L*PI;radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*clamp(dot(L,vec3(.3,.6,.1))*2.2+.10,0.,1.);`)};
 m.customProgramCacheKey=()=>'lit';m.envMap=PROBE[p.room].env;m.needsUpdate=true}
async function glb(key,buf){return GC[key]??=loader.parseAsync(buf||await unzip(`furn/${key}.json`),'').catch(e=>{delete GC[key];throw e})}
async function addPiece({id,key,name,kind,s=1,buf}){const q=await glb(key,buf),inner=q.scene.clone(true),g=new T.Group,t=new T.Group;t.rotation.x=Math.PI/2;t.scale.setScalar(s);t.add(inner);g.add(t);g.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(g,true),k=b.getCenter(new V3);t.position.set(-k.x,-k.y,-b.min.z);
 const p=base({id:id||'a_'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),key,name,kind,s,added:true,file:!!buf,g,gg:new T.Group,t,hx:(b.max.x-b.min.x)/2,hy:(b.max.y-b.min.y)/2,h:b.max.z-b.min.z,zoff:0,room:'great',cube:Array.from({length:6},()=>new V3),u:{eZ:{value:0}},home:null});
 const map=new Map;p.groups=[];g.traverse(o=>{if(!o.isMesh)return;const n=(o.geometry.index||o.geometry.attributes.position).count,ms=[o.material].flat().map(m0=>{if(!map.has(m0)){const m=m0.isMeshStandardMaterial?m0.clone():new T.MeshStandardMaterial({color:m0.color,map:m0.map});if(m0.isMeshPhysicalMaterial)m.transmission=0;if(m.map)m.map.anisotropy=8;m.userData={t:{eTint:{value:new T.Color(1,1,1)},eDye:{value:0},mean:Math.max(.004,mean(m.map)*lum(m.color))}};m.side=T.DoubleSide;map.set(m0,m);p.groups.push({name:m0.name,mats:[m],a:0})}const m=map.get(m0);p.groups.find(q=>q.mats[0]===m).a+=n;return m});o.material=Array.isArray(o.material)?ms:ms[0];o.userData.p=p});
 p.groups.sort((a,b)=>b.a-a.a);p.mats=[...map.values()];p.groups=p.groups.slice(0,4);p.groups.forEach((q,i,a)=>{let n=(q.name||'').toLowerCase().replace(key.toLowerCase(),'').replace(/[_\d.]+/g,' ').trim();q.name=a.length<2?'Color':/^[a-z ]{3,16}$/.test(n)?n[0].toUpperCase()+n.slice(1):'Part '+(i+1)});
 relit(p);A.add(g);return p}
function relit(p){for(const m of p.mats)litPatch(m,p,p.h)}
function sizeTo(p,s){const k=s/p.s;p.s=s;p.t.scale.setScalar(s);p.t.position.multiplyScalar(k);p.hx*=k;p.hy*=k;p.h*=k;p.foot=null}
function copyOf(p,id){const o=p.home0||p.home,q=base({id:id||'c_'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),of:p.id,name:p.name,kind:p.kind,copy:true,src:p.src.map(r=>({...r,keep:r.keep||r.me.geometry.index.array.slice(r.s,r.s+r.n)})),hx:p.hx,hy:p.hy,h:p.h,zoff:p.zoff,groups:p.groups,home0:o,home:null,x:p.x,y:p.y,z:p.z,l:p.l,yaw:p.yaw,foot:p.foot});return q}
/* ---------- placing ---------- */
function put(p){if(!p.g)return;for(const g of[p.g,p.gg]){g.position.set(p.x,p.y,p.z);g.rotation.z=p.yaw;g.visible=!p.off}
 const r=roomOf(p);if(r!==p.room){p.room=r;if(p.src)swapRoom(p);else relit(p)}
 const L=lightAt(p);if(p.src){const a=avg(L),same=p.home&&moved(p)<.01;for(const k in p.u)p.u[k].eGain.value.set(...[0,1,2].map(i=>same?1:Math.min(4,Math.max(.22,(a[i]+.004)/(p.l0[i]+.004)))))}
 else{for(let i=0;i<6;i++)p.cube[i].set(L[i*3],L[i*3+1],L[i*3+2]);p.u.eZ.value=p.z}}
c.onLight.push(Object.assign(g=>{PR=g;for(const p of list)if(p.g){if(p.src){const o=p.home0||p.home;p.l0=avg(lightAt({...p,x:o[0],y:o[1],z:o[2],l:o[3],yaw:0}))}put(p)}},{time:pr0.time}));
async function swapRoom(p){const r=p.room,L=[...p.g.children,...p.gg.children],m=await Promise.all(L.map(o=>material(o.userData.m,o.userData.z,ed(p))));if(p.room===r)L.forEach((o,i)=>o.material=m[i])}
const moved=p=>p.home?Math.hypot(p.x-p.home[0],p.y-p.home[1],p.z-p.home[2])+Math.abs(p.yaw)+(p.l!==p.home[3]?9:0):9;
const changed=p=>p.home?p.off||moved(p)>.01||Object.keys(p.col).length>0:!p.off;
const ground=p=>floorZ(p.x,p.y,p.l)+p.zoff+(p.kind==='rug'?.0015*(list.indexOf(p)%7):0);
const kids=p=>list.filter(q=>q.on===p.id&&!q.off);
function pose(p,x,y,yaw,z){const K=kids(p),dx=x-p.x,dy=y-p.y,a=yaw-p.yaw,co=Math.cos(a),s=Math.sin(a),ox=p.x,oy=p.y,oz=p.z;p.x=x;p.y=y;p.yaw=yaw;if(z!==undefined)p.z=z;else if(p.kind==='floor'||p.kind==='rug')p.z=ground(p);
 for(const k of K){const u=k.x-ox,v=k.y-oy;k.x=x+u*co-v*s;k.y=y+u*s+v*co;k.yaw+=a;k.z+=p.z-oz;k.l=p.l;put(k)}put(p)}
function hits(p,x,y,yaw,l){if(inStair(x,y)||raw(x,y,l)&&p.kind==='rug')return 999;const co=Math.cos(yaw),s=Math.sin(yaw);if(!l&&(x<0||x>17.8||y<0||y>7.7)){let a=99,b=-99;for(const[i,j]of[[0,0],[1,1],[1,-1],[-1,1],[-1,-1]]){const u=i*p.hx*.85,v=j*p.hy*.85,z=floorZ(x+u*co-v*s,y+u*s+v*co,0);a=Math.min(a,z);b=Math.max(b,z)}if(b-a>.45)return 999}   // half over a deck edge
 if(p.kind==='rug')return 0;const F=foot(p).cells;let n=0;for(let i=0;i<F.length;i+=2){const a=x+F[i]*co-F[i+1]*s,b=y+F[i]*s+F[i+1]*co;if(raw(a,b,l)||inStair(a,b))n++}return n}
const fits=(p,x,y,yaw,l=p.l)=>{const n=hits(p,x,y,yaw,l);return n<=2||n<=hits(p,p.x,p.y,p.yaw,p.l)&&n<900};
function slide(p,x,y){const n=Math.min(120,Math.max(1,Math.ceil(Math.hypot(x-p.x,y-p.y)/.045))),dx=(x-p.x)/n,dy=(y-p.y)/n;let a=p.x,b=p.y,ok=true;const w=p.x,v=p.y;let base=Math.max(2,hits(p,w,v,p.yaw,p.l));
 for(let i=0;i<n;i++){const t=(u,q)=>{const h=hits(p,u,q,p.yaw,p.l);if(h<=base&&h<900){base=Math.max(2,h);a=u;b=q;return true}return false};if(!t(a+dx,b+dy)){ok=false;if(!t(a+dx,b)&&!t(a,b+dy))break}}pose(p,a,b,p.yaw);return ok}
/* ---------- the floor picture: where light returns, where shadows fall ---------- */
const EM=new Uint8Array(MW*MH*4),et=new T.DataTexture(EM,MW,MH);et.minFilter=et.magFilter=T.LinearFilter;EU.eMask.value=et;EU.eBox.value.set(BX,BY,MW*RES,MH*RES);
let maskDue=false,used=false;
function mask(){maskDue=false;const act=list.filter(p=>p.home?p.off||moved(p)>.01:!p.off);if(!act.length&&!used)return;used=true;EM.fill(0);EU.eOn.value=act.length?1:0;
 const area=(x0,y0,x1,y1,f)=>{const i0=Math.max(0,Math.floor((x0-BX)/RES)),i1=Math.min(MW-1,Math.ceil((x1-BX)/RES)),j0=Math.max(0,Math.floor((y0-BY)/RES)),j1=Math.min(MH-1,Math.ceil((y1-BY)/RES));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)f((j*MW+i)*4,BX+(i+.5)*RES,BY+(j+.5)*RES)};
 const gone=act.filter(p=>p.home),stay=list.filter(p=>p.home&&p.kind==='floor'&&!p.off&&moved(p)<=.01);
 for(const p of gone){const[hx,hy,,l]=p.home,r=p.kind==='rug'||p.kind==='top'||p.kind==='wall'?.28:.95,q=p.kind==='rug'||p.kind==='top'?.04:.2;
  area(hx-p.hx-r,hy-p.hy-r,hx+p.hx+r,hy+p.hy+r,(k,x,y)=>{const d=Math.hypot(Math.max(0,Math.abs(x-hx)-p.hx),Math.max(0,Math.abs(y-hy)-p.hy));let w=1-Math.min(1,Math.max(0,(d-q)/(r-q)));w=w*w*(3-2*w)*255;if(w>EM[k+l])EM[k+l]=w;if(!l&&p.kind!=='floor'&&p.home[2]+p.h>2.4&&w>EM[k+1])EM[k+1]=w})}
 if(gone.length)for(const p of stay){const[hx,hy,,l]=p.home,F=foot(p);for(let j=0;j<F.h;j++)for(let i=0;i<F.w;i++){const v=F.sh[j*F.w+i];if(v<.02)continue;const a=Math.floor((hx+F.ox+(i+.5)*RES-BX)/RES),b=Math.floor((hy+F.oy+(j+.5)*RES-BY)/RES);if(a<0||b<0||a>=MW||b>=MH)continue;const k=(b*MW+a)*4+l;if(EM[k])EM[k]*=1-Math.min(1,v*3)}}
 for(const p of act){if(p.off||p.kind==='wall'||p.kind==='fixed'||p.kind==='rug'||p.on||p.z-floorZ(p.x,p.y,p.l)>.2)continue;const F=foot(p),co=Math.cos(p.yaw),s=Math.sin(p.yaw),r=Math.hypot(F.w,F.h)*RES/2,l=p.l;
  area(p.x-r,p.y-r,p.x+r,p.y+r,(k,x,y)=>{const u=x-p.x,v=y-p.y,a=(u*co+v*s-F.ox)/RES-.5,b=(-u*s+v*co-F.oy)/RES-.5,i=Math.floor(a),j=Math.floor(b);if(i<0||j<0||i>F.w-2||j>F.h-2)return;const e=a-i,g=b-j,m=j*F.w+i,w=((F.sh[m]*(1-e)+F.sh[m+1]*e)*(1-g)+(F.sh[m+F.w]*(1-e)+F.sh[m+F.w+1]*e)*g)*255;if(w>EM[k+2+l])EM[k+2+l]=w})}
 et.needsUpdate=true}
const DISC=[];for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)if(i*i+j*j<=17)DISC.push([i,j]);
function walkMap(){const any=list.some(p=>p.home?p.off||moved(p)>.01:!p.off);if(!any){WM.set(W0);return}
 for(let i=0;i<WM.length;i+=4){WM[i]=WE[i];WM[i+1]=WE[i+1]}
 for(const p of list){if(p.off||p.kind==='rug'||p.kind==='built')continue;const F=foot(p).walk,co=Math.cos(p.yaw),s=Math.sin(p.yaw),l=p.l;if(p.z-floorZ(p.x,p.y,l)>1)continue;for(let i=0;i<F.length;i+=2){const a=Math.floor((p.x+F[i]*co-F[i+1]*s+14)/RES),b=Math.floor((p.y+F[i]*s+F[i+1]*co+26)/RES);for(const[u,v]of DISC){const k=((b+v)*NX+a+u)*4+l;if(k>=0&&k<WM.length)WM[k]=0}}}
 if(!free(P.x,P.y,P.l)){[P.x,P.y]=snap(P.x,P.y,P.l);P.tx=null}}
/* ---------- color ---------- */
function paint(p){p.groups.forEach((q,i)=>{const h=p.col[i];for(const m of q.mats){const u=p.src?p.u?.[m]:m.userData.t;if(!u)continue;u.eDye.value=h?u.mean:0;if(h)u.eTint.value.set(h)}})}
/* ---------- undo and saving ---------- */
const undo=[];const snapOf=p=>[p.id,p.x,p.y,p.z,p.l,p.yaw,p.off,{...p.col},p.on,p.s];
async function apply(a){for(const[id,x,y,z,l,yaw,off,col,on,s]of a){const p=by[id];if(!p)continue;if(p.src)await detach(p);if(p.added&&s!==p.s)sizeTo(p,s);Object.assign(p,{x,y,z,l,yaw,off,col:{...col},on});put(p);paint(p)}settle()}
const push=a=>{undo.push(a);if(undo.length>150)undo.shift()};
function settle(){mask();walkMap();save();ui()}
function save(){if(!ready)return;const n=v=>+v.toFixed(3),row=p=>[n(p.x),n(p.y),n(p.z),p.l,n(p.yaw),p.off?1:0,p.col,p.on,n(p.s)];
 const m={},a=[];for(const p of list){if(p.home){if(changed(p)||p.on!==(p.on0||null))m[p.id]=row(p)}else if(!p.off)a.push({id:p.id,key:p.key,of:p.of,name:p.name,kind:p.kind,file:p.file?1:0,r:row(p)})}
 try{if(Object.keys(m).length||a.length)localStorage.setItem(KEY,JSON.stringify({m,a}));else localStorage.removeItem(KEY)}catch{}}
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('lodge-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=async(k,v)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('f',v?'readwrite':'readonly').objectStore('f'),r=v?t.put(v,k):t.get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})};
async function restore(){let d;try{d=JSON.parse(localStorage.getItem(KEY))}catch{}if(!d)return 0;const good=r=>Array.isArray(r)&&[0,1,2,3,4].every(i=>Number.isFinite(r[i]));let lost=0;const rows=[];
 for(const a of d.a||[]){if(!good(a.r))continue;try{if(a.of){if(by[a.of])copyOf(by[a.of],a.id);else continue}else if(a.file){const b=await store(a.key);if(!b){lost++;continue}await addPiece({id:a.id,key:a.key,name:a.name,kind:a.kind,s:a.r[8]||1,buf:b})}else{const q=CAT.find(q=>q.id===a.key);if(!q)continue;await addPiece({id:a.id,key:a.key,name:q.n,kind:q.rug?'rug':q.p?'top':'floor',s:q.s})}rows.push([a.id,...a.r])}catch(e){console.warn(e);lost++}}
 for(const k in d.m||{})if(by[k]&&good(d.m[k]))rows.push([k,...d.m[k]]);
 await apply(rows.map(r=>[r[0],r[1],r[2],r[3],r[4]?1:0,r[5],!!r[6],Object.fromEntries(Object.entries(r[7]||{}).filter(([,v])=>/^#[0-9a-f]{6}$/i.test(v))),by[r[8]]?r[8]:null,r[9]||1]));return rows.length&&!lost?1:lost?-1:0}
/* ---------- picking ---------- */
const ray=new T.Raycaster,ptr=new T.Vector2;let sel=null,drag=null,part=0,hover=null,on=false,top=null,tv={x:9,y:5,h:15,l:0},press=null,pinch=null;const fingers=new Map;
function aim(e){ptr.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);const k=top||cam;k.updateMatrixWorld();ray.setFromCamera(ptr,k);ray.near=0;ray.far=60}
const lo=new T.Ray,im=new T.Matrix4,bx=new T.Box3,ht=new V3,nn=new V3;
function hitPiece(p,max){const m=im.compose(new V3(p.x,p.y,p.z),new T.Quaternion().setFromAxisAngle(new V3(0,0,1),p.yaw),new V3(1,1,1)).invert();lo.copy(ray.ray).applyMatrix4(m);bx.min.set(-p.hx-.03,-p.hy-.03,-.03);bx.max.set(p.hx+.03,p.hy+.03,p.h+.03);if(!lo.intersectBox(bx,ht)&&!bx.containsPoint(lo.origin))return null;if(!bx.containsPoint(lo.origin)&&ht.distanceTo(lo.origin)>max)return null;
 let best=max,nz=0;const near=top?0:cam.near;tris(p,(a,b,d)=>{if(lo.intersectTriangle(a,b,d,false,ht)){const t=ht.distanceTo(lo.origin);if(t<best&&t>near){best=t;nn.subVectors(b,a).cross(d.clone().sub(a)).normalize();nz=Math.abs(nn.z)}}});return best<max?{t:best,nz}:null}
function wallHit(max){const o=ray.far;ray.far=max;let h=null;for(const m of c.solid){if(!m.visible)continue;const q=ray.intersectObject(m,false)[0];if(q&&q.distance<ray.far){h=q;ray.far=q.distance}}ray.far=o;return h}
const usable=p=>!p.off&&(!top||p.l===tv.l);
function pick(e,skip,solid=true){aim(e);let best=null,t=60;for(const p of list){if(!usable(p)||p===skip||skip&&p.on===skip.id)continue;const h=hitPiece(p,t);if(h){t=h.t;best={p,t,nz:h.nz}}}
 if(best&&solid&&wallHit(t-.04))return null;if(best)best.at=ray.ray.at(best.t,new V3);return best}
const plane=(n,k)=>ray.ray.intersectPlane(new T.Plane(n,k),new V3);
function select(p){if(p!==sel)part=0;sel=p;ui()}
/* ---------- pointer ---------- */
const E={snapTo,backOf,straighten,swapFor,set swapP(v){swapP=v},get snapOn(){return snapOn},get top(){return top},get list(){return list},get sel(){return sel},by,select,apply,detach,slide,fits,hits,pose,settle,mask,undo,snapOf,addPiece,copyOf,foot,pick,lightAt,roomOf,
 down(e){if(!on)return false;fingers.set(e.pointerId,[e.clientX,e.clientY]);if(top&&fingers.size===2){end();press=null;const[a,b]=[...fingers.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),h:tv.h};return true}
  const joy=e.pointerType==='touch'&&!top&&e.clientX<innerWidth*.42&&e.clientY>innerHeight*.35,h=e.button?null:pick(e);press={id:e.pointerId,x:e.clientX,y:e.clientY,h,far:false,tx:tv.x,ty:tv.y,t:performance.now()};
  if(h&&h.p.kind!=='built'&&h.p.kind!=='fixed'&&(!joy||h.p===sel)){grab(h);cv.setPointerCapture(e.pointerId);cv.focus({preventScroll:true});return true}
  if(top){cv.setPointerCapture(e.pointerId);cv.focus({preventScroll:true});return true}return false},
 move(e){if(!on)return false;if(fingers.has(e.pointerId))fingers.set(e.pointerId,[e.clientX,e.clientY]);if(pinch&&fingers.size===2){const[a,b]=[...fingers.values()];tv.h=Math.min(48,Math.max(3,pinch.h*pinch.d/Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1]))));return true}
  if(!press){hoverE=e;return false}if(e.pointerId!==press.id)return false;if(!press.far&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>5)press.far=true;
  if(press.grab){if(press.far)dragE=e;return true}if(top){if(press.far){const k=tv.h/innerHeight;tv.x=press.tx-(e.clientX-press.x)*k;tv.y=press.ty+(e.clientY-press.y)*k}return true}return false},
 up(e){if(!on)return false;fingers.delete(e.pointerId);if(fingers.size<2)pinch=null;if(!press||e.pointerId!==press.id)return false;const q=press;press=null;if(q.grab){if(dragE){dragTo(dragE);dragE=null}if(!q.far&&e.type==='pointerup')select(q.h.p===sel?null:q.h.p);end();return true}if(top){if(!q.far)select(q.h?.p||null);return true}q.done=true;last=q;return false},
 tap(){if(!on)return false;const q=last;last=null;if(q?.h){select(q.h.p===sel?null:q.h.p);return true}if(sel){select(null);return true}return false},
 wheel(e){if(!on)return false;if(top){tv.h=Math.min(48,Math.max(3,tv.h*Math.exp(e.deltaY*.0012)));return true}if(sel&&turnable(sel)&&!drag){if(performance.now()-wt>70){wt=performance.now();turn(Math.sign(e.deltaY)*-15)}return true}return false},
 key(e){if(!on)return false;if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();back();return true}if(e.ctrlKey||e.metaKey||e.altKey)return true;if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter'))return false;
  if(e.code==='Escape'){if(!$('ecat').hidden)cat(false);else select(null);return true}if(sel&&(e.code==='Delete'||e.code==='Backspace')){e.preventDefault();del();return true}if(sel&&turnable(sel)&&(e.code==='KeyQ'||e.code==='KeyE')){turn(e.code==='KeyQ'?15:-15);return true}
  if(top){const k=tv.h*.06,m={ArrowUp:[0,k],KeyW:[0,k],ArrowDown:[0,-k],KeyS:[0,-k],ArrowLeft:[-k,0],KeyA:[-k,0],ArrowRight:[k,0],KeyD:[k,0]}[e.code];if(m){e.preventDefault();tv.x+=m[0];tv.y+=m[1]}return true}return false},
 size(){},tick,open};
let dragE=null,hoverE=null,hoverT=0,last=null,wt=0;
function grab(h){press.grab=true;const p=h.p;let o;if(p.kind==='wall'){const ax=p.hx<p.hy?new V3(1,0,0):new V3(0,1,0);press.n=ax;press.k=-ax.dot(h.at);o=h.at}else if(top)o=h.at;else{const y=Math.min(h.at.z,floorZ(p.x,p.y,p.l)+.75);press.z=p.kind==='top'?h.at.z:y;o=plane(new V3(0,0,1),-press.z)||h.at}press.o=[p.x-o.x,p.y-o.y,p.z-o.z]}
let busy=false;
async function dragTo(e){const q=press||drag?.q;if(!q||busy)return;const p=q.h.p;if(!drag){busy=true;const snaps=[p,...kids(p)].map(snapOf);for(const k of[p,...kids(p)])if(k.src)await detach(k);busy=false;if(!press&&!dragE)return;drag={p,snaps,q};sel=p;if(snapOn&&(p.kind==='floor'||p.kind==='rug')){const k=square(p.yaw);if(Math.abs(p.yaw-k)>.001&&Math.abs(p.yaw-k)<12*rad&&fits(p,p.x,p.y,k))pose(p,p.x,p.y,k)}ui()}
 if(p.kind==='wall'){aim(e);const o=plane(q.n,q.k);if(!o||o.distanceTo(ray.ray.origin)>14)return;const f=p.l?3:0,x=q.n.x?p.x:o.x+q.o[0],y=q.n.x?o.y+q.o[1]:p.y,b=PROBE[roomOf(p)]?.b,cl=(v,a,z)=>a<z?Math.min(z,Math.max(a,v)):v;pose(p,q.n.x?x:b?cl(x,b[0].x+p.hx,b[1].x-p.hx):x,q.n.x&&b?cl(y,b[0].y+p.hy,b[1].y-p.hy):y,p.yaw,top?p.z:cl(o.z+q.o[2],f+.02,f+(roomOf(p)==='great'?5:2.7)-p.h))}
 else if(p.kind==='top'){const h=pick(e,p,false),w=wallHit(h?h.t:60);let at=null,host=null;if(w){const n=w.face.normal;if(Math.abs(n.z)>.7&&w.point.z<(p.l?5:2.2))at=w.point}else if(h&&h.nz>.7){at=h.at;host=h.p.kind==='rug'||h.p.kind==='built'?null:h.p.id}if(!at||!top&&at.distanceTo(cam.position)>9)return;p.l=at.z>2.8?1:0;p.on=host&&host!==p.id?host:null;pose(p,at.x,at.y,p.yaw,at.z+.002)}
 else{aim(e);const o=plane(new V3(0,0,1),top?-(tv.l?3:0):-q.z);if(!o||!top&&(ray.ray.direction.z>-.015||o.distanceTo(cam.position)>(roomOf(p)==='out'?18:9)))return;const t=snapTo(p,o.x+q.o[0],o.y+q.o[1]);ring.material.color.set(slide(p,t[0],t[1])?0xffc27a:0xff6a4a);if(Math.hypot(p.x-t[0],p.y-t[1])>.02)guides([])}
 maskDue=true}
function end(){if(drag){if(drag.snaps.some(s=>{const p=by[s[0]];return Math.hypot(p.x-s[1],p.y-s[2],p.z-s[3])>.003}))push(drag.snaps);drag=null;settle()}dragE=null;guides([]);ring.material.color.set(0xffc27a)}
/* ---------- grid, centering guides, swapping ---------- */
const FT=.3048,STEP=FT/4,gridRound=v=>Math.round(v/STEP)*STEP,square=a=>Math.round(a/(Math.PI/2))*Math.PI/2,isSquare=p=>Math.abs(p.yaw-square(p.yaw))<.01;
let snapOn=true;try{snapOn=localStorage.getItem('lodge-grid')!=='0'}catch{}
const ext=(p,yaw=p.yaw)=>{const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));return[p.hx*c+p.hy*s,p.hx*s+p.hy*c]};
/* things worth lining up with: other pieces, rugs and the room */
function anchors(p){const L=[];for(const q of list){if(q===p||q.on===p.id||q.kind!=='floor'&&q.kind!=='rug')continue;const n=q.name.toLowerCase();
  if(!q.off&&q.l===p.l&&isSquare(q)&&Math.max(q.hx,q.hy)>.3){const[a,b]=ext(q);L.push({x:q.x,y:q.y,a,b,n:'the '+n})}}
 const r=PROBE[roomOf(p)];if(r?.b&&roomOf(p)!=='out')L.push({x:(r.b[0].x+r.b[1].x)/2,y:(r.b[0].y+r.b[1].y)/2,a:0,b:0,n:'the room',room:1});return L}
let gsay='';
function snapTo(p,x,y){if(!snapOn||p.kind!=='floor'&&p.kind!=='rug')return[x,y];const sq=isSquare(p),[ea,eb]=ext(p),L=anchors(p).filter(q=>q.room||Math.hypot(q.x-x,q.y-y)<4.5),g=[],best={};
 for(const k of['x','y']){const v=k==='x'?x:y,e=k==='x'?ea:eb,E=k==='x'?'a':'b';let d0=9,h=null;
  for(const q of L){const d=Math.abs(q[k]-v);if(d<.06&&d<d0){d0=d;h={v:q[k],q,c:1}}}
  if(!h&&sq)for(const q of L)if(!q.room)for(const s of[-1,1])for(const t of[-1,1]){const w=q[k]+s*q[E]-t*e,d=Math.abs(w-v);if(d<.05&&d<d0){d0=d;h={v:w,q,line:q[k]+s*q[E]}}}
  best[k]=h}
 const X=best.x?best.x.v:gridRound(x),Y=best.y?best.y.v:gridRound(y);
 if(best.x){const q=best.x.q,u=best.x.line??X;g.push([u,Math.min(Y-eb,q.y-q.b)-.15,u,Math.max(Y+eb,q.y+q.b)+.15])}if(best.y){const q=best.y.q,u=best.y.line??Y;g.push([Math.min(X-ea,q.x-q.a)-.15,u,Math.max(X+ea,q.x+q.a)+.15,u])}
 guides(g,p);const c=['x','y'].filter(k=>best[k]?.c).map(k=>best[k].q),t=!c.length?'':'Centered on '+[...new Set(c.map(q=>q.n))].join(' and ');if(t!==gsay){gsay=t;if(t)say(t)}return[X,Y]}
const gm=new T.LineBasicMaterial({color:0x59e0d0,depthTest:false,transparent:true}),gl=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(12),3)),gm);gl.frustumCulled=false;gl.renderOrder=21;gl.visible=false;G.add(gl);
function guides(g,p){gl.visible=g.length>0;if(!g.length){gsay='';return}const q=gl.geometry.attributes.position,z=p.z+.035;for(let i=0;i<2;i++){const s=g[i]||g[0];q.setXYZ(i*2,s[0],s[1],z);q.setXYZ(i*2+1,s[2],s[3],z)}q.needsUpdate=true}
/* the floor grid: one-foot squares measured from the house walls, only where there is open floor */
const GR=[];function gridOf(l){if(GR[l])return GR[l];const a=[],n=(x,y)=>!raw(x,y,l)&&!inStair(x,y),nx=Math.round(22/FT),ny=Math.round(18/FT);
 for(let i=-6;i<nx;i++)for(let j=-6;j<ny;j++){const x=i*FT,y=j*FT;for(const[u,v]of[[FT,0],[0,FT]]){if(!n(x+u/2+.01,y+v/2+.01)||!n(x+u*.1+.01,y+v*.1+.01)||!n(x+u*.9+.01,y+v*.9+.01))continue;const z0=floorZ(x+.01,y+.01,l),z1=floorZ(x+u+.01,y+v+.01,l);if(Math.abs(z0-z1)>.05||z0<l*3-.4)continue;a.push(x,y,z0+.018,x+u,y+v,z1+.018)}}
 const m=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(a,3)),new T.LineBasicMaterial({color:0xfff3dc,transparent:true,opacity:.2,depthWrite:false}));m.renderOrder=5;G.add(m);return GR[l]=m}
function showGrid(){const l=top?tv.l:P.l,v=on&&snapOn;if(v)gridOf(l);GR.forEach((m,i)=>m.visible=v&&i===l)}
$('esnap').onclick=()=>{snapOn=!snapOn;try{localStorage.setItem('lodge-grid',snapOn?'1':'0')}catch{}$('esnap').setAttribute('aria-pressed',snapOn);guides([]);showGrid();say(snapOn?'Grid on. Pieces snap to the grid, the room and each other.':'Grid off. Pieces move freely.')};$('esnap').setAttribute('aria-pressed',snapOn);
async function straighten(){const p=sel;if(!p)return;const s=[p,...kids(p)].map(snapOf),a=square(p.yaw);for(const k of[p,...kids(p)])if(k.src)await detach(k);for(const r of[0,.08,.16,.26,.4])for(let i=0;i<(r?12:1);i++){const x=p.x+r*Math.cos(i*30*rad),y=p.y+r*Math.sin(i*30*rad);if(fits(p,x,y,a)){pose(p,x,y,a);push(s);return settle()}}say('No room to straighten it here')}
/* which way a piece faces: its back is the side that carries the height */
function backOf(p){if(p.back!==undefined)return p.back;let x=0,y=0,w=0;tris(p,(a,b,d)=>{const z=(a.z+b.z+d.z)/3;if(z<p.h*.72)return;const A=b.clone().sub(a).cross(d.clone().sub(a)).length();x+=(a.x+b.x+d.x)/3*A;y+=(a.y+b.y+d.y)/3*A;w+=A});x/=w||1;y/=w||1;const u=x/p.hx,v=y/p.hy;return p.back=Math.max(Math.abs(u),Math.abs(v))<.16?null:Math.abs(u)>Math.abs(v)?(u>0?0:Math.PI):(v>0?1:-1)*Math.PI/2}
let swapP=null;
async function swapFor(o){const q=swapP,p=await addPiece(o);p.l=q.l;const a=backOf(q),b=backOf(p);let yaw=a!==null&&b!==null?q.yaw+a-b:q.yaw+((q.hx>q.hy)===(p.hx>p.hy)?0:Math.PI/2);yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));if(snapOn&&Math.abs(yaw-square(yaw))<.02)yaw=square(yaw);
 const K=[q,...kids(q)],s=K.map(snapOf);for(const k of K)if(k.src)await detach(k);
 for(const r of[0,.08,.16,.26,.4,.6])for(let i=0;i<(r?16:1);i++){const x=q.x+r*Math.cos(i*22.5*rad),y=q.y+r*Math.sin(i*22.5*rad);if(hits(p,x,y,yaw,q.l)>2)continue;for(const k of K){k.off=true;put(k)}pose(p,x,y,yaw);push([...s,[...snapOf(p).slice(0,6),true,{},null,p.s]]);swapP=null;sel=p;part=0;cat(false);settle();say(`${q.name} swapped for ${p.name}`);return}
 p.off=true;put(p);say(p.name+' is too big for that spot')}
/* ---------- actions ---------- */
const turnable=p=>p.kind==='floor'||p.kind==='rug'||p.kind==='top';
async function turn(deg){const p=sel;if(!p||!turnable(p))return;const s=[p,...kids(p)].map(snapOf);for(const k of[p,...kids(p)])if(k.src)await detach(k);const k0=p.yaw/rad/15,a=snapOn?(deg>0?Math.floor(k0+1.07):Math.ceil(k0-1.07))*15*rad:p.yaw+deg*rad;
 if(p.kind==='top'){pose(p,p.x,p.y,a,p.z);push(s);return settle()}
 for(const r of[0,.08,.16,.26,.4,.6])for(let i=0;i<(r?12:1);i++){const x=p.x+r*Math.cos(i*30*rad),y=p.y+r*Math.sin(i*30*rad);if(fits(p,x,y,a)){pose(p,x,y,a);push(s);return settle()}}say('No room to turn it here')}
async function del(){const p=sel;if(!p||p.kind==='built')return;const K=[p,...kids(p)],s=K.map(snapOf);for(const k of K)if(k.src)await detach(k);for(const k of K){k.off=true;put(k)}push(s);sel=null;settle();say(p.name+' deleted. Undo brings it back.')}
function open_(p,x,y,yaw,l){if(p.kind==='rug')return true;const F=foot(p).cells,co=Math.cos(yaw),s=Math.sin(yaw),R=Math.hypot(p.hx,p.hy);for(const q of list){if(q===p||q.off||q.l!==l||q.kind!=='floor'||Math.hypot(q.x-x,q.y-y)>R+Math.hypot(q.hx,q.hy))continue;const c2=Math.cos(q.yaw),s2=Math.sin(q.yaw);for(let i=0;i<F.length;i+=6){const u=x+F[i]*co-F[i+1]*s-q.x,v=y+F[i]*s+F[i+1]*co-q.y;if(Math.abs(u*c2+v*s2)<q.hx+.04&&Math.abs(-u*s2+v*c2)<q.hy+.04)return false}}return true}
function spot(p,yaw){if(top){const l=p.l=tv.l;for(let r=0;r<6;r+=.2)for(let i=0;i<(r?20:1);i++){const x=tv.x+r*Math.cos(i*18*rad),y=tv.y+r*Math.sin(i*18*rad);if(hits(p,x,y,yaw,l)<=2&&!raw(x,y,l)&&open_(p,x,y,yaw,l))return[x,y]}return null}
 const l=P.l,R0=Math.max(p.hx,p.hy)+.75;p.l=l;const seen=(x,y)=>{const n=Math.ceil(Math.hypot(x-P.x,y-P.y)/.08);for(let i=1;i<n;i++)if(raw(P.x+(x-P.x)*i/n,P.y+(y-P.y)*i/n,l))return false;return true};
 for(const turnBy of[0,Math.PI/2])for(let r=R0;r<R0+5.5;r+=.2)for(const a of[0,.2,-.2,.4,-.4,.65,-.65,.95,-.95]){const x=P.x+Math.cos(P.yaw+a)*r,y=P.y+Math.sin(P.yaw+a)*r;if(!raw(x,y,l)&&hits(p,x,y,yaw+turnBy,l)<=2&&seen(x,y)&&roomOf({x,y,l})===roomOf(P)&&open_(p,x,y,yaw+turnBy,l))return[x,y,yaw+turnBy]}
 for(const strict of[true,false])for(let r=.9;r<6;r+=.2)for(let i=0;i<20;i++){const x=P.x+r*Math.cos(P.yaw+i*18*rad),y=P.y+r*Math.sin(P.yaw+i*18*rad);if(!raw(x,y,l)&&hits(p,x,y,yaw,l)<=2&&roomOf({x,y,l})===roomOf(P)&&(!strict||open_(p,x,y,yaw,l)&&seen(x,y)))return[x,y,yaw]}return null}
async function bring(p,fresh){const K=[p,...kids(p)],s=fresh?[[...snapOf(p).slice(0,6),true,{...p.col},p.on,p.s]]:K.map(snapOf);for(const k of K)if(k.src)await detach(k);const l0=p.l;let yaw=top||!fresh?p.yaw:P.yaw+(p.added?-90:180)*rad;if(p.added&&!top)yaw=P.yaw-Math.PI/2;if(snapOn&&fresh)yaw=square(yaw);const o=spot(p,yaw);
 if(!o){p.l=l0;return false}for(const k of kids(p))k.l=p.l;if(snapOn&&p.kind!=='top'){const a=gridRound(o[0]),b=gridRound(o[1]);if(hits(p,a,b,o[2]??yaw,p.l)<=2){o[0]=a;o[1]=b}}const z0=p.z;pose(p,o[0],o[1],o[2]??yaw,p.kind==='top'?floorZ(o[0],o[1],p.l)+.002:undefined);if(p.kind==='top')p.on=null;push(s);if(!top)P.pitch=Math.min(P.pitch,-.18);return true}
async function addNew(o,btn){if(btn)btn.disabled=true;say('Adding '+o.name);try{if(swapP&&!swapP.off&&o.kind==='floor'){await swapFor(o);if(btn)btn.disabled=false;return}const p=await addPiece(o);if(!await bring(p,true)){p.off=true;put(p);say('No room here. Move to an open spot and try again.')}else{sel=p;settle();say(p.name+' added. Drag it into place.')}if(innerWidth<720)cat(false)}catch(e){console.error(e);say('That model did not load. Try again.')}if(btn)btn.disabled=false}
async function back(){const s=undo.pop();if(!s)return;await apply(s);if(sel?.off)select(null)}
/* ---------- panels ---------- */
let sayT;function say(t){const e=$('tip');e.textContent=t;e.style.opacity=1;clearTimeout(sayT);clearTimeout(c.U.tt);sayT=setTimeout(()=>e.style.opacity=0,3200)}
function ui(){$('epiece').hidden=!on||!sel;$('eundo').disabled=!undo.length;$('ereset').disabled=!list.some(changed);if(!sel||!on)return;const p=sel,mv=turnable(p);$('ename').textContent=p.name;for(const b of['eleft','eright','ehere','ecopy'])$(b).hidden=!mv;$('edel').hidden=p.kind==='built';const shop=p.added&&CAT.find(q=>q.id===p.key&&q.shop);$('esize').hidden=!p.added||!!shop;$('estraight').hidden=!(p.kind==='floor'||p.kind==='rug')||isSquare(p);$('eswap').hidden=p.kind!=='floor';$('eshop').hidden=!shop;if(shop){$('eshopt').textContent=`${shop.dims}.${shop.price?` ${shop.price} on ${shop.on}.`:''}`;$('eshopa').href=shop.url;$('eshopa').textContent='View at '+shop.shop}$('ecol').hidden=!p.groups.length;
 $('eparts').hidden=p.groups.length<2;$('eparts').replaceChildren(...p.groups.map((g,i)=>{const b=document.createElement('button');b.textContent=g.name;b.setAttribute('aria-pressed',i===part);b.onclick=()=>{part=i;ui();$('eparts').children[i].focus()};return b}));
 $('eorig').setAttribute('aria-pressed',!p.col[part]);[...$('esw').children].forEach((b,i)=>b.setAttribute('aria-pressed',p.col[part]===SW[i][1]))}
async function dye(h,live){const p=sel;if(!p)return;const k=part;if(!live||!dyeS)dyeS=[snapOf(p)];if(p.src)await detach(p);if(h)p.col[k]=h;else delete p.col[k];paint(p);if(!live){push(dyeS);dyeS=null;save();ui()}}
let dyeS=null;SW.forEach(([n,h])=>{const b=document.createElement('button');b.style.setProperty('--c',h);b.title=n;b.setAttribute('aria-label',n);b.onclick=()=>dye(h);$('esw').append(b)});$('eorig').onclick=()=>dye(null);
$('eany').oninput=e=>dye(e.target.value,true);$('eany').onchange=e=>{const s=dyeS;dye(e.target.value,true).then(()=>{push(s||dyeS);dyeS=null;save();ui()})};
$('estraight').onclick=straighten;$('eswap').onclick=()=>{const p=sel;cat(true);swapP=p;$('ecath').textContent='Swap '+p.name};$('eleft').onclick=()=>turn(15);$('eright').onclick=()=>turn(-15);$('edel').onclick=del;$('eundo').onclick=back;
$('ehere').onclick=async()=>{if(await bring(sel))settle();else say('No room here. Move to an open spot and try again.')};
$('ecopy').onclick=async()=>{const p=sel;let q;if(p.src)q=copyOf(p);else{q=await addPiece({key:p.key,name:p.name,kind:p.kind,s:p.s,buf:p.file?await store(p.key):undefined});q.file=p.file}q.col={...p.col};q.yaw=p.yaw;if(q.src)await detach(q);paint(q);if(await bring(q,true)){sel=q;settle();say('Copied. Drag it into place.')}else{q.off=true;put(q);say('No room here for a copy.')}};
const scale=k=>{const p=sel;if(!p?.added)return;push([snapOf(p)]);sizeTo(p,Math.min(p.s*3,Math.max(p.s/3,p.s*k)));put(p);settle()};$('esmall').onclick=()=>scale(1/1.1);$('ebig').onclick=()=>scale(1.1);
$('ereset').onclick=async()=>{const L=list.filter(p=>changed(p)||p.home&&p.on!==(p.on0||null));push(L.map(snapOf));select(null);await apply(L.map(p=>p.home?[p.id,...p.home.slice(0,4),0,false,{},p.on0||null,1]:[...snapOf(p).slice(0,6),true,p.col,p.on,p.s]));say('Everything is back where it was. Undo brings your layout back.')};
function setTop(v){end();select(null);const h=v?(tv.l=P.l,tv.x=Math.min(17,Math.max(1,P.x)),tv.y=Math.min(30,Math.max(3,P.y)),tv.h=Math.max(12,Math.min(16,18/innerWidth*innerHeight)),new T.OrthographicCamera(-1,1,1,-1,.01,40)):null;top=h;c.skyM.visible=!v;R.setClearColor(0x14100c,1);$('etop').setAttribute('aria-pressed',!!v);$('efloor').hidden=!v;$('efloor').textContent=tv.l?'Downstairs':'Upstairs';if(v){top.up.set(0,1,0);say('Drag furniture to move it. Drag the floor to pan, scroll to zoom.')}}
$('etop').onclick=()=>setTop(!top);$('efloor').onclick=()=>{tv.l=tv.l?0:1;select(null);$('efloor').textContent=tv.l?'Downstairs':'Upstairs'};
$('edone').onclick=()=>{setTop(false);cat(false);on=false;select(null);document.body.classList.remove('editing');showGrid();guides([]);$('ebar').hidden=true;cv.style.cursor='';ring.visible=false;$('tip').style.opacity=0;cv.focus()};
function open(){on=true;document.body.classList.add('editing');$('ebar').hidden=false;ui();say(phone?'Drag furniture to move it, tap it for more. Your layout is saved on this device.':'Drag furniture to move it, click it for more. Your layout is saved in this browser.');cv.focus()}
new ResizeObserver(()=>document.documentElement.style.setProperty('--eb',$('ebar').offsetHeight+'px')).observe($('ebar'));
let tab='All';const TH=CAT.filter(q=>!q.t),tabs=['All','Store items',...new Set(CAT.map(q=>q.c))];
function grid(){const q=$('eq').value.trim().toLowerCase(),L=CAT.filter(k=>(q||tab==='All'||k.c===tab||tab==='Store items'&&k.shop)&&(!q||(k.n+' '+k.c+' '+k.id+' '+(k.shop||'')).toLowerCase().includes(q)));[...$('etabs').children].forEach(b=>b.setAttribute('aria-pressed',b.textContent===tab&&!q));
 $('egrid').replaceChildren(...L.map(k=>{const b=document.createElement('button'),i=document.createElement('i'),n=TH.indexOf(k),f=v=>(v/.0254).toFixed(0);if(k.t)i.style.background=`url(furn/${k.t}) center/100px`;else i.style.backgroundPosition=`${-(n%10)*100}px ${-Math.floor(n/10)*100}px`;b.append(i,k.n);if(k.shop){const e=document.createElement('small');e.textContent=(k.shop+' '+k.price).trim();b.append(e)}b.title=`${k.n}, about ${f(k.d[0])} by ${f(k.d[1])} inches, ${f(k.d[2])} tall. By ${k.by}.`;b.onclick=()=>addNew({key:k.id,name:k.n,kind:k.rug?'rug':k.p?'top':'floor',s:k.s},b);return b}));if(!L.length){const p=document.createElement('p');p.textContent='Nothing matches. Try a simpler word, or add your own 3D file below.';$('egrid').append(p)}}
$('etabs').append(...tabs.map(t=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{tab=t;$('eq').value='';grid()};return b}));$('eq').oninput=grid;
function cat(o){swapP=null;$('ecath').textContent='Add furniture';$('ecat').hidden=!o;if(o){grid();if(!phone)$('eq').focus()}}$('eadd').onclick=()=>cat($('ecat').hidden);$('ecatx').onclick=()=>{cat(false);$('eadd').focus()};
$('efile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!/\.glb$/i.test(f.name))return say('Choose a file that ends in .glb');if(f.size>60e6)return say('That file is over 60 MB. Choose a smaller one.');const buf=await f.arrayBuffer(),key='f_'+Date.now().toString(36);
 try{const q=await glb(key,buf.slice(0)),b=new T.Box3().setFromObject(q.scene).getSize(new V3),m=Math.max(b.x,b.y,b.z);if(!(m>0))throw Error('empty');let s=1;while(m*s>6)s/=10;while(m*s<.06)s*=10;try{await store(key,buf)}catch{}const nm=f.name.replace(/\.glb$/i,'').replace(/[_-]+/g,' ').slice(0,28);await addNew({key,name:nm,kind:'floor',s,buf})}catch(x){console.warn(x);say('That file could not be read. It may use a compression this page does not support.')}};
/* ---------- every frame ---------- */
const rg=new T.BufferGeometry;rg.setAttribute('position',new T.BufferAttribute(new Float32Array(15),3));const ring=new T.Line(rg,new T.LineBasicMaterial({color:0xffc27a,depthTest:false,transparent:true}));ring.frustumCulled=false;ring.renderOrder=20;ring.visible=false;G.add(ring);
function tick(){if(!on)return;showGrid();const now=performance.now();if(dragE&&!busy){const e=dragE;dragE=null;dragTo(e)}if(maskDue)mask();
 if(hoverE&&!press&&now-hoverT>90&&hoverE.pointerType!=='touch'){hoverT=now;const h=pick(hoverE)?.p||null;hoverE=null;hover=h;cv.style.cursor=h?(h.kind==='built'||h.kind==='fixed'?'pointer':'grab'):''}
 const p=drag?.p||sel||(hover?.off?null:hover);ring.visible=!!p;if(p){const co=Math.cos(p.yaw),s=Math.sin(p.yaw),e=.04,q=rg.attributes.position;
  if(p.kind==='wall'||p.kind==='fixed'){const X=p.hx>p.hy;[[-1,0],[1,0],[1,1],[-1,1],[-1,0]].forEach(([a,b],i)=>q.setXYZ(i,p.x+(X?a*(p.hx+e):0),p.y+(X?0:a*(p.hy+e)),p.z+b*(p.h+e)-(b?0:e)))}
  else[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].forEach(([a,b],i)=>{const u=a*(p.hx+e),v=b*(p.hy+e);q.setXYZ(i,p.x+u*co-v*s,p.y+u*s+v*co,p.z+.03)});q.needsUpdate=true;ring.material.opacity=p===sel||drag?1:.55}
 if(top){const a=innerWidth/innerHeight,h=tv.h/2;top.left=-h*a;top.right=h*a;top.top=h;top.bottom=-h;const f=tv.l?3:0;top.position.set(tv.x,tv.y,f+(tv.l?2.05:2.35));top.lookAt(tv.x,tv.y,f-5);top.updateProjectionMatrix()}}
c.setED(E);const r=await restore();ready=true;undo.length=0;if(r<0)say('Some added pieces could not be loaded');ui();E.restored=r;return E}
