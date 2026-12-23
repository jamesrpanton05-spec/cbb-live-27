// Local-space articulated skeleton. Lengths in feet at the reference height.
// Pole vector selects the anatomical bend plane independently of wrist targets.
export const buildOf=p=>p.card?.wt?Math.min(1.13,Math.max(.87,Math.sqrt(p.card.wt/207)*(6.5/p.h)**1.46)):.939+p.i*.027
export function chain(root,end,pole,a,b,min){
 const dir=end.map((v,i)=>v-root[i]),len=Math.hypot(...dir)
 if(len<1e-6){dir[1]=-1}else for(let i=0;i<3;i++)dir[i]/=len
 const d=Math.min(a+b-.006,Math.max(min,len)),x=(a*a-b*b+d*d)/(2*d)
 const dot=dir.reduce((s,v,i)=>s+v*pole[i],0)
 let axis=pole.map((v,i)=>v-dot*dir[i])
 if(Math.hypot(...axis)<.001)axis=Math.abs(dir[0])>.8?[dir[1],-dir[0],0]:[0,-dir[2],dir[1]]
 const r=Math.sqrt(Math.max(0,a*a-x*x))/Math.hypot(...axis)
 for(let i=0;i<3;i++)end[i]=root[i]+d*dir[i]
 return root.map((v,i)=>v+x*dir[i]+r*axis[i])
}
export function skeleton(p){
 const build=buildOf(p),k=p.h/6.38
 const ca=Math.cos(p.angle),sa=Math.sin(p.angle)
 return {local:(b)=>[(ca*(b.x-p.x)-sa*(b.z-p.z))/(k*build),(b.y-p.y)/k,(sa*(b.x-p.x)+ca*(b.z-p.z))/(k*build)],
 world:([x,y,z])=>({x:p.x+k*build*(ca*x+sa*z),y:p.y+k*y,z:p.z+k*build*(ca*z-sa*x)}),
 leg:(a,b,s)=>chain(a,b,[s*.15,0,1],1.54,1.52,1.32),
 arm:(a,b,s,h)=>chain(a,b,[s*.46,-.88,-.62+h*.96],1.13,1.08,.73)}
}
