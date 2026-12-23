import {venue,venueNames} from './venues.js'
import { $,icon,box,brand,word,logo,get,set } from './ui.js'
import {teams,current,classic,find,modeNames,defaultSettings,clamp} from './data.js'
const prefs={zone:false,highlights:true,music:true,crowds:true,...defaultSettings,...get('prefs',{})},rec=get('record',[0,0,0])
const pages=$('#pages'),dialog=$('#dialog'),arena=$('#arena')
// Play Now and Era vs Era open on a random matchup. A favorite school (saved on this device) is
// always the home team instead. Teams picked by hand stay until the page is reloaded.
const pair=[[0,1],[0,1],[0,1],[0,1]],picked=[false,false]
const draw=a=>a[Math.floor(Math.random()*a.length)]
let favorite=get('favorite',null);if(!current.some(t=>t.abbr===favorite))favorite=null
function roll(m){
 const pool=m?classic:current,mine=pool.filter(t=>t.abbr===favorite)
 const home=favorite?draw(mine.length?mine:current.filter(t=>t.abbr===favorite)):draw(pool)
 pair[m]=[home.id,draw(pool.filter(t=>t.abbr!==home.abbr)).id]
}
roll(0);roll(1)
const favButton=(t,cls='')=>{const on=t.abbr===favorite;return '<button data-action="favorite" data-school="'+t.abbr+'" class="fav '+cls+(on?' isFav':'')+'" aria-pressed="'+on+'" aria-label="'+(on?'Remove '+t.school+' as favorite':'Make '+t.school+' your favorite')+'">'+icon('star')+'</button>'}
function setFavorite(abbr){
 favorite=favorite===abbr?null:abbr;set('favorite',favorite)
 toast(favorite?current.find(t=>t.abbr===abbr).school+' is now your default home team':'Favorite removed. Matchups are random again')
 if(screen==='roster'){scrolled=$('.rosterScroll').scrollTop;drawRoster()}else if(screen==='setup')setup()
 $('[data-action=favorite][data-school="'+abbr+'"]')?.focus({preventScroll:true})
}
let mode=0,screen='lobby',choice=0,side=0,game=null,bracket=get('bracket',null),panel='',backPanel=null
const team=i=>teams[pair[mode][i]]
const tools=()=>'<div class="tools">'+(screen==='lobby'?'<button class="boxbtn words rosterAccess" data-action="rosters" aria-label="Rosters">'+icon('list')+'<span class="noSmall">Rosters</span></button>':'')+box('controls','Controls','controls',true)+box('sound',prefs.sound?'Mute sound':'Enable sound',prefs.sound?'sound':'muted')+box('settings','Settings')+(document.documentElement.requestFullscreen?box('full','Fullscreen',document.fullscreenElement?'exitfull':'full'):'')+'</div>'
const header=(lobby=false)=>'<header>'+(lobby?brand:'<div class="row"><button data-action="back" class="row back">'+icon('back')+' Back</button><span style="background:#ffffff3a;height:1.5rem;width:1px;margin:0 .65em"></span>'+word+'</div>')+tools()+'</header>'
const act=(action,text,ic='',cls='mainbtn')=>'<button class="'+cls+'" data-action="'+action+'">'+(ic?icon(ic):'')+text+'</button>'
const key=t=>'<kbd>'+t+'</kbd>'
function home(){
 screen='lobby';choice=mode;pages.hidden=false;arena.hidden=true
 pages.innerHTML='<div class="page lobby"><div class="keyart"></div>'+header(true)+'<div class="titlewrap">'+logo+'</div><button class="soundtrack" data-action="musicPlay">▶ &nbsp; Play music</button><nav class="deck" aria-label="Game modes">'+modeNames.map((name,i)=>'<button data-action="mode" data-index="'+i+'" class="heroMode '+(choice===i?'isOn':'')+'" ><span class="art '+['today','eras','cup','gym'][i]+'"></span><span class="caption">'+icon(['play','history','trophy','ball'][i])+'<span>'+name+'</span></span></button>').join('')+'</nav><div class="lobbyfoot between"><div class="hint"><span>'+key(icon('left'))+key(icon('right'))+'Navigate</span><span>'+key('Enter')+' Select</span><span class="secondary">'+key('C')+' Controls</span></div><span class="touchhint">Select a mode</span><button data-action="record" class="record">'+icon('record')+'<span>My Record</span><b>'+rec[0]+' W <em>–</em> '+rec[1]+' L</b></button></div></div>'
 document.querySelectorAll('.heroMode').forEach((b,i)=>{b.onpointerenter=e=>{if(e.pointerType==='mouse')choose(i)};b.onfocus=()=>choose(i)})
}
function choose(i){choice=(i+4)%4;document.querySelectorAll('.heroMode').forEach((b,j)=>b.classList.toggle('isOn',j===choice))}
home()
ready.then(()=>{if(screen==='setup'&&!dialog.open)setup()})
import {audio,unlock,soundtrack,sample,activeTrack,trackName,skip,tracks,selectTrack} from './audio.js'
function enableMix(e){
 if(e?.target?.closest?.('.soundtrack'))return
 soundtrack(screen==='play'&&!game?.opening?.(),prefs);unlock(prefs.sound)
}
for(const event of ['pointerdown','keydown','touchend'])document.addEventListener(event,enableMix,{capture:true,passive:true})
setInterval(()=>{
 const b=document.querySelector('.soundtrack')
 if(b)b.textContent=activeTrack()?'♫   '+trackName():'▶   Play music'
},500)
let pickMode=0,pickIndex=0,busy=false,helpType='keyboard',toastID=0
function toast(msg){const el=$('#toast');el.hidden=false;el.textContent=msg;clearTimeout(toastID);toastID=setTimeout(()=>el.hidden=true,2300)}
function drop(){
 if(dialog.open)dialog.close()
 panel='';backPanel=null
}
function popup(id,title,content,wide=false,back=null,lock=false){
 panel=id;backPanel=back;dialog.className=wide?'wide':''
 dialog.innerHTML='<div class="between dHead"><h2>'+title+'</h2>'+(lock?'':box('close','Close'))+'</div><div class="dBody">'+content+'</div>'
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function dismiss(){const prev=backPanel;if(prev){prev();return}drop()}
dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()}})
const makeSelect=(id,label,img,list,val)=>'<label class="option">'+icon(img)+'<select aria-label="'+label+'" data-option="'+id+'">'+list.map(([v,l])=>'<option value="'+v+'" '+(v===val?'selected':'')+'>'+l+'</option>').join('')+'</select>'+icon('down','down')+'</label>'
const opts={
 level:()=>makeSelect('level','Difficulty','record',[[0,'Freshman'],[1,'Varsity'],[2,'All-Conference'],[3,'All-American'],[4,'National Champion']],prefs.level),
 minutes:()=>makeSelect('minutes','Half length','clock',[1,2,3,5,10,20].map(t=>[t,t+' min halves']),prefs.minutes),
 cam:()=>makeSelect('cam','Camera','camera',[[2,'Courtside'],[0,'Broadcast'],[1,'Wide'],[3,'Baseline'],[4,'Sideline']],prefs.cam),
 graphics:()=>makeSelect('graphics','Graphics','full',[[0,'Auto (3D)'],[2,'Low'],[3,'Medium'],[4,'High'],[5,'Ultra'],[1,'Lite · 2D']],prefs.graphics)
}
function toggle(key,label){return '<button role="switch" aria-checked="'+prefs[key]+'" aria-label="'+label+'" class="toggle '+(prefs[key]?'on':'')+'" data-action="'+key+'"><span></span></button>'}
function settings(){
 const row=(t,opt)=>'<div class="setting"><span>'+t+'</span>'+opt+'</div>'
 popup('settings','Settings','<div class="gameopts">'+row('Master sound',toggle('sound','Master sound'))+row('Menu music',toggle('music','Menu music'))+row('Music volume','<input id="musicLevel" aria-label="Music volume" type="range" min="0" max="1" step=".01" value="'+(prefs.musicLevel??.64)+'">')+(!game?row('Original score', '<select id="trackPick" aria-label="Select track">'+tracks.map(([id,n],i)=>'<option value="'+i+'" '+(n===trackName()?'selected':'')+'>'+n+'</option>').join('')+'</select>')+row('CBB LIVE 27 · Studio instrumentals',act('skip','Next track','play','chip')):'')+row('Stadium crowd',toggle('crowds','Stadium crowd'))+act('soundcheck','Test stadium sound','sound','chip')+(!game?row('Difficulty',opts.level())+row('Half length',opts.minutes())+row('Graphics',opts.graphics())+row('Court',makeSelect(screen==='bracket'?'cupVenue':'venue','Court','arena',venueNames.map((v,i)=>[i,v]),screen==='bracket'?prefs.cupVenue:prefs.venue)):'')+row('Camera',opts.cam())+row('2–3 zone',toggle('zone','2–3 zone'))+row('Auto replays',toggle('highlights','Auto replays'))+row('Auto guard',toggle('assist','Auto guard'))+'</div><p class="muted">Auto guard keeps your defender on the ball when you release the movement controls.</p><p><a class="sourceLink" target="_blank" rel="noopener" href="showcase.html">Version 8 test report</a></p>'+act('close','Done'),false,game?pauseMenu:null)
}
function help(type=matchMedia('(pointer:coarse)').matches?'touch':'keyboard'){
 helpType=type
 const kb=type==='keyboard',pad=type==='controller'
 const data=kb?['WASD / Arrows','Shift','J','Space','Q','1 – 5','Esc']:pad?['Left stick','RT / R2','X / □','A / ×','B / ○','—','Menu']:['Left stick','Outer edge','Shoot','Pass','Cross','—','Pause']
 const val=i=>kb?key(data[i]):data[i]
 const row=(a,b)=>'<div class="between">'+a+'<span>'+b+'</span></div>'
 const tab=(k,label)=>'<button data-action="help-'+k+'" class="'+(type===k?'chosen':'')+'">'+label+'</button>'
 const content='<div class="tabs">'+tab('keyboard','Keyboard')+tab('controller','Controller')+tab('touch','Touch')+'</div><div class="helpgrid"><div><h3>Offense</h3>'+
 row('Move',val(0))+row('Sprint',val(1))+row('Shoot · hold & release',val(2))+row('Aim & pass',val(3))+row('Crossover',val(4))+row('End dribble',kb?key('R'):pad?'RB / R1':'Hold')+(kb?row('Pass by position',val(5))+row('Stepback',key('E'))+row('Camera',key('C')):'')+'</div><div><h3>Defense</h3>'+
 row('Move',val(0))+row('Sprint',val(1))+row('Block / Rebound',!pad&&!kb?'Block':val(2))+row('Switch defender',!pad&&!kb?'Switch':val(3))+row('Steal',!pad&&!kb?'Steal':val(4))+((kb||pad)?row('Foul · final minute',kb?'F':'Y / △'):'')+row('Pause',val(6))+'</div></div>'+
 '<p class="tip">Release in the green zone for the best shot. Sprint and tap shoot close to the rim for a dunk. Tap E to step back, or move away from the hoop and cross. Sprint and cross to spin. Bigs can cross near the hoop to post up. In Shootaround, pass to change shooters.</p><p class="muted">You’re in white with an orange ring. In Courtside, both teams shoot at the top basket as the camera follows each possession. In Broadcast, attack right and defend left. C switches to Baseline. Games use two halves, a 30-second shot clock and overtime for ties.</p>'
 popup('help','Controls',content,true,game?pauseMenu:null)
}
function record(){
 const total=rec[0]+rec[1],items=[['Wins',rec[0]],['Losses',rec[1]],['Win percentage',total?Math.round(100*rec[0]/total)+'%':'—'],['Tournament titles',rec[2]]]
 popup('record','My Record',items.map(([k,v])=>'<div class="between"><span>'+k+'</span><strong>'+v+'</strong></div>').join('')+'<p class="muted">Finished games are counted on this device. Shootaround stays out of your record.</p>'+act('close','Done'))
}
function tile(i){
 const t=team(i)
 return '<div class="teamtile" style="--tc:'+t.color+';--home:url('+venue(t).photo+')" data-abbr="'+t.abbr+'"><button class="tileMain" data-action="team'+i+'" aria-label="Choose '+(i?'opponent':'your team')+', '+t.school+' '+t.season+'"><span class="between"><span class="role">'+(i?'CPU':'You')+' &nbsp; / &nbsp; '+(site().kind?(i?'Color':'White'):(i?'Away':'Home'))+'</span><span class="season">'+t.season+'</span></span>'+emblem(t,'biglogo')+'<span class="sName '+(t.school.length>10?'long':'')+'"><strong>'+t.school+'</strong><small>'+t.nick+'</small></span><span class="statrow">'+['ovr','off','def','three','reb'].map((k,j)=>'<span><b>'+t[k]+'</b>'+['OVR','OFF','DEF','3PT','REB'][j]+'</span>').join('')+'</span></button><div class="optionsRow"><button data-action="team'+i+'" class="change" tabindex="-1">'+icon('list')+' Change team</button>'+lineupBar(t,i)+favButton(t)+'</div></div>'
}
const venueKey=()=>mode===2?'cupVenue':'venue'
const site=()=>venue(team(0),prefs[venueKey()])
const courtButtons=()=>'<div class="venueTabs" role="group" aria-label="Court">'+venueNames.map((n,i)=>'<button data-action="setCourt" data-index="'+i+'" aria-pressed="'+(i===site().kind)+'">'+icon(['home','arena','trophy','arena'][i])+n+'</button>').join('')+'</div>'
function venueStrip(){
 const v=site()
 return '<div class="venueStrip"><button class="courtInfo" data-action="venue" aria-label="View arena, '+v.name+'"><img alt="" src="'+v.thumb+'"><span><strong>'+v.name+'</strong><small>'+v.city+(v.kind===2?' &nbsp; · &nbsp; Final Four 2027':'')+'</small></span>'+icon('back')+'</button>'+courtButtons()+'</div>'
}
function venueGuide(){
 const v=site()
 const note=v.kind===3?'CBB Live conference championship concept in Las Vegas.':v.kind===2?'Detroit 2027 edition with a custom Final Four floor.':v.kind===1?'CBB Live hosts both teams on a neutral floor.':team(0).school+' home floor · approximate recreation.'
 popup('venue',v.label,'<div class="venueScene" style="--building:url('+v.photo+')"><div><strong>'+v.name+'</strong><span>'+v.city+'</span></div>'+(v.kind===2?'<img src="img/detroit.webp" class="detroitBadge" alt="2027 Detroit Final Four">':'')+'</div><div class="venueSource"><span>'+note+'</span><a class="sourceLink" target="_blank" rel="noopener" href="'+esc(v.credit)+'">Photo source</a></div><div class="venueDialog">'+courtButtons()+'</div>'+act('close','Done'),true)
}
function setCourt(i){
 prefs[venueKey()]=i;set('prefs',prefs)
 if(screen==='bracket')showBracket()
 else if(screen==='setup')setup()
 if(panel==='venue')venueGuide()
}
const content=html=>{pages.innerHTML='<div class="page inner pregame" style="--building:url('+site().photo+')">'+header()+'<section class="content">'+html+'</section></div>'}
function setup(){
 screen='setup'
 const era=mode===1
 content('<div class="headGroup between"><div><h1 class="title">'+modeNames[mode]+'</h1><p class="subtitle">'+(era?'Choose any two seasons. Classic teams use modern courts and rules.':'Pick your teams, starting lineups and court.')+'</p></div><div class="row">'+(era?'':act('forecast','Simulate','','chip quantBtn'))+act('random','Randomize','swap','chip')+'</div></div><div class="match">'+tile(0)+'<div class="vs">VS</div>'+tile(1)+'</div>'+venueStrip()+'<div class="between startrow"><div class="row inlineOpts">'+opts.minutes()+opts.level()+opts.cam()+'</div>'+act('go','Tip Off','play','mainbtn bigbtn')+'</div>')
}
function pick(i,tourney=false){
 side=i;pickMode=tourney?2:mode;pickIndex=screen==='roster'?rosterTeam:pair[pickMode][side]
 if(screen==='roster')pickMode=4;const era=pickMode===1||pickMode===4,filter=era?makeSelect('era','Era','history',[[0,'All seasons'],[1960,'1960s'],[1970,'1970s'],[1980,'1980s'],[1990,'1990s'],[2000,'2000s'],[2010,'2010s'],[2020,'2020s'],[2027,'Current']],0):''
 popup('teams',tourney?'Choose your tournament team':i?'Choose opponent':'Choose your team','<div class="searchbar"><input id="search" type="search" autocomplete="off" placeholder="'+(era?'Search school or year':'Search schools')+'" aria-label="Search schools">'+filter+'</div><div class="teamList"></div><p class="ads">'+(era?'Seasons are listed by their final year. ':'')+'OVR is a custom game rating.</p>',true)
 $('#search').oninput=listTeams;listTeams()
 if(!matchMedia('(pointer:coarse)').matches)$('#search').focus()
}
function listTeams(){
 const text=$('#search').value.toLowerCase().trim().split(/\s+/),period=Number($('[data-option="era"]')?.value||0)
 const all=pickMode===4?[...current,...classic]:pickMode===1?[...classic,...current]:current
 const list=all.filter(t=>(period===0||period===2027&&t.year===2027||period!==2027&&Math.floor(t.year/10)*10===period)&&text.every(term=>[t.school,t.abbr,t.year,t.season,t.nick,t.year-1].join(' ').toLowerCase().includes(term)))
 $('.teamList').innerHTML=list.map(t=>'<button class="picker '+(t.id===pickIndex?'selected':'')+'" data-action="select" data-index="'+t.id+'" style="--tc:'+t.color+'">'+emblem(t)+'<span class="teamline">'+t.school+(t.abbr===favorite?' <em class="favMark">★</em>':'')+'<small>'+((pickMode===1||pickMode===4)?t.season+' · ':'')+t.style+'</small></span><b>'+t.ovr+'</b></button>').join('')||'<p class="muted">No matches. Try a school name.</p>'
}
function selectTeam(id){
 drop()
 if(pickMode===4){rosterTeam=id;scrolled=0;drawRoster();return}
 if(pickMode===2){newBracket(id);return}
 if(pair[mode][1-side]===id)pair[mode][1-side]=pair[mode][side]
 pair[mode][side]=id;picked[mode]=true;setup()
}
function newBracket(id){
 let ids=current.map(t=>t.id).filter(n=>n!==id),field=[id]
 while(field.length<8)field.push(...ids.splice(Math.floor(Math.random()*ids.length),1))
 bracket={id,field,round:0,lineups:[field],scores:[],result:''};set('bracket',bracket);showBracket()
}
const roundNames=['Quarterfinals','Semifinals','Championship']
function showBracket(){
 if(!bracket){newBracket(favorite?current.find(t=>t.abbr===favorite).id:0);return}
 screen='bracket'
 const b=bracket,done=!!b.result
 pair[2]=[b.id,b.lineups[Math.min(2,b.round)][1]]
 const html=roundNames.map((name,r)=>{
  const entries=b.lineups[r],count=4>>r
  let part='<div class="round"><h3 class="sectionhead">'+name+'</h3>'
  for(let j=0;j<count;j++){
   const next=!done&&r===b.round&&j===0
   part+='<div class="duel '+(next?'next':'')+'">'
   for(let i=0;i<2;i++){
    const idx=2*j+i,t=teams[entries?.[idx]],score=b.scores[r]?.[idx],lost=score!==undefined&&score<b.scores[r][2*j+1-i]
    part+='<div class="entry '+(t?.id===b.id?'you':'')+(lost?' out':'')+'">'+(t?emblem(t,'bLogo')+'<span>'+t.school+'</span>':'<span class="muted">TBD</span>')+'<b>'+(score??(t?.id===b.id?'YOU':''))+'</b></div>'
   }
   part+='</div>'
  }
  return part+'</div>'
 }).join('')
 content('<div class="headGroup between"><div><h1 class="title">'+(done?b.result==='win'?'Champions!':'Eliminated':'Tournament')+'</h1><p class="subtitle">Eight teams. Three wins for the title. Your progress saves between games.</p></div>'+act('redraw',b.round===0&&!done?'Choose team':'New bracket','trophy','chip')+'</div><div class="bracket">'+html+'</div>'+(!done?venueStrip():'')+'<div class="between startrow"><div class="row inlineOpts">'+(!done?opts.minutes()+opts.level():'<strong>'+teams[b.id].school+' &nbsp; · &nbsp; '+(b.result==='win'?'3–0':b.round+'–1')+'</strong>')+'</div><div class="seasonRow">'+(!done?act('lineup0','Roster','list','chip'):'')+(!b.round&&!done?act('shuffle','Reseed','swap','linebtn'):'')+(done?act('back','Main Menu','home'):act('go','Play '+['Quarterfinal','Semifinal','Final'][b.round],'play','mainbtn bigbtn'))+'</div></div>')
}
function advance(s){
 const b=bracket,r=b.round,a=b.lineups[r],w=[],scores=[]
 for(let j=0;j<a.length;j+=2){
  const teamA=teams[a[j]],teamB=teams[a[j+1]]
  const roll=(p,q)=>Math.round(66+(p.off-q.def)*.74+Math.random()*21)
  const x=j?roll(teamA,teamB):s[0].score
  let y=j?roll(teamB,teamA):s[1].score
  if(x===y)y++
  scores.push(x,y);w.push(x>y?a[j]:a[j+1])
 }
 b.scores.push(scores);b.lineups.push(w)
 if(w[0]!==b.id)b.result='loss'
 else if(r===2){b.result='win';rec[2]++}
 else b.round++
 set('bracket',b)
}
function changeScreen(i){
 mode=i;drop()
 if(mode===3){if(!picked[0])roll(0)}else if(mode<2&&!picked[mode])roll(mode)
 if(mode<2)setup()
 else if(mode===2)showBracket()
 else{pair[3]=[pair[0][0],pair[0][1]];start()}
}
function playersBox(g){
 const caption=['Player','PTS','FG','REB','AST','STL','BLK','PF']
 const parts=g.sides.map((s,i)=>{
  s=s.concat([...g.bench[i].values()]);const team=g.teams[i]
  const heading='<div class="boxSchool">'+emblem(team)+'<span>'+team.school+' &nbsp; '+team.season+'</span><b>'+g.stats[i].score+'</b></div>'
  return heading+'<div class="boxscroll"><table class="playerLines"><thead><tr>'+caption.map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'+s.map(p=>{
   const name=p.card?esc(p.card.n):p.pos
   const first='<div class="row">'+(p.card?'<span class="miniPhoto" style="--tc:'+team.color+'">'+portrait(p.card)+'</span>':'')+name+'</div>'
   return '<tr>'+[first,p.pts,p.hits+'/'+p.shots,p.reb,p.ast,p.stl,p.blk,p.pf].map(x=>'<td>'+x+'</td>').join('')+'</tr>'
  }).join('')+'</tbody></table></div>'
 }).join('')
 popup('playerBox','Box score',parts+act('close',g.end?'Back to results':'Back to pause','','linebtn'),true,()=>g.end?interval(g):pauseMenu())
}
function statsMarkup(g){
 const arenaNote='<div class="pauseVenue">'+icon('arena')+site().name+' &nbsp; · &nbsp; '+site().label+'</div>'
 const [a,b]=g.stats
 const row=(k,l,r)=>'<div class="between"><b>'+l+'</b><span>'+k+'</span><b>'+r+'</b></div>'
 const q=p=>g.teams[p].abbr+(mode===1?' ’'+String(g.teams[p].year).slice(-2):'')
 if(g.practice)return arenaNote+'<div class="boxscore">'+row('Shots made',a.fg,a.fga+' att.')+row('Field goals',a.fga?Math.round(a.fg*100/a.fga)+'%':'—',a.score+' pts')+row('Best streak',a.best,'')+'</div>'
 return arenaNote+'<div class="scoreLine between"><span>'+q(0)+' &nbsp; '+a.score+'</span><span class="accent">'+q(1)+' &nbsp; '+b.score+'</span></div><div class="boxscore">'+row('Field goals',a.fg+'/'+a.fga,b.fg+'/'+b.fga)+row('3-pointers',a.three+'/'+a.tpa,b.three+'/'+b.tpa)+row('Free throws',a.ft+'/'+a.fta,b.ft+'/'+b.fta)+[['to','Turnovers'],['fouls','Fouls'],['reb','Rebounds'],['ast','Assists'],['stl','Steals'],['blk','Blocks']].map(([k,label])=>row(label,a[k],b[k])).join('')+'</div>'+act('playerBox','Player box score','list','chip')
}
function pauseMenu(){
 if(!game)return
 if(game.sim.end){interval(game.sim);return}
 game.halt()
 popup('paused',game.sim.practice?'Shootaround':'Game paused',statsMarkup(game.sim)+(game.canReplay()?act('replay','Last shot','repeat','linebtn'):'')+act('resume','Resume','play')+'<div class="row" style="justify-content:center;flex-wrap:wrap">'+(!game.sim.practice&&!game.sim.flight&&!game.sim.charge&&!game.sim.ft&&!game.sim.throwIn?((game.sim.wait||game.sim.freeze>0||game.sim.phase==='dead')?act('subs','Substitutions','list','chip'):'')+(!(game.sim.freeze>0)&&!game.sim.off&&game.sim.timeouts[0]&&game.sim.phase==='play'?act('timeout','Timeout · '+game.sim.timeouts[0],'clock','chip'):''):'')+act('controls','Controls','controls','chip')+act('settings','Settings','settings','chip')+act('quit',game.sim.practice?'Finish':'Quit game','home','chip')+'</div>',false,resume)
}
function interval(g){
 const final=g.end==='final',won=g.stats[0].score>g.stats[1].score
 let title=g.end==='half'?'Halftime':!final?'Overtime':won?'Victory':'Defeat'
 if(final&&!g.counted){
  g.counted=true;rec[won?0:1]++;if(mode===2)advance(g.stats)
  set('record',rec)
 }
 if(final&&mode===2&&bracket.result==='win')title='Tournament champions!'
 popup('interval',title,(final?honors(g):'')+statsMarkup(g)+(final?(mode===2?act('leave','View bracket','trophy'):act('retry','Rematch','repeat'))+act('home','Main menu','home','linebtn'):act('next',g.end==='half'?'Start second half':'Play overtime','play')+act('quit','Quit game','','linebtn')),false,()=>{},true)
}
async function start(){
 if(busy)return
 busy=true;drop()
 const before=screen
 try{
  const m=await import('./game.js');await ready
  pages.hidden=true;arena.hidden=false;screen='play'
  game=await m.createGame(team(0),team(1),mode,prefs,pauseMenu,interval,site())
  game.run()
 }catch(err){
  console.error(err);arena.hidden=true;pages.hidden=false;screen=before;soundtrack(false,prefs);toast('Couldn’t start this game. Choose Lite graphics and try again.')
 }finally{busy=false}
}
function resume(){drop();game?.run()}
function leave(where){
 soundtrack(false,prefs)
 drop();game?.destroy();game=null;arena.hidden=true;pages.hidden=false;screen='lobby'
 if(where==='retry'){start();return}
 if(where==='home')home()
 else if(mode===2)showBracket()
 else if(mode===3)home()
 else setup()
}
function quit(){
 if(game.sim.practice){leave();return}
 popup('quit','Leave this game?','<p class="muted">Your score in this game will be lost.'+(mode===2?' Your bracket will stay at this round.':'')+'</p>'+act('leave','Leave game')+act('close','Keep playing','','linebtn'),false,()=>game.sim.end?interval(game.sim):resume())
}
function updateTools(){
 const toolsBox=$('.tools',pages)
 if(toolsBox)toolsBox.outerHTML=tools()
 if(game)game.refresh()
}
document.addEventListener('fullscreenchange',updateTools)
document.addEventListener('change',e=>{
 if(e.target.id==='trackPick'){prefs.music=prefs.sound=true;selectTrack(+e.target.value);enableMix();set('prefs',prefs);settings();updateTools();return}
 const k=e.target.dataset.option
 if(k==='era'){listTeams();return}
 if(k&&Object.hasOwn(prefs,k)){
  prefs[k]=Number(e.target.value);set('prefs',prefs);audio('tap')
  if(k==='venue'&&screen==='setup')setup()
  if(k==='cupVenue'&&screen==='bracket')showBracket()
  if(screen==='setup'||screen==='bracket')document.querySelectorAll('select[data-option="'+k+'"]').forEach(el=>el.value=prefs[k])
 }
})
async function dispatch(a,b){
 if(busy||!a)return
 const i=Number(b?.dataset.index)
 if(a!=='sound'){unlock(prefs.sound);audio('menu')}
 if(a.startsWith('help-')){help(a.slice(5));return}
 switch(a){
  case 'zone':case 'highlights':prefs[a]=!prefs[a];set('prefs',prefs);settings();break
  case 'timeout':if(game.sim.timeout(0))pauseMenu();break
  case 'subs':{
   const g=game.sim,bench=g.teams[0].roster.filter(c=>!(g.bench[0].get(c.j)?.pf>=5)&&!g.sides[0].some(p=>p.card===c))
   popup('subs','Substitutions','<p>Choose who comes out, then select a replacement.</p><select id="outgoing" style="width:100%;background:#222937;color:white;padding:12px">'+g.sides[0].map(p=>'<option value="'+p.i+'">'+p.pos+' · '+esc(p.card.n)+' · '+Math.round(p.gas*100)+'% stamina · '+p.pf+' PF</option>').join('')+'</select><div class="gameopts">'+bench.map(c=>'<button class="linebtn" data-action="subIn" data-index="'+c.j+'">'+esc(c.n)+' · '+c.ovr+' OVR</button>').join('')+'</div>'+act('close','Back'),false,pauseMenu)
   break
  }
  case 'subIn':game.sim.sub(Number($('#outgoing').value),i);game.clearTape();pauseMenu();break
  case 'mode':changeScreen(i);break
  case 'back':screen==='roster'?rosterBack():home();break
  case 'rosters':case 'lineup0':openRoster();break
  case 'lineup1':openRoster(1);break
  case 'cards':case 'table':rosterView=a==='table'?1:0;scrolled=0;drawRoster();break
  case 'sort':if(rosterSort===b.dataset.key)sortDown=!sortDown;else{rosterSort=b.dataset.key;sortDown=!['name','pos'].includes(rosterSort)}scrolled=0;drawRoster();break
  case 'detail':playerDetail(i);break
  case 'slot':change(teams[rosterTeam],Number(b.dataset.person),i);drop();drawRoster();toast('Starting five updated');break
  case 'sources':sources();break
  case 'auto':change(teams[rosterTeam],null);scrolled=0;drawRoster();toast('Best-fit lineup selected');break
  case 'browse':pick(0);break
  case 'other':rosterSide=1-rosterSide;rosterTeam=pair[mode][rosterSide];scrolled=0;drawRoster();break
  case 'asTeam':
   if(rosterFrom!=='lobby'){rosterBack();return}
   mode=teams[rosterTeam].year===2027?0:1
   if(pair[mode][1]===rosterTeam)pair[mode][1]=pair[mode][0]
   pair[mode][0]=rosterTeam;picked[mode]=true;setup();break
  case 'controls':help();break
  case 'settings':settings();break
  case 'record':record();break
  case 'close':dismiss();break
  case 'forecast':await ready;showForecast();break
  case 'skip':prefs.music=prefs.sound=true;skip();enableMix();set('prefs',prefs);settings();updateTools();break
  case 'musicPlay':
   prefs.sound=true;prefs.music=b.textContent.includes('Play');set('prefs',prefs);enableMix();updateTools();break
  case 'soundcheck':
   prefs.sound=true;prefs.crowds=true;set('prefs',prefs);enableMix();sample();settings();updateTools();break
  case 'sound':case 'music':case 'crowds':case 'assist':
   prefs[a]=!prefs[a];set('prefs',prefs);enableMix();audio('tap');updateTools()
   if(panel==='settings')settings()
   break
  case 'full':
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Fullscreen is unavailable in this window.')}
   break
  case 'team0':pick(0);break
  case 'team1':pick(1);break
  case 'select':selectTeam(i);break
  case 'shuffle':newBracket(bracket.id);break
  case 'redraw':
   if(bracket.round>0&&!bracket.result)popup('redraw','Start over?','<p class="muted">Choosing a new team replaces your saved bracket.</p>'+act('new','Choose team')+act('close','Keep bracket','','linebtn'))
   else pick(0,true)
   break
  case 'new':pick(0,true);break
  case 'favorite':setFavorite(b.dataset.school);break
  case 'random':{
   picked[mode]=true
   const pool=mode===1?classic:current,x=pool[Math.floor(Math.random()*pool.length)]
   const rest=pool.filter(t=>t.id!==x.id&&(!mode||Math.abs(t.year-x.year)>8))
   pair[mode]=[x.id,rest[Math.floor(Math.random()*rest.length)].id];setup()
   break
  }
  case 'venue':venueGuide();break
  case 'setCourt':setCourt(i);break
  case 'go':start();break
  case 'playerBox':playersBox(game.sim);break
  case 'pause':pauseMenu();break
  case 'replay':drop();game.replay();break
  case 'resume':resume();break
  case 'quit':quit();break
  case 'home':case 'leave':case 'retry':leave(a);break
  case 'next':game.sim.resumeHalf();resume();break
 }
}
document.addEventListener('click',e=>{const btn=e.target.closest('[data-action]');if(btn)dispatch(btn.dataset.action,btn)})
document.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||busy)return
 if(dialog.open){
  if(e.key==='Enter'&&panel==='teams'&&e.target.id==='search'){$('.picker')?.click();e.preventDefault()}
  if(e.code==='KeyP'&&panel==='paused')resume()
  return
 }
 if(screen==='play')return
 if(e.target.tagName==='SELECT'&&e.key!=='Escape')return
 if(e.code==='KeyC'){e.preventDefault();dispatch('controls')}
 if(e.key==='Escape'&&screen!=='lobby'){e.preventDefault();screen==='roster'?rosterBack():home()}
 if(screen==='lobby'){
  if(e.key.startsWith('Arrow')){
   e.preventDefault();const vertical=matchMedia('(max-aspect-ratio:1/1)').matches?2:1
   const dir={ArrowRight:1,ArrowLeft:-1,ArrowDown:vertical,ArrowUp:-vertical}[e.key]
   choose(choice+dir);unlock(prefs.sound);audio('tap')
   document.querySelectorAll('.heroMode')[choice].focus({preventScroll:true})
  }
  if(e.key==='Enter'&&!e.target.closest('button')){e.preventDefault();unlock(prefs.sound);audio('menu');changeScreen(choice)}
 }else if(e.key==='Enter'&&!e.target.closest('button')){
  e.preventDefault();$('[data-action="go"]')?.click()
 }
})
import { positions } from './data.js'
import {emblem,portrait,ready,loaded,starters,change,ht,val,cards,bioLine,esc,lineupBar,lastName} from './players.js'
let rosterTeam=0,rosterSide=0,rosterFrom='lobby',rosterView=0,rosterSort='ovr',sortDown=true,scrolled=0
async function openRoster(i=0){
 await ready
 if(!loaded){toast('Rosters could not load. Check your connection and reload.');return}
 if(screen!=='roster'){rosterFrom=screen;rosterSide=i;rosterTeam=screen==='lobby'?(favorite&&!rosterTeam?current.find(t=>t.abbr===favorite).id:rosterTeam):pair[mode][i]}
 scrolled=0;drawRoster()
}
function rosterBack(){
 if(rosterFrom==='lobby')home()
 else if(rosterFrom==='bracket')showBracket()
 else setup()
}
function rosterTable(t){
 const keys=['name','slot','pos','ht','gp','pts','reb','ast','pct','ovr']
 const labels=['Player','Lineup','Pos','Ht','GP','PPG','RPG','APG','3PT%','OVR']
 const get=(p,k)=>({name:p.n,slot:t.five.includes(p.j)?5-t.five.indexOf(p.j):0,pos:p.pos,ht:p.ht,gp:p.v[7],pts:p.v[0],reb:p.v[1],ast:p.v[2],pct:p.v[5],ovr:p.ovr}[k])
 let list=[...t.roster].sort((p,q)=>{
  const x=get(p,rosterSort),y=get(q,rosterSort)
  if(x==null||y==null)return x==null?1:-1
  return (sortDown?-1:1)*(typeof x==='string'?x.localeCompare(y):x-y)
 })
 return '<table class="rosterTable"><thead><tr>'+keys.map((k,j)=>'<th><button data-action="sort" data-key="'+k+'" class="'+(rosterSort===k?'accent':'')+'">'+labels[j]+(rosterSort===k?(sortDown?' ▾':' ▴'):'')+'</button></th>').join('')+'</tr></thead><tbody>'+list.map(p=>{
  const i=t.five.indexOf(p.j)
  return '<tr data-action="detail" data-index="'+p.j+'"><td><button class="row"><span class="miniPhoto" style="--tc:'+t.color+'">'+portrait(p)+'</span><span>'+esc(p.n)+'</span></button></td><td>'+(i<0?'Bench':'<span class="fiveTag">'+positions[i]+'</span>')+'</td><td>'+esc(p.pos)+'</td><td>'+ht(p)+'</td><td>'+(p.v[7]??'—')+'</td><td>'+val(p.v[0])+'</td><td>'+val(p.v[1])+'</td><td>'+val(p.v[2])+'</td><td>'+val(p.v[5])+'</td><td class="accent">'+p.ovr+'</td></tr>'
 }).join('')+'</tbody></table>'
}
function drawRoster(){
 screen='roster'
 const t=teams[rosterTeam],five=starters(t)
 const reserve=t.roster.filter(p=>!t.five.includes(p.j)).sort((a,b)=>b.ovr-a.ovr)
 const tabs='<div class="tabs"><button class="'+(!rosterView?'chosen':'')+'" data-action="cards">Cards</button><button class="'+(rosterView?'chosen':'')+'" data-action="table">Roster list</button></div>'
 const openTeam=rosterFrom==='lobby'?act('browse','Change team','list','chip'):rosterFrom==='setup'?act('other','View '+team(1-rosterSide).abbr,'swap','chip'):''
 const body=rosterView?rosterTable(t):'<h2 class="cardHeading">Starting five <small>Choose a card to edit</small></h2><div class="cardGrid">'+five.map((p,j)=>cards(p,t,positions[j])).join('')+'</div><h2 class="cardHeading">Bench <small>'+reserve.length+' players</small></h2><div class="cardGrid bench">'+reserve.map(p=>cards(p,t)).join('')+'</div>'
 const action=rosterFrom==='lobby'?'Play as '+t.abbr:'Done'
 pages.innerHTML='<div class="page inner rosterPage" style="--tc:'+t.color+';--building:url('+venue(t).photo+')">'+header()+'<div class="rosterWrap"><div class="rosterHead"><div class="row">'+emblem(t)+'<div><h1>'+t.school+' <span class="accent">'+t.season+'</span></h1><p class="eyebrow">'+t.nick+' &nbsp; / &nbsp; '+t.roster.length+' Players</p></div></div><div class="rosterTools">'+favButton(t,'chip ')+tabs+openTeam+'</div></div><div class="rosterScroll">'+body+'</div><div class="rosterFoot between"><div class="row">'+act('auto','Auto lineup','repeat','chip')+act('sources','Sources','','chip')+'</div><div class="muted">CBB Live ratings &nbsp; · &nbsp; Lineups save on this device</div>'+act('asTeam',action,rosterFrom==='lobby'?'play':'')+'</div></div></div>'
 $('.rosterScroll').scrollTop=scrolled
}
function playerDetail(j){
 const t=teams[rosterTeam],p=t.roster[j],slot=t.five.indexOf(j)
 scrolled=$('.rosterScroll').scrollTop
 const stats=['PPG','RPG','APG','3PT%'].map((label,i)=>'<span><b>'+val(p.v[[0,1,2,5][i]])+'</b>'+label+'</span>').join('')
 const metrics=[['Inside',p.inside],['Shooting',p.shooting],['Defense',p.defense],['Rebound',p.reb],['Passing',p.pass]]
 const s=metrics.map(([k,v])=>'<div class="skill"><span>'+k+'</span><meter min="0" max="100" value="'+v+'"></meter><strong>'+v+'</strong></div>').join('')
 const credit=!p.photo?'Jersey art · No verified portrait':p.photo.startsWith('a')?'Career portrait · NBA.com':p.photo.startsWith('r')?'Career portrait · Basketball Reference':p.photo==='w21'?'Pro career photo · Valencia Plaza':p.photo.startsWith('w')?'College archive photo':p.photo.startsWith('s')?'University athletics':'ESPN portrait'
 let url=p.ref||(p.photo?.startsWith('a')?'https://cdn.nba.com/headshots/nba/latest/260x190/'+p.photo.slice(1)+'.png':p.photo?'https://a.espncdn.com/i/headshots/mens-college-basketball/players/full/'+p.photo+'.png':'')
 const source=url?'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+credit+'</a>':credit
 const slots=starters(t).map((q,k)=>'<button data-action="slot" '+(j===q.j?'disabled':'')+' data-index="'+k+'" data-person="'+j+'"><strong>'+positions[k]+'</strong><span>'+esc(lastName(q))+'</span></button>').join('')
 popup('detail',esc(p.n),'<div class="detailGrid"><div>'+cards(p,t,positions[slot],true)+'</div><div class="playerDetails"><h3>'+esc(p.style)+'</h3><p class="bio">'+bioLine(p,slot===-1?'Bench':positions[slot])+'</p><div class="gamestats">'+stats+'</div>'+s+'</div></div><p class="creditNote">'+t.school+' '+t.season+' &nbsp; · &nbsp; '+source+(p.quant!=null?' &nbsp; · &nbsp; CBBQuant pTAR '+val(p.quant):'')+'</p><h3 class="sectionhead">'+(slot<0?'Choose a starter to replace':'Swap starting positions')+'</h3><div class="slotBtns">'+slots+'</div>',true)
}
function sources(){
 const t=teams[rosterTeam]
 popup('sources','Roster sources','<p class="muted">'+t.school+' '+t.season+' &nbsp; · &nbsp; '+(t.year===2027?'CBBQuant data · '+(asOf||'latest')+(feed[t.abbr]?.rank?' &nbsp; · &nbsp; TAR No. '+feed[t.abbr].rank:''):'Historical season')+'</p><p><a class="sourceLink" href="'+t.source+'" target="_blank" rel="noopener">'+(t.year===2027?'ESPN team roster':'Sports Reference roster and statistics')+'</a></p>'+(t.year===2027?(feed[t.abbr]?'<p><a class="sourceLink" href="https://cbbquant.com/team/'+feed[t.abbr].id+'/" target="_blank" rel="noopener">'+t.school+' on CBBQuant: TAR, pTAR and schedule</a></p>':'')+'<p><a class="sourceLink" href="https://cbbquant.com/players.json" target="_blank" rel="noopener">CBBQuant player data</a></p><p>Current player stats combine ESPN season averages with CBBQuant’s player feed. School rosters supplement missing photos and entries.</p>':'<p>Classic rosters reflect available season records. Some players have a later career portrait or a jersey in place of a college photo.</p>')+'<p><a class="sourceLink" href="'+esc(venue(t).credit)+'" target="_blank" rel="noopener">'+venue(t).name+' photo</a></p><p class="muted">Select a card for its photo source. Game ratings are CBB Live estimates based on production, minutes, role and team strength. Missing stats appear as a dash. The initial lineup is a game selection.</p>'+'<p class="muted">Player bodies, hair and shoes: MakeHuman (CC0). The motion data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. Rendering: three.js (MIT).</p>'+act('close','Done'))
}

