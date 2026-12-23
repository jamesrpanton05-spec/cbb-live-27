import * as T from './lib/three.module.min.js'
import {lookOf,uniform,jersey,skin,darker} from './art.js'
import {weaveMap} from './kit.js'
// Version 9 athletes: a CC0 MakeHuman body on a 23-bone skeleton, moved by CMU basketball motion
// capture. The match engine still decides where everyone is; this file only decides how it looks.
let library
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=t=>(t=clamp(t),t*t*(3-2*t))
async function bin(url,magic){
 const b=await fetch(url).then(r=>{if(!r.ok)throw Error(url+' '+r.status);return r.arrayBuffer()}),v=new DataView(b)
 if(v.getUint32(0,true)!==magic)throw Error('Unexpected '+url)
 const n=v.getUint32(4,true);return {head:JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,n))),bytes:b,at:8+n}
}
const picture=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('Missing '+src));i.src='img/athlete/'+src+'.webp'})
export async function loadHuman(){
 if(library)return library
 const [body,motion]=await Promise.all([bin('athlete9.bin',0x4d394243),bin('motion9.bin',0x41394243)])
 const names=['skin0','skin1','shoes','eyes',...body.head.hair.map(h=>'hair_'+h)]
 const images=Object.fromEntries((await Promise.all(names.map(picture))).map((im,i)=>[names[i],im]))
 const clips={}
 for(const [k,c] of Object.entries(motion.head)){
  const B=body.head.bones.length,q=new Int16Array(motion.bytes,motion.at+c.at,c.n*B*4),h=new Int16Array(motion.bytes,motion.at+c.at+c.n*B*8,c.n*3)
  clips[k]={...c,q:Float32Array.from(q,x=>x/32767),h:Float32Array.from(h,x=>x/2000)}
 }
 return library={body,images,clips}
}
const kinds={f4:Float32Array,i2:Int16Array,u2:Uint16Array,u4:Uint32Array,i1:Int8Array,u1:Uint8Array}
const mean=(img)=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.drawImage(img,0,0,64,64);const d=x.getImageData(0,0,64,64).data,s=[0,0,0];let n=0
 for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]>90&&d[i]>d[i+2]){s[0]+=(d[i]/255)**2.2;s[1]+=(d[i+1]/255)**2.2;s[2]+=(d[i+2]/255)**2.2;n++}return s.map(v=>v/n)}
const lum=c=>.3*c.r+.59*c.g+.11*c.b

