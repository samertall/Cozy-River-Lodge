// Cozy River Lodge walkthrough. World units are metres, z is up, +y points to the river, +x to the hot tub end.
import * as T from './lib/three.module.js';
import cabinets from './cabs.js';
const $=i=>document.getElementById(i),Q=new URLSearchParams(location.search),cv=$('c');
const phone=Q.has('phone')||(matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<900);
const D='data/';
// ------------------------------------------------------------ loading
let got=0,all=1;const files={};
const total=await fetch(D+'sizes.json').then(r=>r.json());
const want=Object.keys(total).filter(f=>f!=='data/poster.webp');all=want.reduce((s,f)=>s+total[f],0);
const prog=n=>{got+=n;const p=Math.min(1,got/all);$('bar').firstChild.style.width=p*92+'%';$('msg').textContent=p<1?`Loading the house, ${Math.round(got/1e6)} of ${Math.round(all/1e6)} MB`:'Turning the lights on'};
async function grab(f){
  const r=await fetch(f);if(!r.ok)throw Error(f+' '+r.status);let seen=0;
  if(!r.body){const b=await r.blob();prog(total[f]);return b}
  const rd=r.body.getReader(),parts=[];for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);seen+=value.length;prog(value.length)}
  prog(total[f]-seen);return new Blob(parts)}
const queue=[...want];
await Promise.all(Array.from({length:6},async()=>{for(let f;f=queue.shift();)files[f]=await grab(f)})).catch(e=>{$('msg').textContent='Could not load part of the house. Check the connection and reload.';throw e});
const unpack=async f=>{const s=atob(JSON.parse(await files[f].text()).gzip_base64),a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i);return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
const S=JSON.parse(await files[D+'scene.json'].text()),bin=await unpack(D+'house.json');
// ------------------------------------------------------------ renderer
const R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.autoClear=false;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
`vec3 CustomToneMapping( vec3 color ) { vec3 c=AgXToneMapping(color); c=pow(max(c,0.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.34); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.0); return pow(max(c,0.),vec3(2.2)); }`);
R.toneMapping=T.CustomToneMapping;
const aniso=Math.min(phone?4:8,R.capabilities.getMaxAnisotropy());
async function bmp(f,max){const o={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'};let b=await createImageBitmap(files[f],o);
  if(b.width>max){const w=max,h=Math.round(b.height*max/b.width);const c=await createImageBitmap(files[f],{...o,resizeWidth:w,resizeHeight:h,resizeQuality:'high'});b.close();b=c}return b}
const texs={};
async function tex(f,srgb,max){return texs[f]??=(async()=>{const t=new T.Texture(await bmp(f,max));t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;return t})()}
// time of day: every baked light map exists for day, sunset and night. One texture per map; its picture is exchanged when the time changes.
let time='day';const LT={},LR={},LJ={day:{range:{}}},lr=z=>LR[z]??={value:S.range},lf=(z,t)=>t==='day'?`lm/${z}.webp`:`lm/${t}/${z}.webp`;
const need=async f=>{if(!files[f]){const r=await fetch(f);if(!r.ok)throw Error(f+' '+r.status);files[f]=await r.blob()}return f};
const lmBmp=async(z,t)=>bmp(await need(lf(z,t)),phone?1024:4096);
const lmTex=z=>LT[z]??=(async()=>{const m=time,t=new T.Texture(await lmBmp(z,m));t.flipY=false;t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.anisotropy=1;t.needsUpdate=true;t.userData={time:m};return t})().catch(e=>{delete LT[z];throw e});
const lightJ=async t=>LJ[t]??=JSON.parse(await files[await need(`data/${t}/light.json`)].text());
const grid=async()=>{const t=time,s=atob((t==='day'?JSON.parse(await files[await need('data/probe.json')].text()):await lightJ(t)).gzip_base64),a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i);const g=Float32Array.from(new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),v=>(v/255)**2.2*8);g.time=t;return g};
const A=new T.Scene(),B=new T.Scene(),G=new T.Scene();                 // baked things, plants, glass
const cam=new T.PerspectiveCamera(68,1,.05,900);cam.up.set(0,0,1);
const U={time:{value:0},haze:{value:new T.Vector3(.86,.86,.80)},gs:{value:.24},ga:{value:.42}};
// ------------------------------------------------------------ rooms: reflections and exposure
const W=17.8,box=(x0,y0,z0,x1,y1,z1)=>[new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1)];
const PROBE={
 great:{p:[8.6,4.0,1.9],b:box(4.27,0,0,12.5,7.71,5.6)},loft:{p:[15.4,4.4,4.5],b:box(12.5,0,3,17.8,7.71,6.2)},
 bed1:{p:[2.3,4.6,1.5],b:box(0,3.2,0,4.27,7.71,2.72)},bed2:{p:[15.4,4.6,1.5],b:box(13.72,3.2,0,17.8,7.71,2.72)},bed3:{p:[2.6,4.4,4.4],b:box(0,3,3,4.27,7.71,5.4)},
 bath1:{p:[1.9,1.9,1.55],b:box(0,0,0,4.27,3.2,2.72)},bath2:{p:[15.9,1.9,1.55],b:box(13.72,0,0,17.8,3.2,2.72)},bath3:{p:[1.6,1.9,4.5],b:box(0,0,3,2.9,3,5.4)},
 out:{p:[9,14.2,1.4]},river:{p:[9,60,-5.2]}};
const zp=z=>PROBE[z]?z:z==='greatf'||z==='kcab'||z.startsWith('cb')?'great':z.startsWith('dr')?(+z.slice(2)<4?'great':'out'):'out';
for(const k in PROBE){const q=PROBE[k];q.pos=new T.Vector3(...q.p);q.u={bMin:{value:q.b?q.b[0]:new T.Vector3()},bMax:{value:q.b?q.b[1]:new T.Vector3()},bPos:{value:q.pos},cube:{value:null}}}
const BOXFN=`uniform vec3 bMin,bMax,bPos;varying vec3 vW;vec3 boxDir(vec3 r){vec3 a=(bMax-vW)/r,b=(bMin-vW)/r;vec3 f=max(a,b);float d=max(min(min(f.x,f.y),f.z),0.);return vW+r*d-bPos;}\n`;
const GROUND=`
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.3+7.)*.3+ns(p*5.1+3.)*.2;}
`;
const lms={};
// furniture editing: where a piece has left, the empty-room light shows; where it stands now, it gets a contact shadow
const px1=new T.DataTexture(new Uint8Array(4),1,1);px1.needsUpdate=true;
const EU={eOn:{value:0},eMask:{value:px1},eBox:{value:new T.Vector4(-8,-3,30,39)}},EL={};const elm=z=>EL[z]??={value:px1},eh=z=>EL[z+'#']??={value:0};
const EPARS='uniform float eOn,eHas;uniform sampler2D eMask,eLm;uniform vec4 eBox;uniform vec3 eGain,eTint;uniform float eDye,eRg;\n';
function patch(m,z,o={}){                                               // light comes only from the baked map; reflections from the room's own capture
  const pr=PROBE[o.room||zp(z)];
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,pr.u,U,EU,{eLm:elm(z),eHas:eh(z),eRg:lr(z),eGain:{value:new T.Vector3(1,1,1)},eTint:{value:new T.Color(1,1,1)},eDye:{value:0}},o.uniforms||{});
    s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    let f=s.fragmentShader;
    f=f.replace('#include <envmap_physical_pars_fragment>',(pr.b?BOXFN:'varying vec3 vW;\n')+EPARS+(o.pars||'')+T.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );','reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );'+(pr.b?'reflectVec=normalize(boxDir(reflectVec));':'')));
    f=f.replace('#include <lights_fragment_maps>',T.ShaderChunk.lights_fragment_maps
      .replace('vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;',`vec3 bk=pow(lightMapTexel.rgb,vec3(2.2))*eRg;
        if(eOn>.5){vec2 mu=(vW.xy-eBox.xy)/eBox.zw;if(mu.x>0.&&mu.y>0.&&mu.x<1.&&mu.y<1.){vec4 em=texture2D(eMask,mu);float up=step(2.6,vW.z),w=mix(em.r,em.g,up)*eHas;
          if(w>.004)bk=mix(bk,pow(texture2D(eLm,vLightMapUv).rgb,vec3(2.2))*eRg,w);
          float fl=${o.ground?'1.':'smoothstep(.13,.06,abs(vW.z-up*3.01))*step(.6,abs(inverseTransformDirection(nonPerturbedNormal,viewMatrix).z))'};bk*=1.-mix(em.b,em.a,up)*fl;}}
        bk*=eGain;
        #ifdef USE_NORMALMAP
          bk*=clamp(1.+1.15*dot(normal-nonPerturbedNormal*1.,normalize((viewMatrix*vec4(.35,.25,.9,0.)).xyz)),.35,1.7);
        #endif
        vec3 lightMapIrradiance=bk*PI*lightMapIntensity;`)
      .replace('iblIrradiance += getIBLIrradiance( geometryNormal );','')
      +'\n#ifdef USE_LIGHTMAP\n radiance*=clamp(dot(bk,vec3(.3,.6,.1))*2.2+.12,0.,1.);\n#endif\n');
    if(o.map)f=f.replace('#include <map_fragment>',o.map);if(o.dye)f=f.replace('#include <color_fragment>','#include <color_fragment>\nif(eDye>.0)diffuseColor.rgb=eTint*clamp(pow(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))/eDye,.6),.3,1.5);');
    s.fragmentShader=f};
  m.customProgramCacheKey=()=>(pr.b?'b':'o')+(o.key||'');return m}
