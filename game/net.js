// Feet, seconds. Six staggered rings, twelve knots per row, two cords per knot.
export function weave(){
 const points=[],edges=[],radii=[.78,.72,.63,.53,.46,.48]
 for(let i=0;i<6;i++)for(let j=0;j<12;j++){
  const angle=(j+.5*(i%2))*Math.PI/6,r=radii[i]
  const p=[r*Math.cos(angle),-.31*i,r*Math.sin(angle)]
  const n=points.length
  points.push({p,last:p.slice(),home:p.slice(),fixed:!i})
  if(i)for(const k of [j,(j+(i%2?1:11))%12]){
   const b=(i-1)*12+k,q=points[b].p
   edges.push([n,b,Math.hypot(...q.map((x,l)=>x-p[l]))])
  }
 }
 const vertices=new Float32Array(edges.length*6)
 function sync(){
  let n=0
  for(const [a,b] of edges){vertices.set(points[a].p,n);vertices.set(points[b].p,n+3);n+=6}
 }
 sync()
 let angle=0,speed=0,remaining=0,time=0
 function step(dt,ball,shock=0){
  if(shock){speed+=shock*1.75;time=1.65}
  if(Math.abs(ball.y)<2&&Math.hypot(ball.x,ball.z)<1.3)time=1.65
  if(time<=0)return angle
  time-=dt;remaining+=Math.min(dt,.08)
  while(remaining>=1/120){
   remaining-=1/120
   speed+=(-160*angle-15*speed)/120
   angle=Math.min(.29,Math.max(-.045,angle+speed/120))
   for(const {p,last,home,fixed} of points){
    if(fixed)continue
    for(let k=0;k<3;k++){
     const old=p[k]
     p[k]+=(old-last[k])*.965+(home[k]-old)*.004-(k===1?.00223:0)
     last[k]=old
    }
    const x=p[0]-ball.x,y=p[1]-ball.y,z=p[2]-ball.z,d=Math.hypot(x,y,z)
    if(d<.49&&d>.001){
     const push=(.49-d)/d
     p[0]+=x*push;p[1]+=y*push;p[2]+=z*push
    }
   }
   for(let pass=0;pass<4;pass++)for(const [i,j,len] of edges){
    const a=points[i].p,b=points[j].p,fixed=points[j].fixed
    const scale=(1-len/(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])||1))*(fixed?1:.5)
    for(let k=0;k<3;k++){const delta=(a[k]-b[k])*scale;a[k]-=delta;if(!fixed)b[k]+=delta}
   }
  }
  sync();return angle
 }
 return {vertices,step}
}
