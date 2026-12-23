// Feet and seconds. Rim tube radius .062 and board face match the rendered basket.
const G=32.174,R=.394
export function launch(f){
 const {start:a,target:b,period:t}=f
 return {x:a.x,y:a.y,z:a.z,vx:(b.x-a.x)/t,vy:(10-a.y)/t+G*t/2,vz:(b.z-a.z)/t,omega:-11,contacts:0}
}
export function advance(q,dt,d,sound){
 const n=Math.max(1,Math.ceil(dt*300)),h=dt/n
 for(let i=0;i<n;i++){
  const prior=q.y
  q.x+=q.vx*h;q.z+=q.vz*h;q.y+=h*(q.vy-G*h/2);q.vy-=G*h
  if(q.x*d>42.55&&q.x*d<43.1&&q.vx*d>0&&q.y>9.36&&q.y<13.72&&Math.abs(q.z)<3.34){
   q.x=d*42.55;q.vx*=-.69;q.vy=q.vy*.95+q.omega*.055;q.vz*=.89;q.omega*=.63
   sound('bounce');q.contacts++
  }
  const dx=q.x-d*41.75,r=Math.hypot(dx,q.z)||1e-9
  if(prior>=10&&q.y<10&&r<.35)return 'made'
  const gap=Math.hypot(r-.805,q.y-10)
  if(gap<R+.062&&gap>0){
   q.rim=true;const nx=dx/r*(r-.805)/gap,nz=q.z/r*(r-.805)/gap,ny=(q.y-10)/gap
   const speed=nx*q.vx+ny*q.vy+nz*q.vz
   const push=R+.063-gap
   q.x+=push*nx;q.y+=push*ny;q.z+=push*nz
   if(speed<0){
    q.vx=.87*q.vx-1.49*speed*nx+d*q.omega*.07;q.vz=.87*q.vz-1.49*speed*nz
    q.vy=.87*q.vy-1.49*speed*ny;q.omega*=.68
    if(speed<-2)sound('rim')
    q.contacts++
   }
  }
  if(q.y<8.85&&q.vy<0)return 'miss'
 }
}
export function contact(a,b,dt=0){
 const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),nx=l?dx/l:1,nz=l?dz/l:0
 const ma=a.card?.wt||185+a.i*13,mb=b.card?.wt||185+b.i*13
 const overlap=(a.dash||b.dash?1.97:2.11)*Math.sqrt((ma+mb)/420)-l
 if(overlap<=0)return
 const speed=Math.max(0,(a.vx-b.vx)*nx+(a.vz-b.vz)*nz)
 const planted=a.t!==b.t&&(a.handling||b.handling)&&speed>0
 const forward=a.handling?1:-1
 const braced=planted&&Math.abs(nx)>.38
 if(braced){
  const p=a.handling?a:b,v=Math.max(0,forward*(p.vx*nx+p.vz*nz))
  p.vx-=nx*v*forward*.93;p.vz-=nz*v*forward*.93
  p.gas=Math.max(0,p.gas-dt*.052)
 }
 for(const p of [a,b]){
  const w=(p===a?-mb:ma)/(ma+mb)
  p.x+=nx*overlap*w;p.z+=nz*overlap*w
  p.vx+=nx*speed*w*(braced?.085:1);p.vz+=nz*speed*w*(braced?.085:1)
 }
}