// ------------------------------------------------------------ materials
const matc={};
/* playground canopy: the day glow of sun through the fabric fades with the light */
const cloths=[],cBlack=new T.Color(0);let clothT='day';function tintCloth(m){const[c,e]=m.userData.cloth,n=clothT==='night';m.lightMapIntensity=n?0:1;m.emissive.copy(e||n?c:cBlack);m.emissiveIntensity=n?.022:e*(clothT==='sunset'?.45:1)}   // the stored night light holds the fabric's own glow, so night uses a faint moonlit blue
async function material(name,z,ed){const k=name+'|'+z+(ed?'|'+ed.id+ed.room:'');if(matc[k])return matc[k];
  const d=S.mats[name],big=phone?512:2048;
  if(d.glass||name==='mirror'){const pr=PROBE[ed?.room||zp(z)];
    return matc[k]=new T.ShaderMaterial({transparent:!!d.glass,depthWrite:!d.glass,side:T.DoubleSide,uniforms:{...pr.u,mir:{value:d.glass?0:1}},
      vertexShader:'varying vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:(pr.b?BOXFN:'varying vec3 vW;\n')+`uniform samplerCube cube;uniform float mir;varying vec3 vN;
      void main(){vec3 v=normalize(vW-cameraPosition),n=normalize(vN);if(dot(n,v)>0.)n=-n;vec3 r=reflect(v,n);float f=.05+.95*pow(1.-abs(dot(v,n)),5.);${pr.b?'r=boxDir(r);':''}
      vec3 c=min(textureCube(cube,r).rgb,vec3(6.));if(mir>.5)f=1.;gl_FragColor=vec4(mir>.5?c*vec3(.93,.95,.95):c,mir>.5?1.:f*.85);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`})}
  const m=new T.MeshStandardMaterial({color:new T.Color(...d.color),roughness:d.rough,metalness:d.metal,side:name==='ground'?T.FrontSide:T.DoubleSide});
  if(d.cut){m.map=await tex(`tex/${d.cut}.webp`,true,big);m.alphaTest=.45}
  if(d.tex)m.map=await tex(`tex/${d.tex}.webp`,true,big);
  if(d.n){m.normalMap=await tex(`tex/${d.n}.webp`,false,phone?512:1024);m.normalScale.setScalar(d.ns*1.1)}
  if(d.emit){m.emissive=new T.Color(...d.color);m.emissiveIntensity=Math.min(d.emit,9);if(d.tex)m.emissiveMap=m.map}
  if(name.startsWith('canopy')){m.userData.cloth=[m.color.clone(),d.emit?m.emissiveIntensity:0];cloths.push(m);tintCloth(m)}
  m.lightMap=lms[z]??=await lmTex(z);m.lightMap.channel=1;m.envMapIntensity=1;
  const o=ed?{room:ed.room,uniforms:ed.u[name],dye:1,key:'e'}:{};if(ed)m.envMap=PROBE[ed.room].env;
  if(name==='ground'){o.ground=1;const G4=await Promise.all(['drive_gravel','brown_mud_leaves_01_Diffuse','sparse_grass_Diffuse','ganges_river_pebbles_Diffuse'].map(n=>tex(`tex/${n}.webp`,true,phone?512:1024)));
    o.uniforms={g0:{value:G4[0]},g1:{value:G4[1]},g2:{value:G4[2]},g3:{value:G4[3]}};o.key='g';o.pars='uniform sampler2D g0,g1,g2,g3;'+GROUND;
    o.map=`vec2 q=vW.xy;float n1=fb(q*.11),n2=fb(q*.6+9.),far=smoothstep(30.,90.,distance(cameraPosition.xy,q));
      #define TX(t,s) mix(texture2D(t,q*s).rgb,texture2D(t,(q.yx+3.7)*s*.37).rgb,.45)
      vec3 gr=mix(texture2D(g0,q*.52).rgb,texture2D(g0,(q.yx+3.7)*.31).rgb,smoothstep(.35,.65,n2))*(.50+.36*n1)*vec3(1.04,1.,.90),mu=TX(g1,.40)*vec3(1.35,1.18,1.),gs=TX(g2,.33)*vec3(1.12,1.12,.95),pb=TX(g3,.38)*vec3(1.25,1.2,1.1);
      vec3 meadow=mix(vec3(.15,.20,.045),vec3(.27,.27,.09),n1)*(.75+.5*n2);
      vec3 c=mix(mu,gs,smoothstep(.40,.62,n1*.7+n2*.3));                                         // yard: worn dirt and thin grass
      float slope=smoothstep(12.5,15.,vW.y)*(1.-smoothstep(18.8,21.5,vW.y));c=mix(c,mix(vec3(.36,.27,.13)*(.55+n2),pb,.35*step(.55,n2)),slope*.55);
      float drive=(1.-smoothstep(-.4,.9,vW.y+n2*1.2-.6))*smoothstep(-27.,-24.,vW.y+n1*3.)*smoothstep(-7.,-4.,vW.x+n1*3.);
      float side=smoothstep(15.5,17.6,vW.x+n2)*(1.-smoothstep(10.,14.,vW.y));c=mix(c,gr,max(drive,side*(1.-smoothstep(27.,31.,vW.x))));
      c=mix(c,gr*1.15,smoothstep(3.,4.6,vW.x+n2)*(1.-smoothstep(8.,8.8,vW.x))*(1.-smoothstep(13.9,15.,vW.y+n2*.8-.4))*step(11.,vW.y));
      float fld=max(1.-smoothstep(-29.,-25.,vW.y+n1*3.),max(1.-smoothstep(-13.,-7.,vW.x+n1*4.),smoothstep(76.,82.,vW.y)));c=mix(c,meadow,fld*.92);
      float road=(1.-smoothstep(1.7,2.5,abs(vW.y+38.+3.*sin(vW.x*.03))+n2*.5));road=max(road,1.-smoothstep(1.6,2.4,abs(vW.x-31.-n1*2.)+step(-24.,vW.y)*9.+step(vW.y,-38.)*9.));c=mix(c,gr*1.15,road);
      c=mix(c,pb,smoothstep(-5.2,-5.9,vW.z+n2*.8)*(1.-smoothstep(74.,80.,vW.y)));c*=mix(1.,.45,smoothstep(-6.35,-6.6,vW.z));
      diffuseColor.rgb=c;`;m.color.set(1,1,1)}
  if(name==='rug_loft'||name==='granite'){}
  if(['deck','pine','floor'].includes(name)&&!ed)o.key='';
  if(name==='steel'||name==='steeld'){m.roughness+=.04;m.color.multiplyScalar(1.25);m.envMapIntensity=1.35}
  if(name==='leather'||name==='leatherd'){m.roughness=.36;m.normalScale.setScalar(.22);m.envMapIntensity=1.5;m.color.setRGB(m.color.r*.88,m.color.g*.95,m.color.b*1.12)}
  return matc[k]=patch(m,z,o)}
// ------------------------------------------------------------ geometry
const zones={},doors={},prot={},bulbs=[],embers=[],parts=S.pieces.map(()=>[]),solid=[];
function geo(d){const g=new T.BufferGeometry(),n=d.nv,q=new Uint16Array(bin,d.p,n*3),p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=d.lo[i%3]+q[i]/65535*d.ex[i%3];
  g.setAttribute('position',new T.BufferAttribute(p,3));const uq=new Uint16Array(bin,d.u,n*2),u=new Float32Array(n*2);for(let i=0;i<n*2;i++)u[i]=d.uo[i%2]+uq[i]/65535*d.ue[i%2];
  g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('uv1',new T.BufferAttribute(new Uint16Array(bin,d.l,n*2),2,true));
  g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bin,d.n,n*4),4,true));g.setIndex(new T.BufferAttribute(d.big?new Uint32Array(bin,d.i,d.ni):new Uint16Array(bin,d.i,d.ni),1));
  g.computeBoundingSphere();return g}
for(const d of S.draws){
  if(d.z.startsWith('p_')){(prot[d.z]??=[]).push(d);continue}
  const g=geo(d);if(d.m==='bulb'&&(d.z==='yard'||d.z.startsWith('deck')))bulbs.push(g);
  if(d.m==='ember'){g.computeBoundingBox();embers.push([d.z,g.boundingBox.clone()]);if(d.z==='greatf')continue}
  if(d.m==='tubwater')continue;
  const me=new T.Mesh(g,await material(d.m,d.z)),gl=S.mats[d.m].glass,k=d.z+(gl?'~g':'');
  if(!zones[k]){zones[k]=new T.Group();(gl?G:A).add(zones[k]);if(S.doors[d.z]){const h=S.doors[d.z];zones[k].position.set(h[0],h[1],h[2]);(doors[d.z]??={h,g:[],a:0,c:new T.Vector2(h[0],h[1])}).g.push(zones[k])}}
  if(S.doors[d.z]){const h=S.doors[d.z];g.translate(-h[0],-h[1],-h[2])}
  if(!d.r&&!gl)me.userData.pm=d.m;zones[k].add(me);me.matrixAutoUpdate=false;for(const[i,s,n]of d.r||[])parts[i].push({me,s,n,m:d.m,z:d.z,gl:!!gl});if(!d.r&&!gl&&!S.doors[d.z]&&d.z!=='yard'&&d.z!=='kcab'&&!d.z.startsWith('cb'))solid.push(me)}
// ------------------------------------------------------------ sky
const skyT=await tex(D+'sky.webp',false,phone?1024:2048);skyT.generateMipmaps=false;skyT.minFilter=T.LinearFilter;skyT.wrapT=T.ClampToEdgeWrapping;
const SKYFN=`uniform sampler2D sky;uniform vec3 hz;uniform vec2 sg;vec3 skyc(vec3 d){d=normalize(d);float u=.5-atan(d.y,d.x)/6.2831853;float v=asin(clamp(d.z,-1.,1.))/3.14159265+.5;float t=(v-(1.-540./1024.))/(540./1024.);
 vec3 c=textureLod(sky,vec2(u,clamp(t,.055,1.)),0.).rgb;c=c*c*sg.x;return mix(hz,c,smoothstep(-.02,sg.y,d.z));}`;
const skyM=new T.Mesh(new T.SphereGeometry(500,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sky:{value:skyT},hz:{value:new T.Vector3(1.25,1.08,.92)},sg:{value:new T.Vector2(8,.22)}},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',
 fragmentShader:'varying vec3 d;'+SKYFN+'void main(){gl_FragColor=vec4(skyc(d),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));skyM.frustumCulled=false;skyM.renderOrder=-10;A.add(skyM);
// ------------------------------------------------------------ trees, shrubs, grass
const sun=new T.DirectionalLight(new T.Color(1,.80,.58),7.5);sun.position.set(9+63,18+38,45);sun.target.position.set(9,18,-2);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-46,right:46,top:40,bottom:-40,near:1,far:200});sun.shadow.mapSize.setScalar(phone?2048:4096);sun.shadow.bias=-.0008;sun.shadow.normalBias=.05;sun.shadow.camera.up.set(0,0,1);
B.add(sun,sun.target,Object.assign(new T.HemisphereLight(new T.Color(.80,.92,1.15),new T.Color(.42,.40,.24),3.1),{}));B.children.at(-1).position.set(0,0,1);
const leafPatch=(m,h)=>{m.onBeforeCompile=s=>{s.uniforms.time=U.time;s.uniforms.haze=U.haze;s.uniforms.hc={value:h};
  s.vertexShader='uniform float time,hc;varying vec3 vP;varying float vO;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(normalize(position-vec3(0.,0.,hc))+vec3(0.,0.,.35)+normal*.25);')
   .replace('#include <begin_vertex>','vec3 transformed=position;vec3 wp=(instanceMatrix*vec4(position,1.)).xyz;vP=wp;vO=clamp(length((position-vec3(0.,0.,hc))/vec3(hc*.62)),0.,1.);float w=sin(time*1.3+wp.x*.7+wp.y*.5)*.5+sin(time*2.9+wp.x*2.1+wp.z)*.25;transformed.xy+=w*.018*clamp(position.z*.4,0.,1.6);');
  s.fragmentShader='varying vec3 vP;varying float vO;uniform vec3 haze;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float tn=fract(sin(floor(vP.x*.13)*12.9+floor(vP.y*.13)*78.2)*43758.5);diffuseColor.rgb*=mix(vec3(.94,1.02,.92),vec3(1.04,1.02,.88),tn*.6);`)
   .replace('#include <opaque_fragment>',`outgoingLight*=mix(.20,1.0,vO*vO);float hz=1.-exp(-max(distance(vP,cameraPosition)-45.,0.)*.0034);outgoingLight=mix(outgoingLight,haze,hz*.62);
   #include <opaque_fragment>`)};return m};
const M4=new T.Matrix4(),qt=new T.Quaternion(),Zx=new T.Vector3(0,0,1),v3=new T.Vector3(),sc=new T.Vector3();
for(const k in S.inst){if(!prot[k])continue;const L=S.inst[k],far=k.startsWith('p_far');
  for(const d of prot[k]){const g=geo(d),leaf=!!S.mats[d.m].cut;let m;
    if(leaf){m=new T.MeshLambertMaterial({map:await tex(`tex/${S.mats[d.m].cut}.webp`,true,phone?512:1024),alphaTest:.38,side:T.DoubleSide,alphaToCoverage:true});leafPatch(m,d.lo[2]+d.ex[2]*.46)}
    else m=new T.MeshLambertMaterial({map:await tex(`tex/${S.mats[d.m].tex}.webp`,true,512),color:new T.Color(...S.mats[d.m].color)});
    // split into chunks so off-screen plants are skipped
    const near=far?[L.filter(q=>q[1]>60),L.filter(q=>q[1]<=60&&q[0]<9),L.filter(q=>q[1]<=60&&q[0]>=9)]:[L];
    for(const c of near){if(!c.length)continue;const im=new T.InstancedMesh(g,m,c.length);c.forEach((q,i)=>{im.setMatrixAt(i,M4.compose(v3.set(q[0],q[1],q[2]),qt.setFromAxisAngle(Zx,q[3]),sc.setScalar(q[4])))});
      im.castShadow=!far;im.receiveShadow=!far;if(leaf&&!far)im.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:.45,side:T.DoubleSide});im.computeBoundingSphere();B.add(im)}}}
