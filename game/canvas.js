import {skin,jersey,darker,mixColor,crowd,ads,surface,floor} from './art.js'
import {pose,Broadcast} from './pose.js'
import {rim} from './sim.js'
import {clamp} from './data.js'
export function buildCanvas(canvas,g){
 const view=new Broadcast(g),ctx=canvas.getContext('2d',{alpha:false}),team=g.venue||g.teams[0]
 const fans=crowd(team),boards=ads(team),floorTex=floor(team),rot=surface(floorTex.height,floorTex.width)
 const flip=surface(floorTex.height,floorTex.width);flip.translate(floorTex.height,0);flip.rotate(Math.PI/2);flip.drawImage(floorTex,0,0)
 rot.translate(0,floorTex.width);rot.rotate(-Math.PI/2);rot.drawImage(floorTex,0,0)
 const PI=Math.PI
 let ratio=1,arena=null,lastX=null
 const at=(x,y,z)=>view.project(x,y,z)
 function ellipse(x,y,w,h,color,stroke,lw=1){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,2*PI)
  if(color){ctx.fillStyle=color;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}
 }
 function poly(points,c,s,w){
  ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i])
  if(c){ctx.closePath();ctx.fillStyle=c;ctx.fill()}
  if(s){ctx.strokeStyle=s;ctx.lineWidth=w;ctx.stroke()}
 }
 function segment(a,b,w,c){poly([a,b],null,c,w)}
 function floorDraw(w,h){
  const v=view.vertical,tex=v?(view.reverse<0?flip.canvas:rot.canvas):floorTex
  const horizontal=v?view.z*view.reverse:view.x,depth=v?-view.x*view.reverse:view.z
  const edge=at(v?54.75*view.reverse:0,0,v?0:-30.8),scale=edge.scale,side=at(v?49*view.reverse:0,0,v?0:-29)
  ctx.fillStyle='#0c0d13';ctx.fillRect(0,0,w,h)
  const fw=scale*107,fh=fw*.25,bw=scale*106,bh=scale*3
  const off=w/2-horizontal*scale
  for(let i=-1;i<2;i++){
   ctx.drawImage(fans,off+(i-.5)*fw,edge.y-fh,fw+1,fh+2)
   ctx.drawImage(boards,off+(i-.5)*bw,edge.y-bh,bw+1,bh+1)
  }
  // Project the floor one scan line at a time. Cache it while the camera is stationary.
  let step=1/ratio
  const top=Math.max(0,edge.y)
  for(let y=top;y<h;y+=step){
   const sy=(y-h*.5)/view.f
   const z=(sy*(view.depth+view.y*view.s)-view.y*view.c)/(view.s+sy*view.c)
   const m=view.f/(view.depth-z*view.c+view.y*view.s)
   const line=tex.height/2+(z+depth)*28
   if(line>=0&&line<tex.height){
    const x=w/2-(horizontal+tex.width/56)*m
    ctx.drawImage(tex,0,line,tex.width,Math.max(1,step*28/(m*view.s)),x,y,tex.width*m/28,step+.71)
   }
  }
 }
 function player(p){
  const {hip,shoulder,head,limbs}=pose(g,p),a=p.angle-(view.vertical?-PI/2*view.reverse:0)
  const k=p.h/6.38,ca=Math.cos(a),sa=Math.sin(a),co=jersey(p),sc=skin(p),shade=darker(sc,.37)
  const foot=at(p.x,p.y,p.z)
  function proj(t){return [(t[0]*ca+t[2]*sa),(t[2]*ca-t[0]*sa)*view.s-t[1]*view.c]}
  function stick(a,b,r,c){
   const dark=darker(c,.28)
   segment(proj(a),proj(b),r+.056,darker(c,.58))
   segment(proj(a),proj(b),r,dark)
   const s=proj(a),t=proj(b);s[0]-=r*.09;t[0]-=r*.09
   segment(s,t,r*.76,c)
  }
  const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  ctx.save();ctx.translate(foot.x,foot.y);ctx.scale(foot.scale*k,foot.scale*k)
  const parts=limbs.sort((a,b)=>sa*(b.s-a.s))
  for(let j=0;j<2;j++){
   const {thigh,foot:f,knee,s}=parts[j]
   const tight=p.i===1?'#242535':sc,shoe=proj(f)
   stick(knee,f,.41,tight);stick(lerp(knee,f,.54),f,.34,'#faf7ef')
   ellipse(shoe[0]+.13*sa,shoe[1]+.065,.31+Math.abs(sa)*.19,.205,co.trim,'#17151b',.063)
   ellipse(shoe[0]+.14*sa,shoe[1],.31+Math.abs(sa)*.16,.171,p.i===1?co.trim:'#f7f7f8')
   stick(thigh,knee,.54,tight)
   const hem=lerp(thigh,knee,p.team.year<1991?.45:.71)
   stick(thigh,hem,.82,co.base)
   segment(proj([thigh[0]+s*.34,thigh[1],thigh[2]]),proj([hem[0]+s*.34,hem[1],hem[2]]),.095,co.trim)
   const [x,y]=proj(hem);segment([x-.31,y+.11],[x+.31,y+.11],.091,co.trim)
  }
  function arm({sh,elbow,hand,s}){
   const sleeve=p.i===0&&s===1||p.i===2&&s===-1
   stick(sh,elbow,.437,sc)
   stick(elbow,hand,.36,sleeve?co.alt:sc)
   if(p.i%2===0)segment(proj(lerp(elbow,hand,.68)),proj(lerp(elbow,hand,.85)),.34,co.trim)
   ellipse(...proj(hand),.204,.211,sc,shade,.03)
  }
  arm(parts[0])
  const [hx,hy]=proj(hip),[sx,sy]=proj(shoulder),d=.57+.35*Math.abs(ca)
  const material=ctx.createLinearGradient(sx-d,sy,sx+d,sy+.22)
  material.addColorStop(0,darker(co.base,.18));material.addColorStop(.37,co.base);material.addColorStop(.71,co.base);material.addColorStop(1,darker(co.base,.42))
  poly([[hx-d*.8,hy+.28],[sx-d,sy],[sx-d*.69,sy-.22],[sx+d*.69,sy-.22],[sx+d,sy],[hx+d*.8,hy+.28]],material,darker(co.base,.55),.048)
  segment([hx-d*.73,hy+.08],[hx+d*.73,hy+.08],.11,co.trim)
  ellipse(sx,sy-.081,.4,.15,co.trim)
  if(Math.abs(ca)>.25){
   ctx.fillStyle=co.ink;ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.save();ctx.translate((sx+hx)/2+Math.sign(ca)*sa*.15,sy+.61);ctx.scale((.6+.4*Math.abs(ca))*.01,.01)
   ctx.font='32px Anton';ctx.fillText(ca>0?p.team.abbr:p.pos,0,-26,113)
   ctx.font='94px Anton';ctx.fillText(p.number,0,32);ctx.restore()
  }
  const [x,y]=proj(head),hair='#20191a'
  stick([head[0],head[1]-.25,head[2]],shoulder,.49,sc)
  ellipse(x,y,.478,.562,sc,shade,.054)
  ellipse(x-.1*sa,y-.24-.12*ca,.484,.26+(ca<0?.25:0),hair)
  if(p.i===0||p.i===3)for(let i=0;i<9;i++)ellipse(x+Math.sin(i*1.54)*.35,y-.41+.156*Math.cos(i*1.54),.209,.204,hair)
  if(p.i===2||p.i===0)segment([x-.44,y-.21],[x+.44,y-.21],.141,co.trim)
  if(ca>-.16){
   for(let s of [-1,1])ellipse(x+sa*.337+s*ca*.18,y+.086,.05,.042,'#241c20')
   segment([x+.312*sa-.085,y+.321],[x+.312*sa+.085,y+.321],.038,shade)
  }
  arm(parts[1]);ctx.restore()
 }
 function hoop(side){
  const xy=(x,y,z=0)=>{let q=at(x*side,y,z);return [q.x,q.y]}
  const s=at(side*rim,10,0).scale
  const [rx,ry]=xy(rim,10)
  if(rx<-s*9||rx>view.width+s*9)return
  ctx.save();if(view.vertical&&side!==view.reverse)ctx.globalAlpha=.28
  const post=xy(49.8,.25)
  segment(post,xy(49.8,11),s*1.45,'#292e3b')
  segment(post,xy(49.8,6.15),s*2.42,darker(team.color))
  segment(xy(49.8,11),xy(43,11),s*.47,'#242831')
  poly([xy(43,9.7,-3),xy(43,9.7,3),xy(43,13.3,3),xy(43,13.3,-3)],'#9cb4bd70','#f3f2eb',.13*s)
  poly([xy(43,10,-1),xy(43,10,1),xy(43,11.65,1),xy(43,11.65,-1)],null,'#fff9f4',.092*s)
  segment(xy(43,9.64,-3),xy(43,9.64,3),s*.2,darker(team.color))
  const [cx,cy]=xy(43.5,14.42)
  ctx.fillStyle='#090a0e';ctx.fillRect(cx-1.21*s,cy-1.03*s,2.42*s,2.06*s)
  ctx.fillStyle='#ff4322';ctx.font=(1.63*s)+'px Anton';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(g.practice?'--':Math.ceil(g.clock),cx,cy)
  for(let i=0;i<12;i++){
   let a=i*PI/6
   for(let j of [-1,1])segment([rx+.8*s*Math.sin(a),ry+.35*s*Math.cos(a)],[rx+.56*s*Math.sin(a+j*.81),ry+(1.36+.3*Math.cos(a)+g.swish*.5)*s],.057*s,'#ffffffe0')
  }
  segment(xy(43,10),xy(42.54,10),.163*s,'#ea4417')
  ellipse(rx,ry,.85*s,.45*s,null,'#f44613',.155*s)
  ctx.restore()
 }
 function ball(){
  const b=g.ball,{x,y,scale:s}=at(b.x,b.y,b.z),r=s*.485
  const grd=ctx.createRadialGradient(-r*.31,-r*.45,0,0,0,r)
  grd.addColorStop(0,'#ffa331');grd.addColorStop(.62,'#ee5c15');grd.addColorStop(1,'#aa3511')
  ctx.save();ctx.translate(x,y);ctx.rotate(b.spin)
  ellipse(0,0,r,r,grd,'#361b0d',r*.13)
  segment([-r,0],[r,0],.115*r,'#411f10')
  ellipse(0,0,.51*r,r,null,'#311807',.11*r)
  ctx.restore()
 }
 function draw(w,h,dt){
  view.aim(w,h,dt)
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.lineCap='round';ctx.lineJoin='round'
  floorDraw(w,h)
  for(const p of g.people.concat(g.ball)){
   const {x,y,scale:l}=at(p.x,0,p.z)
   ellipse(x,y,l*(p===g.ball?.52:1.33),l*.53,'#1a0e0633')
   if(p===g.human){
    ellipse(x,y,l*1.42,l*.83,null,'white',.33*l);ellipse(x,y,l*1.42,l*.83,null,'#ff5815',.2*l)
   }
  }
  const things=g.people.map(p=>({z:view.vertical?-p.x*view.reverse:p.z,draw:()=>player(p)}))
  for(let side of (view.vertical?[view.reverse]:[-1,1]))things.push({z:view.vertical?-43:0,draw:()=>hoop(side)})
  things.push({z:(view.vertical?-g.ball.x*view.reverse:g.ball.z)+.9,draw:ball})
  things.sort((a,b)=>a.z-b.z).forEach(d=>d.draw())
 }
 return {view,draw,resize(w,h){ratio=Math.min(devicePixelRatio,1.45);canvas.width=w*ratio;canvas.height=h*ratio},destroy(){}}
}
