// Paint: click a wall, floor, ceiling or trim and give it another material or color. Loaded only when it is needed.
export default async function(c){
const {T,S,A,G,R,cam,cv,P,PROBE,zones,solid,lms,patch,zp,tex,recapture,phone}=c,$=i=>document.getElementById(i),KEY='lodge-paint-v1',V3=T.Vector3;
/* ---------- finishes: name, tile size in metres, roughness, surfaces they suit ---------- */
const IDS=['barn','bead','block','brick','carpet','check','cream','dark','greyw','herring','ledge','marble','oak','plaster','shiplap','slate','subway','walnut','whitebrick'];
const FIN={paint:['Smooth paint',.6,.72,.5],shiplap:['Shiplap',1.1,.55,.8],bead:['Vertical boards',1,.55,.8],plaster:['Plaster',3.2,.85,.7],brick:['Red brick',1,.92,1],whitebrick:['Pale brick',2,.92,1],ledge:['Stacked stone',1.5,.95,1],block:['Stone blocks',1.9,.95,1],barn:['Barn wood',1.8,.8,.8],greyw:['Dark grey boards',1.5,.75,.8],oak:['Light oak',1.7,.4,.5],walnut:['Walnut',1.7,.38,.5],dark:['Dark planks',2,.55,.7],herring:['Herringbone',3.4,.42,.6],cream:['Cream stone',1.5,.4,.5],slate:['Slate tile',2,.5,.7],check:['Checkered tile',3,.35,.5],marble:['White marble',1.2,.16,.5],subway:['White tile',.6,.16,.6],carpet:['Carpet',.5,1,1]};
const SUIT={wall:['paint','shiplap','bead','plaster','brick','whitebrick','ledge','block','barn','greyw','oak','walnut','subway','marble'],floor:['oak','walnut','dark','herring','greyw','barn','cream','slate','check','marble','subway','carpet'],ceiling:['paint','shiplap','bead','plaster','oak','walnut','barn','dark','greyw'],shower:['subway','marble','cream','slate','ledge','block'],trim:['paint']};
const ORIG={wall:'Pine boards',floor:'Original floor',ceiling:'Pine boards',shower:'Original tile',trim:'Original wood'};
const COL=[['White','#f4f1ea'],['Cream','#e9dcc3'],['Greige','#c9bfae'],['Light grey','#c5c8c8'],['Tan','#b9996f'],['Terracotta','#b0593a'],['Barn red','#7a2a22'],['Mustard','#c69a3a'],['Sage','#97a384'],['Forest','#3f5443'],['Sky','#a9c1cc'],['Lake blue','#4b7186'],['Navy','#26364f'],['Chocolate','#4c3527'],['Charcoal','#3b3b3c'],['Black','#1d1c1c']];
const LOOKS=[['Bright farmhouse',{wall:['shiplap','#f4f1ea'],ceiling:['paint','#f4f1ea'],floor:['oak']}],['Modern lodge',{wall:['paint','#ece6da'],floor:['walnut']}],['Moody lake house',{wall:['paint','#33475a'],ceiling:['walnut'],floor:['oak']}],['Mountain stone',{wall:['ledge'],floor:['dark']}]];
/* ---------- which surface does each triangle belong to ---------- */
const NAME={great:'Great room',stairs:'Stairs',walk:'Walkway',loft:'Loft',bed1:'Bedroom 1',bed2:'Bedroom 2',bed3:'Bedroom 3',bath1:'Bath 1',bath2:'Bath 2',bath3:'Bath 3',deckL:'Lower deck',deckU:'Upper deck',porch:'Front porch',ext:'Outside'};
const KIND={pine:'wall',siding:'wall',ceil:'ceiling',floor:'floor',deck:'floor',tile:'shower',mosaic:'shower',trim:'trim'},KN={wall:'wall',floor:'floor',ceiling:'ceiling',shower:'shower',trim:'trim'};
const F={},PM=[];                                                       // surfaces, paintable meshes
{const raw=[];for(const k in zones){const z=k.replace('~g','');if(k!==z||z==='greatf'||z==='kcab'||z==='terrain'||!zones[k].isGroup)continue;
  for(const me of zones[k].children){const m=me.userData.pm,kind=KIND[m];if(!kind||z==='ext'&&m==='trim'||z==='yard'&&m!=='deck'||z.startsWith('dr')||z.startsWith('cb'))continue;
   const X=me.geometry.attributes.position.array,I=me.geometry.index.array,n=I.length/3,sid=new Array(n),a=new V3,b=new V3,d=new V3,e=new V3,g={};PM.push(me);
   for(let t=0;t<n;t++){a.fromArray(X,I[t*3]*3);b.fromArray(X,I[t*3+1]*3);d.fromArray(X,I[t*3+2]*3);const x=(a.x+b.x+d.x)/3,y=(a.y+b.y+d.y)/3,h=(a.z+b.z+d.z)/3;e.subVectors(b,a).cross(new V3().subVectors(d,a));const ar=e.length()/2;e.normalize();
    let room=z==='greatf'?'great':z==='yard'?'deckL':z;
    if(z==='great'){if(x>12.54&&(h<2.95&&(kind==='wall'||h>.02)))room='stairs';else if(kind==='floor'&&h>2.5)room='walk'}
    if(z==='bath3'&&x>2.86)room='walk';if(z==='ext'&&m!=='siding')room='porch';
    let w='';if(kind==='wall'){const u=Math.abs(e.x),v=Math.abs(e.y),q=Math.abs(e.z);w=q>.6?'z':u>v?(e.x>0?'e':'w')+x.toFixed(1):(e.y>0?'n':'s')+y.toFixed(1);if(z==='great'&&room==='great'&&w[0]==='n'&&h>2.95)w+='u'}
    else if(kind==='ceiling')w=z==='great'?(h<3?'low':'high'):'';else if(kind==='shower')w=m==='mosaic'?'floor':'';
    const s=room+'|'+kind+'|'+w,q=g[s]??={a:0,lo:new V3(1e9,1e9,1e9),hi:new V3(-1e9,-1e9,-1e9),t:[]};q.a+=ar;for(const p of[a,b,d]){q.lo.min(p);q.hi.max(p)}q.t.push(t)}
   for(const s in g)raw.push({s,me,z,...g[s]})}}
 const by={};for(const q of raw){const b=by[q.s]??={s:q.s,a:0,lo:q.lo.clone(),hi:q.hi.clone(),q:[]};b.a+=q.a;b.lo.min(q.lo);b.hi.max(q.hi);b.q.push(q)}
 const dist=(a,b)=>Math.hypot(...['x','y','z'].map(k=>Math.max(0,a.lo[k]-b.hi[k],b.lo[k]-a.hi[k])));
 for(const s in by){const b=by[s],[room,kind]=s.split('|');let to=b;if(kind==='wall'&&b.a<1.5){let m=9;for(const k in by){const o=by[k];if(o===b||o.a<1.5||!k.startsWith(room+'|wall|'))continue;const d=dist(b,o);if(d<m){m=d;to=o}}}   // door jambs and thin edges go with the wall next to them
  const f=F[to.s]??={sid:to.s,room,kind,q:[]};f.q.push(...b.q)}
 for(const me of PM){me.userData.i0=me.geometry.index.array;me.userData.own=new Array(me.userData.i0.length/3);me.userData.map=null}
 for(const s in F)for(const q of F[s].q)for(const t of q.t)q.me.userData.own[t]=s}
const OPEN=['great','walk','stairs','loft'],same=(a,b)=>a===b||OPEN.includes(a)&&OPEN.includes(b);      // one open space
const title=f=>f.kind==='trim'?NAME[f.room]+' trim':f.kind==='shower'?NAME[f.room]+(f.sid.endsWith('floor')?' shower floor':' shower walls'):NAME[f.room]+' '+KN[f.kind];
/* ---------- materials and meshes ---------- */
const SZ={},ST={};
const lin=t=>{const g=new OffscreenCanvas(32,32).getContext('2d',{willReadFrequently:true});g.drawImage(t.image,0,0,32,32);const d=g.getImageData(0,0,32,32).data;let a=0;for(let i=0;i<d.length;i+=4)a+=.2126*(d[i]/255)**2.2+.7152*(d[i+1]/255)**2.2+.0722*(d[i+2]/255)**2.2;return Math.max(.01,a/1024)};
async function load(id){return SZ[id]??=(async()=>{const get=async(f,srgb)=>{if(!c.files[f]){const r=await fetch(f);if(!r.ok)throw Error(f);c.files[f]=await r.blob()}const t=await tex(f,srgb,phone?512:2048);t.repeat.setScalar(1/FIN[id][1]);return t};
  const[map,nor]=await Promise.all([id==='paint'?null:get(`paint/${id}.webp`,true),get(`paint/${id}_n.webp`,false)]);return{map,nor,mean:map?lin(map):1}})()}
function uvs(g,turn){const k=turn?'pv':'pu';if(g.userData[k])return g.userData[k];const X=g.attributes.position.array,N=g.attributes.normal,n=N.count,u=new Float32Array(n*2);
 for(let i=0;i<n;i++){const x=X[i*3],y=X[i*3+1],z=X[i*3+2],a=Math.abs(N.getX(i)),b=Math.abs(N.getY(i)),d=Math.abs(N.getZ(i));let p,q;if(d>.5){if(a>b&&a>.1){p=y;q=x/d}else{p=x;q=y/d}}else if(a>b){p=y;q=z}else{p=x;q=z}u[i*2]=turn?-q:p;u[i*2+1]=turn?p:q}
 return g.userData[k]=new T.BufferAttribute(u,2)}
const sub=(q,turn,orig)=>{const o=q.me.geometry,g=new T.BufferGeometry,I=q.me.userData.i0,x=new I.constructor(q.t.length*3);q.t.forEach((t,i)=>{x[i*3]=I[t*3];x[i*3+1]=I[t*3+1];x[i*3+2]=I[t*3+2]});for(const k of['position','normal','uv1'])g.setAttribute(k,o.attributes[k]);g.setAttribute('uv',orig?o.attributes.uv:uvs(o,turn));g.setIndex(new T.BufferAttribute(x,1));g.boundingSphere=new T.Sphere().setFromPoints([q.lo,q.hi]);return g};
async function mat(f,z,me,s,k){const u={eTint:{value:new T.Color(s.c||'#fff')},eDye:{value:0}},m=new T.MeshStandardMaterial({side:T.DoubleSide});let mean=1;
 if(s.t){const L=await load(s.t),d=FIN[s.t];m.map=L.map;m.normalMap=L.nor;m.normalScale.setScalar(d[3]);m.roughness=d[2];mean=L.mean}
 else{const o=me.material;m.map=o.map;m.normalMap=o.normalMap;m.normalScale.copy(o.normalScale);m.roughness=Math.min(1,o.roughness+.1);m.color.copy(o.color);mean=o.map?lin(o.map):1}
 m.lightMap=lms[z];m.envMap=PROBE[zp(z)].env;u.eDye.value=s.c?mean:0;m.userData.tint=u.eTint;if(!k)return patch(m,z,{dye:1,key:'e',uniforms:u});
 m.transparent=true;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=0;m.polygonOffsetUnits=-4;Object.assign(u,{pMask:{value:k.tex},pBox:{value:k.box},pAx:{value:k.ax}});
 return patch(m,z,{dye:1,key:'a',uniforms:u,pars:'uniform sampler2D pMask;uniform vec4 pBox;uniform float pAx;\n',map:`#include <map_fragment>
  {vec2 mp=pAx<.5?vW.xz:pAx<1.5?vW.yz:vW.xy;float mk=texture2D(pMask,(mp-pBox.xy)/pBox.zw).a;mk=clamp((mk-.5)/max(fwidth(mk),.04)+.5,0.,1.);if(mk<.01)discard;diffuseColor.a*=mk;}`})}
/* ---------- parts of a surface: boxes and brush strokes in metres on that surface, later ones on top ----------
   {b:[p0,q0,p1,q1]} or {l:[p,q,...],w:width}, each with t,c,r like a whole surface, or e:1 for the eraser */
const axis=f=>{const w=f.sid.split('|')[2][0];return f.kind!=='wall'||w==='z'?2:w==='n'||w==='s'?0:1};      // 0: x,z  1: y,z  2: x,y
const CAN={wall:1,floor:1,ceiling:1},pq=(ax,v)=>ax===0?[v.x,v.z]:ax===1?[v.y,v.z]:[v.x,v.y];
const span=f=>f.span??=(()=>{const ax=axis(f),lo=new V3(1e9,1e9,1e9),hi=new V3(-1e9,-1e9,-1e9);for(const q of f.q){lo.min(q.lo);hi.max(q.hi)}return{ax,lo:pq(ax,lo),hi:pq(ax,hi)}})();
const same3=(a,b)=>(a.t||null)===(b.t||null)&&(a.c||null)===(b.c||null)&&!a.r===!b.r;
const bnd=a=>{if(a.b)return a.b;const o=[1e9,1e9,-1e9,-1e9],h=a.w/2;for(let i=0;i<a.l.length;i+=2){o[0]=Math.min(o[0],a.l[i]-h);o[1]=Math.min(o[1],a.l[i+1]-h);o[2]=Math.max(o[2],a.l[i]+h);o[3]=Math.max(o[3],a.l[i+1]+h)}return o};
const over=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3],within=(a,b)=>a[0]>=b[0]-.001&&a[1]>=b[1]-.001&&a[2]<=b[2]+.001&&a[3]<=b[3]+.001;
const prune=A=>A.filter((a,i)=>!A.some((b,j)=>j>i&&b.b&&within(bnd(a),b.b)));
const PAD=.06;
function sheet(f){const{ax,lo,hi}=span(f),w=hi[0]-lo[0]+PAD*2,h=hi[1]-lo[1]+PAD*2,k=Math.min(phone?80:128,(phone?1024:2048)/Math.max(w,h)),cv=document.createElement('canvas');cv.width=Math.ceil(w*k);cv.height=Math.ceil(h*k);const g=cv.getContext('2d'),tex=new T.CanvasTexture(cv);
 tex.flipY=false;tex.colorSpace=T.NoColorSpace;tex.anisotropy=4;g.setTransform(cv.width/w,0,0,cv.height/h,(PAD-lo[0])*cv.width/w,(PAD-lo[1])*cv.height/h);g.lineCap=g.lineJoin='round';g.fillStyle=g.strokeStyle='#fff';return{f,g,tex,ax,lo,hi,box:new T.Vector4(lo[0]-PAD,lo[1]-PAD,w,h),wipe(){g.clearRect(lo[0]-PAD,lo[1]-PAD,w,h)}}}