// terrain height and walk map
const HT=new Uint16Array(await unpack(D+'height.json')),HW=193;
const terr=(x,y)=>{const u=Math.min(Math.max((x+14)*4,0),191.99),v=Math.min(Math.max((y+26)*4,0),311.99),i=u|0,j=v|0,a=u-i,b=v-j,h=(p,q)=>HT[q*HW+p]/2000-12;return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b};
{const d=S.draws.find(d=>d.z==='terrain'),g=geo(d),P=g.attributes.position,L=g.attributes.uv1;let a,b,c;                 // find the affine lightmap mapping of the near patch
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i);if(Math.abs(x+20)<.3&&Math.abs(y+20)<.3)a=i;if(Math.abs(x-40)<.3&&Math.abs(y+20)<.3)b=i;if(Math.abs(x+20)<.3&&Math.abs(y-40)<.3)c=i}
 const o=[L.getX(a),L.getY(a)],ux=[(L.getX(b)-o[0])/(P.getX(b)-P.getX(a)),(L.getY(b)-o[1])/(P.getX(b)-P.getX(a))],uy=[(L.getX(c)-o[0])/(P.getY(c)-P.getY(a)),(L.getY(c)-o[1])/(P.getY(c)-P.getY(a))];
 const gd=prot.p_grass[0],gg=geo(gd),N=phone?5000:20000,m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{map:{value:await tex('tex/grass_card.webp',true,512)},lm:{value:lms.terrain},rg:lr('terrain'),time:U.time,o:{value:new T.Vector2(o[0]-P.getX(a)*ux[0]-P.getY(a)*uy[0],o[1]-P.getX(a)*ux[1]-P.getY(a)*uy[1])},ux:{value:new T.Vector2(...ux)},uy:{value:new T.Vector2(...uy)}},alphaToCoverage:true,
  vertexShader:`uniform vec2 o,ux,uy;uniform float time;uniform sampler2D lm;uniform float rg;varying vec2 vu;varying vec3 vL;varying float vh;attribute vec3 tint;varying vec3 vt;void main(){vu=uv;vh=position.z;vt=tint;vec4 w=instanceMatrix*vec4(position,1.);vec2 q=(instanceMatrix*vec4(0.,0.,0.,1.)).xy;w.x+=sin(time*1.7+q.x+q.y*.6)*.02*position.z*3.;vec3 l=textureLod(lm,o+ux*q.x+uy*q.y,0.).rgb;vL=pow(l,vec3(2.2))*rg;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D map;varying vec2 vu;varying vec3 vL,vt;varying float vh;void main(){vec4 c=texture2D(map,vu);if(c.a<.4)discard;gl_FragColor=vec4(c.rgb*vt*vL*(.55+vh*2.2),c.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
 const im=new T.InstancedMesh(gg,m,N),tint=new Float32Array(N*3);let n=0,s=7;const rn=()=>(s=(s*16807)%2147483647)/2147483647;
 while(n<N){const x=-13+rn()*46,y=rn()<.12?-25+rn()*24:12.5+rn()*30,z=terr(x,y);if(z<-6.3)continue;const f=Math.sin(x*.55+1)*Math.sin(y*.47)+.5*Math.sin(x*1.3+y*.9);
   const slope=y>13.6&&y<20;if(x>3&&x<8.2&&y<15)continue;if(y<12&&!(x<-7))continue;if(x>7.6&&x<10.2&&y<21)continue;if(!slope&&(f<rn()*1.3-.25||Math.hypot(x-3.4,y-27.2)<3.4))continue;
   const k=.55+rn()*.75;im.setMatrixAt(n,M4.compose(v3.set(x,y,z-.02),qt.setFromAxisAngle(Zx,rn()*6.28),sc.set(k,k,k*(slope?.9:.62))));const dry=slope?.55+rn()*.45:rn()*.6;tint.set([.75+dry*.75,.95+dry*.18,.62+dry*.12],n*3);n++}
 gg.setAttribute('tint',new T.InstancedBufferAttribute(tint,3));im.computeBoundingSphere();im.frustumCulled=true;A.add(zones.grass=im)}
// ------------------------------------------------------------ water and fire
const NT=(()=>{const n=256,a=new Uint8Array(n*n*4),w=[];let s=3;const rn=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<26;i++){const kx=Math.round((rn()-.5)*22),ky=Math.round((rn()-.5)*22);w.push([kx,ky,rn()*6.28,1/(3+Math.hypot(kx,ky))])}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let dx=0,dy=0;for(const[kx,ky,p,q]of w){const c=Math.cos((x*kx+y*ky)/n*6.28318+p)*q;dx+=c*kx;dy+=c*ky}const i=(y*n+x)*4;a[i]=128+dx*9;a[i+1]=128+dy*9;a[i+2]=255;a[i+3]=255}
 const t=new T.DataTexture(a,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
const water=(probe,col,scale,str,flow)=>new T.ShaderMaterial({uniforms:{...PROBE[probe].u,nm:{value:NT},time:U.time,col:{value:new T.Color(...col)}},vertexShader:'varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 vW;uniform sampler2D nm;uniform samplerCube cube;uniform float time;uniform vec3 col;void main(){vec2 p=vW.xy*${scale};vec2 n=(texture2D(nm,p+vec2(time*${flow},time*.01)).xy+texture2D(nm,p.yx*1.7-vec2(time*.013,time*${flow}*.6)).xy-1.);float d=distance(cameraPosition,vW);
 vec3 N=normalize(vec3(n*${str}/(1.+d*.03),1.)),V=normalize(vW-cameraPosition);vec3 r=reflect(V,N);r.z=abs(r.z)+.02;float f=.03+.97*pow(1.-max(dot(-V,N),0.),5.);vec3 c=mix(col*(1.+n.x*.6),textureCube(cube,r).rgb,clamp(f*1.05,0.,1.));gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
{const g=new T.PlaneGeometry(340,60);g.translate(10,68,-6.55);const m=new T.Mesh(g,water('river',[.085,.095,.06],'.13','.5','.012'));A.add(m);zones.river=m}
{const d=S.draws.find(d=>d.m==='tubwater');if(d){const m=new T.Mesh(geo(d),water('out',[.16,.42,.50],'.9','1.1','.10'));A.add(m);U.tub=m}}
const flame=(x,y,z,w,h,n,ax)=>{const g=new T.PlaneGeometry(w,h,1,1);g.translate(0,h/2,0);g.rotateX(Math.PI/2);if(ax)g.rotateZ(Math.PI/2);const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{time:U.time,n:{value:n}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 u;uniform float time,n;'+GROUND+`void main(){float x=u.x*n;float k=fb(vec2(x*2.2,u.y*2.6-time*1.7)),k2=fb(vec2(x*5.,u.y*5.-time*2.9));float e=n>1.5?smoothstep(0.,.06,u.x)*smoothstep(1.,.94,u.x):smoothstep(0.,.5,.5-abs(u.x-.5));float hgt=(.25+.95*ns(vec2(x*1.6,time*.9)))*e;float a=smoothstep(0.,.35,hgt-u.y+(k-.5)*.7+(k2-.5)*.25)*smoothstep(0.,.05,u.y)*(1.-u.y);
 vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.62,.18),smoothstep(.1,.8,a));gl_FragColor=vec4(c*a*3.2,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));m.position.set(x,y,z);G.add(m);return m};
