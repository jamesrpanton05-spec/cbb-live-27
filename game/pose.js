import {clamp,mix,length} from './data.js'
import {skeleton} from './rig.js'
const cache=new WeakMap()
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const ease=t=>clamp(t)**2*(3-2*clamp(t))
export function pose(g,p,instant=false){
 const rig=skeleton(p),old=cache.get(p),dt=g.anim-(old?.time??-10)
 const valid=!instant&&dt>=0&&dt<.16&&length(p.x-old.x,p.z-old.z)<4&&!!g.replay===old.replay
 const state={time:g.anim,x:p.x,z:p.z,replay:!!g.replay,legs:[],hands:[]}
 const f=g.flight,owner=p===g.owner&&!f&&g.phase==='play',gather=owner&&g.charge?ease(g.charge.t/g.charge.ideal):0
 const drive=f?.from===p&&f.dunk,catching=f?.target===p&&f.type==='pass'?ease((f.time/f.period-.58)/.42):0
 const raise=p.pose==='block'?Math.sin(Math.PI*p.jump/p.hang):0
 const follow=p.pose==='shot'||p.pose==='dunk'?ease(p.follow/.36):0
 const up=Math.max(gather,follow,raise),air=ease(p.y/.7)
 const run=p.gait,guard=p.guard,step=p.step,ca=Math.cos(p.angle),sa=Math.sin(p.angle)
 const vx=p.vx*ca-p.vz*sa,vz=p.vx*sa+p.vz*ca,vel=Math.max(1,length(vx,vz))
 const ready=owner?0:(1-run)*(1-up)*(1-guard)*(.55+.36*Math.cos(p.id*2.4))
 const brake=clamp(-vz/12),side=clamp(vx/12,-1,1)
 const lean=.105-.14*brake+.135*ready+.19*run+.16*guard+.105*owner-up*.109
 const dip=(.12+.22*ready+.19*run+.32*guard+.19*owner+.31*Math.sin(Math.PI*gather))*(1-air)
 const hip=[-.083*run*Math.cos(step),3.23-dip+.07*run*Math.cos(2*step),0]
 const shoulder=[hip[0]*.58+side*.13,hip[1]+1.94-lean*.34+.012*Math.sin(g.anim*3+p.id),lean*1.47]
 const head=[shoulder[0],shoulder[1]+.742,shoulder[2]+.113],limbs=[],ball=rig.local(g.ball)
 for(const s of [-1,1]){
  const j=s===1?1:0,stride=run*s*Math.sin(step)*(1-air),swing=Math.max(0,s*Math.cos(step))
  const thigh=[hip[0]+s*.318,hip[1]+.05,0]
  const span=Math.min(1.27,.76+vel*.026)
  let foot=[s*(.46+.18*ready+.14*owner+.38*guard-.15*run)+stride*vx/vel*.69,
    .24+run*swing**2*(.35+.024*vel)*(1-air)+air*.21,
    .21*ready*s+stride*span*vz/vel-s*.18*(1-run)-.3*air]
  const planted=!air&&swing<.01&&run>.12
  if(planted&&valid&&old.legs[j]){
   const goal=rig.local(old.legs[j])
   if(length(goal[0]-foot[0],goal[2]-foot[2])<.85)foot=blend(foot,goal,1)
  }
  const knee=rig.leg(thigh,foot,s)
  state.legs[j]=planted?rig.world(foot):null
  const sh=[shoulder[0]+s*.73,shoulder[1]-.16,shoulder[2]+.125*stride*vz/vel]
  let hand=[s*(.9+.11*run),sh[1]-1.94+run*(.68-.13*s*Math.sin(step)),sh[2]+.45+run*.23-.77*stride*vz/vel]
  hand=blend(hand,[s*.72,sh[1]-1.1,sh[2]+1.35],ready)
  hand=blend(hand,[s*(1.93+.21*guard),sh[1]-.49+s*.18+.26*run,sh[2]+.69],guard)
  if(owner&&s===p.hand)hand=[ball[0],Math.max(sh[1]-1.99,ball[1]+.44),ball[2]-.07]
  if(owner&&(g.crew?.held||g.ft)&&!gather)hand=[ball[0]+s*.44,ball[1]-.08,ball[2]-.19]
  if(p.ref&&p.signal){
   const call=g.call?.msg||''
   if(call==='Traveling')hand=[s*.45,sh[1]-.53+s*.25*Math.sin(g.anim*12),1.35+s*.22*Math.cos(g.anim*12)]
   else if(call==='Double dribble')hand=[s*.57,sh[1]-.68+s*.28*Math.sin(g.anim*9),1.28]
   else if(s===1)hand=[s*.86,sh[1]+2.02,sh[2]+.18]
  }
  if(owner&&gather>0||drive){
   const guide=s!==p.hand
   hand=blend(hand,[ball[0]+s*(guide?.405:.12),ball[1]-(guide?.04:.36),ball[2]-.13],drive?1:ease(gather*2))
  }else if(follow)hand=blend(hand,[s*.43,sh[1]+(s===p.hand?1.82:1.37),sh[2]+1.08],follow)
  if(raise)hand=blend(hand,[s*.75,sh[1]+2.04,sh[2]+.56],ease(raise*1.5))
  if(p.pose==='pass'||p.reach>0&&s===1||catching)hand=blend(hand,[s*.47,sh[1]-.31,sh[2]+1.92],Math.max(catching,ease(p.reach/.18),ease(p.follow/.21)))
  if(catching||p.reach>0||raise>.2){
   const weight=catching||p.reach>0&&ease(p.reach/.12)||raise
   if(Math.abs(ball[0]-sh[0])<2.35&&ball[2]>-.4&&ball[2]<3.8&&(!raise||ball[1]>sh[1])){
    hand=blend(hand,[ball[0]+.37*s,ball[1]-.11,ball[2]-.09],weight)
   }
  }
  if(p.pose==='dunk'&&p.jump>.19&&p.jump<.5&&s===p.hand){
   const hoop=rig.local({x:g.rim-g.d*.7,y:10,z:0})
   hand=blend(hand,hoop,ease(Math.min(.5-p.jump,p.jump-.19)/.085))
  }
  if(valid){
   const rate=owner&&s===p.hand||drive||p.pose==='dunk'||gather>.1?55:19
   hand=blend(old.hands[j],hand,1-Math.exp(-dt*rate))
  }
  const elbow=rig.arm(sh,hand,s,ease((hand[1]-sh[1]+.5)/1.6))
  state.hands[j]=hand
  limbs.push({s,thigh,knee,foot,sh,elbow,hand})
 }
 if(!instant)cache.set(p,state)
 return {hip,shoulder,head,limbs}
}
export function touches(g,p){
 const rig=skeleton(p)
 return pose(g,p,true).limbs.some(l=>{
  const h=rig.world(l.hand),b=g.ball
  return Math.hypot(h.x-b.x,h.y-b.y,h.z-b.z)<.65
 })
}
// Camera coordinates shared by the 3D and software renderers.
export class Broadcast{
 constructor(g){this.g=g;this.cx=g.ball.x;this.cz=g.ball.z;this.last=null}
 aim(width,height,dt){
  const g=this.g,aspect=width/height
  this.vertical=aspect<.97||[2,3].includes(g.prefs.cam);this.reverse=this.vertical&&g.d===-1?-1:1;this.portrait=aspect<.97
  this.wide=g.prefs.cam===1
  const depth=this.vertical?(this.portrait?Math.min(87,60/Math.max(.5,aspect)**.68):clamp(45.2/(aspect/1.67)**.41,39,57)):this.wide?84:clamp(67/(aspect/1.5)**.46,55,77)
  const target=g.flight?.type==='pass'?g.flight.target:g.ball
  let bx=mix(g.ball.x,target.x,.23),bz=mix(g.ball.z,target.z,.23)
  if(!this.vertical&&!this.wide){
   const runner=g.owner
   bx+=clamp((runner?.vx||0)*.19,-3.2,3.2)
  }
  const bias=this.wide?.35:.668
  let left=clamp(bx*bias+g.d*(this.wide?3:8.7),this.vertical?-30:-28,this.vertical?30:28)
  if(this.vertical){
   const forward=this.portrait?5:11.7
   left=clamp(bx+g.d*forward,-34,34)
   if(g.d*bx<-18)left=bx+g.d*forward
   if(g.flight?.type==='shot'||g.phase==='dead')left=mix(left,33*g.d,.11)
  }
  let z=clamp(bz*(this.portrait?.67:this.vertical?.49:.38),-16,16)
  const snap=this.prevDir!==this.reverse||this.last==null||Math.abs(bx-this.last)>35&&g.phase==='play'
  const k=snap?1:1-Math.exp(-dt*(g.flight?.type==='pass'?5.7:4.4))
  this.cx=mix(this.cx,left,k);this.cz=mix(this.cz,z,k);this.last=bx;this.prevDir=this.reverse
  this.angle=this.portrait?.85:g.prefs.cam===3?.29:g.prefs.cam===4?.36:this.vertical?.408:.59
  this.depth=this.portrait?depth:g.prefs.cam===3?54:g.prefs.cam===4?59:depth;this.fov=this.portrait?44:this.vertical?40:39
  this.y=this.portrait?.5:this.vertical?2.45:1.9
  this.x=this.cx;this.z=this.cz
  this.width=width;this.height=height
  this.s=Math.sin(this.angle);this.c=Math.cos(this.angle)
  this.f=height/(2*Math.tan(this.fov*Math.PI/360))
  this.x+=g.shake*Math.sin(g.anim*76)
 }
 project(x,y,z){
  const u=this.vertical?(z-this.z)*this.reverse:x-this.x, v=this.vertical?(this.x-x)*this.reverse:z-this.z
  const h=y-this.y,l=this.f/Math.max(1,this.depth-this.c*v-this.s*h)
  return {x:this.width*.5+u*l,y:this.height*.5+(v*this.s-h*this.c)*l,scale:l}
 }
}
