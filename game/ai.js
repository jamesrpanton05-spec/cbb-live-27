// Coverage is called only when an actual teammate is between the handler and his marker.
export function readScreen(g){
 const o=g.owner,t=1-g.off,def=g.sides[t]
 if(g.flight||g.practice||g.charge||o.x*g.d<4)return
 const lookup=g.coverage
 if(lookup&&lookup.off===g.off&&lookup.until>g.anim)return
 g.coverage=null
 const a=def[o.i]
 const pick=g.sides[o.t].find(p=>p!==o&&Math.hypot(p.x-a.x,p.z-a.z)<3.4&&Math.hypot(p.vx,p.vz)<6&&Math.hypot(p.x-o.x,p.z-o.z)<7)
 if(!pick)return
 const b=def[pick.i],style=Math.abs(b.h-a.h)<.39?'switch':(o.team.three>88||g.scout[o.t].threes>3)?'hedge':'drop'
 g.coverage={off:g.off,style,guard:a.i,big:b.i,until:g.anim+(style==='switch'?4:1.25)}
}
export function matchup(g,p){
 const c=g.coverage
 if(!c||c.off!==g.off||g.anim>c.until||c.style!=='switch')return p.i
 return p.i===c.big?c.guard:p.i===c.guard?c.big:p.i
}
