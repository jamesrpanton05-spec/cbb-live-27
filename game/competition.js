import {clamp,mix} from './data.js'
// Estimates from supplied roster attributes; no measured combine data.
export function traits(p){
 const wt=p.card?.wt||180+13*p.i,skill=p.card?.pass||p.team.off,stop=p.card?.defense||p.team.def
 const speed=clamp(19.3-2.1*(p.h-6.2)-.013*(wt-195)+.032*(skill-85),15.2,20.4)
 const agility=clamp((speed-14)/6,.2,1)
 return {speed,agility,accel:43+agility*24,lateral:clamp(speed*.9+(stop-78)*.075,13,19.5),mass:wt,reach:clamp((p.h-6.4)*.22,-.16,.25)}
}
export function condition(p,dt,live,handling){
 const v=Math.hypot(p.vx,p.vz)/p.ath.speed
 const cost=.064*Math.max(0,v-.62)*2+.012*p.guard*v+.012*handling*v+.032*p.dash
 p.gas=clamp(p.gas+dt*(live?(v<.39?.045:0)-cost:.078))
}
export function plan(g,p,x,z,on){
 const o=g.owner,d=g.d,trend=g.scout[g.off],level=p.t?g.prefs.level:2
 const iq=clamp(.25+.135*level+(p.team.def-84)*.01)
 const tight=g.period>=2&&g.time<45&&g.stats[p.t].score<g.stats[g.off].score
 const deep=o.x*d,edge=Math.abs(o.z)>17
 const attack=clamp((trend.drives+1)/(trend.tries+3)),arc=trend.threes/(trend.tries+2)
 const press=tight||trend.traps>1||p.team.def>94&&g.posTime<4
 const reaction=(.29-.048*level)*(1.44-.44*p.gas)
 if(on&&!g.flight){
  const lead=iq*.235,sag=clamp(3.7+attack*1.9-arc*3-iq*1.6,1.65,4.2)
  const px=o.x+o.vx*lead,pz=o.z+o.vz*lead
  const dx=g.rim-px,l=Math.max(1,Math.hypot(dx,pz))
  x=px+dx/l*sag;z=pz-pz/l*sag
  if(edge){x=px+d*2.35;z=pz-Math.sign(pz)*.12}
  if(deep<0&&!press)x+=d*5.5
  if(deep>34&&edge){x=px+d*.64;z=pz-Math.sign(pz)*2.85}
  // Establish position instead of retreating all the way to the rim.
  const gap=(p.x-o.x)*d
  if(deep>=-2&&gap>0&&gap<6&&Math.abs(p.z-o.z)<3.5&&o.vx*d>1){
   x=p.x-d*Math.max(0,gap-2.9)*.55;z=o.z+o.vz*lead
  }
  if(edge&&deep>29){x=d*34.5;z=o.z*.84}
  if(l<6){x=mix(px,g.rim,.44);z=pz*.54}
 }else if(!g.flight){
  const help=p.i===(o.i===4?3:4)
  if(help&&deep>12-attack*8&&Math.abs(o.z)<17){
   const w=clamp(.25+attack*.45+iq*.33+(deep>27?.32:0)-arc*.31)
   x=mix(x,d*(37+clamp(deep-34,0,3)),w);z=mix(z,o.z*.43,w)
  }
  if(edge&&(p.i===(o.i===2?1:2))&&(deep>21||press)){
   x=d*clamp(deep+3,33,41);z=o.z-Math.sign(o.z)*(deep>31?6:3)
  }
 }
 if(!p.read||p.read.off!==g.off||g.anim>=p.read.at){
  p.read={x,z,at:g.anim+reaction,off:g.off}
 }
 return p.read
}
export function accuracy(q,p,guard,timing,perfect){
 const deep=clamp((q.d-26)/13),near=q.d<7.2
 const base=q.dunk?.95:q.three?.46:near?.86:.59
 const penalty=guard*(near?.38:.30)+(1-p.gas)*.14+q.motion*(near?.04:.125)+deep*.48
 return clamp(base+(q.rating-86)*.0065+(perfect?.125*(1-guard*.85):0)-.56*(1-timing)-penalty,.012,.96)
}