export function humans(scene,g,lib,keep){
 const {body,images,clips}=lib,H=body.head,B=H.bones,N=B.length,I=Object.fromEntries(B.map((b,i)=>[b,i])),rest=H.rest,parent=H.parent
 const light=g.prefs.graphics===3||matchMedia('(pointer:coarse)').matches&&g.prefs.graphics<4
 const part=(name)=>Object.fromEntries(Object.entries(H.parts[name]).map(([k,[t,at,n,w]])=>[k,[new kinds[t](body.bytes,body.at+at,n),w]]))
 const geometry=(d,pos)=>{
  const geo=keep(new T.BufferGeometry());geo.setAttribute('position',new T.BufferAttribute(pos||d.p[0],3));geo.setAttribute('normal',new T.BufferAttribute(d.n[0],3,true))
  geo.setAttribute('skinIndex',new T.BufferAttribute(d.si[0],4));geo.setAttribute('skinWeight',new T.BufferAttribute(d.sw[0],4,true))
  if(d.uv)geo.setAttribute('uv',new T.BufferAttribute(d.uv[0],2));if(d.r)geo.setAttribute('fit',new T.BufferAttribute(d.r[0],3));if(d.m)geo.setAttribute('paint',new T.BufferAttribute(d.m[0],2,true))
  geo.setIndex(new T.BufferAttribute((light&&d.l||d.i)[0],1));return geo
 }
 const bodyPart=part('body'),heads=[0,1,2,3].map(k=>{const p=Float32Array.from(bodyPart.p[0]),h=bodyPart['h'+k][0];for(let i=0;i<p.length;i++)p[i]+=h[i]/8000;const geo=geometry(bodyPart,p);return geo})
 const kitGeo=['jersey','shorts'].map(k=>geometry(part(k))),shoeGeo=geometry(part('shoes')),eyeGeo=[0,1,2,3].map(k=>geometry(part('eyes'+k))),hairGeo=Object.fromEntries(H.hair.map(h=>[h,geometry(part('hair_'+h))]))
 for(const geo of kitGeo){const f=geo.attributes.fit,uv=new Float32Array(f.count*2);for(let i=0;i<f.count;i++){uv[2*i]=f.getX(i)*1.1+f.getZ(i)*.5;uv[2*i+1]=f.getY(i)*1.1}geo.setAttribute('uv',new T.BufferAttribute(uv,2))}
 const map=(name,srgb=true)=>{const t=keep(new T.Texture(images[name]));if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;return t}
 const maps=Object.fromEntries(Object.keys(images).map(k=>[k,map(k)])),skinMean=[mean(images.skin0),mean(images.skin1)],weave=weaveMap(keep)
 const patch=(m,uniforms,vs,fs,extra)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms)
   s.vertexShader=vs.head+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vs.body)
   s.fragmentShader=fs.head+s.fragmentShader.replace('#include <map_fragment>',fs.map);if(fs.normal)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+fs.normal)}
  m.customProgramCacheKey=()=>extra;return m}

 function skinMaterial(){
  const u={tone:{value:new T.Color()},hair:{value:new T.Color()},grow:{value:new T.Vector2()}}
  const m=keep(new T.MeshStandardMaterial({map:maps.skin0,roughness:.56,metalness:0}));m.userData.u=u
  return patch(m,u,{head:'attribute vec2 paint;varying vec2 vPaint;\n',body:'vPaint=paint;'},{head:'uniform vec3 tone,hair;uniform vec2 grow;varying vec2 vPaint;\n',map:`#include <map_fragment>
   diffuseColor.rgb=min(diffuseColor.rgb*tone,vec3(.93));
   float stub=clamp(vPaint.x*grow.x+vPaint.y*grow.y,0.,.94);
   diffuseColor.rgb=mix(diffuseColor.rgb,hair*(.55+.45*diffuseColor.g/max(tone.g*.4,.02)),stub);`},'athlete-skin')
 }
 function jerseyMaterial(){
  const u={sheet:{value:null},trim:{value:new T.Color()},alt:{value:new T.Color()},neck:{value:new T.Vector3(...H.neck[0])},neckR:{value:new T.Vector3(...H.neck[1])},arm:{value:new T.Vector3(...H.shoulder)},range:{value:new T.Vector2(H.waist-.12,H.shoulder[1]+.06)}}
  const m=keep(new T.MeshStandardMaterial({normalMap:weave,normalScale:new T.Vector2(.32,.32),roughness:.8,side:T.DoubleSide}));m.userData.u=u
  return patch(m,u,{head:'attribute vec3 fit;varying vec3 vFit;\n',body:'vFit=fit;'},{head:`uniform sampler2D sheet;uniform vec3 trim,alt,neck,neckR,arm;uniform vec2 range;varying vec3 vFit;
   float fold(vec3 p){float d=smoothstep(.95,.1,(p.y-range.x)/(range.y-range.x));float a=atan(p.x,p.z);
    return d*(.6*sin(a*9.+p.y*2.6+sin(p.y*5.+a*2.))+.4*sin(a*17.-p.y*4.))+.35*sin(p.y*11.+abs(p.x)*13.)*smoothstep(.25,.6,abs(p.x));}\n`,map:`
   vec3 q=(vFit-neck)/neckR;float dn=(length(q)-1.)*.45;float da=-dot(vec3(abs(vFit.x),vFit.yz)-arm,vec3(.965,.262,0.))-.075;
   float edge=min(dn,da);if(edge<0.)discard;
   // Front and back panels are laid flat, the way a real jersey is cut, and meet at the side seams.
   float back=step(vFit.z,neck.z-.16-.10*smoothstep(4.6,5.3,vFit.y));float across=clamp(vFit.x/2.72,-.249,.249);
   vec2 st=vec2(back>.5?1.-across:.5+across,clamp((vFit.y-range.x)/(range.y-range.x),0.,1.));
   vec2 pa=vec2(vFit.x/2.72,(vFit.y-range.x)/(range.y-range.x)),dx=dFdx(pa),dy=dFdy(pa);
   vec3 ink=textureGrad(sheet,st,dx,dy).rgb;
   float aa=max(fwidth(edge),.002);
   ink=mix(trim,ink,smoothstep(.052-aa,.052+aa,edge));ink=mix(ink,alt,smoothstep(.02,.02+aa,edge)*(1.-smoothstep(.032,.032+aa,edge)));
   diffuseColor.rgb=ink;`,normal:`{float e=.02;float f0=fold(vFit);vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float hx=dFdx(f0),hy=dFdy(f0);
    vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);vec3 gr=sign(det)*(hx*r1+hy*r2);normal=normalize(abs(det)*normal-.028*gr);}`},'athlete-jersey')
 }
 function shortsMaterial(){
  const u={base:{value:new T.Color()},trim:{value:new T.Color()},alt:{value:new T.Color()},thigh:{value:new T.Vector3(...H.thigh[0])},knee:{value:new T.Vector3(...H.thigh[1])},range:{value:new T.Vector2(H.hem,H.waist)}}
  const m=keep(new T.MeshStandardMaterial({normalMap:weave,normalScale:new T.Vector2(.32,.32),roughness:.82,side:T.DoubleSide}));m.userData.u=u
  return patch(m,u,{head:'attribute vec3 fit;varying vec3 vFit;\n',body:'vFit=fit;'},{head:`uniform vec3 base,trim,alt,thigh,knee;uniform vec2 range;varying vec3 vFit;
   float fold(vec3 p){float a=atan(p.z,abs(p.x)-.45);return .7*sin(a*7.+p.y*3.+sin(p.y*4.))+.3*sin(a*13.-p.y*5.);}\n`,map:`
   vec3 p=vec3(abs(vFit.x),vFit.yz);if(p.y<range.x||p.y>range.y+.02)discard;
   float along=(p.y-knee.y)/(thigh.y-knee.y);vec3 axis=mix(knee,thigh,along);float a=atan(p.z-axis.z,p.x-axis.x);
   float w=.34+.42*smoothstep(1.,.0,along);float aa=max(fwidth(a),.004);
   vec3 ink=base;ink=mix(trim,ink,smoothstep(w-aa,w+aa,abs(a)));ink=mix(ink,alt,smoothstep(w*.62+aa,w*.62-aa,abs(a)));
   float h=p.y-range.x;ink=mix(trim,ink,smoothstep(.085,.09,h));ink=mix(ink,alt,step(.03,h)*step(h,.05));
   float b=range.y-p.y;ink=mix(trim,ink,smoothstep(.10,.105,b));
   diffuseColor.rgb=ink;`,normal:`{float f0=fold(vFit);vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float hx=dFdx(f0),hy=dFdy(f0);
    vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);vec3 gr=sign(det)*(hx*r1+hy*r2);normal=normalize(abs(det)*normal-.034*gr);}`},'athlete-shorts')
 }
 const col=(c,f=1)=>new T.Color(c).multiplyScalar(f)
 // Which hairstyle matches the portrait reading: [skin, hair, height 0-9, long, beard 0-9].
 function style(look,p){
  if(p.ref)return ['short04',.0]
  if(!look)return [['short04',null,'afro01','short01'][(p.i+p.team.id)%4],.9]
  const [,hair,tall,long]=look,dark=lum(new T.Color(look[0]))<.33&&lum(new T.Color(hair))<.05
  if(long)return [dark?'braid01':'long01',.9]
  if(tall<=1)return [null,tall?.8:.35]
  if(dark)return tall>=6?['afro01',.95]:[tall>=4?'short04':null,.93]
  return [tall>=7?'culturalibre_hair_05':tall>=4?'short01':'short02',.9]
 }
 // Braids and long hair stop at the collar.
 const hairMaterial=()=>{const m=keep(new T.MeshStandardMaterial({roughness:.6,side:T.DoubleSide,alphaTest:.42}));m.onBeforeCompile=q=>{q.vertexShader='varying float vFall;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFall=position.y;');q.fragmentShader='varying float vFall;\n'+q.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(vFall<5.12+.09*sin(vMapUv.x*90.))discard;')};m.customProgramCacheKey=()=>'athlete-hair';return m}
 const shoeMaterial=()=>{const u={shoe:{value:new T.Color()}},m=keep(new T.MeshStandardMaterial({map:maps.shoes,roughness:.5}));m.userData.u=u
  return patch(m,u,{head:'varying float vUp;\n',body:'vUp=position.y;'},{head:'uniform vec3 shoe;varying float vUp;\n',map:'#include <map_fragment>\nfloat sock=smoothstep(.40,.43,vUp);diffuseColor.rgb=mix(diffuseColor.rgb*shoe*1.25,vec3(.82)*(.72+.28*sin(vUp*150.)*.4+.2),sock);'},'athlete-shoe')}
 const eyeMat=keep(new T.MeshStandardMaterial({map:maps.eyes,roughness:.12}))
 function make(p){
  const bones=B.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=b.matrixWorldAutoUpdate=false;return b}),skeleton=keep(new T.Skeleton(bones,rest.map(([x,y,z])=>new T.Matrix4().makeTranslation(-x,-y,-z))))
  const add=(geo,mat)=>{const m=new T.SkinnedMesh(geo,mat);m.bindMode=T.DetachedBindMode;m.bind(skeleton,new T.Matrix4());m.frustumCulled=false;scene.add(m);return m}
  const sm=skinMaterial(),jm=jerseyMaterial(),pm=shortsMaterial(),shoe=shoeMaterial(),hm=hairMaterial()
  const sheet=keep(new T.CanvasTexture(uniform(p,3)));sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=8;sheet.wrapS=T.RepeatWrapping;jm.userData.u.sheet.value=sheet
  const mesh={skin:add(heads[0],sm),jersey:add(kitGeo[0],jm),shorts:add(kitGeo[1],pm),shoes:add(shoeGeo,shoe),eyes:add(eyeGeo[0],eyeMat),hair:add(hairGeo.short04,hm)}
  const self={mesh,bones,st:{w:{},phase:Math.abs(Math.sin(p.id*7.3)),act:null,actW:0,hand:[0,0],q:new Float32Array(N*4),pos:new Float32Array(N*3)}}
  self.dress=p=>{
   const look=lookOf(p),tone=new T.Color(look?look[0]:skin(p)),id=Number(p.card?.photo)||p.team.id*7+p.i*3,L=lum(tone),dark=L<.2?0:1,m=skinMean[dark],u=sm.userData.u,hc=look?look[1]:'#1c1614'
   const head=dark===0?0:L<.32?1:(id%5===0?3:2);mesh.skin.geometry=heads[head];mesh.eyes.geometry=eyeGeo[head]
   sm.map=maps['skin'+dark];u.tone.value.setRGB(tone.r/m[0],tone.g/m[1],tone.b/m[2]);u.hair.value.set(hc)
   const [h,buzz]=style(look,p);mesh.hair.visible=self.hairOn=!!h;if(h){mesh.hair.geometry=hairGeo[h];hm.map=maps['hair_'+h];hm.color.set(hc).multiplyScalar(2.1).addScalar(.012);hm.needsUpdate=true}
   u.grow.value.set(look?clamp((look[4]-1)/7)*.93:(id%3)*.3,buzz)
   const c=jersey(p),ju=jm.userData.u,su=pm.userData.u;sheet.image=uniform(p,3);sheet.needsUpdate=true
   ju.trim.value.set(c.trim);ju.alt.value.set(c.alt);su.base.value.set(p.ref?'#131418':c.base);su.trim.value.set(p.ref?'#131418':c.trim);su.alt.value.set(p.ref?'#131418':c.alt)
   shoe.userData.u.shoe.value.set(p.ref?'#25262b':p.i%5===1?c.trim:p.i%5===2?'#2a2b31':'#ffffff').lerp(new T.Color('#ffffff'),p.ref?0:.25)
  }
  self.dress(p);self.show=v=>{for(const k in mesh)mesh[k].visible=v&&(k!=='hair'||self.hairOn)};self.show(false);return self
 }
 // ---- motion
 const qa=new T.Quaternion(),qb=new T.Quaternion(),v0=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),m0=new T.Matrix4(),one=new T.Vector3(1,1,1),hip=[0,0,0],acc=new Float32Array(N*4),mix=(a,b,t)=>a+(b-a)*t
 const flip=B.map(b=>/[LR]$/.test(b)&&b!=='L'?I[b.slice(0,-1)+(b.endsWith('L')?'R':'L')]??I[b]:I[b])
 function sample(c,t,w,out,mirror){
  // t in frames. Adds the weighted pose to out, keeping quaternions in one hemisphere.
  const a=Math.floor(t),f=t-a,i0=c.loop?((a%c.n)+c.n)%c.n:clamp(a,0,c.n-1),i1=c.loop?(i0+1)%c.n:Math.min(i0+1,c.n-1),q=c.q,h=c.h
  for(let b=0;b<N;b++){
   const s=(mirror?flip[b]:b)*4,j=i0*N*4+s,k=i1*N*4+s,o=b*4;let d=q[j]*q[k]+q[j+1]*q[k+1]+q[j+2]*q[k+2]+q[j+3]*q[k+3]
   const e=d<0?-f:f,g=1-f;let x=q[j]*g+q[k]*e,y=q[j+1]*g+q[k+1]*e,z=q[j+2]*g+q[k+2]*e,u=q[j+3]*g+q[k+3]*e;if(mirror){y=-y;z=-z}
   d=out[o]*x+out[o+1]*y+out[o+2]*z+out[o+3]*u;const r=d<0?-w:w;out[o]+=x*r;out[o+1]+=y*r;out[o+2]+=z*r;out[o+3]+=u*r
  }
  hip[0]+=(mirror?-1:1)*mix(h[i0*3],h[i1*3],f)*w;hip[1]+=mix(h[i0*3+1],h[i1*3+1],f)*w;hip[2]+=mix(h[i0*3+2],h[i1*3+2],f)*w
 }
 function wants(p,s,f,side,owner){
  const w={},still=1-ease((s-.4)/2.4),low=clamp(p.guard),go=1-still;if(still>0){w.guard=still*low;const r=still*(1-low),alert=owner?.9:.12+.22*Math.abs(Math.sin(p.id*2.4));w[owner?'ready':'guard']=(w[owner?'ready':'guard']||0)+r*alert;w.stand=r*(1-alert)}
  const F=Math.max(0,f)**2*go,K=Math.max(0,-f)**2*go,S=side*side*go
  if(F){const pts=owner?[['dribble',5.4],['drive',13.5]]:[['walk',4],['jog',10],['run',13.4],['sprint',18]];let i=0;while(i<pts.length-1&&s>pts[i+1][1])i++
   const t=i<pts.length-1?clamp((s-pts[i][1])/(pts[i+1][1]-pts[i][1])):0;w[pts[i][0]]=(w[pts[i][0]]||0)+F*(1-t);if(t)w[pts[i+1][0]]=(w[pts[i+1][0]]||0)+F*t}
  if(K)w.back=K;if(S)w[side>0?'slideL':'slideR']=S;return w
 }
 const get=(q,b,o)=>o.set(q[b*4],q[b*4+1],q[b*4+2],q[b*4+3]),put=(q,b,o)=>{q[b*4]=o.x;q[b*4+1]=o.y;q[b*4+2]=o.z;q[b*4+3]=o.w}
 function forward(q,pos,from=1){
  for(let b=from;b<N;b++){const a=parent[b];v0.set(rest[b][0]-rest[a][0],rest[b][1]-rest[a][1],rest[b][2]-rest[a][2]).applyQuaternion(get(q,a,qa));pos[b*3]=pos[a*3]+v0.x;pos[b*3+1]=pos[a*3+1]+v0.y;pos[b*3+2]=pos[a*3+2]+v0.z}
 }
 const at=(pos,b,o)=>o.set(pos[b*3],pos[b*3+1],pos[b*3+2]),turn=(q,list,r)=>{for(const b of list){get(q,b,qb).premultiply(r);put(q,b,qb)}}
 // Two-bone reach that keeps the captured elbow or knee direction.
 function reach(q,pos,[a,b,c],tail,goal,w){
  const A=at(pos,a,v0).clone(),K=at(pos,b,v1).clone(),E=at(pos,c,v2).clone(),G=E.clone().lerp(goal,w),l1=K.distanceTo(A),l2=E.distanceTo(K),dir=G.sub(A),d=clamp(dir.length(),Math.abs(l1-l2)+.05,l1+l2-.012);dir.normalize()
  const x=(l1*l1-l2*l2+d*d)/(2*d),y=Math.sqrt(Math.max(0,l1*l1-x*x)),bend=K.clone().sub(A);bend.addScaledVector(dir,-bend.dot(dir));if(bend.lengthSq()<1e-5)bend.set(0,-1,-.3).addScaledVector(dir,.3*dir.z+dir.y);bend.normalize()
  const K2=A.clone().addScaledVector(dir,x).addScaledVector(bend,y),E2=A.clone().addScaledVector(dir,d),r=new T.Quaternion()
  r.setFromUnitVectors(v0.copy(K).sub(A).normalize(),v1.copy(K2).sub(A).normalize());turn(q,[a],r)
  r.setFromUnitVectors(v0.copy(E).sub(K).normalize(),v1.copy(E2).sub(K2).normalize());turn(q,[b,...tail],r)
 }
 const arms=[1,-1].map(s=>{const e=s>0?'L':'R';return [['arm','fore','hand'].map(k=>I[k+e]),[I['hand'+e],I['fing'+e]]]}),soles=['L','R'].map(e=>[I['foot'+e],I['toe'+e]]),spine=[I.neck,I.head]
 function animate(self,p,matrix,pose,dt,snap){
  const st=self.st,ca=Math.cos(p.angle),sa=Math.sin(p.angle),scale=p.h/6.38,vx=(p.vx*ca-p.vz*sa)/scale,vz=(p.vx*sa+p.vz*ca)/scale,s=Math.hypot(vx,vz),f=g.flight,owner=p===g.owner&&!f&&g.phase==='play'
  const w=wants(p,s,s>.01?vz/s:0,s>.01?vx/s:0,owner),k=snap?1:1-Math.exp(-dt*9);let sum=0,stride=0,rate=0
  for(const n in clips){if(!clips[n].loop)continue;const a=st.w[n]||0,b=a+((w[n]||0)-a)*k;st.w[n]=b<.004?0:b;sum+=st.w[n];if(clips[n].stride){stride+=clips[n].stride*st.w[n];rate+=st.w[n]}}
  st.phase=(st.phase+(rate>.02?clamp(s*rate/stride,0,2.7):.0)*dt)%1;st.idle=(st.idle||p.id*.7)+dt
  // Shots, layups, dunks and blocks play through on top.
  let act=null,time=0
  const drive=f?.from===p&&f.dunk,charge=owner&&g.charge
  if(charge){const u=g.charge.t/g.charge.ideal,n=g.ft?'freethrow':g.charge.dunk||/Layup|Floater/.test(g.charge.style)?'layup':'jumper',c=clips[n];act=n;time=c.mark-(g.ft?.95:.62)*(1-Math.min(1.08,u));st.release=c.mark}
  else if(drive||p.pose==='dunk'){act='layup';time=clips.layup.mark-.30+(.79-(p.jump||0))*.9}
  else if(p.pose==='shot'){act=st.last&&st.last!=='leap'?st.last:'jumper';time=clips[act].mark+(.63-p.follow)}
  else if(p.pose==='block'){act='leap';time=clips.leap.mark+(.5-p.jump/Math.max(p.hang,.01))*.8}
  if(act){if(act!==st.act&&st.actW<.1)st.actW=0;st.act=act;st.last=act;st.time=time}else if(st.actW>0)st.time=(st.time||0)+dt
  st.actW=clamp((st.actW||0)+(act?dt/.13:-dt/.2));if(snap)st.actW=act?1:0;if(!act&&!st.actW)st.last=null
  const A=ease(st.actW),mirror=p.hand>0
  acc.fill(0);hip[0]=hip[1]=hip[2]=0
  for(const n in st.w)if(st.w[n]){const c=clips[n];sample(c,c.stride?st.phase*c.n:(st.idle/c.dur%1)*c.n,st.w[n]/sum*(1-A),acc,mirror&&(n==='dribble'||n==='drive'||n==='ready'))}
  if(A>0){const c=clips[st.act];sample(c,clamp(st.time/c.dur)*(c.n-1),A,acc,mirror)}
  const q=st.q,pos=st.pos
  for(let b=0;b<N;b++){const o=b*4,l=1/Math.hypot(acc[o],acc[o+1],acc[o+2],acc[o+3]);for(let j=0;j<4;j++)q[o+j]=acc[o+j]*l}
  // Lean into acceleration and turns.
  const ax=clamp(((p.vx-(st.vx??p.vx))*ca-(p.vz-(st.vz??p.vz))*sa)/Math.max(dt,.004)/60,-1,1),az=clamp(((p.vx-(st.vx??p.vx))*sa+(p.vz-(st.vz??p.vz))*ca)/Math.max(dt,.004)/60,-1,1);st.vx=p.vx;st.vz=p.vz
  st.lx=mix(st.lx||0,ax,snap?1:1-Math.exp(-dt*6));st.lz=mix(st.lz||0,az,snap?1:1-Math.exp(-dt*6))
  qa.setFromEuler(new T.Euler(st.lz*.16,0,-st.lx*.2));const all=[];for(let b=0;b<N;b++)if(!/thigh|shin|foot|toe|hips/.test(B[b]))all.push(b);turn(q,all,qa.clone())
  pos[0]=hip[0];pos[1]=hip[1];pos[2]=hip[2];forward(q,pos)
  // Never sink through the hardwood.
  let low=0;for(const [a,b] of soles)low=Math.min(low,pos[a*3+1]-rest[a][1],pos[b*3+1]-rest[b][1]);if(low<0)for(let b=0;b<N;b++)pos[b*3+1]-=low
  // Head follows the ball.
  const inv=m0.copy(matrix).invert(),ball=v3.set(g.ball.x,g.ball.y,g.ball.z).applyMatrix4(inv).clone(),hx=at(pos,I.head,v1),yaw=clamp(Math.atan2(ball.x-hx.x,ball.z-hx.z),-.75,.75)*(owner&&!charge?0:.8)*(1-A*.6),pitch=charge||A>.5?-.32:0
  st.yaw=mix(st.yaw||0,yaw,snap?1:1-Math.exp(-dt*7));get(q,I.head,qb);const facing=v0.set(0,0,1).applyQuaternion(qb),now=Math.atan2(facing.x,facing.z)
  qa.setFromEuler(new T.Euler(pitch*.5,(st.yaw-now)*.55,0,'YXZ'));turn(q,[I.neck,I.head],qa.clone())
  // Hands on the ball, up on a block, out for a pass.
  const catching=f?.target===p&&f.type==='pass'?ease((f.time/f.period-.5)/.4):0,gather=charge?ease(g.charge.t/g.charge.ideal*2.2):0,both=owner&&(g.crew?.held||g.ft)?1:0
  pose.limbs.forEach(({s,hand})=>{
   const main=s===p.hand,i=s>0?0:1;let want=0
   if(owner)want=main?1:Math.max(gather*.95,both);if(drive)want=main?1:.55
   if(p.pose==='pass')want=Math.max(want,ease(p.follow/.2));if(catching)want=Math.max(want,catching);if(p.reach>0&&s===1)want=Math.max(want,ease(p.reach/.15))
   if(p.pose==='block')want=Math.max(want,ease(Math.sin(Math.PI*p.jump/p.hang)*1.4)*(main?1:.7));if(p.pose==='dunk'&&main)want=Math.max(want,ease(p.jump/.3));if(p.pose==='shot'&&main)want=Math.max(want,.55*ease(p.follow/.5))
   if(p.guard>.4&&!owner)want=Math.max(want,.45*p.guard*(1-A));if(p.ref&&p.signal)want=1
   st.hand[i]=snap?want:mix(st.hand[i],want,1-Math.exp(-dt*(want>st.hand[i]?22:9)));if(st.hand[i]<.01)return
   const [chain,tail]=arms[i];let goal=v3.set(hand[0],hand[1],hand[2]).clone()
   if(owner&&(main||gather>0||both)||drive){ // Palm on the surface of the ball, wrist behind it.
    const r=.404/scale,lift=gather>.05||drive;goal.set(ball.x+s*(lift?(main?.04:.34):both?.42:.05),ball.y+(lift?(main?-.33:-.02):both?-.02:.30),ball.z-(lift?(main?.44:.30):both?.34:.42))
    if(!lift&&!both){goal.y=Math.max(goal.y,pos[I.hips*3+1]-.75);goal.z=ball.z-.38}
   }
   forward(q,pos);if(low<0)for(let b=1;b<N;b++)pos[b*3+1]-=0
   reach(q,pos,chain,tail,goal,st.hand[i])
  })
  const y0=pos[1];forward(q,pos)
  // Natural finger curl.
  for(let b=0;b<N;b++){m0.compose(at(pos,b,v1),get(q,b,qa),one);self.bones[b].matrixWorld.multiplyMatrices(matrix,m0)}
 }
 return {make,animate}
}
