import {Crew} from './official.js'
import {readScreen,matchup} from './ai.js'
import {traits,condition,plan,accuracy} from './competition.js'
import {touches} from './pose.js'
import {advance,launch,contact} from './physics.js'
import {positions,heights,numbers,clamp,mix,length} from './data.js'
const PI=Math.PI, rng=()=>Math.random(), sign=t=>t?-1:1
const dist=(a,b)=>length(a.x-b.x,a.z-b.z)
const stats=()=>({to:0,ft:0,fta:0,fouls:0,score:0,fg:0,fga:0,three:0,tpa:0,reb:0,stl:0,blk:0,ast:0,run:0,best:0})
export const perimeter=(team,i)=>team.three-Math.max(0,i-2)*8
export const inside=(team,i)=>Math.min(99,team.off+i*1.3)
export const rim=41.75
export const arc=(p,d=1)=>Math.abs(p.z)>21.65 || length(p.x-rim*d,p.z)>22.15
const spot=[[15.5,0],[28,-20.2],[39,22],[37.5,-7.3],[32,7.4]]
export const clock=v=>Math.floor(Math.ceil(v)/60)+':'+String(Math.ceil(v)%60).padStart(2,'0')
export const period=n=>n===1?'1ST':n===2?'2ND':n===3?'OT':'OT'+(n-2)
function player(t,i,team){
 const card=team.roster?.[team.five?.[i]]
 const ht=card?.ht?clamp(card.ht/12,5.67,7.52):heights[i]+(rng()-.5)*.15
 const rates=card?{...team,off:.57*team.off+.43*card.inside,three:.36*team.three+.64*card.shooting,def:.56*team.def+.44*card.defense,reb:.45*team.reb+.55*card.reb}:team
 const athlete={t,i,id:t*5+i,pos:positions[i],number:card?.num||numbers[i],card,h:ht,team:rates,x:0,z:0,y:0,vx:0,vz:0,angle:sign(t)*PI/2,
  step:0,gait:0,hand:1,jump:0,hang:0,height:0,pose:'',follow:0,reach:0,dash:0,rest:0,gas:1,guard:0,
  pts:0,shots:0,hits:0,reb:0,stl:0,blk:0,ast:0,pf:0}
 athlete.ath=traits(athlete);return athlete
}
function startJump(p,pose,h=.95,time=.64){p.pose=pose;p.jump=time;p.hang=time;p.height=h*(.79+.21*p.gas)}
function steer(p,x,z,speed,dt){
 const l=length(x,z),m=Math.min(speed/Math.max(.01,l),7)
 move(p,x*m,z*m,dt)
}
function move(p,x,z,dt){
 const top=(p.guard>.5?p.ath.lateral:p.ath.speed)*(.71+.29*p.gas)*(p.handling?.875:1)
 const kSpeed=Math.min(1,top/Math.max(.1,length(x,z)))
 x*=kSpeed;z*=kSpeed
 const reversing=p.vx*x+p.vz*z<0
 const k=1-Math.exp(-dt*(reversing?(p.user?11:7.6):x===0&&z===0?(p.user?17:14):p.user?13:10.8))
 const cap=(p.jump?22:p.ath.accel*(.64+.36*p.gas)*(p.dash>0?1.32:1)*(p.user?1.16:1))*dt
 const demand=length(x-p.vx,z-p.vz)*k
 const blend=k*Math.min(1,cap/Math.max(.001,demand))
 p.vx=mix(p.vx,x,blend);p.vz=mix(p.vz,z,blend)
}
function face(p,x,z,dt){
 if(Math.abs(x)+Math.abs(z)<.01)return
 const a=Math.atan2(x,z)-p.angle
 p.angle+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*15)
}
const other=(p,t)=>t===p.t
export class Match{
 constructor(a,b,prefs,mode=0,fx=()=>{}){
  this.crew=new Crew();this.possessions=[0,0]
  this.scout=[0,1].map(()=>({tries:0,drives:0,threes:0,traps:0}))
  this.bench=[new Map(),new Map()];this.timeouts=[4,4];this.teams=[a,b];this.prefs=prefs;this.mode=mode;this.practice=mode===3;this.sound=fx
  this.time=prefs.minutes*60;this.period=1;this.clock=30;this.elapsed=0;this.anim=0;this.phase='play'
  this.stats=[stats(),stats()];this.sides=[[],[]];this.people=[];this.note=null;this.end=null
  this.ball={x:0,z:0,y:3,spin:0};this.flight=null;this.cool=0;this.lastAssist=null;this.charge=null;this.showMeter=null
  this.board=null;this.after=0;this.post='';this.lastBounce=0;this.shake=0;this.swish=0;this.wait=true
  for(let t=0;t<2;t++)for(let i=0;i<5;i++){
   const p=player(t,i,this.teams[t])
   this.sides[t].push(p);if(!this.practice||(!i&&!t))this.people.push(p)
  }
  this.startHalf()
 }
 sub(slot,j,tIndex=0,forced=false){
  const p=this.sides[tIndex][slot],t=this.teams[tIndex]
  if(!p||!t.roster?.[j]||this.bench[tIndex].get(j)?.pf>=5||this.sides[tIndex].some(a=>a.card.j===j)||!forced&&(this.ft||this.flight||this.charge||this.practice||this.phase==='play'&&!this.wait&&!(this.freeze>0)))return false
  const bench=this.bench[tIndex]
  bench.set(p.card.j,{...p})
  const saved=bench.get(j),five=[...t.five];five[slot]=j
  const next=player(tIndex,slot,{...t,five})
  if(saved)for(const k of ['pts','shots','hits','reb','stl','blk','ast','gas','pf'])next[k]=saved[k]
  bench.delete(j)
  Object.assign(p,next,{x:p.x,z:p.z,angle:p.angle})
  if(!forced){this.lastAssist=null;this.updateBall();this.notice('Substitution',p.card.n)}
  return true
 }
 rotate(p){
  const t=p.t,bench=this.bench[t],options=this.teams[t].roster?.filter(c=>!this.sides[t].some(a=>a.card===c)&&!(bench.get(c.j)?.pf>=5))
  if(!options?.length)return false
  const score=c=>c.ovr+((bench.get(c.j)?.gas??1)*16)-Math.abs((c.ht||78)-p.h*12)
  options.sort((a,b)=>score(b)-score(a))
  return this.sub(p.i,options[0].j,t,true)
 }
 foul(){this.crew.foul(this,this.nearest(this.owner,1-this.off),'Personal foul')}
 timeout(t){
  if(this.throwIn||this.ft||this.freeze>0||!this.timeouts[t]||this.flight||this.charge||this.practice||this.off!==t||this.phase!=='play')return false
  if(this.ft)return false
  this.crew.back=0;this.timeouts[t]--;this.freeze=2.4;this.sound('whistle')
  for(const p of this.people){p.gas=clamp(p.gas+.48);p.vx=p.vz=0}
  this.notice(this.teams[t].abbr+' timeout',this.timeouts[t]+' remaining','plain',2.4)
  return true
 }
 get d(){return sign(this.off)}
 get human(){return this.sides[0][this.sel]}
 get owner(){return this.sides[this.off][this.idx]}
 get rim(){return this.d*rim}
 get active(){return !this.end&&!this.wait}
 get diff(){return this.prefs.level-2}
 startHalf(){
  const t=this.period===1?0:this.crew.arrow,d=sign(t)
  this.crew.arrow=1-t
  if(this.period===2){this.crew.half=[0,0];this.timeouts=this.timeouts.map(n=>Math.min(n,3))}
  if(this.period>2)this.timeouts=this.timeouts.map(n=>n+1)
  for(const p of this.people){
   const i=p.i,[x,z]=spot[i],atk=p.t===t
   p.x=d*(i===0?(atk?8:16):x+(atk?0:Math.min(3.7,(rim-x)*.45)))
   p.z=z*(atk?1:.79)
   p.read=null;p.vx=p.vz=p.jump=p.follow=p.dash=p.rest=p.y=p.reach=0;p.pose='';p.gas=1
   p.guard=atk?0:i===0?1:.58; p.angle=Math.atan2(d*(atk?rim-p.x:-9),-p.z*.55)
  }
  if(this.practice)this.people[0].x=17
  else if(this.period===1){
   // Open the game at midcourt with an unobstructed view of the center mark.
   const [point,defender]=this.sides.map(five=>five[0])
   point.x=1.8;point.z=-6.8;point.angle=Math.atan2(rim-point.x,-point.z)
   defender.x=12.5;defender.z=-4.5;defender.angle=Math.atan2(point.x-defender.x,point.z-defender.z)
  }
  this.sel=0;this.wait=true;this.end=null;this.note=null;this.phase='play';this.charge=null;this.flight=null;this.showMeter=null;this.highlight=false;this.freeze=0
  this.tossTo(this.sides[t][0],true);this.updateBall()
 }
 resumeHalf(){
  this.period++;this.time=this.period===2?this.prefs.minutes*60:300
  this.startHalf();this.wait=false;this.sound('tip')
 }
 tossTo(p,reset=false){
  const change=this.off!==p.t
  this.highlight=false;this.off=p.t;this.idx=p.i;this.flight=null;this.charge=null;this.phase='play';this.after=0;this.post=''
  this.crew.held=null
  if(change||reset){this.coverage=null;this.possessions[p.t]++;this.crew.reset();this.setTime=clamp(11.75+(69.1-(p.team.q?.adjT??69.1))*.56+rng()*5,5,19);this.clock=30;this.posTime=0;this.lastAssist=null;this.passes=0}
  if(!p.t||this.prefs.assist)this.sel=p.i
  this.aiTimer=2.15+rng()*3.5+clamp((p.team.def-p.team.three)*.09,-.55,1.5);this.drive=rng()>.5?-1:1;this.aiPlan=rng()
  if(change||reset)this.bufferShoot=false
  this.dribble=.5;this.cool=.12;this.catchFrom=reset?null:{...this.ball}
 }
 notice(msg,sub='',kind='plain',duration=1.45){
  this.note={msg,sub,kind,until:this.anim+duration}
 }
 wake(){
  if(!this.wait)return
  this.wait=false;this.sound('tip')
 }
 nearest(p,t,skip){
  let best=null,l=Infinity
  for(const q of this.sides[t]){
   if(q===skip)continue
   const d=dist(p,q)
   if(d<l){l=d;best=q}
  }
  return best
 }
 contest(p=this.owner){
  if(this.practice)return 0
  let pressure=0
  for(const q of this.sides[1-p.t]){
   const f=((q.x-p.x)*this.d<-.95)?.57:1
   pressure=Math.max(pressure,clamp((5.8-dist(p,q))/4.5)*f*(q.pose==='block'&&q.y>.18?1.58:q.rest>.5?.4:.95))
  }
  return clamp(pressure)
 }
 press(action,input={}){
  if(this.end||this.freeze>0)return
  this.wake()
  if(this.phase==='dead')return
  if(this.ft){if(!this.off&&action==='shoot')this.crew.startFT(this);return}
  const h=this.human,o=this.owner
  // A press that lands a moment early (mid-crossover, while a pass is on its way) is kept and played as
  // soon as it is possible, instead of being dropped.
  if(!input.queued&&!this.throwIn&&!this.practice){
   const coming=this.flight?.type==='pass'&&!this.off
   if(action==='move'&&(this.off?h.rest>0&&h.rest<.22:coming||!this.flight&&!this.charge&&h.rest>0&&h.rest<.3)||(action==='pass'||typeof action==='number')&&coming||action==='shoot'&&this.off&&h.rest>=.25&&h.rest<.42){
    this.queue={action,input:{...input,queued:true},until:this.anim+(coming?.5:.32)};return
   }
  }
  if(this.throwIn){
   if(!this.off&&(action==='pass'||typeof action==='number')){
    const target=typeof action==='number'?this.sides[0][action]:this.pickPass(h,input)
    if(target&&target!==o)this.pass(target)
   }
   return
  }
  if(action==='hold'&&!this.off&&!this.flight&&!this.charge&&!this.practice)return this.crew.pickup(this)
  if(this.crew.held&&action==='move')return this.crew.violation(this,'Double dribble')
  if(action==='foul'&&this.period>1&&this.time<60&&this.off&&!this.flight&&!this.charge&&dist(h,o)<5){this.foul();return}
  if(action==='pass'||typeof action==='number'){
   if(this.practice){
    if(this.charge||this.flight)return
    const index=typeof action==='number'?action:(h.i+1)%5,p=this.sides[0][index]
    if(!p)return
    p.x=h.x;p.z=h.z;p.angle=h.angle;p.vx=p.vz=0
    this.people[0]=p;this.idx=this.sel=index;this.notice(p.pos+'  #'+p.number,'Shooter','plain',.8)
    return
   }
   if(this.off){
    let next=typeof action==='number'?this.sides[0][action]:this.nearest(this.flight?.target||o,0,h)
    if(next)this.sel=next.i
    return
   }
   if(this.flight||this.charge)return
   const target=typeof action==='number'?this.sides[0][action]:this.pickPass(h,input)
   if(target&&target!==h)this.pass(target)
  }
  if(action==='shoot'){
   if(this.off||this.flight?.type==='rebound'){
    if(h.jump<=0&&h.rest<.25){
     const dx=this.ball.x-h.x,dz=this.ball.z-h.z
     startJump(h,'block',2.35,.69);h.rest=.81
     h.vx+=clamp(dx,-3,3)*1.7;h.vz+=clamp(dz,-3,3)*1.7;this.sound('squeak')
    }
    return
   }
   if(this.flight?.type==='pass'){this.bufferShoot=true;return}
   if(this.flight||this.charge||h.jump>.16)return
   const d=length(rim-h.x,h.z)
   const dunk=d<4.5&&input.sprint&&h.gas>.46&&this.contest()<.43&&h.h+.45+3.08*(.79+.21*h.gas)>9.55&&h.x<42.3
   this.beginShot(h,d,dunk)
   if(dunk)this.release(true)
  }
  if(action==='move'&&h.jump<=0&&h.rest<=0){
   if(this.off){
    if(!this.flight&&!this.charge&&dist(h,o)<1.98&&!touches(this,h))return this.crew.foul(this,h,'Reach-in')
    h.reach=.32;h.rest=1.16
    if(!this.flight&&dist(h,o)<4.25){
     if(touches(this,h)&&rng()<clamp(.61-this.diff*.12-(dist(h,o)-2)*.13-(this.charge?.t>.15?.3:0),.09,.86)){
      this.steal(h)
     }else this.notice('Reach missed','Recover on defense','miss',.85)
    }
   }else if(!this.flight&&!this.charge&&h.gas>.14){
    h.hand*=-1;h.rest=.78;h.dash=.32;this.crossStart={...this.ball};h.gas=clamp(h.gas-.13)
    if(input.x<-.52){h.crossX=-1;h.crossZ=(input.z||0)*.26;h.moveType='step';return}
    h.moveType=input.sprint?'spin':h.i>=3&&h.x>32?'post':'cross'
    if(h.moveType==='post'){h.crossX=.52;h.crossZ=h.hand*.19;return}
    h.crossX=input.x||.4;h.crossZ=input.z||(-h.hand*Math.sin(h.angle)*.86)
    if(!input.x)h.crossX+=h.hand*Math.cos(h.angle)*.5
    this.sound('squeak')
   }
  }
 }
 steal(p){
  this.stats[this.off].to++;this.stats[p.t].stl++;p.stl++;this.tossTo(p,true);this.notice(p.t?'Turnover':'Steal!',p.t?'Get back on defense':'Fast break',p.t?'miss':'green');this.sound('steal')
 }
 lift(){
  if(this.ft){if(!this.off&&this.charge)this.crew.releaseFT(this);return}
  this.bufferShoot=false
  if(this.charge&&this.off===0)this.release(false)
 }
 pickPass(o,input={}){
  let top=null,score=-999
  const ix=input.x||0,iz=input.z||0,aim=length(ix,iz)>.2
  for(const p of this.sides[o.t]){
   if(p===o)continue
   if(!aim&&(this.crew.lane.get(p)||0)>1.3)continue
   if(!aim&&this.crew.front&&(p.x+Math.min(0,p.vx*this.d)*this.d*.34)*this.d<2.5)continue
   const l=Math.max(1,dist(p,o))
   const angle=((p.x-o.x)*ix+(p.z-o.z)*iz)/l
   const near=dist(this.nearest(p,1-p.t),p)
   let traffic=0
   for(const q of this.sides[1-o.t]){
    const u=clamp(((q.x-o.x)*(p.x-o.x)+(q.z-o.z)*(p.z-o.z))/(l*l))
    if(u>.1&&u<.9&&length(q.x-mix(o.x,p.x,u),q.z-mix(o.z,p.z,u))<1.45)traffic+=6
   }
   const prev=this.lastAssist?.p===p&&this.elapsed-this.lastAssist.time<1
   const usage=((p.card?.q?.usg??20)-20)*.075;const v=aim?angle*17-l*.087+Math.min(near,10)*.21:usage+Math.min(near,11)*.84-traffic+(p.x-o.x)*this.d*.13-l*.066-(prev?6:0)+rng()*1.7
   if(v>score){score=v;top=p}
  }
  return top
 }
 pass(p){
  const o=this.owner
  const inbound=!!this.throwIn
  if(this.throwIn){
   this.throwIn=null;this.note=null;o.x=clamp(o.x,-45,45);o.z=clamp(o.z,-23.5,23.5)
   this.lastAssist=null
  }
  this.crew.held=null;this.passes++
  this.flight={type:'pass',inbound,target:p,from:o,time:0,period:clamp(dist(o,p)/(o.card?34+o.card.pass*.235+o.gas*4:57),.2,.84),start:{...this.ball}}
  o.follow=.31;o.pose='pass';o.passAngle=Math.atan2(p.x-o.x,p.z-o.z)
  this.sound('pass')
 }
 beginShot(p,d,dunk=false){
  const three=arc(p,this.d),guard=this.contest()
  const line=p.card?.q,profile=p.team.q,opp=this.teams[1-p.t].q
  const shooting=three?perimeter(p.team,p.i):d<7?inside(p.team,p.i):p.team.off
  const home=!this.practice&&!(this.venue?.kind??this.prefs.venue)?(this.teams[0].q?.hca??0)*(p.t?-1:1)*.65:0
  const rating=clamp(shooting+home+clamp(((profile?.adjO??106.2)-110)*.18+((opp?.adjD??106.2)-103)*.17,-5,5)+(three&&line?.p3a>1?clamp((line.p3-33)*.27,-4,4):0),50,99)
  const style=dunk?'Dunk':d<5?'Layup':d<10&&p.i>2?'Hook':d<12?'Floater':p.vx*this.d<-4?'Fadeaway':'Jumper'
  const ideal=dunk?.1:d<7?.46:three?.715:.628
  const margin=clamp((.128+(.003*(rating-89))-(guard*.043))*(.77+.23*p.gas)*(d>29?clamp(1.1-(d-29)*.07,.28,1):1),.044,.17)
  this.charge={style,motion:clamp(length(p.vx,p.vz)/15),d,ideal,t:0,margin,three,rating,dunk}
  p.dash=0
 }
 release(auto=false){
  const q=this.charge
  if(!q||this.flight)return
  const o=this.owner,dir=this.d,d=q.d,team=o.t,near=d<7.2,guard=this.contest(o),cpu=team===1
  const miss=Math.abs(q.ideal-q.t)
  let perfect=miss<=q.margin
  const timing=clamp(1-Math.max(0,miss-q.margin)*2.32)
  const chance=this.practice&&perfect&&d<28?1:accuracy(q,o,guard,timing,perfect)
  const scout=this.scout[team];scout.tries++;if(q.three)scout.threes++;if(near)scout.drives++
  let block=null
  if(!this.practice){
   const stopper=this.nearest(o,1-team)
   if(dist(o,stopper)<3.85&&stopper.pose==='block'&&stopper.y>.51&&touches(this,stopper))block=stopper
  }
  const make=!block&&rng()<chance
  if(!cpu){
   const msg=q.dunk?(make?'Slam!':'Off the rim'):perfect?'Excellent':(miss<q.margin+.11?'Slightly ':'')+(q.t<q.ideal?'early':'late')
   const coverage=guard<.18?'Wide open':guard<.42?'Open':guard<.7?'Tight':'Smothered'
   this.notice(block?'Blocked':msg,coverage+'  ·  '+Math.round(guard*100)+'% contest  ·  '+Math.round(d)+' FT',block?'miss':perfect||q.dunk?'green':timing>.5?'plain':'miss',1.65)
   if(!block&&perfect)this.sound('green')
   this.showMeter={...q,until:this.anim+.46,p:o}
  }else if(block)this.notice('Block!','Pick up the loose ball','green')
  const s=this.stats[team];s.fga++;if(q.three)s.tpa++;o.shots++
  if(block){this.stats[block.t].blk++;block.blk++}
  o.follow=.63
  if(q.dunk){startJump(o,'dunk',3.08,.79);o.dunkFrom=[o.x,o.z]}
  else if(o.jump<=.16)startJump(o,'shot',near?2.08:1.43,.58)
  o.pose=q.dunk?'dunk':'shot'
  const period=block?.18:q.dunk?.394:clamp(.67+.018*d+({Floater:.23,Hook:.15,Layup:-.09,Fadeaway:.065}[q.style]||0)+.025*(o.h-6.4),.62,2.3)
  const target=block?{x:o.x+dir*1.6,y:o.h+1.8,z:o.z}:{x:this.rim+dir*(make?(rng()-.5)*.09:(rng()>.5?.72:-.79)),z:make?(rng()-.5)*.13:(rng()-.5)*1.08,y:10.05}
  this.flight={type:'shot',dunk:q.dunk,from:o,make,block,points:q.three?3:2,time:0,period,target,
   start:{x:o.x+.83*Math.sin(o.angle),y:o.h+o.y+(q.dunk?-.35:.58),z:o.z+.83*Math.cos(o.angle)},peak:q.dunk?.78:block?0:4.02*period*period}
  if(!q.dunk&&!block){
   const f=this.flight
   f.start={...this.ball}
   f.motion=launch(f)
  }
  const marker=this.nearest(o,1-team)
  if(!this.practice&&!block&&marker&&dist(o,marker)<2.86+clamp(((o.team.q?.ftr??34)-34)*.012,-.15,.15)&&(marker.reach>.02||marker.y>.12&&marker.pose==='block'||near&&q.motion>.68&&marker.guard<.85)){
   this.flight.illegal=marker
  }else if(q.contact&&!block)this.flight.illegal=q.contact
  this.charge=null
 }
 shotFinish(f){
  const s=this.stats[this.off],d=this.d
  if(f.illegal&&!f.make){
   s.fga--;if(f.points===3)s.tpa--;f.from.shots--
   return this.crew.foul(this,f.illegal,'Shooting foul',f.points)
  }
  if(f.make){
   s.fg++;s.score+=f.points;if(f.points===3)s.three++
   f.from.pts+=f.points;f.from.hits++;s.run++;s.best=Math.max(s.best,s.run)
   if(this.lastAssist&&this.lastAssist.p!==f.from&&this.elapsed-this.lastAssist.time<4){s.ast++;this.lastAssist.p.ast++}
   this.highlight=f.dunk||f.points===3&&this.time<25&&Math.abs(s.score-this.stats[1-this.off].score)<6
   this.shake=f.dunk?.29:.085;this.swish=.45
   this.sound(f.dunk?'dunk':'score');if(f.dunk)this.sound('score')
   if(f.illegal)return this.crew.foul(this,f.illegal,'And one',1)
   this.after=.82;this.phase='dead';this.post='basket';this.flight=null
  }else{
   if(!f.motion)this.sound(f.block?'steal':'rim');s.run=0
   const x=clamp(f.target.x-d*(2+rng()*6.3),-44.5,44.5),z=clamp(f.target.z+(rng()-.5)*14,-23.3,23.3)
   this.flight={type:'rebound',start:{...this.ball},time:0,period:.67,target:{x,z,y:6.5},peak:2.4,block:f.block}
   if(f.motion){
    const m=f.motion,t=.43
    this.flight.target={x:clamp(m.x+t*m.vx,-45,45),y:5.9,z:clamp(m.z+t*m.vz,-23,23)}
    this.flight.period=t;this.flight.peak=4.022*t*t
   }
   if(!f.block&&(f.motion?.rim||f.dunk))this.clock=20
  }
 }
 rebound(f){
  let best,high=-100
  for(const p of this.people){
   const crash=p.t===this.off
   const skill=crash?p.card?.q?.orb??7:p.card?.q?.drb??16
   const score=-1.25*dist(p,f.target)+1.2*p.y+p.i*.28+rng()*4.4+(p.team.reb-90)*.055+clamp((skill-(crash?7:16))*.06,-.6,.6)+(crash?((p.team.q?.orb??30)-30)*.035:2.5)
   if(score>high){best=p;high=score}
  }
  this.stats[best.t].reb++;best.reb++
  if(best.t===this.off){this.crew.reset();this.posTime=0}
  this.lastAssist=null;this.tossTo(best);this.sound('bounce')
  if(!best.t&&!this.note)this.notice('Rebound',best.pos+' #'+best.number,'plain',.82)
 }
 inbound(){
  for(const p of this.sides[1])if(p.gas<.32||p.pf===4&&this.time>150){if(this.rotate(p))break}
  if(this.practice){this.tossTo(this.human,true);this.updateBall();return}
  if(this.restart){
   const r=this.restart;this.restart=null
   return this.crew.inbound(this,r)
  }
  const d=-this.d
  // Short dead-ball reset. The guards bring the ball up from the backcourt.
  const side=1-this.off
  for(const p of this.people){
   const atk=p.t===side
   const xl=[-33,-12,-16,-20,-13],zl=[0,-17,18,-8,8]
   p.x=d*(xl[p.i]+(atk?0:p.i===0?17:10));p.z=zl[p.i]*(atk?1:.86);p.jump=p.dash=p.y=p.follow=p.reach=p.rest=0
   p.angle=Math.atan2(d*(atk?6:-8),-p.z*.2);p.vx=p.vz=0;p.pose='';p.gas=clamp(p.gas+.025);p.read=null
  }
  this.tossTo(this.sides[side][0],true)
  this.updateBall()
 }
 updateBall(dt=0){
  const o=this.owner,f=this.flight,b=this.ball
  if(this.phase==='dead'){
   if(this.post==='basket'){
    let q=.82-this.after
    b.y=q<.47?Math.max(.405,10-13*q-16.087*q*q):.405+(q-.47)*(15-16.087*(q-.47))
    if(q>.47)b.x-=dt*this.d*3.5
   }
   return
  }
  if(f){
   f.time+=dt
   if(f.motion){
    const m=f.motion,result=advance(m,dt,this.d,this.sound)
    b.x=m.x;b.y=m.y;b.z=m.z;b.spin+=dt*m.omega*this.d
    if(!this.practice&&!f.block&&!result&&m.vy<0&&b.y>10&&b.y<11.5&&Math.hypot(b.x-this.rim,b.z)<1.65){
     const q=this.people.find(p=>p.jump>0&&dist(p,b)<2.6&&touches(this,p))
     if(q){
      if(q.t===this.off)return this.crew.violation(this,'Basket interference')
      f.make=true;this.shotFinish(f);this.crew.signal(this,'Goaltending','Basket counts');return
     }
    }
    if(!f.block&&!result&&f.time<.32&&!this.practice&&m.vy>0){
     for(const p of this.sides[1-this.off])if(p.pose==='block'&&dist(p,b)<3.3&&touches(this,p)){
      m.vx*=-.48;m.vz*=-.5;m.vy=-5;f.block=p
      this.stats[p.t].blk++;p.blk++;this.sound('steal');this.notice('Blocked','Loose ball')
      break
     }
    }
    if(result||f.time>f.period+1.35){
     f.make=result==='made';this.shotFinish(f)
    }
    return
   }
   const u=clamp(f.time/f.period),to=f.target,pass=f.type==='pass'
   const receive=pass?Math.min(1.35,dist(f.from,to)*.23):0
   b.x=mix(f.start.x,to.x+receive*Math.sin(to.angle||0),u);b.z=mix(f.start.z,to.z+receive*Math.cos(to.angle||0),u)
   b.y=mix(f.start.y,pass?to.h*.66:to.y,u)+4*u*(1-u)*(pass?4.02*f.period*f.period:f.peak)
   b.spin+=dt*(pass?13:-10)*this.d
   if(f.dunk){
    b.x=mix(f.from.x+this.d*.85,to.x,u);b.z=mix(f.from.z,to.z,u)
    b.y=mix(f.from.h+f.from.y+.45,to.y,u)+.68*Math.sin(PI*u)
   }
   if(pass&&!this.practice&&u>.2&&u<.86&&b.y<6.8){
    const defender=this.nearest(b,1-this.off)
    if(!f.checked&&dist(defender,b)<3.3&&(dist(defender,b)<.88&&b.y<defender.h||touches(this,defender))){
     f.checked=true
     const risk=clamp(.12+((o.card?.q?.tov??16)-16)*.004+((defender.team.q?.dTOV??17)-17)*.009+(1-o.gas)*.08,.05,.32)
     if(defender.reach>0||rng()<risk){this.steal(defender);return}
     if(b.y<defender.h&&dist(b,defender)<.52){
      this.crew.deflection()
      const loose={x:b.x+this.d*2,z:clamp(b.z+(b.z>defender.z?4:-4),-23,23),y:1.5}
      const receiver=this.people.reduce((a,p)=>dist(p,loose)<dist(a,loose)?p:a)
      f.start={...b};f.target=receiver;f.time=0;f.period=.32;f.inbound=false;f.tip=true
      this.notice('Deflected','Loose ball','plain',.7);return
     }
    }
   }
   if(u>=1){
    if(pass){
     if(f.tip&&to.t!==this.off)return this.steal(to)
     this.tossTo(to);this.lastAssist={p:f.from,time:this.elapsed}
     if(!this.off&&this.bufferShoot){this.bufferShoot=false;this.press('shoot')}
    }else if(this.practice&&f.type==='rebound'){
     this.tossTo(o,true)
    }else if(f.type==='shot')this.shotFinish(f)
    else this.rebound(f)
   }
   return
  }
  const held=this.charge?.t||0
  const cross=clamp(1-o.dash/.32)
  const dribble=this.dribble=(o.dash>0?.5:this.dribble+dt*(1.64+.57*o.gait))
  const t=held?clamp(held/this.charge.ideal):0
  const norm=t*t*(3-2*t),pickup=clamp(t*4)
  const bounce=1-(2*(dribble%1)-1)**2
  const forward=mix(.93+.46*o.gait,.82,norm),side=1.04*o.hand*(1-norm*.85)
  b.x=o.x+Math.sin(o.angle)*forward+Math.cos(o.angle)*side
  b.z=o.z+Math.cos(o.angle)*forward-Math.sin(o.angle)*side
  b.y=mix(mix(.406+bounce*(2.89-.46*o.gait),3.3,pickup),o.h+o.y+.55,norm)
  if((this.crew.held||this.ft)&&!this.charge){b.y=o.h*.67;b.x=o.x+Math.sin(o.angle)*1.1;b.z=o.z+Math.cos(o.angle)*1.1;return}
  if(cross<1&&this.crossStart){
   const start=this.crossStart
   b.x=mix(start.x,b.x,cross);b.z=mix(start.z,b.z,cross)
   b.y=.406+(cross<.49?(start.y-.406)*(1-(cross/.49)**2):2.45*(1-((1-cross)/.51)**2))
  }
  if(!this.wait&&norm===0&&this.lastBounce!==Math.floor(dribble)){this.sound('bounce');this.lastBounce=Math.floor(dribble)}
  if(this.cool>0&&this.catchFrom){
   for(const k of ['x','y','z'])b[k]=mix(b[k],this.catchFrom[k],this.cool/.12)
  }
  b.spin+=dt*4
 }
 cpu(dt){
  if(this.off!==1||this.flight||this.charge)return
  const p=this.owner,d=length(p.x+rim,p.z)
  this.aiTimer-=dt
  if(p.jump>.05)return
  const margin=this.stats[1].score-this.stats[0].score
  if(this.period>1&&this.time<22&&this.time>4&&margin<0&&!this.regrouped&&this.posTime>.45){
   this.regrouped=true;this.timeout(1);return
  }
  if(this.period>1&&margin>0&&this.time<30&&this.clock>4&&this.time>2.4&&d>5)return
  const danger=this.time<1.4||this.clock<1.4
  if(!danger&&this.posTime>Math.max(6,this.setTime-2)&&d<25.5&&arc(p,-1)&&this.contest()<.24&&p.team.three>=83&&!this.regrouped){
   if(length(p.vx,p.vz)>3){this.aiTimer=.12;return}
   this.beginShot(p,d);this.cpuTime=this.charge.ideal+(rng()-.5)*(.31-.028*this.diff);return
  }
  if(!danger&&p.x>-10&&this.posTime>4&&this.aiTimer<0){
   const outlet=this.sides[1].filter(a=>a.x<p.x-6).sort((a,b)=>a.x-b.x)[0]
   if(outlet){this.pass(outlet);return}
  }
  if(!danger&&(p.x>-10||this.aiTimer>0&&d>5.4))return
  if(!danger&&this.posTime<9&&this.contest()>.48&&this.passes<3){
   const best=this.pickPass(p)
   if(best&&this.contest(best)<this.contest(p)-.08&&p.x<-11){this.pass(best);return}
  }
  const open=1-this.contest(p)
  if(!danger&&this.time>15&&this.clock>8&&this.posTime<this.setTime&&open<.77&&d>6){
   if(this.aiTimer<=0&&p.x<-11&&this.passes<4){
    const option=this.pickPass(p)
    if(option&&option.x<-1.5){this.pass(option);return}
   }
   return
  }
  const needThree=this.period>1&&margin<=-3&&this.time<10
  // Drive and kick: when help collapses on a drive, find the best open shooter (by his real 3P% and volume).
  if(!danger&&!needThree&&d>4.6&&d<15&&this.passes<6&&this.clock>2.2){
   const help=this.sides[0].filter(q=>dist(q,p)<6.2).length
   if(help>1&&open<.62){
    const value=a=>{const q=a.card?.q,skill=q?.p3!=null&&(q.p3a||0)>.7?q.p3*Math.min(1,.55+(q.p3a||0)*.13):a.team.year<1986?22:30;return (1-this.contest(a))*1.5*skill/33-(this.contest(a)>.6?1:0)}
    const kick=this.sides[1].filter(a=>a!==p&&arc(a,-1)&&dist(a,p)>9).sort((a,b)=>value(b)-value(a))[0]
    if(kick&&value(kick)>.55&&rng()<.34+.12*this.diff){this.pass(kick);this.aiTimer=.16+rng()*.2;return}
   }
  }
  // Non-shooters pass up the three when there is time to find something better.
  const range=p.card?.q
  if(!danger&&!needThree&&d>21.6&&range&&this.clock>6&&this.passes<5&&((range.p3a||0)<.7||range.p3!=null&&range.p3<25)&&this.contest()<.75){
   const better=this.pickPass(p)
   if(better&&better.x<-9){this.pass(better);return}
   this.aiPlan=.1
  }
  const drive=!needThree&&(p.i>=3||p.team.year<1986||this.aiPlan<clamp(.44+(p.team.off-p.team.three)*.021,.16,.84))
  if(needThree&&d<22.3&&!danger&&this.passes<4){
   const shooter=this.sides[1].filter(a=>a!==p&&arc(a,-1)).sort((a,b)=>b.team.three-a.team.three)[0]
   if(shooter){this.pass(shooter);return}
  }
  if(!danger&&this.clock>4&&this.time>4&&(d>26||open<.32&&d>10)){
   const target=this.sides[1].filter(a=>a!==p&&a.x<-16&&dist(a,p)<26).sort((a,b)=>this.contest(a)-this.contest(b))[0]
   if(target&&this.contest(target)<.55&&this.passes<6)this.pass(target)
   else {this.aiPlan=.1;this.aiTimer=.85;this.drive*=-1}
   return
  }
  if(!danger&&this.time>3&&this.clock>3&&arc(p,-1)&&d>22&&this.contest()>.4&&this.passes<6){
   const cutter=this.sides[1].filter(a=>a!==p&&a.x<-19&&dist(a,p)<31).sort((a,b)=>this.contest(a)-this.contest(b))[0]
   if(cutter&&this.contest(cutter)<this.contest(p)-.09){this.pass(cutter);return}
  }
  const force=this.passes>3||this.posTime>14||danger
  const take=force||d<5.6||(d<26.8&&open>.53&&(!drive||d<15))||(d<23&&this.passes>1&&rng()>.35)
  if(take){
   this.beginShot(p,d);this.cpuTime=clamp(this.charge.ideal+(rng()-.5)*(.335-.032*this.diff)/(.65+.35*p.gas),.19,Math.max(.08,Math.min(this.time,this.clock)-.1))
  }else if(rng()<.68&&p.x<-12){
   let to=this.pickPass(p)
   if(to)this.pass(to)
  }else{this.aiTimer=.75+rng()*.58;this.aiPlan=.17;this.drive*=-1}
 }
 runAI(p,dt){
  const o=this.owner,d=this.d,ball=this.ball,team=p.team,f=this.flight,atk=p.t===this.off
  const go=(x,z,speed)=>steer(p,x-p.x,z-p.z,speed,dt)
  if(f?.type==='rebound'){
   const l=dist(p,f.target)
   go(f.target.x,f.target.z,15.5)
   if(f.time>f.period-.29&&l<3.6&&p.jump<=0)startJump(p,'block',1.64,.48)
   return
  }
  if(f?.type==='shot'){
   if(!atk&&p.i>=2&&f.time<f.period*.68){
    const mark=this.sides[this.off][p.i]
    const len=Math.max(1,length(mark.x-this.rim,mark.z))
    go(this.rim+(mark.x-this.rim)*clamp(1-2.3/len,0,1),mark.z*clamp(1-2.3/len),11)
    return
   }
   if(p===o){move(p,0,0,dt);return}
   // Teams that live on the glass send wings; low offensive-rebound teams get back on defense.
   const glass=p.team.q?.orb??35,wing=atk&&p.i>0&&p.i<3
   const inside=wing?glass>39&&Math.abs(p.x-this.rim)<27:atk&&p.i===0?false:Math.abs(p.x-this.rim)<19||p.i>2
   if(atk&&!inside&&(p.i===0||glass<33)){go(d*(p.i===0?-2:6),p.z*.5,p.ath.speed*.82);return}
   go(this.rim-d*(inside?3+p.i%2:22),inside?(p.i%2?-4:4):p.z*.76,inside?11:5)
   return
  }
  if(p===o){
   if(this.posTime<this.setTime&&this.time>15&&this.clock>8&&p.x<-13&&!this.charge&&this.contest(p)>.22){
    go(-18+Math.sin(this.posTime)*2,this.drive*9,7.8);return
   }
   if(this.charge||this.aiTimer<.32&&this.aiTimer>0&&p.x<-12){move(p,0,0,dt);return}
   const looking=p.team.year>=1986&&this.aiPlan>clamp(.45-.045*((p.card?.q?.p3a??3)-3)+(p.team.off-p.team.three)*.016,.24,.72)&&p.i<3
   let tx=looking?-19:-39.8,tz=looking?this.drive*10:this.drive*1.5
   if(p.x>-8)tz=this.drive*6
   else if(!looking&&this.contest()>.52&&p.x>-35){
    tz=p.z+this.drive*7
    tx=p.x-8
    if(Math.abs(p.z)>14)this.drive=-Math.sign(p.z)
   }
   go(tx,tz,15.7+(p.team.off-90)*.095)
   return
  }
  if(atk){
   const [x0,z0]=spot[p.i],era=team.year<1986
   let x=x0,z=z0
   if(p.i===0){x=15;z=o.z>0?-6:6}
   if(p.i===1||p.i===2){
    if(era){x+=3;z*=.76}
    else{x+=Math.sin(this.posTime*.8+p.i)*3.35;z+=Math.cos(this.posTime*.8+p.i)*1.55}
    if(this.posTime>3.7&&Math.sin(this.posTime*.98+p.i*PI)>.62){x=39;z*=.34}
   }
   if(p.i===3||p.i===4){x+=1.5*Math.sin(this.posTime*.87+p.i*1.8);z+=1.8*Math.cos(this.posTime+p.i)}
   const bx=o.x*d
   if(bx<3){x=Math.min(x,bx+15+p.i*2.57);z*=.8}
   if(length(x-bx,z-o.z)<8){z=clamp(z+Math.sign(z-o.z||1)*6,-22,22);x-=5}
   if(f?.target===p){x=p.x*d;z=p.z}
   // High screen and roll when the point guard holds above the key.
   if(!f&&o.i===0&&p.i===4&&bx>6&&bx<24&&this.posTime>1.2&&this.posTime<6.2){
    const roll=clamp((this.posTime-3.9)/1.65)
    x=mix(bx+4.3,team.three>team.off&&p.team.three>81?17:38,roll);z=mix(o.z+(o.z>0?-2.1:2.1),o.z>0?-4:4,roll)
   }
   // Pin-down for a shooter on the weak side.
   if(!f&&bx>9&&o.i===0&&this.posTime>1&&this.posTime<4.2){
    const side=o.z>=0?-1:1
    if(p.i===3){x=33;z=side*14}
    if(p.i===(side<0?1:2)){const u=clamp((this.posTime-2)/1.9);x=mix(39,24,u);z=side*(13+u*6)}
   }
   if((this.crew.lane.get(p)||0)>1.05){x=p.x*d;z=Math.sign(p.z||1)*13}
   go(d*x,z,(bx<4?17:10.7)+(team.off-90)*.081)
   return
  }
  const mark=this.sides[this.off][matchup(this,p)],on=mark===o||f?.target===mark
  const dx=this.rim-mark.x,dz=-mark.z,l=Math.max(1,length(dx,dz)),close=on?clamp(l-1,1.4,3.7):clamp(l*.24,2.2,5.4)
  const lead=(mark.x*d<0?6:0)*d
  let x=mark.x+dx/l*close+lead,z=mark.z+dz/l*close
  if(!on){
   x+=clamp((o.x-x)*.09,-2,2)
   z+=clamp((o.z-z)*.13,-3.2,3.2)
   if(length(o.x-this.rim,o.z)<10&&p.i>2){x=mix(x,this.rim-d*2,.57);z=mix(z,o.z,.57)}
  }
  const zone=p.t===0?this.prefs.zone:team.abbr==='CUSE'||team.def>93&&this.aiPlan<.33
  if(zone&&o.x*d>5){
   const [bx,bz]=[[20,-8],[20,8],[36,-15],[36,15],[38,0]][p.i]
   x=d*bx+clamp((o.x-d*bx)*.28,-6,6);z=bz+clamp((o.z-bz)*.36,-7,7)
   if(dist(p,o)<6){x=o.x+d*2;z=o.z}
  }else if(!on&&o.x*d>23){
   const mismatch=o.h-this.sides[p.t][o.i].h>.34||o.pts>=8
   const helper=o.i===4?3:4
   if(mismatch&&p.i===helper){x=o.x+d;z=o.z+(o.z>0?-1.9:1.9)}
   if(mismatch&&p.i===2){const free=this.sides[o.t][helper];x=mix(x,free.x,.55);z=mix(z,free.z,.55)}
  }
  if(p.rest>.5){move(p,0,0,dt);return}
  const diff=p.t?this.diff:0
  const read=plan(this,p,x,z,on&&!zone)
  const call=this.coverage
  if(!zone&&call?.off===this.off&&call.until>this.anim&&call.big===p.i&&call.style!=='switch'){
   if(call.style==='hedge'){go(o.x+d*2,o.z+o.vz*.23,p.ath.lateral);return}
   go(mix(o.x,this.rim,.54),o.z*.46,p.ath.speed);return
  }
  go(read.x,read.z,p.ath.speed)
  if(on&&this.charge&&this.charge.t>.32&&p.rest<=0&&dist(p,o)<4.5&&rng()<dt*(1.1+diff*.46)){
   startJump(p,'block',1.74,.62);p.rest=1
  }
  if(on&&!this.charge&&!f&&dist(p,o)<2.4&&p.rest<=0&&o.dash<=0&&this.posTime>1.6&&rng()<dt*(.085+diff*.026)){
   p.reach=.28;p.rest=.91
   if(touches(this,p)&&rng()<.26)this.steal(p)
   else if(dist(p,o)<2.15&&p.guard>.56)this.crew.foul(this,p,"Reach-in")
  }
 }
 step(dt,input={}){
  if(this.end)return
  this.anim+=dt
  if(this.note&&this.note.until<this.anim)this.note=null
  if(this.showMeter?.until<this.anim)this.showMeter=null
  this.swish=Math.max(0,this.swish-dt);this.shake=Math.max(0,this.shake-dt)
  if(this.wait){
   if(input.x||input.z)this.wake()
   else{this.updateBall(dt);return}
  }
  if(this.freeze>0){this.freeze-=dt;return}
  if(this.throwIn){this.crew.throwStep(this,dt);return}
  if(this.ft){this.crew.free(this,dt);return}
  this.elapsed+=dt;this.posTime+=dt;this.cool-=dt
  if(this.queue){
   const q=this.queue,h=this.human,free=!this.flight&&!this.charge,ok=q.action==='move'?h.rest<=0&&(this.off||free):q.action==='shoot'?h.rest<.25:free&&!this.off
   if(this.anim>q.until||this.phase==='dead')this.queue=null
   else if(ok){this.queue=null;this.press(q.action,{...q.input,x:input.x||q.input.x,z:input.z||q.input.z})}
  }
  const dead=this.phase==='dead',rebound=this.flight?.type==='rebound'
  if(!dead&&!this.practice&&!this.flight?.inbound){
   this.time=Math.max(0,this.time-dt)
   if(!this.flight||this.flight.type==='pass')this.clock=Math.max(0,this.clock-dt)
   if(this.time<=0&&this.flight?.type!=='shot'){
    this.end=this.period===1?'half':this.stats[0].score===this.stats[1].score?'tie':'final'
    this.sound('buzzer');return
   }
   if(this.clock<=0&&this.flight?.type!=='shot'){
    this.crew.violation(this,'Shot clock');this.sound('buzzer');return
   }
  }
  if(dead){
   this.after-=dt
   if(this.after<=0){
    if(this.time<=0&&!this.practice){
     this.end=this.period===1?'half':this.stats[0].score===this.stats[1].score?'tie':'final';this.sound('buzzer');return
    }
    this.inbound();return
   }
  }else this.cpu(dt)
  const q=this.charge
  if(q){
   q.t+=dt
   const launch=this.off?this.cpuTime:q.ideal
   if(q.t>launch-.235&&this.owner.jump<=0&&q.t<launch+.02)startJump(this.owner,'shot',q.d<7?2.02:1.6,.67)
   if(q.t>=(this.off?launch:1.12))this.release()
  }
  if(this.freeze>0||this.ft)return
  for(const bench of this.bench)for(const p of bench.values())p.gas=clamp(p.gas+dt*.048)
  if(!dead)readScreen(this)
  const ix=input.x||0,iz=input.z||0,mag=length(ix,iz)
  for(const p of this.people){
   const o=this.owner,h=p===this.human;p.user=h
   p.handling=p===o&&!this.flight&&!dead;condition(p,dt,!dead,p.handling)
   p.jump=Math.max(0,p.jump-dt);p.rest=Math.max(0,p.rest-dt);p.dash=Math.max(0,p.dash-dt);p.reach=Math.max(0,p.reach-dt);p.follow=Math.max(0,p.follow-dt)
   p.y=p.jump?4*(p.jump/p.hang)*(1-p.jump/p.hang)*p.height:0
   if(p.pose==='dunk'&&p.jump>.36){
    const u=clamp((p.hang-p.jump)/.39)
    p.x=mix(p.dunkFrom[0],this.rim-this.d*1.05,u);p.z=mix(p.dunkFrom[1],0,u)
   }
   if(!p.jump&&!p.follow)p.pose=''
   if(dead||p.jump&&p.pose!=='block'||p===o&&this.charge)move(p,0,0,dt)
   else if(h&&p.dash>0)move(p,p.crossX*16,p.crossZ*20,dt)
   else if(h&&(p.t===this.off&&!rebound||mag>.05||!this.prefs.assist)){
    const fast=(input.sprint||mag>1.1)&&mag>.05&&p.gas>.035
    let speed=p.ath.speed*(fast?1:.68)
    if(p.jump)speed*=.52
    if(p.rest>.56&&p.reach===0&&p.t!==this.off)speed*=.5

    move(p,ix*speed/Math.max(1,mag),iz*speed/Math.max(1,mag),dt)
   }else if(this.practice)move(p,0,0,dt)
   else{this.runAI(p,dt)}
   p.x+=p.vx*dt;p.z+=p.vz*dt
   const vel=length(p.vx,p.vz)
   if(h&&vel>6&&mag>.6&&(ix*p.vx+iz*p.vz)<vel*.27&&this.anim>(this.nextCut||0)){
    this.nextCut=this.anim+.42;this.sound('squeak')
   }
   p.setFor=vel<1.6&&p.guard>.6?(p.setFor||0)+dt:0
   p.gait=mix(p.gait,clamp(vel*.078),dt*12);p.step+=dt*Math.min(14.9,vel*1.32/(.84+.027*vel))
   p.guard=mix(p.guard,p.t!==this.off&&!dead?(dist(p,o)<10?1:.43):0,dt*10)
   if(p.pose==='pass')face(p,Math.sin(p.passAngle),Math.cos(p.passAngle),dt)
   else if(p.dash>0&&p.moveType==='spin')p.angle+=dt*2*PI/.32*p.hand
   else if(p.dash>0&&p.moveType==='step')face(p,this.rim-p.x,-p.z,dt)
   else if(p.dash>0&&p.moveType==='post')face(p,-1,.3*p.hand,dt)
   else if(p.follow<=0){
    if(p.guard>.34&&p.t!==this.off&&vel<15)face(p,o.x-p.x,o.z-p.z,dt)
    else if(p===o&&(vel<4||this.charge||p.jump>0))face(p,this.rim-p.x,-p.z,dt)
    else if(vel>6&&(p===o||vel>12.5||p.t===this.off))face(p,p.vx,p.vz,dt)
    else face(p,this.ball.x-p.x,this.ball.z-p.z,dt)
   }
  }
  if(!dead&&!this.practice&&!this.charge&&!this.flight&&this.posTime>.7){
   const runner=this.owner,stopper=this.nearest(runner,1-this.off)
   const speed=length(runner.vx,runner.vz)
   if(speed>13.5&&dist(stopper,runner)<2.14&&stopper.guard>.72&&runner.dash<=0){
    const impact=((stopper.x-runner.x)*runner.vx+(stopper.z-runner.z)*runner.vz)/speed
    if(impact>1.94&&stopper.setFor>.54&&dist(stopper,{x:this.rim,z:0})>4)return this.crew.foul(this,runner,'Charge')
    if(impact>1.4&&Math.abs(stopper.vz)>10&&stopper.vz*(runner.z-stopper.z)>0)return this.crew.foul(this,stopper,'Blocking foul')
   }
  }
  // Separate bodies while letting the ball handler slide around a planted defender.
  for(let iteration=0;iteration<2;iteration++)for(let i=0;i<this.people.length;i++){
   const a=this.people[i]
   for(let j=i+1;j<this.people.length;j++){
    contact(a,this.people[j],dt/2)
   }
  }
  if(this.ft)return
  if(!this.practice&&!this.flight&&this.phase==='play'&&this.charge){
   const a=this.nearest(this.owner,1-this.off)
   if(a&&a.pose==='block'&&a.jump>0&&a.y>.17&&dist(a,this.owner)<2.37&&this.charge.t>.24)this.charge.contact=a
  }
  if(!this.flight?.inbound)this.crew.watch(this,dt)
  for(const p of this.people){p.x=clamp(p.x,-46.5,46.5);p.z=clamp(p.z,-24.48,24.48)}
  if(this.phase==='play'&&!this.practice&&!this.flight&&!this.charge&&this.period>1&&this.time>1&&this.time<15&&!this.off&&this.posTime>1.15){
   const margin=this.stats[0].score-this.stats[1].score
   if(margin>0&&margin<=6&&this.clock>this.time&&dist(this.owner,this.nearest(this.owner,1))<4.3)this.foul()
  }
  this.updateBall(dt)
 }
}
