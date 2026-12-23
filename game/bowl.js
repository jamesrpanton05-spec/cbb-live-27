import * as T from './lib/three.module.min.js'
import {random} from './data.js'
export function bowl(scene,g,keep){
 const v=g.venue,r=random(261+v.id),parts=[[],[],[],[],[]],o=new T.Object3D(),color=new T.Color()
 const shades=['#744329','#ceb097','#ae7254','#552e1e','#d19b76','#a46748'],hair=['#201813','#100e0e','#603e26','#ad8353']
 const choose=a=>a[Math.floor(r()*a.length)]
 const round=keep(new T.SphereGeometry(1,5,3)),box=keep(new T.BoxGeometry())
 const {plan,rise,aisle}=v.layout,low=g.prefs.graphics===2
 const rows=(low?8:g.prefs.graphics===5?17:12)+(plan==='dome'?3:plan==='compact'?-1:0)
 const ill=v.abbr==='ILL',pur=v.abbr==='PUR'
 const students=[],materials=[],runs=[],curves=[0,1,2].map(()=>({value:0}))
 for(let side=0;side<4;side++){
  const end=side%2===1,ang=side*Math.PI/2,dx=Math.cos(ang),dz=-Math.sin(ang)
  const group=new T.Group();scene.add(group)
  const slices=new Map()
  let radius=0,offset=0,level=0,yaw=0,shade=1
  let standing=false
  function put(i,c,x,y,z,w,h,d,tilt=0,lean=0){
   let a=offset+x*Math.cos(yaw)+z*Math.sin(yaw),b=-radius+z*Math.cos(yaw)-x*Math.sin(yaw)
   o.position.set(dx*a-dz*b,level+y,dz*a+dx*b)
   o.rotation.set(tilt,ang+yaw,lean,'YXZ');o.scale.set(w,h,d);o.updateMatrix()
   const section=standing?'students':i===0&&w>4?'terrace':Math.floor(offset/32)+'/'+Math.floor(level/12)
   if(!slices.has(section))slices.set(section,parts.map(()=>[]))
   slices.get(section)[i].push([o.matrix.clone(),color.set(c).clone().multiplyScalar(shade)])
  }
  const steep=rise
  for(let j=0;j<rows;j++){
   standing=false;const deck=j>=7&&(plan==='tier'||plan==='gallery')
   radius=(end?57:33)+j*2.65+(deck?2:0)+(plan==='dome'?5:0);level=.16+j*steep+(deck?3:0);offset=yaw=0;shade=1
   const width=(end?33:57)+j*2.65
   put(0,'#282935',0,-.78,0,width*2,1.56,2.7)
   if(j===7&&deck)put(0,v.color,0,-2,0,width*2,3.2,2.7)
   if(j===rows-1)put(0,v.color,0,-.7,1.39,width*2,1,.13)
   if(j===rows-1){
    put(0,'#141821',0,6,-2,width*2,14,1)
    for(let k=-3;k<=3;k++){
     put(0,v.color,k*width/4,6,-1.3,6,8,.3)
     put(0,v.trim,k*width/4,2.4,-1.08,6,.38,.1)
     for(let n=-2;n<=2;n++)put(0,'#ede3c6',k*width/4+n*1.7,11,-1,1.48,.31,.42)
    }
   }
   const rowLevel=level
   const gate=(ill?end:pur?!end:false)&&j>=2&&j<=6
   const door=ill?9:17
   if(gate){
    for(const s of [-1,1]){
     put(0,'#070a10',s*door*2.06,1.7,.43,6.14,4.7,1.9)
     for(const edge of [-1,1])put(0,v.trim,s*door*2.06+edge*3.12,2.3,1.28,.18,5.3,.26)
     if(j===6)put(0,ill?'#ff591d':'#cbb78d',s*door*2.06,4.25,1.4,6.5,.55,.4)
    }
   }
   for(let k=-Math.floor(width/2.06)+1;k<width/2.06;k++){
    if(gate&&Math.abs(Math.abs(k)-door)<=1)continue
    standing=false;level=rowLevel;offset=k*2.06; yaw=0
    if(Math.abs(k)%aisle<1){put(0,'#53535b',0,-.29,1.87,2.06,.58,1.15);continue}
    shade=(.54+r()*.39)*(1-j*.035)
    if(j<4)put(0,'#171c27',0,1.97,-.5,1.78,2,.21);if(j<4)put(0,'#242834',0,1.3,0,1.78,.18,1.36)
    if(r()>(g.practice?.22:g.attendance??.97))continue
    if(plan==='round'&&Math.abs(offset)>width-1.4)continue
    yaw=-Math.atan2(offset,radius)*.65+(r()-.5)*.32
    const face=choose(shades),cap=choose(hair),pants=choose(['#20232a','#28344a','#161821','#515054','#896d58'])
    const bench=side===0&&j===0&&Math.abs(k)>6&&Math.abs(k)<21
    const student=!g.practice&&(ill?(j<3&&!bench&&Math.abs(k)<(end?14:22)):pur?end&&j<7&&Math.abs(k)<14:end&&j<4&&Math.abs(k)<11)
    const band=!g.practice&&side===1&&k>11&&k<18&&j<3
    const shirt=band?'#f5f2eb':bench?g.teams[k>0?1:0].color:student?(pur?(j%4===0?'#d6bd86':'#16161b'):v.color):r()<(v.kind?.44:.68)?g.teams[v.kind&&k>0?1:0].color:choose(['#f4ece2','#979493','#191c24','#21212b','#374558',v.trim])
    const h=3.05+r()*.48,w=.59+r()*.16,arm=2+Math.floor(r()*3)
    standing=student
    put(1,shirt,0,(h+1.29)/2,.06,w,(h-1.29)*.64,.46,.13)
    put(1,face,0,h+.37,.23,.345,.474,.37)
    put(1,cap,0,h+.63,.18,.37,.24+r()*.11,.39)
    if(band){
     put(1,'#d8a942',0,h+.2,.94,.12,.12,.53)
     put(1,'#f4cd62',0,h+.2,1.47,.36,.36,.16)
     put(1,'#865a1a',0,h+.2,1.58,.27,.27,.06)
    }
    if(j>=(low?2:5)&&!student){
     put(1,pants,0,1.35,.59,.67,.48,.73)
     put(1,shirt,0,h-.58,.18,w+.22,.58,.46)
     continue
    }
    if(j<5){
     for(const side of [-1,1])put(1,'#261c19',side*.126,h+.403,.558,.064,.039,.029)
     put(1,'#542e27',0,h+.217,.548,.102,.025,.03)
     if(r()<.18)put(1,shirt,0,h+.69,.44,.43,.105,.45)
     put(1,face,0,h+.33,.57,.073,.089,.075)
     if(r()<.3)put(1,cap,0,h+.03,-.05,.41,.55,.24)
     put(0,shirt===v.color?'#eeeae1':v.color,0,h-.69,.526,.57,.15,.028)
    }
    for(const s of [-1,1]){
     standing=false
     put(1,pants,s*.39,1.56,.66,.276,.26,.76)
     put(1,pants,s*.44,.85,1.17,.204,.74,.2,.12)
     put(1,'#cbc7be',s*.45,.19,1.4,.21,.18,.41)
     standing=student
     if(student)put(1,pants,s*.33,1.19,.22,.29,.65,.27)
     put(1,shirt,s*w,h-.49,.27,.214,.56,.23,-.36)
     put(arm,face,s*w,h-.96,.83,.15,.17,.5,.19)
     put(arm,face,s*w,h-1,1.31,.157,.16,.21)
    }
   }
  }
  if(end&&!g.practice){
   standing=false;level=0;shade=.92;radius=52.1;yaw=0
   for(let j=0;j<8;j++){
    offset=(j<4?-1:1)*(10+(j%4)*3.3)
    const c=g.teams[side===1?0:1].color,face=choose(shades)
    put(1,c,0,2.19,0,.62,1.05,.45)
    put(1,face,0,3.47,.04,.36,.47,.36)
    put(1,choose(hair),0,3.72,-.1,.4,.31,.4)
    for(const s of [-1,1]){
     put(1,c,s*.34,1,.03,.33,.88,.38)
     put(1,'#fafafa',s*.35,.24,.43,.26,.21,.47)
     put(1,face,s*.61,2.47,.29,.17,.54,.2,-.64)
     for(let u=-1;u<=1;u++)put(2+j%3,u===0?c:'#f3efeb',s*(.79+u*.25),2.14,.82,.32,.43,.35)
    }
   }
  }
  for(const [key,bins] of slices)bins.forEach((list,i)=>{
   if(!list.length)return
   const geo=i?round:box
   const mat=materials[i]||(materials[i]=keep(new T.MeshLambertMaterial()))
   if(i>1)mat.onBeforeCompile=sh=>{
    sh.uniforms.applause=curves[i-2]
    sh.vertexShader='uniform float applause;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      float beat=applause*(0.7+0.3*sin(instanceMatrix[3].x*4.+instanceMatrix[3].z));
      mvPosition.xyz+=mat3(viewMatrix)*vec3(0.,beat*(instanceMatrix[1].y<0.166?1.26:0.62),0.);
      gl_Position=projectionMatrix*mvPosition;`)
   }
   const mesh=keep(new T.InstancedMesh(geo,mat,list.length))
   list.forEach(([m,c],j)=>{mesh.setMatrixAt(j,m);mesh.setColorAt(j,c)})
   if(key==='students')students.push(mesh)
   group.add(mesh)
  })
  runs.push({group,dx,dz,end})
 }
 let last=[0,0],peak=0,riseNow=0,steals=0
 return (camera,dt)=>{
  g.stats.forEach((s,i)=>{if(s.score!==last[i]){last[i]=s.score;peak=v.kind||!i?2.8:.45}})
  if(steals!==g.stats[0].stl+g.stats[1].stl){steals++;peak=1.5}
  riseNow+=((peak>.55||g.ft&&g.off&&!v.kind||g.time<22&&Math.abs(g.stats[0].score-g.stats[1].score)<6&&!g.wait?1:0)-riseNow)*Math.min(1,dt*6)
  for(const mesh of students)mesh.position.y=riseNow*.83
  peak=Math.max(0,peak-dt)
  curves.forEach((u,i)=>u.value=(.52+.48*Math.sin(g.anim*8+i*2))*(Math.min(1,peak)+.065))
  for(const {group,dx,dz,end} of runs)group.visible=camera.position.x*dz-camera.position.z*dx<(end?54:30)
 }
}