const fires=[];for(const[z,b]of embers){const c=b.getCenter(new T.Vector3());if(z==='greatf'){const w=b.max.y-b.min.y;flame(c.x,c.y,b.min.z,w*1.02,.30,5,true);flame(c.x+.03,c.y,b.min.z-.01,w,.22,5,true)}else fires.push(flame(c.x,c.y,b.min.z,.62,.75,1,false))}
{const pts=[];for(const g of bulbs){const P=g.attributes.position;for(let i=0;i<P.count;){let x=0,y=0,z=0,n=0;const x0=P.getX(i),y0=P.getY(i),z0=P.getZ(i);while(i<P.count&&Math.hypot(P.getX(i)-x0,P.getY(i)-y0,P.getZ(i)-z0)<.16){x+=P.getX(i);y+=P.getY(i);z+=P.getZ(i);n++;i++}pts.push(x/n,y/n,z/n)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));G.add(new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{h:{value:800},gs:U.gs,ga:U.ga},vertexShader:'uniform float h,gs;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(h*gs/-p.z,2.,220.);}',fragmentShader:'uniform float ga;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-d,0.),2.6);gl_FragColor=vec4(vec3(1.,.55,.20)*a*ga,1.);}'})));U.bulb=G.children.at(-1).material.uniforms.h}
// ------------------------------------------------------------ room captures for reflections
const wait=()=>new Promise(r=>setTimeout(r));
const pm=new T.PMREMGenerator(R);
function capture(k){const q=PROBE[k],n=phone?128:k==='river'||k.startsWith('bath')?512:256,rt=q.rt||(q.rt=new T.WebGLCubeRenderTarget(n,{type:T.HalfFloatType,generateMipmaps:false}));const cc=new T.CubeCamera(.08,700,rt);cc.position.copy(q.pos);
  if(zones.river)zones.river.visible=k!=='river';skyM.frustumCulled=false;const old=q.cap;q.u.cube.value=q.env?px0:q.u.cube.value;
  const clear=R.autoClear,tm=R.toneMapping;R.toneMapping=T.NoToneMapping;R.autoClear=true;cc.update(R,A);R.autoClear=false;cc.update(R,B);R.autoClear=clear;R.toneMapping=tm;q.u.cube.value=rt.texture;
  if(k!=='river'){q.cap=pm.fromCubemap(rt.texture);const e=q.env;q.env=q.cap.texture;if(e){A.traverse(o=>{if(o.isMesh&&o.material.envMap===e)o.material.envMap=q.env});old.dispose()}}}
