import {feed} from './feed.js'
import {teams,current,positions,clamp} from './data.js'
import {get,set,icon} from './ui.js'
import {portraits} from './assets.js'
// Each emblem uses a square viewport into the original art so the chrome bevels stay intact.
const schools='ILL FLA PUR DUKE CONN MSU MICH OSU IND UK UNC HOU ARIZ KU TENN ALA AUB WIS ARK GONZ UCLA ISU LOU TTU SJU BYU NOVA MARQ MEM TEX BAY ORE MD IOWA UVA CUSE GTWN INST UNLV SDSU BUT NCSU CIN ND DAV LSU NU MIZ'.split(' ')
const coords=[
 [166,266,236],[406,274,254],[661,270,256],[904,266,224],[1141,268,246],[1379,268,249],
 [166,522,245],[412,520,242],[647,521,229],[879,521,230],[1133,528,245],[1372,524,230],
 [163,774,243],[410,771,246],[652,769,231],[876,774,228],[1136,774,244],[1384,779,248],
 [144,164,245],[364,165,205],[581,164,211],[799,163,202],[1023,166,205],[1241,164,195],
 [144,370,192],[362,369,218],[577,370,197],[800,369,208],[1023,368,209],[1241,369,240],
 [141,571,195],[361,573,208],[574,572,194],[793,574,221],[1022,573,219],[1240,572,192],
 [137,778,205],[357,778,192],[573,780,218],[803,780,229],[1021,780,194],[1238,780,194],
 [139,989,215],[356,986,204],[574,987,211],[804,989,225],[1022,991,198],[1237,991,226]
]
export function emblem(t,cls=''){
 const n=schools.indexOf(t.abbr),[x,y,size]=coords[n],w=n<18?1536:1374,h=n<18?1024:1145
 return '<span class="crest m'+n+' '+cls+'" aria-hidden="true" style="background-image:url(img/colleges'+(n<18?'':'2')+'.webp);background-size:'+w/size*100+'% auto;background-position:'+(x-size/2)/(w-size)*100+'% '+(y-size/2)/(h-size)*100+'%"></span>'
}
export const imgURL=p=>'img/players/'+p.photo+'.webp'
export const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function lastName(p){
 const parts=p.n.split(' ');return parts.slice(parts.length>1?1:0).join(' ')
}
// Skin, hair and beard read from each player's portrait (tools/build-looks.py).
export let looks={}
const looksReady=fetch('looks.json').then(r=>r.json()).then(d=>{looks=d}).catch(()=>{})
const lineupStore=get('lineups',{})
export let loaded=false
export const ready=Promise.all([fetch('rosters.json').then(r=>r.json()),looksReady]).then(([rows])=>{
 if(!rows?.length)throw Error('Roster data unavailable')
 rows.forEach((r,i)=>{
  const t=teams[i];if(t.year===2027)t.q=feed[t.abbr];t.source=r.url;t.roster=r.list.map((p,j)=>rate(p,j,t))
  const saved=lineupStore[t.id]
  t.five=saved?.length===5&&new Set(saved).size===5&&saved.every(j=>t.roster[j])?saved:auto(t)
 })
 loaded=true
}).catch(err=>console.warn('Unable to load player information',err))
function rate(p,j,t){
 const [points,boards,assists,stl,blk,pct,mpg,gp,tpa]=p.v.map(x=>x||0)
 const guard=p.pos.startsWith('G')||p.pos==='PG'||p.pos==='SG',big=p.pos.startsWith('C')||p.ht>=81
 const post=big?1:guard?-1:0
 const skill=(x,max=99)=>Math.round(clamp(x,48,max))
 const impact=points*.72+boards*.83+assists*1.35+stl*1.5+blk*1.45
 const run=mpg?clamp(mpg/32):clamp(impact/20)
 const perf=(t.ovr-85)*.48
 const value=skill(63+perf+impact*.94+5.6*run+(p.quant||0)*.48)
 const inside=skill(59+points*.99+boards*1.35+post*4.5+6*run+perf)
 const shooting=skill(66+points*.5-post*5+run*5+perf+(tpa>.5?clamp((pct-28)*.53,-8,11)+tpa*1.35:0)-(tpa===0&&t.year>1986?5:0))
 const defense=skill(62+(t.def-80)*.59+7*run+boards*.76+stl*5.4+blk*6.2)
 const reb=skill(56+post*6+boards*3.4+perf+run*4)
 const pass=skill(60+assists*4.6-post*4+perf+7*run)
 const style=assists>=4?'Playmaker':blk>1.45?'Rim protector':boards>8?'Glass cleaner':tpa>3.4&&pct>=34?'Sharpshooter':points>14?'Scorer':stl>=1.5?'Stopper':big?'Interior big':guard?'Combo guard':'Wing'
 return {...p,q:t.q?.players[p.photo],j,ovr:value,inside,shooting,defense,reb,pass,guard,big,style}
}
function auto(t){
 const all=t.roster.slice(),five=[]
 for(const i of [0,4,1,3,2]){
  const rank=p=>p.ovr+([p.guard?8:-4,p.guard?6:0,0,p.big||!p.guard?6:0,p.big?10:0][i])+[.31*p.pass,.21*p.shooting,.09*p.defense,.13*p.inside,.2*p.reb][i]
  all.sort((a,b)=>rank(b)-rank(a))
  if(all.length)five[i]=all.shift().j
 }
 return five
}
export function change(t,j,index){
 if(j===null)t.five=auto(t)
 else{
  const prev=t.five.indexOf(j)
  if(prev>=0)t.five[prev]=t.five[index]
  t.five[index]=j
 }
 lineupStore[t.id]=t.five;set('lineups',lineupStore)
}
export const starters=t=>t.five?.map(i=>t.roster[i])||[]
export const val=n=>n==null?'—':n.toFixed(1)
export const ht=p=>p.ht?Math.floor(p.ht/12)+'′'+p.ht%12+'″':'—'
export function portrait(p,alt=false){
 return p.photo&&portraits.has(String(p.photo))?'<img src="'+imgURL(p)+'" class="'+(p.photo.startsWith('s')||p.photo.startsWith('r')||p.photo.startsWith('w')?'headCrop':'portrait')+'" data-photo="'+p.photo+'" loading="lazy" alt="'+(alt?esc(p.n):'')+'">':'<span class="jerseyFake"><i>'+esc(lastName(p))+'</i><strong>'+esc(p.num||p.pos||'★')+'</strong></span>'
}
export function cards(p,t,role='',detail=false){
 const o=p.ovr,metal=o>=93?'gold':o>=86?'diamond':o>=79?'blue':'silver'
 const last=lastName(p)
 const inner='<div class="cardFace"><div class="portraitbox">'+portrait(p,true)+'</div><div class="cardScore">'+o+'<small>OVR</small></div>'+emblem(t,'cardLogo')+'<div class="cardText"><div class="first">'+esc(p.n.split(' ')[0])+'</div><div class="last" style="font-size:'+Math.min(14,146/Math.max(last.length,1))+'cqw">'+esc(last)+'</div></div><div class="cardStrip"><small>'+esc(role||p.pos||'—')+'</small><span>'+t.abbr+' ’'+String(t.year).slice(-2)+'</span><small>'+esc(p.num?'#'+p.num:'★')+'</small></div></div>'
 return (detail?'<div':'<button data-action="detail" data-index="'+p.j+'" aria-label="View '+esc(p.n)+', '+o+' overall"')+' class="playerCard '+metal+'" style="--tc:'+t.color+'">'+inner+(detail?'</div>':'</button>')
}
export function lineupBar(t,i){
 return '<button data-action="lineup'+i+'" class="row lineupbar" aria-label="View '+t.school+' lineup"><span class="miniheads">'+starters(t).map(p=>'<span>'+portrait(p)+'</span>').join('')+'</span>View roster</button>'
}
export const college=t=>current.find(c=>c.abbr===t.abbr)
export const bioLine=(p,role)=>[role,p.pos,p.yr,ht(p),p.wt?p.wt+' lb':''].filter(Boolean).map(esc).join(' &nbsp; · &nbsp; ')
