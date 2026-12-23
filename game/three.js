import {weave} from './net.js'
import {lighting} from './renderer.js'
import {hardwood} from './court.js'
import {decodeKit,fitted,weaveMap} from './kit.js'
import {buildOf} from './rig.js'
import {bowl} from './bowl.js'
import {jerseyRig,anatomy,shape,torso,skull,profile,complexion} from './athlete.js'
import * as T from './lib/three.module.min.js'
import {lookOf,floor,crowd,ads,skin,jersey,darker,uniform,basketball,surface} from './art.js'
import {pose,Broadcast} from './pose.js'
import {rim} from './sim.js'
import {humans} from './human.js'
const PI=Math.PI
const up=new T.Vector3(0,1,0),v=new T.Vector3(),v2=new T.Vector3()
export function build3D(canvas,gl,g,bytes,lib){
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:g.prefs.graphics!==2,alpha:false,powerPreference:'high-performance'})
 const view=new Broadcast(g),scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.2,260),home=g.venue||g.teams[0]
 scene.background=new T.Color('#090b12')
 const materials=new Map(),resources=new Set()
 const keep=o=>{resources.add(o);return o}
 const source=(canvas,repeat=1)=>{
  const tex=keep(new T.CanvasTexture(canvas));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  if(repeat>1){tex.wrapS=T.RepeatWrapping;tex.repeat.x=repeat}return tex
 }
 function matte(c,flat=false){
  if(c.isMaterial)return c
  const key=flat?'f'+c:c
  if(!materials.has(key))materials.set(key,keep(flat?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c})))
  return materials.get(key)
 }
 function decal(img,extra={},rep=1){return keep(new T.MeshBasicMaterial({map:source(img,rep),...extra}))}
 function mesh(parent,geo,c,x=0,y=0,z=0){
  const obj=new T.Mesh(keep(geo),matte(c));obj.position.set(x,y,z);parent.add(obj);return obj
 }
 const boxG=keep(new T.BoxGeometry(1,1,1)),roundG=keep(new T.SphereGeometry(1,12,8)),planeG=keep(new T.PlaneGeometry(1,1))
 function scale(parent,geo,c,x,y,z,sx,sy,sz){const m=mesh(parent,geo,c,x,y,z);m.scale.set(sx,sy,sz);return m}
 const box=(...args)=>scale(args[0],boxG,...args.slice(1))
 const oval=(...args)=>scale(args[0],roundG,...args.slice(1))
 function panel(c,x,y,z,w,h,rot=0){
  const m=scale(scene,planeG,c,x,y,z,w,h,1);m.rotation.y=rot;return m
 }
 const ambient=new T.HemisphereLight(0xfff5ee,0x97a1b1,1.18);scene.add(ambient)
 const sun=new T.DirectionalLight(0xfffaf1,1.95);sun.position.set(9,25,16);scene.add(sun)
 const back=new T.DirectionalLight(0xe7edff,1.62);back.position.set(-6,8,-14);scene.add(back)
 const reflect=hardwood(renderer,scene,camera,source(floor(home)),keep,g.prefs.graphics)
 const composite=lighting(renderer,scene,camera,sun,keep,g.prefs.graphics)
 box(scene,matte('#101118',true),0,-.19,0,135,.29,78)
 if(!g.practice&&g.prefs.graphics!==2){
  const seats=crowd(home),rows=(g.prefs.graphics===5?17:12)+(home.layout.plan==='dome'?3:home.layout.plan==='compact'?-1:0)
  const deck=(w,d,rot)=>{
   const tex=source(seats);tex.wrapS=T.RepeatWrapping;tex.repeat.set(w/92,1)
   const pivot=new T.Group();pivot.rotation.y=rot;scene.add(pivot)
   const m=new T.Mesh(keep(new T.PlaneGeometry(w,30)),keep(new T.MeshBasicMaterial({map:tex,color:'#8d8d99'})))
   m.position.set(0,rows*home.layout.rise+19,-d);m.rotation.x=-.5;pivot.add(m)
   const lip=new T.Mesh(keep(new T.BoxGeometry(w,1.5,.6)),matte(home.color));lip.position.set(0,rows*home.layout.rise+5.6,-d+7.4);pivot.add(lip)
  }
  const near=33+rows*2.65+9,far=57+rows*2.65+9
  deck(2*far,near,0);deck(2*far,near,PI);deck(2*near,far,PI/2);deck(2*near,far,-PI/2)
 }
 // Roof steel, catwalks and hung lights. Round buildings get radial ribs, the rest get straight trusses.
 if(!g.practice&&g.prefs.graphics!==2){
  const round=home.layout.plan==='round'||home.layout.plan==='dome',bars=[],lamps=[],o=new T.Object3D(),y=round?58:52
  const bar=(x,h,z,l,w,t,ry=0,rz=0)=>{o.position.set(x,h,z);o.rotation.set(0,ry,rz,'YXZ');o.scale.set(l,t,w);o.updateMatrix();bars.push(o.matrix.clone())}
  if(round)for(let i=0;i<20;i++){const a=i*PI/10;bar(Math.cos(a)*48,y-7,Math.sin(a)*48,92,.9,1.4,-a,-.2)}
  if(round)for(const [R,h] of [[28,y-2.6],[56,y-8.6],[84,y-14.4]])for(let i=0;i<36;i++){const a=i*PI/18;bar(Math.cos(a)*R,h,Math.sin(a)*R,.7,R*.176,.7,-a)}
  if(!round)for(let i=-6;i<=6;i++){const x=i*15;bar(x,y,0,1,150,1);bar(x,y-6,0,.8,150,.8);for(let j=-9;j<=9;j++){o.position.set(x,y-3,j*8);o.rotation.set((j%2?1:-1)*.86,0,0);o.scale.set(.4,7.6,.4);o.updateMatrix();bars.push(o.matrix.clone())}}
  for(const z of [-22,22]){bar(0,y-10,z,120,2.4,.35);for(const s of [-1.2,1.2])bar(0,y-8.2,z+s,120,.12,.12)}
  for(const z of [-22,22])for(let i=-9;i<=9;i++){o.position.set(i*6,y-11,z);o.rotation.set(z>0?.35:-.35,0,0);o.scale.set(1.5,.9,1.5);o.updateMatrix();lamps.push(o.matrix.clone())}
  const steel=keep(new T.InstancedMesh(boxG,matte('#2b2f38'),bars.length)),glow=keep(new T.InstancedMesh(boxG,keep(new T.MeshBasicMaterial({color:new T.Color(3.2,3.1,2.8)})),lamps.length))
  bars.forEach((m,i)=>steel.setMatrixAt(i,m));lamps.forEach((m,i)=>glow.setMatrixAt(i,m));scene.add(steel,glow)
 }
 const audience=bowl(scene,g,keep),sponsors=decal(ads(home)),baseline=decal(ads(home))
 for(let side of [-1,1]){
  box(scene,'#090a0d',0,1.48,side*30,112,3,.74)
  panel(sponsors,0,1.48,side*29.59,107,2.7,side===1?PI:0)
  box(scene,'#111219',side*54.5,1.47,0,.6,3,62)
  panel(baseline,side*54.17,1.54,0,60,2.58,-side*PI/2)
  for(let j=-7;j<=7;j++){
   box(scene,matte('#b5b7c0',true),j*8,3.02,side*30,7.96,.07,.63)
  }
 }
 const postSets=[]
 const glass=keep(new T.MeshPhysicalMaterial({color:0xc8e6f8,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide,roughness:.08,ior:1.52,clearcoat:1,transmission:g.prefs.graphics===5?.48:0}))
 const white=matte('#f9f8f4',true),rimMat=matte('#fb460a',true),nets=[],clocks=[]
 for(const side of [-1,1]){
  const base=scene.children.length
  const post=side*49.5,board=side*43
  box(scene,darker(home.color,.52),post,3.25,0,2.25,6.5,3.7)
  box(scene,home.color,side*48.36,3.05,0,.12,5.68,3.7)
  box(scene,'#30343f',post,8.76,0,1.25,5.1,1.3)
  box(scene,'#393e47',side*46.8,11,0,7.4,.58,1.24)
  box(scene,'#202432',side*46.8,10.28,0,6.7,.24,1.24).rotation.z=-side*.19
  box(scene,glass,board,11.51,0,.11,3.62,6)
  for(let y of [9.7,13.34])box(scene,white,board,y,0,.1,.1,6.1)
  for(let z of [-3,3])box(scene,white,board,11.51,z,.1,3.65,.105)
  box(scene,darker(home.color),board,9.55,0,.4,.25,6.13)
  for(let y of [10.17,11.75])box(scene,white,board-side*.075,y,0,.081,.103,2.16)
  for(let z of [-1.03,1.03])box(scene,white,board-side*.075,10.96,z,.08,1.66,.1)
  box(scene,rimMat,42.74*side,10,0,.53,.18,.56)
  const hoop=mesh(scene,new T.TorusGeometry(.805,.062,8,32),rimMat,rim*side,10,0);hoop.rotation.x=PI/2
  const group=new T.Group();group.position.set(rim*side,9.98,0);scene.add(group)
  const cloth=weave(),vertices=cloth.vertices
  const netG=keep(new T.BufferGeometry());netG.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  group.add(new T.LineSegments(netG,keep(new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.82}))))
  nets.push({object:group,side,attr:netG.attributes.position,cloth,hoop,hit:false})
  box(scene,'#111216',side*43.7,14.57,0,1.22,2.2,2.91)
  const clock=surface(192,126),boardMat=decal(clock.canvas)
  panel(boardMat,side*43.07,14.58,0,2.88,2.16,-side*PI/2)
  panel(boardMat,side*43.65,14.58,1.48,1.22,2.06)
  clocks.push({clock,boardMat});postSets.push({side,pieces:scene.children.slice(base)})
 }
 // Instanced tapered limbs and joints share the same lighting across all ten athletes.
 const rod=new T.CylinderGeometry(.82,1,1,10),m=matte('#ffffff')
 function batch(geometry,size){
  const obj=new T.InstancedMesh(keep(geometry),m,size);obj.count=0;obj.frustumCulled=false;obj.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(obj);keep(obj);return obj
 }
 const rods=batch(rod,400),spheres=batch(roundG,1150),boxes=batch(boxG,220)
 const worker=new T.Object3D(),tint=new T.Color(),body=new T.Object3D(),tmp=new T.Matrix4()
 function stamp(b,c){
  worker.updateMatrix();tmp.multiplyMatrices(body.matrix,worker.matrix)
  b.setMatrixAt(b.count,tmp);b.setColorAt(b.count++,tint.set(c))
 }
 function dot(c,a,w,h=w,d=w,b=spheres){
  worker.position.fromArray(a);worker.quaternion.identity();worker.scale.set(w,h,d);stamp(b,c)
 }
 function limb(a,b,r,c,batch=rods){
  v.fromArray(a);v2.fromArray(b).sub(v);const dist=v2.length()
  worker.position.copy(v).addScaledVector(v2,.5)
  worker.quaternion.setFromUnitVectors(up,v2.normalize());worker.scale.set(r,dist+.025,r)
  stamp(batch,c)
 }
 const shadow=surface(128,128),grad=shadow.createRadialGradient(64,64,0,64,64,63)
 grad.addColorStop(0,'#0c0a10a2');grad.addColorStop(.48,'#10090844');grad.addColorStop(1,'#1b0f1300')
 shadow.fillStyle=grad;shadow.fillRect(0,0,128,128)
 const sm=decal(shadow.canvas,{transparent:true,depthWrite:false})
 const shade=()=>{const s=panel(sm,0,.035,0,4.5,2.91);s.rotation.x=-PI/2;return s}
 const kit=decodeKit(bytes,keep)
 const fabric=weaveMap(keep),torsoGeo=torso(),faceGeo=kit.Head
 const heads=new Map()
 function shapedHead(p){
  const type=profile(p)
  if(heads.has(type))return heads.get(type)
  const geo=keep(faceGeo.clone()),pos=geo.attributes.position
  for(let j=0;j<pos.count;j++){
   const y=pos.getY(j),x=pos.getX(j),z=pos.getZ(j)
   const jaw=T.MathUtils.clamp(-y*3,0,1),bridge=Math.exp(-90*x*x-70*y*y)*Math.max(0,z)
   pos.setXYZ(j,x*(1+jaw*((type%5)-2)*.046),y*(1+.013*(type%4-1)),z+bridge*.022*(type-5))
  }
  geo.computeVertexNormals();heads.set(type,geo);return geo
 }
 const legwear=batch(shape([[-.5,.87,.86],[-.44,.96,.96],[.14,1,1],[.43,1.05,1.05],[.5,.98,.98]],18,.06),25)
 const muscle=batch(shape([[-.5,.68,.68],[-.34,.93,.93],[-.16,1,1],[.1,.916,.91],[.38,.66,.66],[.5,.62,.62]],12),90)
 const sneaker=batch(shape([[-.16,.195,.43,.17],[-.08,.205,.46,.174],[.035,.19,.415,.135],[.115,.17,.29,.075],[.215,.145,.182,-.024],[.24,.01,.01,0]],14),24)
 const batches=[rods,spheres,boxes,legwear,muscle,sneaker]
 const officials=g.practice?[]:[-1,1].map((sign,i)=>({...g.people[0],ref:true,id:10+i,i:1,number:0,card:null,h:6.05,x:sign*18,z:sign*26.2,sign}))
 // Version 9 athletes. Low graphics (and any loading problem) keeps the Version 8 players.
 const crew=lib&&g.prefs.graphics!==2?humans(scene,g,lib,keep):null
 const people=g.sides.flat().concat(officials).map(p=>{
  if(crew){const contact=[shade(),shade()],shadow=shade();contact.forEach(m=>m.visible=false);shadow.visible=false;return {human:crew.make(p),card:p.card,shadow,contact,limbs:[],top:{},face:{}}}
  const cols=jersey(p),skinC=skin(p)
  const top=jerseyRig(torsoGeo,keep(new T.MeshStandardMaterial({map:source(uniform(p)),normalMap:fabric,normalScale:new T.Vector2(.46,.46),roughness:.78})),keep);scene.add(top)
  const face=mesh(scene,shapedHead(p),keep(new T.MeshStandardMaterial({map:source(complexion(p)),roughness:.51,metalness:0})))
  face.visible=top.visible=false
  const shadow=shade(),contact=[shade(),shade()];contact.forEach(m=>m.visible=false);shadow.visible=false
  const skinMat=keep(new T.MeshStandardMaterial({color:skinC,roughness:.47,side:T.DoubleSide}))
  const limbs=[-1,1].map(s=>({arm:fitted(scene,kit.Arm,skinMat,1.13,s,keep),leg:fitted(scene,kit.Leg,skinMat,1.54,s,keep)}))
  return {limbs,card:p.card,cols,skinC,top,shadow,contact,face}
 })
 const fLerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 let frame=0
 function player(p){
  if(crew){athlete(p);return}
  const person=people[p.id]
  if(person.card!==p.card){
   person.card=p.card;person.face.geometry=shapedHead(p);person.skinC=skin(p);person.limbs[0].arm.mesh.material.color.set(person.skinC)
   for(const [m,img] of [[person.top,uniform(p)],[person.face,complexion(p)]]){
    m.material.map.image=img;m.material.map.needsUpdate=true
   }
  }
  const {cols:co,skinC:c,top,shadow,contact,face}=people[p.id],{hip,shoulder,head,limbs}=pose(g,p)
  const k=p.h/6.38,dy=hip[1],black='#1b191d',look=lookOf(p),ha=look?look[1]:p.i===1&&p.team.id%2===1?'#6c4029':'#201a1a'
  body.position.set(p.x,p.y,p.z);body.rotation.y=p.angle;const build=buildOf(p);body.scale.set(k*build,k,k*build);body.updateMatrix()
  shadow.visible=true;shadow.position.set(p.x,.037,p.z)
  shadow.scale.set(4.3+p.y*.46,2.85+p.y*.2,1)
  top.userData.fit(p,limbs);top.visible=true
  worker.position.fromArray(fLerp(hip,shoulder,.52))
  worker.rotation.set(Math.atan2(shoulder[2],shoulder[1]-dy),0,0)
  worker.scale.set(1+.014*p.gait*Math.sin(p.step),2.03,1+.027*p.gait*Math.cos(p.step))
  worker.updateMatrix();top.matrix.multiplyMatrices(body.matrix,worker.matrix);top.matrixAutoUpdate=false;top.matrixWorldNeedsUpdate=true
  dot(co.base,[hip[0],dy-.252,0],.696,.482,.444)
  dot(co.trim,[hip[0],dy-.01,0],.666,.068,.427)
  const [hx,hy,hz]=head,style=profile(p)
  limb([0,shoulder[1]-.09,shoulder[2]], [hx,hy-.16,hz-.074],.236,c)
  dot(co.trim,[0,shoulder[1]+.062,shoulder[2]],.32,.064,.282)
  const watch=Math.atan2(g.ball.x-p.x,g.ball.z-p.z)-p.angle
  const turn=p===g.owner?0:Math.max(-.48,Math.min(.48,Math.atan2(Math.sin(watch),Math.cos(watch))))
  worker.position.fromArray(head);worker.rotation.set(0,turn,0);worker.scale.set(.955+.011*style,1,.99)
  worker.updateMatrix();face.matrix.multiplyMatrices(body.matrix,worker.matrix)
  face.matrixAutoUpdate=false;face.matrixWorldNeedsUpdate=true;face.visible=true
  const tall=look?look[2]:0,curls=look?tall>6:style%4===2||style===5
  if(!look)dot(ha,[hx,hy+.287,hz-.055],.331,curls?.268:.19,.388)
  else if(tall)dot(ha,[hx,hy+.225+tall*.008,hz-.052],.299+tall*.0045,.165+tall*.0125,.338+tall*.005)
  if(look?.[3])for(let j=0;j<11;j++){
   // Shoulder-length hair: strands from the crown down the sides and back.
   const sx=Math.cos((j/10)*Math.PI)*.315,sz=-.09-Math.sin((j/10)*Math.PI)*.25
   limb([hx+sx*.8,hy+.24,hz+sz*.7],[hx+sx*1.06,hy-.33-.05*Math.sin(p.step+j)*p.gait,hz+sz-.03-.05*p.gait],.062,ha)
  }
  const detail=g.replay||p===g.human||g.prefs.graphics===5||g.prefs.graphics!==2&&camera.position.distanceToSquared(body.position)<3800
  if(curls&&detail){
   for(let j=0;j<22;j++){
    const u=j*.043,a=j*2.4,r=.33*Math.sqrt(1-u*u)
    dot(j%3?ha:'#2c2220',[hx+r*Math.sin(a),hy+.244+u*.236,hz-.05+r*1.14*Math.cos(a)],.104,.114,.108)
   }
  }else if(!look&&style%4===3){
   for(let j=-3;j<=3;j++)dot(ha,[hx+j*.079,hy+.328-j*j*.012,hz-.058],.055,.16,.34-j*j*.012)
  }
  if(!look&&(style===2||style===7))dot(co.trim,[hx,hy+.19,hz-.038],.35,.083,.424)
  for(const {s,thigh,knee,foot,sh,elbow,hand} of limbs){
   const sole=contact[s===1?1:0]
   sole.visible=true;sole.position.set(foot[0],0,foot[2]+.13).applyMatrix4(body.matrix);sole.position.y=.048
   sole.scale.set(.91,1.46,1);sole.rotation.z=p.angle
   const eyeX=s*.11
   dot('#39231d',[hx+eyeX*Math.cos(turn)+.307*Math.sin(turn),hy+.017,hz+.307*Math.cos(turn)-eyeX*Math.sin(turn)],.032,.019,.021)
   const tight=p.i===1||p.i===4&&s<0,secs=tight?'#22232a':c
   const model=person.limbs[s===1?1:0]
   model.leg.fit(body.matrix,thigh,knee,foot)
   if(tight){limb(thigh,knee,.30,secs,muscle);limb(knee,foot,.245,secs,muscle)}
   const hem=fLerp(thigh,knee,p.team.year<1991?.47:.72)
   const flutter=.038*p.gait*Math.sin(2*p.step+s)
   hem[1]+=flutter;hem[2]-=p.gait*.049*Math.cos(p.step+s)
   limb(thigh,hem,.423,co.base,legwear);limb(fLerp(thigh,hem,.85),hem,.418,co.trim)
   limb([thigh[0]+s*.386,dy,thigh[2]],[hem[0]+s*.31,hem[1],hem[2]],.072,co.trim)

   limb(fLerp(knee,foot,.58),foot,.158,'#fafafa')
   const shoe=p.i===1?co.trim:p.i===2?black:p.t?co.base:'#fffefa'
   dot(shoe,foot,1,1,1,sneaker)
   dot(co.trim,[foot[0],foot[1]-.123,foot[2]+.17],.218,.085,.477)
   dot('#eeeef1',[foot[0],foot[1]-.179,foot[2]+.17],.21,.062,.477)
   if(detail)for(let j=0;j<3;j++)dot('#e5e4e6',[foot[0],foot[1]+.142-j*.033,foot[2]+.174+j*.08],.123,.022,.029)
   const sleeve=p.i===2&&s===-1||p.i===0&&s===1,arm=sleeve?(p.t?'#f3f4f7':'#222128'):c
   model.arm.fit(body.matrix,sh,elbow,hand)
   if(sleeve)limb(elbow,hand,.189,arm,muscle)
   dot(c,fLerp(sh,shoulder,.13),.272,.262,.254)
   if(p.i%2===0)limb(fLerp(elbow,hand,.64),fLerp(elbow,hand,.82),.178,co.trim)
  }
 }
 function athlete(p){
  const o=people[p.id],h=o.human;if(o.card!==p.card){o.card=p.card;h.dress(p)}
  const k=p.h/6.38,build=buildOf(p),ps=pose(g,p),jump=!h.seen||Math.hypot(p.x-h.x,p.z-h.z)>4||!!g.replay!==h.replay;h.seen=true;h.x=p.x;h.z=p.z;h.replay=!!g.replay
  body.position.set(p.x,p.y,p.z);body.rotation.y=p.angle;body.scale.set(k*build,k,k*build);body.updateMatrix()
  const dt=clampStep(g.anim-(h.t??g.anim));h.t=g.anim;crew.animate(h,p,body.matrix,ps,dt,jump);h.show(true)
  o.shadow.visible=true;o.shadow.position.set(p.x,.037,p.z);o.shadow.scale.set(4.1+p.y*.46,2.7+p.y*.2,1)
 }
 const clampStep=d=>d<0||d>.25?0:d
 const ball=mesh(scene,new T.SphereGeometry(.404,24,16),keep(new T.MeshLambertMaterial({map:source(basketball())}))),ballShadow=shade()
 const ring=mesh(scene,new T.RingGeometry(1.29,1.48,60),matte('#ff5f0b',true)),ring2=mesh(scene,new T.RingGeometry(1.47,1.56,60),matte('#fffaf1',true))
 ring.rotation.x=ring2.rotation.x=-PI/2
 const board=surface(512,160),screen=decal(board.canvas)
 for(const d of [-1,1]){
  const offset=home.layout.plan==='gallery'?69:home.abbr==='PUR'?70:76
  box(scene,'#15151c',d*offset,18,0,1.4,8.2,24)
  panel(screen,d*(offset-.76),18,0,23.4,7.6,-d*PI/2)
 }
 const suspended=new T.Group();scene.add(suspended)
 if(!g.practice&&g.prefs.graphics!==2){
  const pur=home.abbr==='PUR',ill=home.abbr==='ILL',height=pur?34:39,span=pur?17:ill?21:home.layout.plan==='compact'||home.layout.plan==='gallery'?14:19
  box(suspended,'#101216',0,height,0,span,10,span)
  box(suspended,pur?'#cdb987':ill?'#f14b1c':home.color,0,height-5.1,0,span+.5,.45,span+.5)
  for(let i=0;i<4;i++){
   const angle=i*PI/2,r=span/2+.04
   const m=scale(suspended,planeG,screen,Math.sin(angle)*r,height,Math.cos(angle)*r,span-.4,7.4,1)
   m.rotation.y=angle
  }
  if(ill||pur)sun.intensity=pur?1.8:2.01
  if(pur)ambient.color.set('#ffe9cc')
 }
 scene.traverse(obj=>{
  if(obj.isLight||obj.isSkinnedMesh||obj.geometry===faceGeo||batches.includes(obj)||obj===ball||people.some(o=>o.face===obj)){
   obj.layers.enable(1);if(obj.isMesh)obj.castShadow=true
  }
 })
 let oldScore='',oldClock,slow=0,quality=[1.35,1,.84,1,1.5,2][g.prefs.graphics]||1.35
 const cap=[1850000,0,850000,1320000,2300000,3850000][g.prefs.graphics]||1850000
 function draw(w,h,dt){
  if(dt>0)slow=Math.max(0,slow+(dt>.033?1:-1))
  if(slow>14&&quality>.78){
   quality=Math.max(.78,Math.min(quality,renderer.getPixelRatio())*.77)
   slow=0;resize(w,h)
  }
  view.aim(w,h,dt)
  camera.fov=view.fov;camera.aspect=w/h;camera.updateProjectionMatrix()
  const {x,y,z,c,s,depth,vertical}=view
  for(const layer of postSets){for(const obj of layer.pieces)obj.visible=!(vertical&&layer.side!==g.d)}
  camera.position.set(x-(vertical?view.reverse*depth*c:0),y+depth*s,z+(vertical?0:depth*c));camera.lookAt(x,y,z)
  if(g.wait&&!g.practice&&g.anim<4.55&&!g.replay&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const blend=(1-Math.min(1,(g.anim-2.3)/2.25))**2
   const lead=g.owner
   if(g.anim<2.3){
    const t=g.anim
    camera.position.set(lead.x+5.4,.64+t*1.97,lead.z+3+t)
    camera.lookAt(lead.x,.65+t*1.65,lead.z)
   }else{
   camera.position.lerp(new T.Vector3(-32,12,23),blend)
   camera.lookAt(x*(1-blend),y+blend*2,z*(1-blend))}
  }
  if(g.replay){
   const {p,dir}=g.replay,b=g.ball
   const u=g.flight?.type==='shot'?Math.min(1,g.flight.time/g.flight.period):g.phase==='dead'||g.flight?.type==='rebound'?1:0
   const follow=u*u*(3-2*u),targetX=p.x+(b.x-p.x)*follow,targetZ=p.z+(b.z-p.z)*follow
   const far=Math.abs(b.x-p.x),rise=Math.min(11,b.y*.81)
   const focus=4+(rise-4)*follow
   const zoom=(14.4+Math.min(10,far*.52)+6*follow)*Math.max(1,1.08/camera.aspect)
   // Keep the lens inside the sidelines and on the court side of both posts.
   // On corner shots, travel toward midcourt to maintain the camera distance.
   const zCam=T.MathUtils.clamp(targetZ+g.replay.side*zoom*(.61+.22*follow),-28.8,28.8)
   const back=Math.sqrt(Math.max(0,zoom*zoom-(zCam-targetZ)**2))
   const xCam=T.MathUtils.clamp(targetX-dir*back,-39.8,39.8)
   camera.position.set(xCam,11.9+follow*3.1,zCam)
   camera.fov=43;camera.updateProjectionMatrix();camera.lookAt(targetX,focus,targetZ)
  }
  suspended.visible=camera.position.y<27
  ring.visible=ring2.visible=!g.replay
  for(const inst of batches)inst.count=0
  if(g.practice)people.forEach(o=>{if(o.human){o.human.show(false);o.shadow.visible=false;return}o.limbs.forEach(l=>l.arm.mesh.visible=l.leg.mesh.visible=false);o.face.visible=o.top.visible=o.shadow.visible=false;o.contact.forEach(m=>m.visible=false)})
  g.people.forEach(player)
  for(const r of officials){
   const aim=Math.max(-44,Math.min(44,g.ball.x+r.sign*15))
   r.vx=Math.max(-15,Math.min(15,(aim-r.x)*2))
   r.x+=r.vx*Math.min(.06,dt||0)
   r.gait=Math.abs(r.vx)/17;r.step+=Math.abs(r.vx)*(dt||0)*1.65
   r.angle=Math.atan2(g.ball.x-r.x,g.ball.z-r.z)
   r.signal=g.call?.until>g.anim
   player(r)
  }
  for(const inst of batches){
   inst.instanceMatrix.needsUpdate=true
   if(inst.instanceColor)inst.instanceColor.needsUpdate=true
  }
  const b=g.ball
  ball.position.set(b.x,b.y,b.z);ball.rotation.set(.19,b.spin*.4,b.spin)
  ballShadow.position.set(b.x,.039,b.z);ballShadow.scale.set(1.55+b.y*.066,1+b.y*.09,1)
  for(const r of [ring,ring2])r.position.set(g.human.x,.068,g.human.z)
  for(const net of nets){
   const hit=net.side===g.d&&(g.flight?.motion?.rim||g.flight?.dunk&&g.flight.time>.26)
   const bend=net.cloth.step(dt,{x:b.x-net.side*rim,y:b.y-10,z:b.z},hit&&!net.hit?(g.flight?.dunk?2.4:.37):0)
   net.hit=hit;net.hoop.rotation.order='ZXY';net.hoop.rotation.z=net.side*bend
   net.object.rotation.z=net.side*bend;net.object.position.y=9.98-.8*Math.sin(bend)
   net.hoop.position.y=net.object.position.y+.02;net.attr.needsUpdate=true
  }
  const score=g.teams[0].abbr+'  '+g.stats[0].score+'    '+Math.floor(g.time/60)+':'+String(Math.floor(g.time%60)).padStart(2,'0')+'    '+g.stats[1].score+'  '+g.teams[1].abbr
  if(score!==oldScore){
   oldScore=score;board.fillStyle='#080d16';board.fillRect(0,0,512,160)
   board.textAlign='center';board.font='62px Anton';board.fillStyle='#fff';board.fillText(score,256,83,474)
   board.fillStyle=home.trim;board.font='32px Anton';board.fillText(home.name.toUpperCase(),256,138,475)
   screen.map.needsUpdate=true
  }
  const time=g.practice?'--':Math.ceil(g.clock)
  if(time!==oldClock){
   oldClock=time
   for(const {clock:c,boardMat} of clocks){
    c.fillStyle='#09090d';c.fillRect(0,0,192,126)
    c.fillStyle='#ff4124';c.font='108px Anton';c.textAlign='center';c.textBaseline='middle';c.fillText(time,96,65)
    boardMat.map.needsUpdate=true
   }
  }
  audience(camera,dt);reflect();composite()
 }
 function resize(w,h){renderer.setPixelRatio(Math.min(devicePixelRatio,quality,Math.sqrt(cap/(w*h))));renderer.setSize(w,h,false)}
 return {draw,resize,view,info:()=>renderer.info,destroy(){resources.forEach(m=>m.dispose?.());renderer.dispose()}}
}