const px0=new T.CubeTexture([0,1,2,3,4,5].map(()=>{const c=document.createElement('canvas');c.width=c.height=1;return c}));px0.needsUpdate=true;
function recapture(L){const v={};for(const k in zones){v[k]=zones[k].visible;zones[k].visible=true}const sk=skyM.visible;skyM.visible=true;for(const k of L)capture(k);skyM.visible=sk;for(const k in v)zones[k].visible=v[k]}
{$('msg').textContent='Polishing the floors';R.shadowMap.needsUpdate=true;R.toneMapping=T.NoToneMapping;
 for(const k in PROBE){capture(k);await wait()}
 if(zones.river)zones.river.visible=true;R.toneMapping=T.CustomToneMapping;
 A.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){let z='out';for(let p=o;p;p=p.parent)for(const n in zones)if(zones[n]===p)z=n.replace('~g','');o.material.envMap=PROBE[zp(z)].env;o.material.needsUpdate=true}})}
// ------------------------------------------------------------ walking
const wm=await createImageBitmap(files[D+'walk.png']),wc=new OffscreenCanvas(wm.width,wm.height),wx=wc.getContext('2d',{willReadFrequently:true});wx.drawImage(wm,0,0);const WM=wx.getImageData(0,0,wm.width,wm.height).data,NX=wm.width,NY=wm.height;
const inStair=(x,y)=>x>12.55&&x<13.65&&y>2.03&&y<6.32;
const free=(x,y,l)=>{const i=Math.floor((x+14)/.05),j=Math.floor((y+26)/.05);if(i<0||j<0||i>=NX||j>=NY)return false;const k=(j*NX+i)*4;return inStair(x,y)?WM[k]>99||WM[k+1]>99:WM[k+l]>99};
function floorZ(x,y,l){if(inStair(x,y))return (6.32-y)/.268*.1875;if(l)return y>7.71?3.03:3;if(x>7.85&&x<9.95&&y>11.9&&y<14.66)return 0;if(x>7.85&&x<9.95&&y>=14.66&&y<20.05)return Math.min(0,-(y-14.66)/.385*.18-.09);if(x>7.8&&x<10&&y>=20.05&&y<20.41)return -2.7;if(x>0&&x<W&&y>0&&y<12)return 0;if(x>2.3&&x<15.5&&y>-2&&y<=0)return -.02;return terr(x,y)}
const P={x:8.9,y:-9,l:0,z:0,yaw:Math.PI/2,pitch:.05,tx:null};
function snap(x,y,l){for(let r=0;r<3;r+=.05)for(let a=0;a<6.28;a+=.35){const u=x+Math.cos(a)*r,v=y+Math.sin(a)*r;if(free(u,v,l))return[u,v]}return[x,y]}
function step(dx,dy){const n=Math.ceil(Math.hypot(dx,dy)/.03)||1;let ok=false;dx/=n;dy/=n;for(let i=0;i<n;i++){
  const t=(a,b)=>{if(free(P.x+a,P.y+b,P.l)){P.x+=a;P.y+=b;ok=true;if(inStair(P.x,P.y))P.l=P.y<4.2?1:0;return true}};
  if(!t(dx,dy)){const L=Math.hypot(dx,dy),h=Math.atan2(dy,dx);let d=false;for(const a of[.5,-.5,1,-1,1.35,-1.35])if(t(Math.cos(h+a)*L*Math.cos(a),Math.sin(h+a)*L*Math.cos(a))){d=true;break}if(!d)break}}return ok}
// stops: name, x, y, floor, look at x, y, z
const ROOMS=[['Outside'],['Front of the house',8.9,-10.5,0,8.9,0,2.6],['Main floor'],['Great room',4.75,6.9,0,11.2,2.6,1.55],['Fireplace',11.6,6.2,0,4.3,4.2,1.7],['Kitchen',8.75,6.3,0,12.3,3.1,1.1],['Dining and coffee bar',9.4,3.3,0,6.3,0,.95],
 ['Bedroom 1',3.55,3.75,0,1.0,7.0,.95],['Bath 1',1.95,2.5,0,4.1,1.3,1.1],['Bedroom 2',14.3,3.8,0,17.0,6.8,.95],['Bath 2',16.45,2.45,0,13.8,1.5,1.2],['Upstairs'],['Walkway',9.6,1.0,1,8.7,6.2,1.2],['Loft bunk room',14.3,2.7,1,17.2,6.3,3.9],['Bedroom 3',3.6,3.5,1,1.3,7.2,3.9],['Bath 3',2.2,2.5,1,1.2,.3,4.1],
 ['Decks'],['Lower deck',.95,9.1,0,12,10.0,1.1],['Terrace steps',10.2,10.9,0,7.3,15.6,-.1],['Hot tub',12.4,8.4,0,16.4,11.0,.8],['Upper deck',9.5,9.3,1,.5,10.2,4.0],['Upper deck foosball',10.9,8.75,1,13.1,9.9,3.55],['Yard'],['Yard stairs',9,24.5,0,9,8,1.6],['Fire pit',2.2,31.8,0,6.5,18,-.9],['Playground',9.3,24.6,0,14.4,28.2,-1.3],['River',6,41.5,0,13,66,-6]];