function draw(k,a){const g=k.g;g.globalCompositeOperation=a.e?'destination-out':'source-over';
 if(a.b){let[x,y,X,Y]=a.b;if(x<k.lo[0]+.005)x-=PAD;if(y<k.lo[1]+.005)y-=PAD;if(X>k.hi[0]-.005)X+=PAD;if(Y>k.hi[1]-.005)Y+=PAD;g.fillRect(x,y,X-x,Y-y)}
 else{const l=a.l,n=l.length;g.lineWidth=a.w;if(n<4){g.beginPath();g.arc(l[0],l[1],a.w/2,0,7);g.fill()}else{g.beginPath();g.moveTo(l[0],l[1]);for(let i=2;i<n-2;i+=2)g.quadraticCurveTo(l[i],l[i+1],(l[i]+l[i+2])/2,(l[i+1]+l[i+3])/2);g.lineTo(l[n-2],l[n-1]);g.stroke()}}
 g.globalCompositeOperation='source-over';k.tex.needsUpdate=true}
function layers(f,A){const L=[];for(const a of A){if(a.e){for(const k of L){draw(k,a);k.had.push([1e9,1e9,-1e9,-1e9])}continue}const b=bnd(a);let k=null;for(let i=L.length-1;i>=0;i--){if(same3(L[i].s,a)){k=L[i];break}if(L[i].had.some(o=>over(o,b)))break}
  if(!k){k=sheet(f);k.s=a;k.had=[];L.push(k)}draw(k,a);k.had.push(b)}return L}
