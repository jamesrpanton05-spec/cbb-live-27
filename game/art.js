import {random,clamp} from './data.js'
import {looks} from './players.js'
export function surface(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c.getContext('2d')
}
export const mixColor=(a,b,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('')
export const darker=(c,n=.34)=>mixColor(c,'#080913',n)
export function jersey(p){
 if(p.ref)return {base:'#14151a',trim:'#171920',ink:'#fff',alt:'#111'}
 const t=p.team,white=p.t===0
 return {base:white?'#fffdf7':t.color,trim:white?t.color:t.trim,ink:white?darker(t.color,.34):'#ffffff',alt:white?darker(t.color,.55):t.trim}
}
export const lookOf=p=>!p.ref&&p.card?looks[p.card.photo]:null
export function skin(p){
 const look=lookOf(p);if(look)return look[0]
 const palette=['#7c422a','#aa6745','#673521','#d3916a','#f4bd91','#965435','#683a29','#e9ad85','#87482e','#a75c38']
 return palette[(p.team.id*3+p.i*7+p.t*2)%palette.length]
}
export const paintColor=t=>darker(t.color,.3)
let centerImg
export async function loadArt(site){
 const load=async src=>{if(!src)return null;const i=new Image();i.src=src;try{await i.decode();return i}catch{return null}}
 const crest=site.kind===1||site.kind===3?null:site.kind===2?'img/detroit.webp':'img/court/'+site.id+'.webp'
 centerImg=await load(crest)
}
// Map the Detroit graphic inside the bounds of its original shield.
function badge(c,size){
 c.save()
 c.scale(size/462,size/462);c.translate(-216,-231)
 c.beginPath()
 c.moveTo(163,36);c.bezierCurveTo(181,-10,250,-10,268,36)
 c.lineTo(303,36);c.quadraticCurveTo(325,36,334,53)
 c.lineTo(426,211);c.quadraticCurveTo(436,227,425,246)
 c.lineTo(334,404);c.quadraticCurveTo(325,420,305,419)
 c.lineTo(276,419);c.bezierCurveTo(256,474,176,474,156,419)
 c.lineTo(126,419);c.quadraticCurveTo(104,419,95,401)
 c.lineTo(6,245);c.quadraticCurveTo(-4,228,6,210)
 c.lineTo(97,51);c.quadraticCurveTo(106,36,126,36)
 c.closePath();c.clip();c.drawImage(centerImg,0,0,432,462)
 c.restore()
}
export function floor(team){
 const finals=team.kind===2,neutral=team.kind===1||team.kind===3,conf=team.kind===3,L=team.layout
 const c=surface(3072,1728),rand=random(178+team.id),color=team.color,navy=finals?'#172329':neutral?'#101420':darker(color,.69),chalk='#fffcf2',outline=team.abbr==='ILL'&&!team.kind?'#13294b':finals?'#273337':darker(color,.56),accent=team.kind?team.trim:color
 c.scale(28,28);c.translate(3072/56,1728/56)
 c.fillStyle=navy;c.fillRect(-55,-31,110,62)
 c.fillStyle=team.abbr==='ILL'&&!team.kind?'#e84a27':team.kind?navy:outline;c.fillRect(-51,-28.2,102,56.4)
 c.save();c.beginPath();c.rect(-47,-25,94,50);c.clip()
 for(let row=0;row<146;row++){
  const z=row*.35-25
  for(let x=-47-rand()*9;x<47;){
   let w=3+rand()*9
   c.fillStyle='hsl('+(32+rand()*5)+', '+(48+rand()*14)+'%, '+(L.wood-4+rand()*10)+'%)'
   c.fillRect(x,z,w+.04,.37)
   c.strokeStyle='#9e5b281f';c.lineWidth=.027;c.strokeRect(x,z,w,.35)
   for(let j=0;j<6;j++){
    c.fillStyle=j%3?'#904c1612':'#fff9db35';c.fillRect(x+rand()*.15*w,z+rand()*.32,w*.8*rand(),.012+rand()*.025)
   }
   x+=w
  }
 }
 // Clear finish and overhead light reflected on the wood.
 const shine=c.createLinearGradient(0,-25,0,25)
 shine.addColorStop(0,'#fffdee65');shine.addColorStop(.32,'#fffce523');shine.addColorStop(.74,'#fff3d00a');shine.addColorStop(1,'#8f55161d')
 c.fillStyle=shine;c.fillRect(-47,-25,94,50)
 c.restore()
 const line=(x,z,a,b,ink=outline,r=.16)=>{c.strokeStyle=ink;c.lineWidth=r;c.beginPath();c.moveTo(x,z);c.lineTo(a,b);c.stroke()}
 const arc=(x,z,r,a,b,ink=outline,w=.16,fill)=>{c.beginPath();c.arc(x,z,r,a,b);if(fill){c.fillStyle=fill;c.fill()}c.strokeStyle=ink;c.lineWidth=w;c.stroke()}
 function type(str,x,z,size,ink,font='Anton',max=36){
  c.save();c.translate(x,z);c.scale(.01,.01);c.fillStyle=ink;c.textBaseline='middle';c.textAlign='center';c.font=size*100+'px '+font+',sans-serif';c.fillText(str,0,0,max*100);c.restore()
 }
 const pi=Math.PI,purdue=team.abbr==='PUR'
 if(team.abbr==='ORE')for(const side of [-1,1])for(let i=0;i<200;i++){
  const x=rand()*94-47,z=side*25,h=side*rand()*(6+.3*Math.abs(x))
  c.fillStyle='#55331836'
  for(let j=1;j<6;j++){c.beginPath();c.moveTo(x,z-h*j/5);c.lineTo(x-1.1,z-h*(j-2)/5);c.lineTo(x+1.1,z-h*(j-2)/5);c.fill()}
 }
 line(0,-25,0,25)
 for(const dir of [-1,1]){
  c.save();c.scale(dir,1)
  const r=22.15,cut=21.65,a=Math.asin(cut/r),h=41.75-Math.sqrt(r*r-cut*cut)
  c.beginPath();c.moveTo(47,-cut);c.lineTo(h,-cut);c.arc(41.75,0,r,pi+a,pi-a,true);c.lineTo(47,cut);c.closePath();c.fillStyle='#ffffff29';c.fill()
  c.lineWidth=.215;c.strokeStyle=outline;c.stroke()
  c.fillStyle=L.lane==='wood'?'#67310010':L.lane||(finals?'#126e6b':color);c.fillRect(28,-6,19,12)
  if(conf){c.strokeStyle=team.trim;c.lineWidth=.38;c.strokeRect(28,-6,19,12)}
  if(finals){
   c.fillStyle='#1b3036';c.fillRect(28,-5.6,19,11.2)
   c.fillStyle='#188379';c.beginPath();c.arc(28,0,5.99,-pi/2,pi/2);c.fill()
   line(28,-5.65,47,-5.65,'#dca457',.12);line(28,5.65,47,5.65,'#dca457',.12)
  }
  c.fillStyle='#ffffff14';c.fillRect(28,-5.7,18.8,11.4)
  c.strokeStyle=chalk;c.lineWidth=.16;c.strokeRect(28,-6,19,12)
  arc(28,0,6,pi/2,pi*1.5)
  c.setLineDash([.86,.67]);arc(28,0,6,-pi/2,pi/2,chalk);c.setLineDash([])
  arc(41.75,0,4,pi/2,1.5*pi,chalk)
  for(const side of [1,-1]){
   line(41.75,side*4,43,side*4,chalk)
   for(const x of [31,34,37,39,40])line(x,side*6,x,side*6.87,outline,x===39?.72:.17)
   line(14,25*side,14,24*side,navy,.19)
   line(47,side*13,46.1,side*13,outline)
  }
  line(43,-3,43,3,chalk,.24)
  line(47.04,-25.12,47.04,25.12,chalk,.26);line(47.33,-25.12,47.33,25.12,accent,.25)
  c.restore()
  c.save();c.translate(dir*49.2,0);c.rotate(dir*pi/2)
  type(team.abbr==='DUKE'?'DUKE':team.abbr==='ILL'?'ILLINOIS':purdue?'BOILERMAKERS':dir===-1?team.school.toUpperCase():team.nick.toUpperCase(),0,0,3.05,chalk,'Condensed',38)
  c.restore()
  c.save();c.translate(dir*14,20.8);c.rotate(pi/2)
  type(L.signature|| (finals?'FINAL FOUR':team.abbr),0,0,1.72,navy,'Heavy',12.8);c.restore()
  c.save();c.translate(dir*13.8,-21);c.rotate(pi/2)
  type(L.signature|| (finals?'DETROIT 2027':team.school.toUpperCase()),0,0,1.66,navy,'Heavy',12.8);c.restore()
 }
 for(const side of [1,-1]){
  line(-47.1,side*25.1,47.1,side*25.1,chalk,.2)
  line(-47.1,side*25.38,47.1,side*25.38,accent,.25)
 }
 if(purdue)for(const d of [-1,1]){c.save();c.translate(31*d,0);c.rotate(d*pi/2);type('B1G',0,0,3.2,team.trim,'Heavy');c.restore()}
 arc(0,0,6.02,0,2*pi,navy,.16)
 if(neutral){
  c.save();c.rotate(pi/2)
  arc(0,0,6.5,0,pi*2,accent,.23,navy)
  arc(0,0,5.92,0,pi*2,'#ffffff66',.07)
  c.transform(1,0,-.14,1,0,0)
  type(conf?'CONF':'CBB',-.37,-1.57,4.9,chalk,'Heavy',9.6)
  type(conf?'FINALS':'LIVE',.32,2.12,3.87,accent,'Heavy',9.4)
  c.restore()
 }else if(finals&&centerImg){
  c.save();c.rotate(pi/2);badge(c,14.3);c.restore()
 }else if(centerImg){
  c.save();c.rotate(pi/2)
  const k=L.logo/Math.max(centerImg.width,centerImg.height)
  c.shadowColor='#10152649';c.shadowBlur=14;c.shadowOffsetY=5
  c.drawImage(centerImg,-centerImg.width*k/2,-centerImg.height*k/2,centerImg.width*k,centerImg.height*k)
  c.restore()
 }else type(team.abbr,0,0,5.8,navy,'Anton',11.5)
 type(finals?'M A R C H   M A D N E S S':team.name.toUpperCase(),0,26.83,1.34,chalk,'Condensed')
 c.save();c.rotate(pi);type(finals?'F I N A L   F O U R   •   D E T R O I T   2 0 2 7':conf?'C O N F E R E N C E   C H A M P I O N S H I P':team.nick.toUpperCase(),0,26.85,1.48,chalk,'Condensed');c.restore()
 if(finals&&centerImg){
  for(const d of [-1,1]){
   c.save();c.translate(31*d,13.25*d);c.rotate(d*pi/2)
   badge(c,5.2);c.restore()
  }
 }
 for(let i=0;i<14;i++){
  const x=-44+rand()*88
  const g=c.createRadialGradient(0,0,.04,0,0,1);g.addColorStop(0,'#fffce235');g.addColorStop(1,'#fffce200')
  c.save();c.translate(x,-6+rand()*24);c.scale(rand()*1.1+.28,5+rand()*15);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 return c.canvas
}
export function crowd(team){
 const c=surface(2048,512),r=random(team.id+456)
 c.fillStyle='#10121b';c.fillRect(0,0,2048,512)
 for(let i=0;i<14;i++){
  const y=i*38
  c.fillStyle='#191c22';c.fillRect(0,y,2048,8)
  for(let j=0;j<77;j++){
   const x=(j*27+i%2*13)
   if(j%19<2){c.fillStyle='#3b3a40';c.fillRect(x,y+11,28,13);c.fillStyle='#14151b';c.fillRect(x,y+23,28,14);continue}
   const shade=r(),z=y+r()*9,shirt=shade<.42?team.color:shade<.7?'#171d2b':shade<.88?'#b2b3b8':'#435479'
   c.fillStyle='#252c3a';c.fillRect(x-12,z+18,25,28)
   if(r()>.94)continue
   c.fillStyle=shirt;c.beginPath();c.roundRect(x-11,z+13,22,31,8);c.fill()
   c.fillStyle=['#8f5d4c','#cb9273','#85462a','#ebbe9a','#d59467'][Math.floor(r()*5)]
   c.beginPath();c.ellipse(x,z+8,6,8,0,0,Math.PI*2);c.fill()
   c.fillStyle='#211e24';c.beginPath();c.arc(x,z+6,6.3,Math.PI,2*Math.PI);c.fill()
   if(r()<.13){
    c.strokeStyle=shirt;c.lineWidth=5
    c.beginPath();c.moveTo(x-9,z+20);c.lineTo(x-13,z-3);c.moveTo(x+9,z+20);c.lineTo(x+13,z-3);c.stroke()
   }
   c.fillStyle='rgba(8,12,22,'+(.12+r()*.44)+')';c.fillRect(x-13,z-1,27,46)
  }
 }
 const g=c.createLinearGradient(0,0,0,512)
 g.addColorStop(0,'#060710fb');g.addColorStop(1,'#080a1642');c.fillStyle=g;c.fillRect(0,0,2048,512)
 return c.canvas
}
export function ads(team){
 const c=surface(2048,72)
 c.fillStyle='#141519';c.fillRect(0,0,2048,72)
 c.textBaseline='middle';c.textAlign='center';c.font='42px Heavy'
 for(let i=0;i<7;i++){
  let x=(i+.5)*2048/7
  if(team.kind===2){
   c.fillStyle=i%2?'#192630':'#10635f';c.fillRect(x-147,0,294,72)
   c.fillStyle=i%2?'#efe7da':'#f4ce87';c.font='italic 38px Anton'
   c.fillText(i%2?'MARCH MADNESS':'DETROIT 2027',x,37,254)
  }else if(i%2){
   c.fillStyle=team.color;c.fillRect(x-146,0,292,72)
   c.fillStyle='#fff';c.font='italic 39px Anton';c.fillText(team.school.toUpperCase(),x,37,259)
  }else{
   c.font='42px Heavy';c.fillStyle='#fff';c.fillText('CBB',x-47,36)
   c.fillStyle='#ff6518';c.fillText(i%4?' LIVE':'Quant',x+51,36)
  }
 }
 return c.canvas
}
export function uniform(p,k=1){
 const c=surface(512*k,192*k),{base,ink,trim,alt}=jersey(p)
 c.scale(k,k)
 c.fillStyle=base;c.fillRect(0,0,512,192)
 c.fillStyle=trim;c.fillRect(0,0,512,7);c.fillRect(0,181,512,6)
 c.fillStyle=alt;c.fillRect(0,174,512,4)
 for(const x of [128,384]){
  c.fillStyle=trim;c.fillRect(x-13,0,26,192);c.fillStyle=alt;c.fillRect(x-7,0,14,192)
 }
 for(let i=0;i<512;i+=3){
  const a=.055+.05*Math.sin(i*.19)
  c.fillStyle='rgba(0,0,0,'+a+')';c.fillRect(i,0,1,192)
 }
 for(let i=0;i<192;i+=3){c.fillStyle='#00000011';c.fillRect(0,i,512,1)}
 for(let j=0;j<15;j++){
  const x=j*36
  const fade=c.createLinearGradient(x,0,x+32,0)
  fade.addColorStop(0,'#0000');fade.addColorStop(.45,'#00000029');fade.addColorStop(.76,'#ffffff16');fade.addColorStop(1,'#0000')
  c.fillStyle=fade;c.beginPath();c.moveTo(x,192);c.lineTo(x+10*Math.sin(j),55+j%4*28);c.lineTo(x+32,192);c.fill()
 }
 if(p.ref){
  c.fillStyle='#e6e7e8';for(let x=0;x<512;x+=32)c.fillRect(x,8,16,167)
  return c.canvas
 }
 c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
 for(let i=0;i<3;i++){
  const name=p.card?.n?.split(' ').slice(1).join(' ').toUpperCase()||p.pos
  c.font=(i===1?'24':'18')+'px Anton';c.fillText(i===1?p.team.abbr:name,256*i,43,126)
  c.font='90px Anton';c.lineWidth=4;c.strokeStyle=alt;c.strokeText(p.number,256*i,111,113);c.fillText(p.number,256*i,111,113)
 }
 return c.canvas
}
export function basketball(){
 const c=surface(512,256)
 c.fillStyle='#eb6419';c.fillRect(0,0,512,256)
 c.strokeStyle='#2c1510';c.lineWidth=5;c.beginPath()
 for(let i=0;i<=512;i+=128){c.moveTo(i,0);c.lineTo(i,256)}
 c.moveTo(0,128);c.lineTo(512,128)
 for(let sign of [-1,1]){
  for(let i=0;i<=512;i++){let y=128+sign*(50+31*Math.cos(i*Math.PI/128));i?c.lineTo(i,y):c.moveTo(i,y)}
 }
 c.stroke()
 return c.canvas
}
