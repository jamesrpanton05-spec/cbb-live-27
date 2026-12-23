// Replay is render-only. It never calls the simulation, RNG, sounds or stat handlers.
export function recorder(g){
 let recent=[],last=[],until=0,seen=null,stamp=-1
 const fields='x y z vx vz angle step gait guard jump pose hand follow reach dash'.split(' ')
 function capture(){
  const f=g.flight
  if(f?.type==='shot'&&seen!==f){
   seen=f;last=recent.slice();until=g.anim+f.period+.51
  }
  if(g.anim-stamp<.029)return
  stamp=g.anim
  const frame={anim:g.anim,ball:{...g.ball},swish:g.swish,clock:g.clock,phase:g.phase,off:g.off,idx:g.idx,sel:g.sel,charge:g.charge?{...g.charge}:null,flight:f?{...f}:null,
   players:g.people.map(p=>fields.map(k=>p[k]))}
  recent.push(frame)
  if(recent.length>39)recent.shift()
  if(g.anim<=until)last.push(frame)
 }
 function play(render,w,h,done){
  let id,ended=false
  const keys=Object.keys(last[0]).filter(k=>k!=='players')
  const state=Object.fromEntries(keys.map(k=>[k,g[k]])),people=g.people,copy=people.map(p=>({...p}))
  const view={...render.view}
  const start=performance.now(),first=last[0].anim
  const shooter=seen.from,original=g.sides[shooter.t][shooter.i],side=seen.start.z>0?-1:1
  const finish=()=>{
   if(ended)return
   ended=true;cancelAnimationFrame(id)
   Object.assign(g,state);g.people=people;people.forEach((p,i)=>Object.assign(p,copy[i]))
   Object.assign(render.view,view);delete g.replay
   render.draw(w,h,0);done()
  }
  function frame(now){
   const at=first+(now-start)*.00054
   let i=last.findIndex(x=>x.anim>=at)
   if(i<0)return finish()
   const a=last[Math.max(0,i-1)],b=last[i],u=i?(at-a.anim)/(b.anim-a.anim):0
   const lerp=(x,y)=>x+(y-x)*u
   for(const k of keys)g[k]=a[k]
   g.ball={...a.ball}
   for(const k of ['x','y','z','spin'])g.ball[k]=lerp(a.ball[k],b.ball[k])
   people.forEach((p,j)=>fields.forEach((k,n)=>{
    const x=a.players[j][n],y=b.players[j][n]
    p[k]=typeof x==='number'&&Math.abs(x-y)<8?lerp(x,y):x
   }))
   g.replay={side,p:original,dir:shooter.t?-1:1}
   render.draw(w,h,.016)
   id=requestAnimationFrame(frame)
  }
  id=requestAnimationFrame(frame)
  return finish
 }
 return {capture,play,ready:()=>last.length>3}
}