document.addEventListener('input',e=>{
 if(e.target.id!=='musicLevel')return
 prefs.musicLevel=Number(e.target.value);set('prefs',prefs);enableMix()
})

import {forecast} from './forecast.js'
import {feed,asOf} from './feed.js'
function showForecast(){
 const [a,b]=[team(0),team(1)]
 if(!a.q||!b.q)return toast('Current team data unavailable')
 const sim=forecast(a.q,b.q,!!site().kind)
 const fields=[['Adjusted offense','adjO'],['Adjusted defense','adjD'],['Adjusted tempo','adjT'],['Schedule strength','sos'],['Turnover %','tov'],['Offensive rebound %','orb'],['Free throw rate','ftr']]
 const signed=x=>x>0?'+'+x:x
 const hero=[a,b].map((t,i)=>'<section style="--tc:'+t.color+'">'+emblem(t)+'<b>'+t.school+'</b><strong>'+sim.score[i]+'</strong><span>'+(i?100-sim.win:sim.win)+'% wins</span></section>').join('')
 popup('projection','Matchup simulation','<div class="projection">'+hero+'</div><p class="muted">500 simulations · '+site().name+'<br>'+a.abbr+' margin in the middle 80% of results &nbsp; '+signed(sim.low)+' to '+signed(sim.high)+'</p><div class="boxscore">'+fields.map(([n,k])=>'<div class="between"><b>'+a.q[k]+'</b><span>'+n+'</span><b>'+b.q[k]+'</b></div>').join('')+'</div><p class="muted">CBBQuant · '+(asOf||'latest')+'. Team-level estimates use the selected venue. Lineup edits and difficulty only affect live play.</p>'+act('forecast','Run again','repeat')+act('close','Back to matchup','','linebtn'))
}
function honors(g){
 const side=g.stats[0].score>g.stats[1].score?0:1
 const value=p=>p.pts+p.ast*1.5+p.reb+p.blk*2+p.stl*2-(p.shots-p.hits)*.6
 const star=[...g.sides[side],...g.bench[side].values()].sort((a,b)=>value(b)-value(a))[0]
 return '<div class="award"><small>PLAYER OF THE GAME · '+g.teams[side].abbr+'</small><strong>'+esc(star.card?.n||star.pos)+'</strong>'+star.pts+' PTS &nbsp; '+star.reb+' REB &nbsp; '+star.ast+' AST</div>'
}