const eye=1.56;
function look(x,y,z){const dx=x-P.x,dy=y-P.y;P.yaw=Math.atan2(dy,dx);P.pitch=Math.atan2(z-(floorZ(P.x,P.y,P.l)+eye),Math.hypot(dx,dy))}
function go(r,cut){const f=()=>{[P.x,P.y]=snap(r[1],r[2],r[3]);P.l=r[3];P.z=floorZ(P.x,P.y,P.l);P.tx=null;look(r[4],r[5],r[6]);doorsNow=true};if(cut)return f();$('fade').style.opacity=1;setTimeout(()=>{f();$('fade').style.opacity=0},300)}
let doorsNow=false;
const roomAt=()=>{const{x,y,l}=P;if(x<0||x>W||y<0||y>12)return y<0&&y>-2.2&&x>2&&x<15.6?'Front porch':y<4?'Front yard':y>38?'River':'Yard';if(y>7.71)return l?'Upper deck':x>12?'Hot tub':'Lower deck';
 if(l)return x<4.27?(y<3?'Bath 3':'Bedroom 3'):x>12.5?'Loft':'Walkway';if(x<4.27)return y<3.2?'Bath 1':'Bedroom 1';if(x>13.72)return y<3.2?'Bath 2':'Bedroom 2';return x>11?'Kitchen':'Great room'};
// ------------------------------------------------------------ input
const keys={},st={on:false,id:null,x:0,y:0,dx:0,dy:0},lk={id:null,x:0,y:0,m:0,t:0};let touring=0;
let ED=null,PPL=null,PT=null;const cab=cabinets({T,S,zones,cam,P,$,ED:()=>ED,still:matchMedia('(prefers-reduced-motion:reduce)').matches});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(ED?.key(e)||PT?.key(e)||cab.key(e))return;if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter'))return;keys[e.code]=1;if(e.code.startsWith('Arrow'))e.preventDefault();stopTour()});addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
cv.addEventListener('pointerdown',e=>{stopTour();menu(false);if(ED?.down(e)||PT?.down(e))return;cv.focus({preventScroll:true});try{cv.setPointerCapture(e.pointerId)}catch{}
 if(e.pointerType==='touch'&&e.clientX<innerWidth*.42&&e.clientY>innerHeight*.35&&st.id===null){st.id=e.pointerId;st.x=e.clientX;st.y=e.clientY;st.dx=st.dy=0;const s=$('stick').style;s.display='block';s.left=e.clientX-56+'px';s.top=e.clientY-56+'px'}
 else if(lk.id===null){lk.id=e.pointerId;lk.x=e.clientX;lk.y=e.clientY;lk.m=0;lk.t=performance.now()}});
cv.addEventListener('pointermove',e=>{if(ED?.move(e)||PT?.move(e))return;if(e.pointerId===st.id){let a=(e.clientX-st.x)/46,b=(e.clientY-st.y)/46;const n=Math.max(1,Math.hypot(a,b));st.dx=a/n;st.dy=b/n;$('stick').firstChild.style.transform=`translate(${st.dx*36}px,${st.dy*36}px)`}
 else if(e.pointerId===lk.id){const a=e.clientX-lk.x,b=e.clientY-lk.y;lk.x=e.clientX;lk.y=e.clientY;lk.m+=Math.abs(a)+Math.abs(b);const k=cam.fov/innerHeight*Math.PI/180*(e.pointerType==='touch'?1.5:1.25);P.yaw+=a*k;P.pitch=Math.max(-1.35,Math.min(1.35,P.pitch+b*k))}});
const up=e=>{if(ED?.up(e)||PT?.up(e))return;if(e.pointerId===st.id){st.id=null;st.dx=st.dy=0;$('stick').style.display='none'}else if(e.pointerId===lk.id){lk.id=null;if(lk.m<7&&performance.now()-lk.t<350&&e.type==='pointerup'&&!ED?.tap(e)&&!PT?.tap(e)&&!cab.tap(e)){   // tap the floor to walk there
  const d=new T.Vector3(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize();for(let t=.3;t<30;t+=.05){const x=cam.position.x+d.x*t,y=cam.position.y+d.y*t,z=cam.position.z+d.z*t;if(z<=floorZ(x,y,P.l)+.01||z<=floorZ(x,y,0)){P.tx=[x,y];P.stuck=0;break}}}}};
cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();if(ED?.wheel(e))return;cam.fov=Math.max(35,Math.min(85,cam.fov+Math.sign(e.deltaY)*3));cam.updateProjectionMatrix()},{passive:false});
function menu(o){$('rooms').style.display=o?'block':'none';$('menu').setAttribute('aria-expanded',o)}
for(const r of ROOMS){const b=document.createElement(r.length>1?'button':'b');b.textContent=r[0];if(r.length>1)b.onclick=()=>{stopTour();menu(false);go(r)};$('rooms').append(b)}
$('menu').onclick=()=>menu($('rooms').style.display!=='block');
const stops=ROOMS.filter(r=>r.length>1);let ti=0,tt=0;function stopTour(){if(touring){touring=0;$('tour').textContent=innerWidth<521?'Tour':'Play tour'}}
$('tour').onclick=()=>{if(touring)return stopTour();touring=1;ti=0;tt=0;menu(false);go(stops[0]);$('tour').textContent='Stop tour'};
// ------------------------------------------------------------ real photos of the same place
const PHOTOS={'Front yard':['33','42'],'Front porch':['33'],'Great room':['00','02','01','04','03'],'Kitchen':['10','11','14','02'],'Bedroom 1':['15','16'],'Bath 1':['22','toilet'],'Bedroom 2':['18','17'],'Bath 2':['23','toilet'],'Bedroom 3':['20','19','21'],'Bath 3':['24'],'Walkway':['01','05'],'Loft':['40','37','38'],'Lower deck':['29','30'],'Hot tub':['34','35'],'Upper deck':['31'],'Yard':['26','28','27','25'],'River':['43','32']};
let phl=[],phi=0,phOn=false;
async function photo(i){phi=(i+phl.length)%phl.length;const im=$('ph').querySelector('img');im.alt='Real photo: '+roomAt();im.src=`photos/${phl[phi]}.webp`;$('phnext').style.display=phl.length>1?'':'none';try{await im.decode()}catch{}phOn=true;$('ph').classList.add('on')}
$('photo').onclick=()=>{stopTour();menu(false);const r=roomAt();phl=PHOTOS[r];if(r==='Great room'||r==='Kitchen'){const c=Math.cos(P.yaw),f=c>0?(P.x<7.5?'00':'10'):P.y<4.4&&P.x<12?'04':'02';phl=[f,...['00','10','02','04','03','01','11','14'].filter(n=>n!==f)]}if(r==='Lower deck'&&P.y>10.4&&P.x>7.2&&P.x<11)phl=['terrace','26','29','30'];if(r==='Yard'){phl=P.y<21&&P.x<11&&P.x>7?['terrace','26','25']:P.y<27&&P.x<11&&P.x>7&&Math.sin(P.yaw)<0?['26','terrace','28','27','25']:P.x>9?['25','27','28','26']:['28','27','26','25']}photo(0);$('phback').focus()};
$('phnext').onclick=()=>photo(phi+1);const phClose=()=>{phOn=false;$('ph').classList.remove('on');cv.focus()};$('phback').onclick=phClose;$('ph').querySelector('img').onclick=phClose;addEventListener('keydown',e=>{if(e.code==='Escape'&&phOn)phClose()});
// ------------------------------------------------------------ drawing
let dpr=Math.min(devicePixelRatio||1,phone?1.6:2),W0=0,H0=0;const cap=phone?1.3e6:3.4e6;
function size(){if(innerWidth<521!==U.nar){U.nar=innerWidth<521;$('edit').textContent=U.nar?'Furniture':'Edit furniture';$('photo').textContent=U.nar?'Photo':'See the real photo';$('tour').textContent=touring?'Stop tour':U.nar?'Tour':'Play tour'}W0=innerWidth;H0=innerHeight;const r=Math.min(dpr,Math.sqrt(cap/(W0*H0)));R.setPixelRatio(r);R.setSize(W0,H0,false);cam.aspect=W0/H0;cam.fov=W0<H0?82:68;cam.updateProjectionMatrix();ED?.size();if(U.bulb)U.bulb.value=H0*r}
addEventListener('resize',size);size();
let expo=1;const EX={in:2.5,out:1.0,deck:1.15,'Bedroom 1':1.5,'Bedroom 2':1.45,'Bedroom 3':1.5,'Bath 1':2.3,'Bath 2':2.3,'Bath 3':2.0,'Loft':1.8};
function vis(){if(ED?.top){for(const k in zones)zones[k].visible=true;return['',true]}const r=roomAt(),i=P.x>0&&P.x<W&&P.y>0&&P.y<7.75,s=(z,v)=>{for(const k of[z,z+'~g'])if(zones[k])zones[k].visible=v};
 const low=i&&!P.l&&!/^B/.test(r);s('bath1',/1$/.test(r)||low&&P.x<10);s('bath2',/2$/.test(r)||low&&P.x>8);s('bath3',/3$|Walk/.test(r));const shut=i&&/^B/.test(r);s('loft',!shut);s('bed1',!(shut&&!/1$/.test(r))&&!/Bedroom 3|Loft/.test(r));s('bed2',!(shut&&!/2$/.test(r))&&!/Bedroom 3/.test(r));s('bed3',!(shut&&!/3$/.test(r)));
 if(zones.grass)zones.grass.visible=!(shut&&/^Bath/.test(r));return [r,i]}