async function overlay(k,s,n){const L=[];for(const q of k.f.q){const m=new T.Mesh(sub(q,s.r,!s.t),await mat(k.f,q.z,q.me,s,k));m.renderOrder=-90+n;m.raycast=()=>{};m.matrixAutoUpdate=false;m.userData.area=1;L.push([q,m])}return L}
let job={};
async function show(sid){const f=F[sid];if(!f)return;const s=ST[sid],base=!!(s&&(s.t||s.c)),n=job[sid]=(job[sid]||0)+1,add=[],LY=s?.a?layers(f,s.a):[];if(base)for(const q of f.q)add.push([q,new T.Mesh(sub(q,s.r,!s.t),await mat(f,q.z,q.me,s))]);for(const[i,k]of LY.entries())add.push(...await overlay(k,k.s,i));
 if(job[sid]!==n){LY.forEach(k=>k.tex.dispose());return add.forEach(([,m])=>{m.geometry.dispose();m.material.dispose()})}
 for(const k of f.ly||[])k.tex.dispose();f.ly=LY;
 for(const m of f.m||[]){m.parent?.remove(m);const i=solid.indexOf(m);if(i>=0)solid.splice(i,1);m.geometry.dispose();m.material.dispose()}
 f.m=add.map(([q,m])=>{m.userData.sid=sid;m.matrixAutoUpdate=false;q.me.parent.add(m);if(!m.userData.area&&solid.includes(q.me))solid.push(m);return m});f.on=base;
 for(const me of new Set(f.q.map(q=>q.me))){const I=me.userData.i0,own=me.userData.own,keep=[];for(let t=0;t<own.length;t++)if(!F[own[t]]?.on)keep.push(t);const x=new I.constructor(keep.length*3);keep.forEach((t,i)=>{x[i*3]=I[t*3];x[i*3+1]=I[t*3+1];x[i*3+2]=I[t*3+2]});me.geometry.setIndex(new T.BufferAttribute(x,1));me.userData.map=keep;me.visible=keep.length>0}
 for(const q of f.q)stale.add(zp(q.z));later()}
