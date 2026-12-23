import {recorder} from './replay.js'
import {Match,period,clock,rim} from './sim.js'
import {$,word,box} from './ui.js'
import {audio,unlock,arenaSound,opening,soundtrack} from './audio.js'
import {clamp,length} from './data.js'
import {darker,loadArt} from './art.js'
import {emblem,lastName} from './players.js'
import {buildCanvas} from './canvas.js'
import {feed} from './feed.js'
const tarRank=t=>t.year===2027&&feed[t.abbr]?.rank?feed[t.abbr].rank:null
const blocking=['KeyW','KeyA','KeyS','KeyD','ArrowDown','ArrowRight','ArrowUp','ArrowLeft','Space','KeyJ','KeyC','ShiftLeft','ShiftRight','KeyE','KeyQ','KeyR','KeyF','KeyP','Escape','Digit1','Digit2','Digit3','Digit4','Digit5']
const map={Space:'pass',KeyJ:'shoot',KeyQ:'move',KeyR:'hold',KeyF:'foul'}
export async function createGame(a,b,mode,prefs,onPause,onBreak,venue){
 const sim=new Match(a,b,prefs,mode,audio),arena=$('#arena'),scene=$('#scene'),overlay=$('#overlay'),touch=$('#touch')
 let tape=recorder(sim)
 const cnv=$('#hud'),ctx=cnv.getContext('2d')
 let w,h,dpr,render,active=false,id,last,step=0,keys=new Set(),stick={x:0,z:0},stickId=null,buttons={},currentInput={},padPrev=[],padActive=false
 let isTouch=matchMedia('(pointer:coarse)').matches,stopped=false
 sim.venue=venue
 sim.rival=['DUKE UNC','ILL MIZ','ILL PUR','ILL NU','MICH MSU','IND PUR','KU MIZ','LOU UK','ALA AUB','ARIZ UCLA','BAY TEX'].includes([a.abbr,b.abbr].sort().join(' '))
 sim.attendance=sim.rival||mode===2?1:clamp(.9+(a.off+b.off-170)*.003,.79,.99)
 const ambience=arenaSound(sim)
 scene.innerHTML='<div class="courtLoad" style="--building:url('+venue.photo+')">'+(venue.kind===2?'<img class="detroitBadge" src="img/detroit.webp" alt="">':'')+'<p>'+venue.label+'</p><h2>'+venue.name+'</h2><p>'+venue.city+'</p></div>' 
 overlay.innerHTML='';touch.innerHTML=''
 await loadArt(venue)
 let canvas=document.createElement('canvas')
 if(prefs.graphics!==1){
  try{
   const gl=canvas.getContext('webgl2',{antialias:prefs.graphics!==2,alpha:false,powerPreference:'high-performance'})
   if(gl){
    const [{build3D},{loadHuman},bytes]=await Promise.all([import('./three.js'),import('./human.js'),fetch('athlete.glb').then(r=>r.arrayBuffer())])
    const lib=prefs.graphics===2?null:await loadHuman().catch(e=>{console.warn('Version 9 players unavailable, using Version 8',e);return null})
    render=build3D(canvas,gl,sim,bytes,lib)
   }
  }catch(e){console.warn('Using Lite graphics',e)}
 }
 if(!render){canvas=document.createElement('canvas');render=buildCanvas(canvas,sim)}
 scene.replaceChildren(canvas)
 const ac=new AbortController(),listen=(el,evt,cb)=>el.addEventListener(evt,cb,{signal:ac.signal})
 function resize(){
  w=arena.clientWidth;h=arena.clientHeight
  if(!w||!h)return
  dpr=Math.min(devicePixelRatio,2)
  cnv.width=Math.round(w*dpr);cnv.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)
  render.resize(w,h);render.draw(w,h,0);info();markers()
 }
 const team=(t,i)=>'<div class="scoreteam" style="--tc:'+darker(t.color,.22)+'">'+emblem(t)+'<div class="meta"><small>'+(i?'CPU':'YOU')+(mode===1?' ’'+String(t.year).slice(-2):'')+'</small><b>'+(tarRank(t)&&tarRank(t)<=25?'<em class="tar">'+tarRank(t)+'</em>':'')+t.abbr+'</b></div><strong>0</strong></div>'
 const stat=(label,id,cls='')=>'<div class="timebox '+cls+'"><small>'+label+'</small><strong id="'+id+'"></strong></div>'
 const scoreboard=sim.practice?'<div class="scorebar practicebar">'+team(a,0)+stat('Made','fgs')+stat('Streak','streak')+stat('Best','best')+'</div>':'<div class="scorebar">'+team(a,0)+team(b,1)+stat('1ST','clock')+stat('Shot','shot','shot')+'</div>'
 overlay.innerHTML='<div class="courttop">'+word+'<div class="statstrip"><span class="liveNum" id="liveNum"></span><b id="liveName"></b><span><strong id="lpt"></strong>PTS</span><span><strong id="lrb"></strong>REB</span><span><strong id="las"></strong>AST</span><span class="fgStat"><strong id="lfg"></strong>FG</span></div><div class="tools"></div></div><div class="livehelp"></div>'+scoreboard+'<div class="gametip"></div><div class="feedback" hidden><strong></strong><span></span></div>'
 const tag=document.createElement('small')
 tag.className='siteTag';tag.textContent=venue.kind===2?'Detroit 2027':venue.name
 $('.gametag',overlay).append(tag)
 const intro=document.createElement('div')
 intro.className='matchIntro'
 intro.innerHTML='<small>'+venue.name+' &nbsp; / &nbsp; '+venue.city+'</small><div>'+emblem(a)+'<b>'+a.school+'</b><i>VS</i><b>'+b.school+'</b>'+emblem(b)+'</div>'
 if(!sim.practice&&tarRank(a)&&tarRank(b)){
  const line=document.createElement('p');line.className='tarLine'
  line.innerHTML=[a,b].map(t=>'<span><b>No. '+tarRank(t)+'</b> TAR '+feed[t.abbr].tar.toFixed(1)+' · '+feed[t.abbr].w+'–'+feed[t.abbr].l+'</span>').join('<i>CBBQuant</i>')
  intro.append(line)
 }
 if(!sim.practice){
  const list=document.createElement('section');list.className='starting'
  for(let i=0;i<5;i++){
   const row=document.createElement('article')
   for(const text of [sim.sides[0][i].card?.n||a.school,sim.sides[0][i].pos,sim.sides[1][i].card?.n||b.school]){
    const span=document.createElement('span');span.textContent=text;row.append(span)
   }
   list.append(row)
  }
  intro.append(list)
 }
 const reveal=document.createElement('div')
 reveal.className='reveal';reveal.innerHTML=word+'<small>Powered by CBBQuant</small>'
 overlay.append(intro,reveal)
 let openingNow=false;if(sim.practice)soundtrack(true,prefs)
 const bar=[...overlay.querySelectorAll('.scoreteam')],help=$('.livehelp'),tip=$('.gametip'),result=$('.feedback')
 function refresh(){
  $('.tools',overlay).innerHTML=box('sound',prefs.sound?'Mute sound':'Enable sound',prefs.sound?'sound':'muted')+(document.documentElement.requestFullscreen?box('full','Fullscreen',document.fullscreenElement?'exitfull':'full'):'')+box('pause','Pause game')
 }
 refresh()
 touch.innerHTML='<div class="stick"><span></span></div><div class="pad"><button class="padbutton" data-key="hold">Hold</button><button class="padbutton" data-key="pass">Pass</button><button class="padbutton" data-key="move">Cross</button><button class="padbutton" data-key="shoot">Shoot</button></div>'
 const knob=$('.stick span'),base=$('.stick')
 const display=(el,t)=>{if(el.textContent!==String(t))el.textContent=t}
 const strip=['liveNum','liveName','lpt','lrb','las','lfg'].map(id=>$('#'+id))
 let oldMode=''
 function info(){
  const s=sim.stats[0],def=!!sim.off
  const hp=sim.human
  display(strip[0],hp.pos+'  #'+hp.number);display(strip[1],hp.card?hp.card.n:a.school)
  display(strip[2],hp.pts);display(strip[3],hp.reb);display(strip[4],hp.ast);display(strip[5],hp.hits+'/'+hp.shots)
  display($('strong',bar[0]),s.score)
  if(sim.practice){
   display($('#fgs'),s.fg+'/'+s.fga);display($('#streak'),s.run);display($('#best'),s.best)
  }else{
   display($('strong',bar[1]),sim.stats[1].score)
   bar.forEach((b,i)=>b.classList.toggle('hasball',sim.off===i))
   display($('#clock'),clock(sim.time));display($('#clock').previousElementSibling,period(sim.period))
   display($('#shot'),Math.ceil(sim.clock));$('#shot').parentElement.classList.toggle('danger',sim.clock<=5)
  }
  arena.classList.toggle('touch',isTouch)
  const state=[def,padActive,isTouch].join()
  if(oldMode!==state){
   oldMode=state; $('[data-key=hold]').hidden=def||sim.practice
   let acts=def?['Block','Switch','Steal']:['Shoot',sim.practice?'Shooter':'Pass','Cross']
   const keys=padActive?['Left stick','X','A','B','RT']:['WASD','J','Space','Q','Shift','E','C']
   help.innerHTML=['Move',...acts,'Sprint',...(padActive?[]:def?['Switch','Camera']:['Stepback','Camera'])].map((n,i)=>'<span><kbd>'+keys[i]+'</kbd>'+n+'</span>').join('')
   for(let [i,k] of ['shoot','pass','move'].entries())display($('[data-key='+k+']'),acts[i])
  }
  const note=sim.note
  result.hidden=!note
  if(note){
   result.className='feedback '+note.kind
   display($('strong',result),note.msg);display($('span',result),note.sub)
  }
  const cinema=!sim.practice&&sim.wait&&sim.anim<7.8
  if(cinema!==openingNow){openingNow=cinema;if(cinema)opening(prefs);else soundtrack(true,prefs)}
  reveal.hidden=!cinema||sim.anim<3.38||sim.anim>4.55
  intro.hidden=!cinema||sim.anim<4.55
  tip.hidden=cinema||!intro.hidden||!sim.wait&&(!sim.practice||s.fga>0||sim.elapsed>6)
  if(!tip.hidden){
   const button=isTouch?'Shoot':padActive?'X':'J',dir=render.view.vertical?'far':'right'
   const html=(sim.practice||w<850?'':'Attack the <b>'+dir+' hoop</b>. ')+'Hold <b>'+button+'</b> and release in the <b style="color:#81f68a">green</b>.'
   if(tip.innerHTML!==html)tip.innerHTML=html
  }
 }
 function rect(x,y,w,h,r,c){
  ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
 }
 function text(t,x,y,font,color){
  ctx.font=font;ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y)
 }
 function markers(){
  ctx.clearRect(0,0,w,h)
  if(!intro.hidden)return
  const v=render.view,p=sim.human
  const loc=v.project(p.x,0,p.z),top=v.project(p.x,p.h+p.y,p.z)
  const fs=clamp(w*.013,13,20)
  if(!sim.off&&!sim.flight&&!sim.practice&&!isTouch&&!padActive&&!sim.charge){
   for(const q of sim.sides[0])if(p!==q){
    const o=v.project(q.x,q.h+q.y+.86,q.z),k=fs*.68
    rect(o.x-k,o.y-k,2*k,2*k,k*.55,'#14151bcf');text(q.i+1,o.x,o.y+1,fs+'px Barlow','#faf9f2')
   }
  }
  if(sim.off&&sim.phase==='play'){
   const q=sim.owner,o=v.project(q.x,q.h+q.y+1.44,q.z)
   ctx.fillStyle='#ff5321';ctx.beginPath();ctx.moveTo(o.x-8,o.y-5);ctx.lineTo(o.x+8,o.y-5);ctx.lineTo(o.x,o.y+5);ctx.fill()
  }
  let ax=clamp(loc.x,52,w-52),ay=Math.min(h-37,loc.y+loc.scale*1.3)
  const label=p.card?lastName(p.card):p.pos+' #'+p.number
  ctx.font=fs+'px Condensed'
  const fw=Math.max(fs*3.85,ctx.measureText(label).width+fs*1.55)
  ax=clamp(ax,fw/2+3,w-fw/2-3)
  if(ay>h-h*.13-24&&(!v.vertical||w<835||ax>w*.61||ax<w*.39))ay=Math.max(8,top.y-fs*2.4)
  rect(ax-fw/2,ay,fw,fs*1.63,4,'#111219eb')
  text(label,ax,ay+fs*.8,fs+'px Condensed','#ffffff')
  rect(ax-fw/2,ay+fs*1.5,fw,3,2,'#414249')
  rect(ax-fw/2,ay+fs*1.5,fw*p.gas,3,2,p.gas>.25?'#ff6b24':'#ff333b')
  const q=sim.charge&&!sim.off?sim.charge:sim.showMeter
  if(!q||q.dunk)return
  const player=q.p||p,m=v.project(player.x,player.h*.65+player.y,player.z)
  const mh=clamp(h*.19,82,206),mw=clamp(mh*.069,7,14),offset=Math.max(30,m.scale*2.14)
  const radius=mh*.82,arc=.65
  const x=clamp(m.x+(m.x+offset+mw*3>w?-offset-radius*.21:offset),mw,w-2*mw-radius*.21)-radius*Math.cos(arc)
  const y=clamp(m.y-mh*.08,mh*.56+12,h-mh*.56-20)
  const angle=t=>arc-2*arc*clamp(t/1.12),now=clamp(q===sim.charge&&q.started!=null?(performance.now()-q.started)/1000:q.t,0,1.12)
  const good=Math.abs(now-q.ideal)<=q.margin
  function segment(from,to,color,width){
   ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath()
   ctx.arc(x,y,radius,angle(to),angle(from));ctx.stroke()
  }
  ctx.save();ctx.lineCap='round'
  segment(0,1.12,'#ffffffbf',mw+7);segment(0,1.12,'#10131bee',mw+5)
  ctx.lineCap='butt'
  segment(0,now,good?'#a8ffd2':'#ff9d31',mw)
  segment(q.ideal-q.margin,q.ideal+q.margin,'#30ff7f',mw+1)
  const a=angle(now)
  ctx.strokeStyle='#ffffff';ctx.lineWidth=4;ctx.beginPath()
  ctx.moveTo(x+(radius-mw)*Math.cos(a),y+(radius-mw)*Math.sin(a))
  ctx.lineTo(x+(radius+mw)*Math.cos(a),y+(radius+mw)*Math.sin(a))
  ctx.stroke();ctx.restore()
 }
 function action(k,now=performance.now()){
  const prior=sim.charge
  sim.press(k,input())
  if(k==='shoot'&&!sim.off&&sim.charge&&!prior)sim.charge.started=now
 }
 function releaseShot(now=performance.now()){
  const q=sim.charge
  if(!sim.off&&q?.started!=null)q.t=clamp((now-q.started)/1000,0,1.12)
  sim.lift()
 }
 function input(){
  let x=stick.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
  let z=stick.z+Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))
  let sprint=keys.has('ShiftLeft')||keys.has('ShiftRight')||length(stick.x,stick.z)>.91
  if(padActive){
   const gp=navigator.getGamepads?.()?.[0]
   if(gp){if(Math.abs(gp.axes[0])>.14)x+=gp.axes[0];if(Math.abs(gp.axes[1])>.14)z+=gp.axes[1];sprint=sprint||!!gp.buttons[7]?.pressed}
  }
  const mag=Math.max(1,length(x,z));x/=mag;z/=mag
  return render.view.vertical?{x:-z*render.view.reverse,z:x*render.view.reverse,sprint}:{x,z,sprint}
 }
 function pad(){
  const gp=navigator.getGamepads?.()?.[0]
  if(!gp){padActive=false;padPrev=[];return}
  const keys=gp.buttons.map(b=>b.pressed)
  if(keys.some(Boolean)||Math.abs(gp.axes[0])>.18||Math.abs(gp.axes[1])>.18){isTouch=false;padActive=true}
  if(keys[9]&&!padPrev[9])onPause()
  const map=['pass','move','shoot','foul']
  if(active){
   for(let i=0;i<4;i++)if(keys[i]&&!padPrev[i])action(map[i])
   if(keys[5]&&!padPrev[5])action('hold')
   if(!keys[2]&&padPrev[2])releaseShot()
  }
  padPrev=keys
 }
 function update(now){
  if(!active)return
  const dt=clamp((now-last)/1000,0,.245);last=now
  pad();if(!active)return
  currentInput=input()
  step+=dt
  while(step>=1/100){sim.step(.01,currentInput);tape.capture();step-=.01}
  ambience.tick(dt);render.draw(w,h,dt);markers();info()
  if(sim.end){halt();onBreak(sim);return}
  if(sim.highlight&&sim.post==='basket'&&sim.phase==='dead'&&sim.after<.43&&prefs.highlights&&!sim.practice&&tape.ready()){
   sim.highlight=false;replay(true);return
  }
  id=requestAnimationFrame(update)
 }
 function halt(){
  ambience.stop();active=false;cancelAnimationFrame(id)
  sim.bufferShoot=false;keys.clear();stick.x=stick.z=0;stickId=null;knob.style.transform='';buttons={}
  if(sim.charge&&!sim.off&&!sim.end){sim.charge=null;sim.owner.jump=0;sim.owner.pose=''}
 }
 function run(){
  if(active||stopped)return
  active=true;last=performance.now();step=0;id=requestAnimationFrame(update)
 }
 listen(window,'keydown',e=>{
  if(!active||e.altKey||e.ctrlKey||e.metaKey||!blocking.includes(e.code))return
  e.preventDefault()
  if(e.repeat||keys.has(e.code))return
  keys.add(e.code);isTouch=false;padActive=false
  if(e.code==='Escape'||e.code==='KeyP'){onPause();return}
  if(e.code==='KeyC'){prefs.cam=prefs.cam===0?3:0;sim.notice(prefs.cam?'Baseline':'Broadcast','Camera','plain',.75);return}
  if(e.code==='KeyE'){if(sim.off)action('pass');else sim.press('move',{x:-1,z:0});return}
  if(map[e.code])action(map[e.code],e.timeStamp)
  else if(e.code.startsWith('Digit'))sim.press(Number(e.code[5])-1,input())
 })
 listen(window,'keyup',e=>{
  keys.delete(e.code)
  if(active&&e.code==='KeyJ'){e.preventDefault();releaseShot(e.timeStamp)}
 })
 listen(arena,'pointerdown',e=>{if(e.pointerType==='touch')isTouch=true})
 function push(e){
  const r=base.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2
  const limit=r.width*.34,l=Math.max(limit,length(x,z))
  stick.x=x/l;stick.z=z/l;knob.style.transform='translate('+stick.x*limit+'px,'+stick.z*limit+'px)'
 }
 listen(base,'pointerdown',e=>{
  if(stickId!==null)return
  stickId=e.pointerId;base.setPointerCapture(stickId);push(e)
 })
 listen(base,'pointermove',e=>{if(e.pointerId===stickId)push(e)})
 listen(base,'lostpointercapture',e=>{if(e.pointerId===stickId){stickId=null;stick.x=stick.z=0;knob.style.transform=''}})
 for(const el of touch.querySelectorAll('.padbutton')){
  listen(el,'pointerdown',e=>{
   if(!active)return
   el.setPointerCapture(e.pointerId);buttons[e.pointerId]=el.dataset.key;action(el.dataset.key,e.timeStamp)
  })
  listen(el,'lostpointercapture',e=>{
   if(buttons[e.pointerId]==='shoot'&&active)releaseShot()
   delete buttons[e.pointerId]
  })
 }
 listen(window,'resize',resize)
 listen(window,'blur',()=>{if(active&&!sim.wait)onPause()})
 listen(document,'visibilitychange',()=>{if(document.hidden&&active&&!sim.wait)onPause()})
 listen(arena,'contextmenu',e=>e.preventDefault())
 resize()
 let stopReplay
 function replay(auto=false){
  if(stopReplay||!tape.ready())return
  halt()
  const badge=document.createElement('button')
  badge.className='replayButton';badge.innerHTML='<b>◀◀ &nbsp; REPLAY</b> &nbsp; 0.54× &nbsp; / &nbsp; Exit ✕'
  arena.append(badge)
  arena.classList.add('replaying')
  const skip=e=>{if(e.code==='Escape'||e.code==='Space'||e.code==='KeyP'){e.preventDefault();e.stopImmediatePropagation();stopReplay?.()}}
  window.addEventListener('keydown',skip,true)
  stopReplay=tape.play(render,w,h,()=>{
   stopReplay=null;badge.remove();arena.classList.remove('replaying')
   window.removeEventListener('keydown',skip,true)
   if(!stopped){markers();info();if(auto)run();else onPause()}
  })
  badge.onclick=stopReplay
 }
 return {sim,opening:()=>openingNow,run,halt,refresh,replay,clearTape(){tape=recorder(sim)},canReplay:()=>tape.ready(),destroy(){stopped=true;stopReplay?.();halt();ac.abort();render.destroy();scene.replaceChildren();overlay.replaceChildren();touch.replaceChildren();ctx.clearRect(0,0,w,h)}}
}