let last=performance.now(),slow=0,frames=0,bob=0,label='';
function frame(now,fixed){const dt=Math.min(.05,(now-last)/1000);last=now;U.time.value=now/1000%2000;
 let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-st.dy,s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+st.dx;P.yaw+=((keys.ArrowLeft||keys.KeyQ?1:0)-(keys.ArrowRight||keys.KeyE?1:0))*dt*1.7;
 const L=Math.hypot(f,s);if(L>.05){P.tx=null;const v=(keys.ShiftLeft?3.6:1.9)*dt/Math.max(1,L),c=Math.cos(P.yaw),n=Math.sin(P.yaw);step((c*f+n*s)*v,(n*f-c*s)*v)}
 else if(P.tx){const dx=P.tx[0]-P.x,dy=P.tx[1]-P.y,d=Math.hypot(dx,dy);if(d<.08)P.tx=null;else{const v=Math.min(d,2.2*dt),x=P.x,y=P.y;step(dx/d*v,dy/d*v);if(Math.hypot(P.x-x,P.y-y)<v*.25&&(P.stuck+=dt)>.3)P.tx=null}}
 if(touring){tt+=dt;P.yaw+=dt*.045*(ti%2?1:-1);if(tt>6.5){tt=0;ti++;if(ti>=stops.length)stopTour();else go(stops[ti])}}
 const z=floorZ(P.x,P.y,P.l);P.z+=(z-P.z)*Math.min(1,dt*11);if(Math.abs(P.z-z)>1)P.z=z;
 cam.position.set(P.x,P.y,P.z+eye);cam.lookAt(P.x+Math.cos(P.yaw)*Math.cos(P.pitch),P.y+Math.sin(P.yaw)*Math.cos(P.pitch),P.z+eye+Math.sin(P.pitch));
 ED?.tick(dt);const say=cab.tick(fixed?0:dt);if(!fixed)PPL?.tick(dt);
 for(const k in doors){const d=doors[k],near=Math.hypot(d.c.x+(d.h[3]>0?.4:-.4)-P.x,d.c.y-P.y)<1.75&&Math.abs(d.h[2]-P.z)<1.2||PPL?.near(d.c.x+(d.h[3]>0?.4:-.4),d.c.y,d.h[2]),t=near?d.h[3]*Math.PI/180:0;d.a+=(t-d.a)*(doorsNow?1:Math.min(1,dt*4));for(const g of d.g)g.rotation.z=d.a}doorsNow=false;
 const[r,i]=vis(),e=(i?(EX[r]||EX.in)*XM[0]:/deck|tub|porch/i.test(r)?EX.deck*XM[1]:EX.out*XM[2]);expo+=(e-expo)*(fixed?1:Math.min(1,dt*2.2));R.toneMappingExposure=expo;
 if(r!==label&&!fixed){label=r;$('tip').textContent=r;$('tip').style.opacity=1;clearTimeout(U.tt);U.tt=setTimeout(()=>$('tip').style.opacity=0,1800)}
 if(say&&!PT?.on){$('tip').textContent=phone?'Tap a cabinet or drawer to open it':say;$('tip').style.opacity=1;clearTimeout(U.tt);U.tt=setTimeout(()=>$('tip').style.opacity=0,4500)}
 for(const m of fires)m.rotation.z=Math.atan2(cam.position.y-m.position.y,cam.position.x-m.position.x)+Math.PI/2;
 {const c=ED?.top||cam;R.clear();R.render(A,c);R.render(B,c);R.render(G,c)}
 if(!fixed){const ms=now-(frame.p||now);frame.p=now;frames++;if(frames>90&&ms>30&&ms<400)slow++;else slow=Math.max(0,slow-.5);if(slow>50&&dpr>.8){dpr*=.8;slow=0;size()}}}
go(stops[0],true);
// ------------------------------------------------------------ day, sunset, night
// sun and sky here light the trees; the numbers follow the lamps, sun and sky used for the baked maps (src/build.py)
const dirOf=(az,el)=>[90*Math.cos(az)*Math.cos(el),90*Math.sin(az)*Math.cos(el),90*Math.sin(el)],RD=Math.PI/180;
const LOOK={
 day:{sky:'data/sky.webp',sg:[8,.22],hz:[1.25,1.08,.92],haze:[.86,.86,.80],sun:[1,.80,.58,7.5],dir:[63,38,45],hs:[.80,.92,1.15],hg:[.42,.40,.24],hi:3.1,river:[.085,.095,.06],tub:[.16,.42,.50],gs:.24,ga:.42,lamps:0,x:[1,1,1]},
 sunset:{sky:'data/sky_sunset.webp',sg:[3.6,.42],hz:[1.05,.46,.20],haze:[.80,.50,.36],sun:[1,.50,.20,13],dir:dirOf(46*RD,15*RD),hs:[1.05,.86,1.02],hg:[.42,.28,.18],hi:1.25,river:[.05,.045,.035],tub:[.10,.26,.32],gs:.34,ga:.55,lamps:.25,x:[1.08,1.12,1.2]},
 night:{sky:'data/sky_night.webp',sg:[1,.12],hz:[.10,.13,.20],haze:[.035,.050,.085],sun:[.55,.72,1,.13],dir:dirOf(112*RD,33*RD),hs:[.25,.42,1],hg:[.10,.12,.16],hi:.17,river:[.004,.006,.010],tub:[.05,.17,.22],gs:.62,ga:.30,lamps:1,x:[.86,1.35,2.4]}};