const stale=new Set;let rt,dr=null;function later(){clearTimeout(rt);rt=setTimeout(fresh,phone?1200:700)}function fresh(){if(dr)return later();recapture([...stale]);stale.clear()}
/* ---------- changes ---------- */
const undo=[],clean=s=>{if(!s)return null;const{a,...q}=s,A=a?.length?prune(a):null;if(A?.length&&A.some(x=>!x.e))q.a=A;return q.t||q.c||q.a?q:null},copy=s=>s?{...s}:null;
async function set(L,keep){const was=L.map(([sid])=>[sid,copy(ST[sid])]);for(const[sid,s]of L){const q=clean(s);if(q)ST[sid]=q;else delete ST[sid]}if(keep!==false){undo.push(keep||was);if(undo.length>100)undo.shift()}save();ui();await Promise.all(L.map(([sid])=>show(sid)));return was}
function save(){try{if(Object.keys(ST).length)localStorage.setItem(KEY,JSON.stringify(ST));else localStorage.removeItem(KEY)}catch{}}
let sel=null,scope='one',on=false,tool='all',area=null,size=.15,wide=null;const BR={t:'paint',c:'#4b7186',r:0};      // area: which parts of the selected surface are selected
const targets=()=>{const f=F[sel];if(!f)return[];const L=Object.values(F).filter(o=>o.kind===f.kind&&(scope==='one'?o===f:scope==='room'?same(o.room,f.room):(f.room==='ext'||f.room.startsWith('deck')||f.room==='porch')===(o.room==='ext'||o.room.startsWith('deck')||o.room==='porch')));return f.kind==='shower'&&scope!=='one'?L.filter(o=>o.sid.endsWith('floor')===f.sid.endsWith('floor')):L};
const change=fn=>{if(tool!=='all'){const q=fn({...BR},F[sel]||{kind:'wall'})||{};Object.assign(BR,{t:q.t||null,c:q.c||null,r:q.r?1:0});if(BR.t)load(BR.t).catch(()=>{});return ui()}
 if(area){const s=ST[sel];if(!s?.a)return;const A=s.a.map((a,i)=>{if(!area.includes(i))return a;const q=fn({t:a.t,c:a.c,r:a.r},F[sel])||{};return{...a,t:q.t||null,c:q.c||null,r:q.r?1:0}});return set([[sel,{...s,a:A}]]).catch(bad)}
 const L=targets();if(L.length){flash.visible=false;return set(L.map(f=>[f.sid,fn({...ST[f.sid]},f)])).catch(bad)}};
const bad=e=>{console.error(e);say('That finish did not load. Check the connection and try again.')};
/* a wider choice takes the finish already on this surface to the others; going back to a narrower one right away takes it off again */
function widen(k){const ok=wide&&wide.sid===sel&&undo.length&&undo[undo.length-1]===wide.was,m=new Map(ok?wide.was:[]);if(ok)undo.pop();wide=null;scope=k;const s=ST[sel],T0=new Set,go=k!=='one'&&s&&(s.t||s.c);
 if(go)for(const f of targets())if(f.sid!==sel){T0.add(f.sid);if(!m.has(f.sid))m.set(f.sid,copy(ST[f.sid]))}
 const was=[...m].filter(([x])=>T0.has(x)),L=[...m].map(([x,w])=>[x,T0.has(x)?{a:w?.a,t:s.t,c:s.c,r:s.r}:w]);if(L.length){set(L,was.length?was:false).catch(bad);if(was.length){wide={sid:sel,was};const f=F[sel],n=was.length+1;say(`Applied to ${n} ${f.kind==='trim'?'rooms':f.kind+'s'}`)}}
 ui();glow(targets())}
const finish=t=>change((s,f)=>({a:s.a,t,c:t==='paint'?s.c||'#f4f1ea':s.t===t?s.c:null,r:t==='bead'&&f.kind==='wall'?1:0}));
const color=(h)=>change(s=>({...s,c:h||(s.t==='paint'?'#f4f1ea':null)}));
/* ---------- picking ---------- */
const ray=new T.Raycaster,pt=new T.Vector2,fm=new T.MeshBasicMaterial({color:0xffc27a,transparent:true,opacity:.4,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,toneMapped:false}),flash=new T.Group;flash.visible=false;G.add(flash);
function glow(L){for(const m of[...flash.children]){flash.remove(m);m.geometry.dispose()}for(const f of L)for(const q of f.q){const m=new T.Mesh(sub(q,0,true),fm);m.renderOrder=22;flash.add(m)}flash.visible=true;const t0=performance.now();(function go(){const t=(performance.now()-t0)/900;fm.opacity=.42*Math.max(0,1-t);if(t<1&&on)requestAnimationFrame(go);else flash.visible=false})()}
function hit(e,thru){pt.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);cam.updateMatrixWorld();ray.setFromCamera(pt,cam);ray.near=.05;ray.far=40;const M=[];for(const k in zones)if(zones[k].visible&&k!=='grass'&&zones[k].isGroup&&!k.endsWith('~g'))for(const m of zones[k].children)if(m.visible)M.push(m);for(const p of c.ED()?.list||[])if(p.g&&!p.off)p.g.traverse(o=>o.isMesh&&M.push(o));
 const H=ray.intersectObjects(M,false),sidOf=h=>{const u=h.object.userData;return u.sid||(u.own?u.own[u.map?u.map[h.faceIndex]:h.faceIndex]||'':'')};let h=H[0];if(!h)return null;
 if(thru)h=H.find(q=>q.distance<h.distance+3.5&&CAN[F[sidOf(q)]?.kind])||h;                                  // drawing goes past furniture and trim to the wall behind
 const o={p:h.point,n:h.face.normal,sid:sidOf(h)};return o}
