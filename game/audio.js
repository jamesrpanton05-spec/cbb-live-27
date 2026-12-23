let context,master,buf,enabled=true
export function unlock(on){
 enabled=on;mix()
 if(!enabled){if(master)master.gain.value=0;return}
 try{
  if(!context){
   context=new (window.AudioContext||window.webkitAudioContext)()
   for(const id of [3022,438])fetch('audio/'+id+'.mp3').then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b)).then(a=>bank[id]=a).catch(()=>{})
   master=context.createGain();master.connect(context.destination)
   buf=context.createBuffer(1,context.sampleRate*2,context.sampleRate)
   const a=buf.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  master.gain.value=.86
  if(context.state!=='running')context.resume().catch(()=>{})
 }catch{}
}
function tone(freq,to,duration,amp,kind='sine',delay=0){
 const t=context.currentTime+delay,g=context.createGain(),o=context.createOscillator()
 o.type=kind;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(to,t+duration)
 g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 o.connect(g).connect(master);o.start(t);o.stop(t+duration+.05)
}
function rush(freq,duration,amp,attack=.01,q=.9){
 const t=context.currentTime,g=context.createGain(),b=context.createBufferSource(),f=context.createBiquadFilter()
 f.type='bandpass';f.frequency.value=freq;f.Q.value=q
 b.buffer=buf;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(amp,t+attack);g.gain.exponentialRampToValueAtTime(.0002,t+duration)
 b.connect(f).connect(g).connect(master);b.start(t);b.stop(t+duration)
}
export function audio(s){
 if(!enabled||!context)return
 switch(s){
  case 'whistle':tone(2480,2390,.27,.085,'sine');tone(2510,2470,.31,.057);break
  case 'menu':tone(103,42,.17,.28);rush(470,.08,.14);break
  case 'tap':rush(670,.06,.1);break
  case 'tip':rush(620,1.9,.24,.25);tone(100,50,.2,.42);break
  case 'bounce':tone(139+Math.random()*20,67,.16,.36);tone(73,46,.21,.23);rush(450,.12,.19);break
  case 'pass':rush(870,.26,.15);break
  case 'squeak':tone(1070+Math.random()*200,2070,.115,.047);tone(1750,1800,.09,.028,'sine',.035);break
  case 'green':rush(1300,.24,.14);break
  case 'dunk':tone(190,48,.45,.54);rush(700,.45,.42);break
  case 'score':rush(4500,.43,.42,.07);rush(750,1.96,.3,.21);rush(1500,1.75,.14,.35,2);break
  case 'rim':tone(189,130,.4,.35,'triangle');tone(377,320,.32,.18);rush(1200,.15,.32);break
  case 'buzzer':tone(139,139,.96,.18,'sawtooth');tone(148,148,.95,.13,'sawtooth');break
  case 'steal':rush(700,.7,.1);break
 }
}

