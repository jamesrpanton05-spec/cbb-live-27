// Possession simulation for fast forecasts. No 3D or user-input shortcuts in Match.
import {league} from './feed.js'
const bound=(v,a,b)=>Math.min(b,Math.max(a,v))
export function simulate(a,b,neutral=true,r=Math.random){
 const pace=Math.round((a.adjT+b.adjT)/2+(r()+r()+r()-1.5)*9)
 const sides=[a,b].map(()=>({pts:0,fg:0,fga:0,tpa:0,three:0,reb:0,to:0,pf:0,fta:0,ft:0,poss:0}))
 const team=[a,b]
 function play(i){
  const o=team[i],d=team[1-i],s=sides[i],other=sides[1-i]
  const edge=(o.adjO+d.adjD-2*league.eff)*.0029+(neutral?0:(i?-1:1)*a.hca*.004)
  const tov=bound((o.tov+d.dTOV)/230,.09,.29),orb=bound((o.orb+d.dORB)/200,.15,.47)
  const foul=bound((o.ftr+d.dFTR)/470,.07,.32)
  s.poss++
  for(;;){
   if(r()<tov){s.to++;return}
   if(r()<.097)other.pf++
   if(r()<foul){
    other.pf++
    for(let j=0;j<2;j++){
     s.fta++
     if(r()<league.ft/100){s.ft++;s.pts++}
     else if(j===1){
      if(r()<orb*.52){s.reb++;break}
      other.reb++
     }
     if(j===1)return
    }
    continue
   }
   const arc=r()<(o.arc??.395)
   s.fga++;if(arc)s.tpa++
   if(r()<(arc?league.p3/100+edge*.64+(d.opp3P-league.p3)*.0015:.525+edge)){
    s.fg++;if(arc)s.three++;s.pts+=arc?3:2;return
   }
   if(r()>=orb){other.reb++;return}
   s.reb++
  }
 }
 let ot=0
 do{
  const n=ot?Math.round(pace/8):pace
  for(let j=0;j<n;j++){play(0);play(1)}
  if(sides[0].pts!==sides[1].pts)break
  ot++
 }while(ot<20)
 return {sides,ot,pace}
}
export function forecast(a,b,neutral,n=500){
 const line=[0,0],results=[]
 for(let i=0;i<n;i++){
  const {sides:[x,y]}=simulate(a,b,neutral)
  results.push(x.pts-y.pts);line[0]+=x.pts;line[1]+=y.pts
 }
 results.sort((x,y)=>x-y)
 return {score:line.map(v=>Math.round(v/n)),win:Math.round(100*results.filter(v=>v>0).length/n),low:results[Math.floor(.1*n)],high:results[Math.floor(.9*n)]}
}