const at=e=>{const h=hit(e);return h&&h.sid};
function select(s,h){sel=s;scope='one';wide=null;area=h&&s?partAt(F[s],ST[s]?.a,pq(span(F[s]).ax,h.p)):null;ui();if(s){if(area)ring(F[s],h,area.map(i=>bnd(ST[s].a[i])));else glow(targets())}}
const segd=(x,y,a,b,c,d)=>{const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));return Math.hypot(x-a-u*t,y-b-v*t)};
const inside=(a,[x,y])=>{if(a.b)return x>=a.b[0]&&x<=a.b[2]&&y>=a.b[1]&&y<=a.b[3];const l=a.l,h=a.w/2;if(l.length<4)return Math.hypot(x-l[0],y-l[1])<=h;for(let i=0;i<l.length-2;i+=2)if(segd(x,y,l[i],l[i+1],l[i+2],l[i+3])<=h)return true;return false};
function partAt(f,A,x){if(!A||!CAN[f.kind])return null;for(let i=A.length-1;i>=0;i--)if(inside(A[i],x)){const a=A[i];return a.e?null:a.b?[i]:A.map((q,j)=>q.l&&!q.e&&same3(q,a)?j:-1).filter(j=>j>=0)}return null}
/* the flat plane the pointer slides on, so furniture in front of a wall does not get in the way */
const face=(f,h)=>{const ax=span(f).ax,n=ax===0?new V3(0,1,0):ax===1?new V3(1,0,0):h.n.clone();if(ax===2&&Math.abs(n.z)<.2)n.set(0,0,1);return new T.Plane().setFromNormalAndCoplanarPoint(n,h.p)};
const back3=(ax,pl,p,q)=>ax===0?new V3(p,-pl.constant/pl.normal.y,q):ax===1?new V3(-pl.constant/pl.normal.x,p,q):new V3(p,q,-(pl.constant+pl.normal.x*p+pl.normal.y*q)/pl.normal.z);
const lm=new T.LineBasicMaterial({color:0xffc27a,depthTest:false,transparent:true,toneMapped:false}),lines=new T.Group;G.add(lines);let lt;
const noline=()=>{for(const m of[...lines.children]){lines.remove(m);m.geometry.dispose()}};
function ring(f,h,B,keep){noline();clearTimeout(lt);const pl=h.pl||face(f,h),ax=span(f).ax;for(const b of B){const m=new T.LineLoop(new T.BufferGeometry().setFromPoints([[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(q=>back3(ax,pl,...q))),lm);m.frustumCulled=false;m.renderOrder=30;lines.add(m)}if(!keep)lt=setTimeout(noline,1500)}
const ft=m=>{const i=Math.round(m*39.3701);return Math.floor(i/12)+"' "+i%12+'"'};
/* ---------- drawing on a surface ---------- */
function where(e){pt.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);cam.updateMatrixWorld();ray.setFromCamera(pt,cam);const v=ray.ray.intersectPlane(dr.pl,new V3);if(!v||v.distanceTo(cam.position)>45)return null;return pq(dr.k.ax,v)}
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),r3=v=>Math.round(v*1000)/1000;
function stick(v,i){const{lo,hi}=dr.k;v=cl(v,lo[i],hi[i]);let best=v,d=.08;for(const e of dr.edges[i])if(Math.abs(e-v)<d){d=Math.abs(e-v);best=e}for(const e of[lo[i],hi[i]])if(Math.abs(e-v)<.14)best=e;return r3(best)}
function down(e){if(!on||tool==='all'||e.button||dr)return false;const h=hit(e,true),f=h&&F[h.sid];if(!f||!CAN[f.kind])return false;const k=sheet(f),A=ST[f.sid]?.a||[],B=A.filter(a=>a.b).map(a=>a.b),x=pq(k.ax,h.p);
 clearTimeout(rt);noline();if(sel!==f.sid){sel=f.sid;ui()}area=null;
 dr={id:e.pointerId,f,h,k,pl:face(f,h),edges:[B.flatMap(b=>[b[0],b[2]]),B.flatMap(b=>[b[1],b[3]])],m:[],dead:false};const d=dr;
 if(tool==='box'||tool==='band'){d.o=[stick(x[0],0),stick(x[1],1)];d.a={b:null,t:BR.t,c:BR.c,r:BR.r}}
 else{d.a={l:[r3(x[0]),r3(x[1])],w:size,...(tool==='erase'?{e:1}:{t:BR.t,c:BR.c,r:BR.r})};if(tool==='erase'){for(const y of f.ly||[])draw(y,d.a)}else draw(k,d.a)}
 try{cv.setPointerCapture(e.pointerId)}catch{}
 if(tool!=='erase')overlay(k,d.a,60).then(L=>{if(d.dead)return L.forEach(([,m])=>{m.geometry.dispose();m.material.dispose()});for(const[q,m]of L){q.me.parent.add(m);d.m.push(m)}}).catch(bad);
 return true}
