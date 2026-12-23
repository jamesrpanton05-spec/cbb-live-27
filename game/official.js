// 2026-27 Men's Rules Book, sections 2-11, 5, 8, 9 and 10. Positional approximations in feet.
import {clamp} from './data.js'
export const award=(count,shots=0)=>shots|| (count>=10?2:count>=7?-1:0)
export class Crew{
 constructor(){this.arrow=1;this.half=[0,0];this.reset()}
 reset(){this.front=false;this.back=0;this.held=null;this.lane=new Map();this.count=0;this.last=null}
 signal(g,msg,sub,secs=1.45){
  g.call={msg,until:g.anim+secs,side:g.off}
  g.sound('whistle');g.notice(msg,sub,'plain',secs)
 }
 violation(g,msg){
  if(g.phase!=='play')return
  g.stats[g.off].to++;g.phase='dead';g.after=1.45;g.post='violation';g.flight=g.charge=null
  g.restart={x:g.owner.x,z:g.owner.z,team:1-g.off}
  this.signal(g,msg,g.teams[1-g.off].abbr+' possession')
 }
 inbound(g,r){
  const thrower=g.sides[r.team].slice().sort((a,b)=>Math.hypot(a.x-r.x,a.z-r.z)-Math.hypot(b.x-r.x,b.z-r.z))[0]
  g.tossTo(thrower,true)
  if(r.keep){g.clock=r.clock;g.possessions[r.team]--}
  const end=47-Math.abs(r.x)<25-Math.abs(r.z)
  thrower.x=end?Math.sign(r.x)*48:clamp(r.x,-43,43)
  thrower.z=end?clamp(r.z,-22,22):(r.z<0?-26:26)
  thrower.angle=end?-Math.sign(r.x)*Math.PI/2:r.z<0?0:Math.PI
  for(const p of g.people){
   p.gait=p.vx=p.vz=p.y=p.jump=p.follow=p.reach=p.dash=0;p.pose='';p.read=null
  }
  g.throwIn={t:0};g.cool=0;g.catchFrom=null
  this.held={x:thrower.x,z:thrower.z,t:0}
  g.updateBall()
  g.notice('Inbound',g.off?g.teams[1].abbr+' ball':'Pass within 5 seconds','plain',5)
 }
 throwStep(g,dt){
  const f=g.throwIn
  if((f.t+=dt)>=5){
   g.throwIn=null
   return this.violation(g,'5 seconds')
  }
  if(g.off&&f.t>.85)g.pass(g.pickPass(g.owner)||g.sides[1][(g.idx+1)%5])
 }
 pickup(g){
  if(this.held)return this.violation(g,'Double dribble')
  this.held={x:g.owner.x,z:g.owner.z,guard:null,t:0}
  g.notice('Dribble ended','Pass or shoot')
 }
 deflection(){this.front=false;this.held=null}
 watch(g,dt){
  if(g.practice||g.phase!=='play'||g.ft)return
  if(g.flight&&g.flight.type!=='pass'){this.lane.clear();return}
  const p=g.owner,d=g.d,b=g.ball
  if(!g.flight){
   if(Math.abs(p.x)>=46.49||Math.abs(p.z)>=24.47)return this.violation(g,'Out of bounds')
   if(this.front&&p.x*d<=.28&&p.y<.05)return this.violation(g,'Backcourt')
   if(p.x*d>.55&&b.x*d>0&&p.y<.05)this.front=true
   if(this.held&&!g.charge){
    const h=this.held
    if(Math.hypot(p.x-h.x,p.z-h.z)>1.48)return this.violation(g,'Traveling')
    const a=g.nearest(p,1-g.off)
    if(h.guard!==a){h.guard=a;h.t=0}
    h.t=this.front&&Math.hypot(p.x-a.x,p.z-a.z)<=6&&a.guard>.2?h.t+dt:0
    if(h.t>=5)return this.violation(g,'Closely guarded')
   }
  }
  if(!this.front){
   this.back+=dt
   if(this.back>=10-1e-6)return this.violation(g,'10 seconds')
  }else for(const q of g.sides[g.off]){
   const t=Math.abs(q.z)<6&&q.x*d>28?(this.lane.get(q)||0)+dt:0
   this.lane.set(q,t)
   if(t>3&&!g.charge&&!(q===p&&Math.hypot(g.rim-q.x,q.z)<5&&t<4))return this.violation(g,'Three seconds')
  }
 }
 foul(g,a,kind,shots=0){
  const t=a.t
  a.pf++;g.stats[t].fouls++;this.half[t]++
  g.flight=g.charge=null;g.highlight=false
  const number=a.number,pf=a.pf
  if(pf>=5)g.rotate(a)
  if(t===g.off)return this.violation(g,kind)
  const count=award(this.half[t],shots)
  this.signal(g,kind,'#'+number+' · '+pf+' PF · '+(count<0?'One and one':count?count+' FT':'Side out'),1.6)
  if(!count){
   g.restart={team:g.off,x:g.owner.x,z:g.owner.z,keep:true,clock:this.front?Math.max(20,g.clock):30}
   g.phase='dead';g.after=1.6;g.post='foul'
  }else{
   g.ft={remaining:count<0?2:count,bonus:count<0,delay:1.6,wait:0}
   for(const p of g.people){
    p.y=p.jump=p.vx=p.vz=p.follow=p.dash=0;p.pose=''
    p.x=g.d*(p===g.owner?27.55:p.i===0?19:31+p.i*2.65);p.z=p===g.owner?0:(p.t?1:-1)*7.5
    p.angle=Math.atan2(g.rim-p.x,-p.z)
   }
   g.updateBall()
  }
 }
 free(g,dt){
  const f=g.ft,p=g.owner
  if(f.delay>0){
   f.delay-=dt
   if(f.delay<=0)g.notice(f.bonus?'One and one':'Free throw',p.t?'At the line':'Hold shoot and release in green','plain',10)
   return
  }
  if(f.air){
   const a=f.air,u=clamp((a.t+=dt)/.96)
   g.ball.x=a.x+(g.rim+(a.hit?0:-.73*g.d)-a.x)*u;g.ball.y=6.8+3.2*u+14.8*u*(1-u);g.ball.z=0
   if(u<1)return
   const s=g.stats[g.off];s.fta++;if(a.hit){p.pts++;s.ft++;s.score++;g.sound('score');g.swish=.46}else g.sound('rim')
   if(--f.remaining&&(!f.bonus||a.hit)){f.bonus=false;f.delay=.84;f.air=null;f.wait=0;return}
   g.ft=null;g.phase='dead';g.after=.82;g.post='basket'
   if(!a.hit){g.phase='play';g.post='';g.flight={type:'rebound',start:{...g.ball},target:{x:g.d*36,y:6,z:Math.random()*8-4},peak:2.1,time:0,period:.62}}
   return
  }
  f.wait+=dt
  if(p.t&&f.wait>.39&&!g.charge){this.startFT(g);f.release=.7+(Math.random()-.5)*.42}
  if(g.charge)g.charge.t+=dt
  if(g.charge?.t>=(p.t?f.release:1.12)||f.wait>=10)this.releaseFT(g)
  else g.updateBall(dt)
 }
 startFT(g){if(!g.charge&&g.ft.delay<=0&&!g.ft.air)g.charge={ideal:.7,margin:.12,t:0}}
 releaseFT(g){
  const q=g.charge,p=g.owner,f=g.ft
  if(f.air||f.delay>0)return
  const miss=Math.abs(.7-(q?.t||0)),chance=clamp(.81+clamp(((p.card?.q?.ft||72)-72)*.006,-.14,.12)-Math.max(0,miss-.04)*2.25-(1-p.gas)*.14)
  f.air={x:p.x+g.d*.8,t:0,hit:f.wait<10&&Math.random()<chance}
  g.charge=null
  if(f.wait>=10)this.signal(g,'10 seconds','Free throw forfeited')
 }
}