let XM=[1,1,1];const onLight=[],lampsB=[[3.4,27.2,-.9,[1,.45,.15],34,15],[9,14.5,3.2,[1,.72,.42],30,16],[9,24,1.2,[1,.70,.40],16,14],[2,-3,3.6,[1,.78,.52],30,14],[16,-3,3.6,[1,.78,.52],30,14]].map(([x,y,z,k,i,d])=>{const l=new T.PointLight(new T.Color(...k),i,d,2);l.position.set(x,y,z);l.userData.i=i;l.visible=false;B.add(l);return l});
function setLook(t){const k=LOOK[t],u=skyM.material.uniforms;u.hz.value.set(...k.hz);u.sg.value.set(...k.sg);U.haze.value.set(...k.haze);U.gs.value=k.gs;U.ga.value=k.ga;XM=k.x;clothT=t;cloths.forEach(tintCloth);
 sun.color.setRGB(k.sun[0],k.sun[1],k.sun[2]);sun.intensity=k.sun[3];sun.position.set(9+k.dir[0],18+k.dir[1],k.dir[2]);const h=B.children.find(o=>o.isHemisphereLight);h.color.setRGB(...k.hs);h.groundColor.setRGB(...k.hg);h.intensity=k.hi;
 for(const l of lampsB){l.visible=k.lamps>0;l.intensity=l.userData.i*k.lamps}for(const[m,q]of[[zones.river,k.river],[U.tub,k.tub]])m?.material.uniforms.col.value.setRGB(...q);R.shadowMap.needsUpdate=true}
/* exchange every light picture that still shows another time; all are ready before the first one changes */
let turning=null,want1='day',drawn='day';
async function relight(){for(;;){if(turning){await turning;continue}const L=(await Promise.all(Object.values(LT))).filter(t=>t.userData.time!==want1),late=onLight.filter(o=>o.time!==want1);if(!L.length&&!late.length&&drawn===want1)return;
  turning=(async()=>{const t=want1,J=await lightJ(t),z=Object.keys(LT),im=new Map,q=[];for(const n of z){const x=await LT[n];if(x.userData.time!==t)q.push([n,x])}
   const sk=await tex(await need(LOOK[t].sky),false,phone?1024:2048);sk.generateMipmaps=false;sk.minFilter=T.LinearFilter;sk.wrapT=T.ClampToEdgeWrapping;
   await Promise.all(Array.from({length:4},async()=>{for(let e;e=q.pop();)im.set(e[1],await lmBmp(e[0],t))}));const was=time;time=t;let g;try{g=await grid()}catch(e){time=was;throw e}
   const cover=lodge.ready&&!document.hidden;if(cover){$('fade').style.opacity=1;await new Promise(r=>setTimeout(r,320))}
   for(const[x,b]of im){x.image?.close?.();x.image=b;x.needsUpdate=true;x.userData.time=t}for(const n of new Set([...z.map(n=>n.replace(/_e$/,'')),'terrain']))lr(n).value=J.range[n]??S.range;
   skyM.material.uniforms.sky.value=sk;setLook(t);for(const o of onLight){o(g);o.time=t}
   for(const k in PROBE){recapture([k]);await wait()}drawn=t;expo=0;if(cover)$('fade').style.opacity=0})();try{await turning}finally{turning=null}}}
const TKEY='lodge-time-v1',tb=[...$('time').children],mark=()=>tb.forEach(b=>b.setAttribute('aria-pressed',b.value===want1));
async function setTime(t){if(!LOOK[t]||t===want1)return;const old=time;want1=t;mark();$('time').classList.add('busy');try{await relight();try{localStorage.setItem(TKEY,want1)}catch{}}catch(e){console.error(e);want1=old;mark();$('tip').textContent='That light did not load. Check the connection and try again.';$('tip').style.opacity=1;clearTimeout(U.tt);U.tt=setTimeout(()=>$('tip').style.opacity=0,4500)}$('time').classList.remove('busy')}
for(const b of tb)b.onclick=()=>{setTime(b.value);cv.focus()};
const ctx={T,S,A,G,R,cam,cv,P,U,PROBE,EU,EL,elm,eh,zones,parts,solid,WM,NX,NY,free,inStair,floorZ,roomAt,snap,material,skyM,lms,D,phone,lmTex,grid,onLight,files,total,unpack,tex,eye,go,setED:v=>ED=v,ED:()=>ED,patch,zp,recapture};
let edP;const editor=()=>edP??=import('./edit.js').then(m=>m.default(ctx)).then(async e=>{await relight();return e});
let ptP;const painter=()=>ptP??=import('./paint.js').then(m=>m.default(ctx)).then(p=>PT=p);
$('paint').onclick=async()=>{stopTour();menu(false);try{const p=await painter();cab.all(false,true);p.open()}catch(x){console.error(x);ptP=null;$('tip').textContent='The paint tools did not load. Check the connection and try again.';$('tip').style.opacity=1}};
const KEEP='lodge-layout-v1';$('edit').onclick=async()=>{stopTour();menu(false);$('edit').disabled=true;$('edit').textContent='Getting the furniture ready';try{const e=await editor();cab.all(false,true);e.open()}catch(x){console.error(x);edP=null;$('tip').textContent='The furniture editor did not load. Check the connection and try again.';$('tip').style.opacity=1}$('edit').disabled=false;$('edit').textContent=innerWidth<521?'Furniture':'Edit furniture'};
window.lodge={ctx,setTime,get time(){return time},cab,get PPL(){return PPL},editor,get ED(){return ED},painter,get PT(){return PT},P,go,stops,frame,R,cam,EX,free,step,floorZ,roomAt,zones,doors,A,B,G,ready:false,
 shot(e,t,fov,w=960,h=640){R.setPixelRatio(1);R.setSize(w,h,false);cam.aspect=w/h;const vf=2*Math.atan(Math.tan(fov*Math.PI/360)/cam.aspect)*180/Math.PI;cam.fov=vf;cam.updateProjectionMatrix();U.bulb.value=h;P.x=e[0];P.y=e[1];P.l=e[2]>3.2?1:0;expo=0;frame(performance.now(),true);cam.position.set(...e);cam.lookAt(...t);R.clear();R.render(A,cam);R.render(B,cam);R.render(G,cam);return cv.toDataURL('image/jpeg',.92)}};
try{if(localStorage.getItem(KEEP)){$('msg').textContent='Putting your furniture back';await editor()}}catch(e){console.error(e)}
try{if(localStorage.getItem('lodge-paint-v1')){$('msg').textContent='Putting your colors back';await painter()}}catch(e){console.error(e)}
{let t=Q.get('time');if(!LOOK[t])try{t=localStorage.getItem(TKEY)}catch{}if(LOOK[t]&&t!=='day'){$('msg').textContent=t==='night'?'Waiting for the stars':'Waiting for the sunset';await setTime(t)}}
$('bar').firstChild.style.width='100%';frame(performance.now(),true);lodge.ready=true;
{const K='lodge-people-v1',b=document.createElement('button');let on=true;try{on=localStorage.getItem(K)!=='off'}catch{}const lab=()=>b.textContent=on?'Hide the people':'Show the people';lab();$('rooms').prepend(b);b.id='ppl';
 const load=()=>import('./people.js').then(m=>m.default(ctx)).then(p=>{PPL=p;p.show(on)}).catch(e=>console.error(e));let started=false;const start=()=>{if(!started&&on){started=true;load()}};b.onclick=()=>{on=!on;try{localStorage.setItem(K,on?'on':'off')}catch{}lab();PPL?.show(on);start();menu(false);cv.focus()};setTimeout(start,1200)}
const begin=()=>{$('load').style.opacity=0;$('load').style.pointerEvents='none';setTimeout(()=>$('load').remove(),900);$('hud').style.opacity=$('time').style.opacity=1;$('tip').textContent=phone?'Left thumb walks, right thumb looks':'W A S D to walk, drag to look, or click the floor';$('tip').style.opacity=1;label=roomAt();U.tt=setTimeout(()=>$('tip').style.opacity=0,6000);last=performance.now();R.setAnimationLoop(t=>frame(t));cv.focus()};
$('msg').textContent='Ready. Walk every room, both decks and down to the river.';$('go').style.display='inline-block';$('bar').style.display='none';$('go').onclick=begin;if(Q.has('auto'))begin();