function move(e){if(!dr||e.pointerId!==dr.id)return false;const x=where(e);if(!x)return true;const{a,k,f}=dr;
 if(a.l){const l=a.l,n=l.length,p=r3(cl(x[0],k.lo[0]-.5,k.hi[0]+.5)),q=r3(cl(x[1],k.lo[1]-.5,k.hi[1]+.5));if(Math.hypot(p-l[n-2],q-l[n-1])<Math.max(.015,a.w*.12))return true;l.push(p,q);if(a.e){const g={l:[l[n-2],l[n-1],p,q],w:a.w,e:1};for(const y of f.ly||[])draw(y,g)}else{k.wipe();draw(k,a)}return true}
 const p=stick(x[0],0),q=stick(x[1],1),o=dr.o;a.b=tool==='band'?[k.lo[0],Math.min(o[1],q),k.hi[0],Math.max(o[1],q)]:[Math.min(o[0],p),Math.min(o[1],q),Math.max(o[0],p),Math.max(o[1],q)];
 k.wipe();draw(k,a);ring(f,{pl:dr.pl},[a.b],true);const w=a.b[2]-a.b[0],h=a.b[3]-a.b[1];say(tool==='band'?ft(h)+(k.ax===2?' deep':' high'):ft(w)+' wide, '+ft(h)+(k.ax===2?' deep':' high'));return true}
async function up(e){const d=dr;dr=null;d.dead=e.type==='pointercancel'&&!!d.a.b;noline();const a=d.a,sid=d.f.sid,s=ST[sid],ok=!d.dead&&(a.l||a.b&&a.b[2]-a.b[0]>.03&&a.b[3]-a.b[1]>.03);
 try{if(ok&&!(a.e&&!s?.a))await set([[sid,{...s,a:[...(s?.a||[]),a]}]]);else{if(a.b===null)say('Hold and drag to draw a '+tool);if(d.dead&&a.e)await show(sid)}}catch(x){bad(x)}
 d.dead=true;for(const m of d.m){m.parent?.remove(m);m.geometry.dispose();m.material.dispose()}d.k.tex.dispose();if(stale.size)later()}
/* ---------- panel ---------- */
const css=document.createElement('style');css.textContent=`#pt{position:fixed;right:16px;top:16px;bottom:16px;width:348px;max-width:calc(100vw - 32px);z-index:4;background:#1c130df5;border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:10px}
#pt header,#pt footer{display:flex;justify-content:space-between;align-items:center;gap:4px}#pth{font:650 20px/1.2 Bitter,serif;padding-left:4px}#pt button{border-radius:5px;font-weight:600;padding:0 11px}#pt button:hover:not(:disabled){background:#ffffff1c}#pt button:disabled{color:#a39382;cursor:default}
#pt #ptdone{background:var(--pine);color:#24160b}#ptb{flex:1;overflow:auto;display:flex;flex-direction:column;gap:12px;scrollbar-width:thin;scrollbar-color:#ffffff40 transparent;padding:2px}#ptb h3{font:600 14px Figtree,sans-serif;color:#d9c9b6;margin:0 0 4px 4px}#ptb p{margin:0 4px;color:#eadfce}
#pts{display:flex;background:#ffffff12;border-radius:6px;padding:3px;gap:2px}#pts button{flex:1;min-height:38px;padding:0 4px!important;font-size:15px}#pt [aria-pressed=true]{background:var(--pine)!important;color:#24160b}
#ptt{display:grid;grid-template-columns:repeat(5,1fr);background:#ffffff12;border-radius:6px;padding:3px;gap:2px}#ptt button{padding:0 2px!important;min-height:40px;font-size:15px}#ptz{display:flex;gap:4px;align-items:center}#ptz span{color:#d9c9b6;font-weight:600;font-size:14px;margin:0 6px 0 4px}#ptz button{background:#ffffff14;flex:1}body.drawing canvas{cursor:crosshair}
#ptf{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}#ptf button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:5px 2px 6px;font-size:13px;line-height:1.15;font-weight:450}#ptf i{width:66px;height:54px;border-radius:4px;background-position:center;background-size:cover;display:block}
#ptc{display:grid;grid-template-columns:repeat(9,1fr)}#ptc button,#ptc label{min-height:40px;padding:0!important;display:grid;place-items:center;background:none!important}#ptc button::before{content:"";width:28px;height:28px;border-radius:50%;background:var(--c);border:1px solid #fff8}#ptc [aria-pressed=true]::before{outline:2px solid var(--pine);outline-offset:2px}
#ptany{width:30px;height:30px;padding:0;border:0;border-radius:50%;background:conic-gradient(#d33,#dc3,#3b5,#3bd,#35d,#d3c,#d33);cursor:pointer;-webkit-appearance:none;appearance:none}#ptany::-webkit-color-swatch-wrapper,#ptany::-webkit-color-swatch{opacity:0}#ptany::-moz-color-swatch{opacity:0}#ptany:focus-visible{outline:2px solid var(--pine);outline-offset:2px}
#ptl{display:grid;grid-template-columns:1fr 1fr;gap:4px}#ptl button{background:#ffffff14}#pto{display:flex;gap:4px;flex-wrap:wrap}#pto button{background:#ffffff14}
@media(max-width:620px){#pt{left:8px;right:8px;top:auto;bottom:8px;width:auto;max-width:none;height:47vh;padding:8px;gap:6px}#ptf{grid-template-columns:repeat(5,minmax(0,1fr))}#ptf i{width:58px;height:44px}#pth{font-size:17px}}`;document.head.append(css);
const el=document.createElement('div');el.id='pt';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','Paint');
el.innerHTML=`<header><b id="pth"></b><button id="ptdone">Done</button></header><div id="ptb"><section><h3>Paint with</h3><div id="ptt" role="group" aria-label="Paint with"></div></section><div id="ptz" role="group" aria-label="Brush size"><span>Size</span></div><p id="ptp"></p><div id="pts" role="group" aria-label="Where to apply"></div><section id="pt1"><h3>Material</h3><div id="ptf"></div></section><section id="pt2"><h3 id="ptch">Color</h3><div id="ptc"></div></section><div id="pto"><button id="ptnc">No color</button><button id="ptturn">Turn pattern</button><button id="ptorig">Original</button></div><section><h3 id="ptlh"></h3><div id="ptl"></div></section></div><footer><button id="ptundo">Undo</button><button id="ptreset">Reset all paint</button></footer>`;document.body.append(el);
for(const e of['pointerdown','wheel'])el.addEventListener(e,x=>x.stopPropagation());
let tT;function say(t){const e=$('tip');e.textContent=t;e.style.opacity=1;clearTimeout(tT);clearTimeout(c.U.tt);tT=setTimeout(()=>e.style.opacity=0,3600)}
const FW=Object.values(F).find(f=>f.sid.startsWith('great|wall|'));
const here=()=>{const{x,y,l}=P,r=c.roomAt();return{'Great room':'great',Kitchen:'great',Walkway:'walk',Loft:'loft','Bedroom 1':'bed1','Bedroom 2':'bed2','Bedroom 3':'bed3','Bath 1':'bath1','Bath 2':'bath2','Bath 3':'bath3'}[r]||null};
const ROOMN=r=>OPEN.includes(r)?'the great room and loft':NAME[r];
COL.forEach(([n,h])=>{const b=document.createElement('button');b.style.setProperty('--c',h);b.title=n;b.setAttribute('aria-label',n);b.dataset.h=h;b.onclick=()=>color(h);$('ptc').append(b)});
{const l=document.createElement('label');l.title='Any color';l.innerHTML='<input type="color" id="ptany" aria-label="Any color" value="#c9bfae">';$('ptc').append(l);let was=null,busy=false,next=null;const run=async()=>{if(busy)return;busy=true;while(next){const h=next;next=null;if(tool!=='all'){BR.c=h;ui();continue}const L=area?[F[sel]]:targets();was??=L.map(f=>[f.sid,copy(ST[f.sid])]);
   if(area){const s=ST[sel];await set([[sel,{...s,a:s.a.map((a,i)=>area.includes(i)?{...a,c:h}:a)}]],false)}else if(L.every(f=>f.on&&ST[f.sid]?.c&&f.m?.length)){for(const f of L){ST[f.sid].c=h;for(const m of f.m)if(!m.userData.area)m.material.userData.tint.value.set(h);for(const q of f.q)stale.add(zp(q.z))}save();later()}else await set(L.map(f=>[f.sid,{...ST[f.sid],c:h}]),false)}busy=false};
  $('ptany').oninput=e=>{if(!sel&&tool==='all')return;next=e.target.value;run()};$('ptany').onchange=()=>{const done=()=>{if(busy)return setTimeout(done,60);if(was){undo.push(was);was=null;ui()}};done()}}