// A stereo crowd bed with moving vocal formants, stomp rhythms and applause.
export function arenaSound(g){
 let steals=0,nodes=[],bus,level,beat=0,peak=0,prev=[0,0],last=-1
 const home=!g.venue.kind,tempo=.41+(g.venue.id%9)*.013
 function start(){
  if(!context||!enabled||bus)return
  bus=context.createGain();bus.gain.value=0;bus.connect(master)
  for(let j=0;j<3;j++){
   const b=context.createBufferSource(),f=context.createBiquadFilter(),p=context.createStereoPanner()
   b.buffer=buf;b.loop=true;b.playbackRate.value=.76+j*.059
   f.type='bandpass';f.frequency.value=[310,440,570,720,980,1230,1540,2020,3200][j];f.Q.value=j<6?4:2
   p.pan.value=Math.sin(j*5)*.85
   b.connect(f).connect(p).connect(bus);b.start(0,j*.19);nodes.push(b)
  }
 }
 function stop(){for(const n of nodes)n.stop();nodes=[];bus?.disconnect();bus=null}
 function tick(dt){
  if(!enabled||!context||!crowds){stop();return}
  start()
  g.stats.forEach((s,i)=>{
   const n=s.score-prev[i];prev[i]=s.score
   if(n>0&&!g.practice){
    peak=home&&i? .13:n===3?1.3:1
    if(peak>.5){cheer(3022,.94,3.9);rush(865,1.94,.52,.23,1.8);rush(2100,1.95,.2,.36);tone(1700,2360,.54,.028,'sine',.26)}
   }
  })
  if(steals!==g.stats[0].stl+g.stats[1].stl){
   steals=g.stats[0].stl+g.stats[1].stl
   if(!home||!g.off)cheer(3022,.65,1.82)
   else rush(345,1.5,.47,.2,2)
  }
  const tight=g.time<25&&Math.abs(prev[0]-prev[1])<6
  const defense=home&&g.off&&!g.wait
  peak=Math.max(0,peak-dt*.34);beat-=dt
  if(beat<=0&&!g.practice){
   beat=tempo*(tight?.84:1);last=(last+1)%8
   if(defense&&last===0)cheer(438,.68,tempo*7.5)
   if(defense||peak>.35){
    if(last%4<2){tone(93,45,.31,.31);rush(last%2?840:550,.45,.32,.08,2)}
    else {rush(2400,.16,.26);tone(105,44,.17,.14)}
   }else if(Math.random()<.43)rush(2300,.17,.09)
  }
  const hush=home&&g.period>1&&g.time<3&&prev[1]>prev[0]&&prev[1]-prev[0]<=3
  const distraction=home&&g.ft&&g.off
  if(playing)bed.volume=hush?.08:distraction?1:home?.78:g.mode===2?.7:.43
  const val=hush?.012:distraction?.72:g.practice?.015:(home?.19:.14)+.032*Math.sin(g.anim*2)+peak*.59+(defense?.16:0)+(tight?.12:0)
  bus.gain.setTargetAtTime(val*(g.attendance??1)*(g.rival?1.32:g.mode===2?1.21:1),context.currentTime,.17)
 }
 return {tick,stop}
}

// Original instrumentals, 142 and 130 BPM. Stadium recordings from Mixkit
// https://mixkit.co/free-sound-effects/stadium/ (2111, 438, 3022).
let playing=false,music=true,crowds=true,testTimer,testing=false
const bed=new Audio(),bank={}
let index=0,level=.64
export const tracks=[['afterhours','After Hours · 142 BPM'],['pressure','Pressure · 130 BPM'],['blacktop','Blacktop · 148 BPM'],['northend','North End · 114 BPM']]
export function trackName(){return tracks[index][1]}
export function selectTrack(i){index=i;mix()}
export function skip(){selectTrack((index+1)%tracks.length)}
export function opening(opts){index=0;soundtrack(false,opts);bed.currentTime=0}
function mix(){
 const src=playing?'2111':tracks[index][0]
 bed.loop=playing
 bed.onended=playing?null:skip
 if(bed.dataset.clip!==src){bed.dataset.clip=src;bed.src='audio/'+src+'.mp3'}
 bed.volume=playing?1:level
 if(!enabled||document.hidden||testing||!(playing?crowds:music)){bed.pause();return}
 if(bed.paused)bed.play().catch(()=>{})
}
export function soundtrack(match,opts){
 level=opts.musicLevel??.64;playing=match;music=opts.music;crowds=opts.crowds
 mix()
}
export function sample(){
 unlock(true);testing=true;mix()
 audio('bounce')
 const clip=new Audio('audio/3022.mp3')
 clip.play().catch(()=>{})
 setTimeout(()=>{clip.pause();testing=false;mix()},3000)
}
function cheer(id,level,duration){
 if(!bank[id]||!enabled||!crowds)return
 const src=context.createBufferSource(),gain=context.createGain(),t=context.currentTime
 src.buffer=bank[id];gain.gain.value=level
 gain.gain.setValueAtTime(level,t+duration*.6);gain.gain.linearRampToValueAtTime(0,t+duration)
 src.connect(gain).connect(master);src.start(t,Math.random()*Math.max(0,src.buffer.duration-duration),duration)
}
export function activeTrack(){return !bed.paused}
document.addEventListener('visibilitychange',mix)
