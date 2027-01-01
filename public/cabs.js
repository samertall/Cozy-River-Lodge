// Kitchen cabinets: click or tap a door or drawer to open it. Doors swing on a hinge, drawers slide.
export default function({T,S,zones,cam,P,$,ED,still}){
const V3=T.Vector3,Z=new V3(0,0,1),C={},ray=new T.Raycaster,pt=new T.Vector2;
for(const k in S.cabs||{}){const d=S.cabs[k];C[k]={k,a:0,t:0,c:new V3(...d.c),h:d.h&&new V3(...d.h),r:(d.a||0)*Math.PI/180,d:d.d&&new V3(...d.d)}}
const list=Object.values(C),mid=list.reduce((s,q)=>s.add(q.c),new V3).divideScalar(list.length||1),btn=$('cabb'),own=k=>[zones[k],zones[k+'~g']].filter(Boolean);
/* a piece changed in the furniture editor has meshes of its own; its doors move with it */
const loose=()=>{const o=[];for(const p of ED()?.list||[])if(p.src&&p.g&&!p.off)for(const g of[p.g,p.gg])for(const m of g.children)if(C[m.userData.z]||m.userData.z==='kcab')o.push(m);return o};
const off=new V3;
function set(q){const e=q.a*q.a*(3-2*q.a),r=q.h?q.r*e:0;if(q.h)off.copy(q.h).sub(q.h.clone().applyAxisAngle(Z,r));else off.copy(q.d).multiplyScalar(e);
 for(const g of own(q.k)){g.position.copy(off);g.rotation.z=r}
 for(const m of loose())if(m.userData.z===q.k){const o=m.userData.o0??=m.position.clone();m.frustumCulled=false;m.position.copy(o).add(off);m.rotation.z=r}}
const near=()=>P.l===0&&P.y>0&&P.y<7.7&&P.x>7.2&&P.x<12.6;
function hit(x,y,max=4.5){pt.set(x,y);ray.setFromCamera(pt,cam);ray.near=.05;ray.far=max;const M=loose();for(const k in C)for(const g of own(k))M.push(...g.children);for(const g of own('kcab'))if(g.visible)M.push(...g.children);
 const h=ray.intersectObjects(M,false)[0];if(!h)return null;
 ray.far=h.distance-.03;const W=['great','greatf'].flatMap(k=>zones[k]?zones[k].children:[]);for(const p of ED()?.list||[])if(p.g&&!p.off&&!p.src?.some(q=>q.z==='kcab'))p.g.traverse(o=>o.isMesh&&W.push(o));if(ray.far>.05&&ray.intersectObjects(W,false).length)return null;
 let z=h.object.userData.z;if(!z)for(const k of[...Object.keys(C),'kcab'])if(own(k).includes(h.object.parent))z=k;if(C[z])return C[z];
 /* something inside: that belongs to the open front it stands behind */
 const l=h.object.worldToLocal(h.point.clone()),ax=l.y<1&&l.x<12.3&&l.x>10.6?'y':'x';let b=null,m=.7;for(const q of list){if(q.t<.5)continue;const v=q.c.clone().sub(l);if(Math.abs(v[ax])>.7)continue;v[ax]=0;const e=v.length();if(e<m){m=e;b=q}}return b}
const flip=q=>{q.t=q.t>.5?0:1;label()};
const label=()=>{btn.textContent=list.some(q=>q.t>.5)?'Close cabinets':'Open cabinets'};
function all(v,now){for(const q of list){q.t=v?1:0;if(now){q.a=q.t;set(q)}}label();if(now)show()}
const show=()=>{const v=list.some(q=>q.a>0);for(const g of own('kcab'))g.visible=v};
btn.onclick=()=>{all(!list.some(q=>q.t>.5));$('c').focus()};
let told=false,ht=0;
$('c').addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.buttons||performance.now()-ht<90||document.body.classList.contains('editing'))return;ht=performance.now();$('c').style.cursor=near()&&hit(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)?'pointer':''});
show();label();
return{C,all,hit,near,toggle:k=>flip(C[k]),
 tap(e){if(!near()||document.body.classList.contains('editing'))return false;const q=hit(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);if(!q)return false;flip(q);return true},
 key(e){if(e.code!=='KeyF'||!near()||document.body.classList.contains('editing'))return false;const q=hit(0,0);if(q)flip(q);return !!q},
 tick(dt){let ch=false;for(const q of list)if(q.a!==q.t){q.a=still?q.t:q.t>q.a?Math.min(q.t,q.a+dt*1.7):Math.max(q.t,q.a-dt*1.9);set(q);ch=true}if(ch)show();
  const n=near()&&Math.hypot(P.x-mid.x,P.y-mid.y)<3.6;if(btn.hidden===n)btn.hidden=!n;if(n&&!told&&dt){told=true;return'Click a cabinet or drawer to open it'}return''}}}