const TOOLS=[['all','Whole'],['box','Box'],['band','Band'],['brush','Brush'],['erase','Eraser']],pick=t=>{tool=t;area=null;scope='one';wide=null;noline();document.body.classList.toggle('drawing',on&&t!=='all');if(t!=='all'&&BR.t)load(BR.t).catch(()=>{});ui()};
for(const[k,n]of TOOLS){const b=document.createElement('button');b.textContent=n;b.dataset.k=k;b.onclick=()=>pick(k);$('ptt').append(b)}
for(const[v,n]of[[.05,'Small'],[.15,'Medium'],[.4,'Large']]){const b=document.createElement('button');b.textContent=n;b.dataset.v=v;b.onclick=()=>{size=v;ui()};$('ptz').append(b)}
const HOW={box:'Drag across a wall, floor or ceiling to paint a box.',band:'Drag up or down a wall to paint a full-width band.',brush:'Drag on a wall, floor or ceiling to paint freely.',erase:'Drag over painted parts to take them off.'};
let built='';
function ui(){if(!on)return;const part=tool!=='all',f=F[sel]||(part?FW:null);if(area&&!area.every(i=>ST[sel]?.a?.[i]))area=null;const s=part?BR:area?ST[sel].a[area[0]]:ST[sel]||{};$('pth').textContent=part?'Paint a section':area?'Painted part':f?title(f):'Paint';$('ptp').hidden=!part&&!!f;
 for(const b of $('ptt').children)b.setAttribute('aria-pressed',b.dataset.k===tool);$('ptz').hidden=tool!=='brush'&&tool!=='erase';$('ptz').style.display=$('ptz').hidden?'none':'';for(const b of $('ptz').querySelectorAll('button'))b.setAttribute('aria-pressed',+b.dataset.v===size);$('ptp').textContent=part?HOW[tool]+(phone?' Choose Whole to look around.':' Drag with the right mouse button to look around.'):(phone?'Tap':'Click')+' a wall, floor, ceiling or wood trim to change it. You can keep walking around while this is open.';
 for(const i of['pts','pt1','pt2','pto'])$(i).hidden=!f||tool==='erase'&&i!=='pto';$('pts').style.display=part||area?'none':'';$('pto').style.display=f?'':'none';$('ptundo').disabled=!undo.length;$('ptreset').disabled=!Object.keys(ST).length;
 const r=part?null:here();$('ptl').parentNode.hidden=!r;if(r){$('ptlh').textContent='Whole looks for '+ROOMN(r);if(!$('ptl').children.length)$('ptl').append(...LOOKS.map(([n,L])=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>look(n,L);return b}))}
 if(!f)return;const inside=!(f.room==='ext'||f.room.startsWith('deck')||f.room==='porch'),many=Object.values(F).filter(o=>o.kind===f.kind&&same(o.room,f.room)).length>1,W=f.kind==='trim'?'trim':f.kind==='shower'?'tile':f.kind;
 const sc=[['one',f.kind==='trim'?'This room':'This '+(f.kind==='shower'?'part':W)],...(many&&f.kind==='wall'?[['room','All walls here']]:many&&(f.kind==='ceiling'||f.kind==='floor')?[['room','All here']]:[]),['all',inside?'Whole house':'All outside']];if(!sc.some(q=>q[0]===scope))scope='one';
 $('pts').replaceChildren(...sc.map(([k,n])=>{const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-pressed',k===scope);b.onclick=()=>widen(k);return b}));
 const bk=part?'part':f.kind+f.room;if(built!==bk){built=bk;const o=f.q[0].me.userData.pm,d=S.mats[o];
  $('ptf').replaceChildren(...[null,...(part?new Set([...SUIT.wall,...SUIT.floor]):SUIT[f.kind])].map(t=>{const b=document.createElement('button'),i=document.createElement('i');if(!t)i.style.backgroundImage=`url(tex/${d.tex}.webp)`;else if(t==='paint')i.style.background='linear-gradient(135deg,#f8f5ef,#dcd6ca)';else{const n=IDS.indexOf(t);i.style.background=`url(paint/thumbs.webp) ${n/(IDS.length-1)*100}% 50%/${IDS.length*100}% auto`;if(t==='bead')i.style.transform='rotate(90deg) scale(.82,1.2)'}
   b.append(i,t?FIN[t][0]:part||f.room==='ext'||f.room==='porch'||f.room.startsWith('deck')?'Original':ORIG[f.kind]);b.dataset.t=t||'';b.onclick=()=>t?finish(t):change(s=>s.t?{a:s.a}:s);return b}))}
 for(const b of $('ptf').children)b.setAttribute('aria-pressed',(b.dataset.t||null)===(s.t||null));for(const b of $('ptc').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.h===s.c);
 $('ptch').textContent=s.t==='paint'?'Color':'Color or stain';$('ptnc').hidden=s.t==='paint';$('ptnc').disabled=!s.c;$('ptturn').hidden=!s.t||['paint','plaster','carpet'].includes(s.t);const has=!!ST[sel]?.a;$('ptorig').hidden=part&&!has;$('ptorig').textContent=part?'Clear all parts here':area?'Remove this part':'Original';$('ptorig').disabled=!part&&!area&&!ST[sel];if(tool==='erase')$('ptnc').hidden=$('ptturn').hidden=true}
$('ptnc').onclick=()=>color(null);$('ptturn').onclick=()=>change(s=>s.t?{...s,r:s.r?0:1}:s);$('ptorig').onclick=()=>{const s=ST[sel];if(tool!=='all')return s&&set([[sel,{...s,a:null}]]);if(area){const A=s.a.filter((_,i)=>!area.includes(i));area=null;return set([[sel,{...s,a:A}]])}change(()=>null)};
const back=()=>{if(dr)return;area=null;noline();const L=undo.pop();if(L)set(L,false)};$('ptundo').onclick=back;$('ptreset').onclick=()=>{area=null;set(Object.keys(ST).map(s=>[s,null]));say('All paint removed. Undo brings it back.')};
function look(n,L){const r=here();if(!r)return;set(Object.values(F).filter(f=>same(f.room,r)&&f.kind in L).map(f=>{const[t,h]=L[f.kind];return[f.sid,{t,c:h||null,r:0,a:ST[f.sid]?.a}]}));say(n+' applied')}
let room0='';setInterval(()=>{if(on&&room0!==here()){room0=here();ui()}},500);
$('ptdone').onclick=()=>{on=false;pick('all');sel=null;el.hidden=true;flash.visible=false;document.body.classList.remove('editing');$('tip').style.opacity=0;cv.focus()};
const E={F,ST,PM,set,select,look,title,targets,at,undo,LOOKS,FIN,SUIT,fresh,get on(){return on},set scope(v){scope=v},
 open(){on=true;sel=null;el.hidden=false;document.body.classList.add('editing');ui();cv.focus()},
 down,move,up(e){if(!dr||e.pointerId!==dr.id)return false;up(e);return true},get tool(){return tool},set tool(t){pick(t)},get area(){return area},BR,
 tap(e){if(!on)return false;if(tool!=='all'){say(HOW[tool]);return true}const h=hit(e),s=h&&h.sid;if(s)select(s,h);else if(s==='')say('That one is changed under Edit furniture, or cannot be painted.');return true},
 key(e){if(!on)return false;if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();back();return true}if(e.code==='Escape'){if(tool!=='all')pick('all');else if(sel)select(null);else $('ptdone').click();return true}return false}};
/* ---------- saved paint ---------- */
let d;try{d=JSON.parse(localStorage.getItem(KEY))}catch{}
if(d){const L=[];for(const s in d){const q=d[s];if(F[s]&&q&&(!q.t||FIN[q.t])&&(!q.c||/^#[0-9a-f]{6}$/i.test(q.c))){const fin=o=>(!o.t||FIN[o.t])&&(!o.c||/^#[0-9a-f]{6}$/i.test(o.c)),num=(l,n)=>Array.isArray(l)&&l.every(Number.isFinite)&&l.length>=2&&(n?l.length===n:l.length%2===0),A=Array.isArray(q.a)&&CAN[F[s].kind]?q.a.filter(a=>a&&fin(a)&&(a.b?num(a.b,4):num(a.l)&&a.w>0&&a.w<3)):null;L.push([s,{t:q.t||null,c:q.c||null,r:q.r?1:0,a:A}])}}await set(L,false);clearTimeout(rt);if(stale.size)fresh()}
return E}
