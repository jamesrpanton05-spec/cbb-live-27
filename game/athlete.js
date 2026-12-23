import * as T from './lib/three.module.min.js'
import {random} from './data.js'
import {darker,skin,surface,lookOf,mixColor} from './art.js'
// Cross sections from sole to crown. +Z points forward. Seam is at the back.
export function shape(rings,segments=20,creases=0){
 const verts=[],uv=[],tri=[]
 for(let j=0;j<rings.length;j++){
  const [y,x,z,f=0]=rings[j],t=(y-rings[0][0])/(rings.at(-1)[0]-rings[0][0])
  for(let i=0;i<=segments;i++){
   const a=Math.PI*(i*2/segments-1),k=j*(segments+1)+i
   const drape=1+creases*(Math.sin(a*9+t*3)+.6*Math.sin(a*17-t*6))*(1-t)
   verts.push(x*Math.sin(a)*drape,y,f+z*Math.cos(a)*drape)
   uv.push(i/segments,t)
   if(j&&i)tri.push(k-segments-2,k-segments-1,k,k-segments-2,k,k-1)
  }
 }
 // Brow, cheekbones, orbital sockets, jaw and the bridge of the nose.
 if(rings[0][0]===-.47){
  for(let i=0;i<verts.length;i+=3){
   const x=Math.abs(verts[i]),y=verts[i+1],z=verts[i+2]
   if(z<.08)continue
   const bump=(cx,cy,w,h)=>Math.exp(-((x-cx)**2/w**2+(y-cy)**2/h**2))
   verts[i+2]+= .042*bump(.14,.092,.14,.055)-.034*bump(.13,.005,.07,.054)+.028*bump(.2,-.1,.08,.07)+.053*bump(0,-.04,.055,.16)+.028*bump(.03,-.35,.12,.1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(tri);geo.computeVertexNormals()
 return geo
}
export const torso=()=>shape([[-.50,.58,.37],[-.46,.625,.39],[-.423,.67,.408],[-.387,.63,.38],[-.23,.61,.38],[.04,.676,.407],[.20,.766,.451,.014],[.34,.777,.44],[.42,.733,.376],[.465,.565,.334],[.51,.29,.238],[.518,0,0]],40,.021)
export const skull=()=>shape([[-.47,.048,.08,.20],[-.44,.15,.186,.129],[-.35,.248,.266,.054],[-.24,.286,.336,.004],[-.109,.325,.375,-.012],[-.054,.332,.378,-.026],[.01,.332,.385,-.039],[.099,.328,.411,-.047],[.24,.319,.386,-.045],[.33,.281,.329,-.045],[.408,.18,.213,-.05],[.446,0,0,-.06]],56)
export const profile=p=>(p.team.id*13+p.i*7+p.t*3+Number(p.number||0))%10
export function complexion(p){
 const type=profile(p),look=lookOf(p),r=random(657+type),c=surface(512,256),base=skin(p),hair=look?look[1]:'#181517'
 c.fillStyle=base;c.fillRect(0,0,512,256)
 function oval(x,y,w,h,col,a=0){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fill()}
 function soft(x,y,w,h,col){
  c.save();c.translate(x,y);c.scale(w,h)
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,'#0000')
  oval(0,0,1,1,g);c.restore()
 }
 soft(254,67,90,110,'#ffd9a535')
 for(const s of [-1,1]){
  const x=256+s*(34+type%4)
  soft(x,118,34,25,'#260d09a6');soft(x,145,23,14,'#ffdab531')
  oval(x,120,14,5.7,'#2b1616',-s*.14);oval(x,121,12,3.9,'#dbbeb1',-s*.1)
  oval(x-s,120,6.8,6.2,'#33221b');oval(x-s,119,4,4,'#120e11');oval(x-2,119,1.4,1.2,'#fffc')
  oval(x-s*2,102,21,5.4,'#211919',-s*.17);oval(x+s*17,101,10,3,'#261917',s*.31)
  soft(256+s*12,142,8,19,'#2a090674')
  oval(256+s*8,151,5,2.8,'#3a1c19')
 }
 soft(256,138,9,21,'#ffe8ce59');soft(256,161,5,9,'#41161272')
 if(look?look[4]>1:type%3!==1){
  const beard=look?look[4]>5:type%3===0
  c.fillStyle=look?darker(hair,.35)+(beard?'d9':look[4]>3?'70':'34'):beard?'#191415e6':'#180f1146'
  c.beginPath();c.moveTo(0,140);c.lineTo(165,113);c.bezierCurveTo(177,197,227,172,240,206);c.lineTo(270,206);c.bezierCurveTo(296,169,336,198,348,113);c.lineTo(512,140);c.lineTo(512,256);c.lineTo(0,256);c.fill()
  if(beard)for(let s of [-1,1])oval(256+15*s,168,18,5.5,'#211719',s*.25)
 }
 oval(256,180,23,6,darker(base,.39));oval(256,186,20,5,'#ab635e9e');oval(256,181,25,1.8,'#351818')
 c.fillStyle=look&&!look[2]?mixColor(base,hair,.45):hair;c.beginPath();c.moveTo(0,155);c.lineTo(154,135);c.lineTo(186,72);c.lineTo(200,53);c.lineTo(256,58);c.lineTo(316,51);c.lineTo(337,81);c.lineTo(350,137);c.lineTo(512,155);c.lineTo(512,0);c.lineTo(0,0);c.fill()
 for(let j=0;j<12000;j++){c.fillStyle=r()<.5?'#fff1':'#0002';c.fillRect(512*r(),256*r(),1,1)}
 return c.canvas
}
// Continuous anatomical cross sections follow each bent limb.
export function anatomy(scene,keep){
 const ring=12,rows=13,count=40,xyz=new Float32Array(count*rows*ring*3),rgb=new Float32Array(xyz.length),idx=[]
 const geo=keep(new T.BufferGeometry()),col=new T.Color(),a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),center=new T.Vector3(),pt=new T.Vector3()
 const cos=[],sin=[]
 for(let k=0;k<ring;k++){cos.push(Math.cos(k*Math.PI*2/ring));sin.push(Math.sin(k*Math.PI*2/ring))}
 for(let j=0;j<count;j++)for(let i=1;i<rows;i++)for(let k=0;k<ring;k++){
  const x=(j*rows+i)*ring+k,y=x-k+(k+1)%ring
  idx.push(x-ring,y-ring,x,x,y-ring,y)
 }
 const pos=new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage),color=new T.BufferAttribute(rgb,3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('color',color);geo.setIndex(idx)
 const mesh=new T.Mesh(geo,keep(new T.MeshPhongMaterial({vertexColors:true,shininess:17,specular:0x201a19,side:T.DoubleSide})))
 mesh.frustumCulled=false;scene.add(mesh)
 const arms=[.013,.169,.249,.254,.221,.19,.153,.178,.176,.149,.121,.102,.092]
 const legs=[.22,.31,.325,.312,.279,.24,.218,.228,.234,.196,.155,.137,.128]
 const stops=[-.135,-.092,.03,.22,.54,.79,1,1.18,1.34,1.52,1.73,1.88,2]
 let n=0
 function limb(matrix,x,y,z,leg,skin,lower){
  a.fromArray(y).sub(pt.fromArray(x)).normalize();b.fromArray(z).sub(pt.fromArray(y)).normalize()
  u.crossVectors(a,b)
  if(u.lengthSq()<.0001)u.set(1,0,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),a))
  u.normalize()
  for(let i=0;i<rows;i++){
   const t=stops[i],f=Math.min(1,Math.max(0,(t-.72)/.56))
   axis.lerpVectors(a,b,f).normalize();v.crossVectors(axis,u).normalize()
   if(t<=1)center.fromArray(x).lerp(pt.fromArray(y),t)
   else center.fromArray(y).lerp(pt.fromArray(z),t-1)
   const r=(leg?legs:arms)[i]
   col.set(i>=5?lower:skin).multiplyScalar(i===6?.82:i<2?.77:1)
   for(let k=0;k<ring;k++){
    pt.copy(center).addScaledVector(u,cos[k]*r*.94).addScaledVector(v,sin[k]*r*1.04).applyMatrix4(matrix)
    pt.toArray(xyz,n);col.toArray(rgb,n);n+=3
   }
  }
 }
 return {limb,finish(){geo.setDrawRange(0,n/3/ring/rows*(rows-1)*ring*6);pos.needsUpdate=color.needsUpdate=true;geo.computeVertexNormals();n=0}}
}
// Four weighted garment bones. Limb skin uses the analytical joint chains from rig.js.
export function jerseyRig(geo,material,keep){
 if(!geo.attributes.skinIndex){
  const pos=geo.attributes.position,ids=[],weights=[]
  for(let i=0;i<pos.count;i++){
   const y=pos.getY(i),x=pos.getX(i)
   const chest=T.MathUtils.smoothstep(y,-.31,.27)
   const hem=1-T.MathUtils.smoothstep(y,-.49,-.28)
   const shoulder=chest*T.MathUtils.smoothstep(Math.abs(x),.3,.76)
   ids.push(0,1,x<0?2:3,4)
   weights.push(1-chest-hem,chest-shoulder,shoulder,hem)
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 }
 const m=new T.SkinnedMesh(keep(geo),material)
 const bones=['Pelvis','Spine','Left shoulder','Right shoulder','Hem'].map(name=>{const b=new T.Bone();b.name=name;return b})
 const [pelvis,spine,left,right,hem]=bones
 m.add(pelvis);pelvis.add(spine,hem);spine.add(left,right)
 left.position.set(-.52,.32,0);right.position.set(.52,.32,0);hem.position.y=-.41
 m.bind(keep(new T.Skeleton(bones)));m.frustumCulled=false
 m.userData.fit=(p,limbs)=>{
  const twist=Math.sin(p.step)*p.gait*.091
  spine.rotation.y=twist
  spine.rotation.z=.032*p.gait*Math.cos(p.step)
  hem.position.z=-.04*p.gait*Math.sin(p.step*2)
  hem.rotation.y=-twist*.54
  for(let i=0;i<2;i++){
   const {hand,sh,s}=limbs[i]
   bones[i+2].rotation.z=s*.19*T.MathUtils.smoothstep(hand[1]-sh[1],-.95,1.75)
  }
 }
 return m
}
