// Ratings are for gameplay. They do not represent a live ranking or a betting model.
const raw = [
 ['Illinois','ILL','Fighting Illini','ff5b18','112441',94,89,95,91],
 ['Duke','DUKE','Blue Devils','1749d8','f5f8ff',94,94,89,90],
 ['Kansas','KU','Jayhawks','1950c9','e23244',90,91,88,93],
 ['Arkansas','ARK','Razorbacks','a50c36','ffdddc',92,86,86,91],
 ['Gonzaga','GONZ','Bulldogs','12223e','ed3040',93,86,89,89],
 ['Michigan State','MSU','Spartans','145e49','f8f7ed',86,94,83,95],
 ['Florida','FLA','Gators','1541b1','ff6118',91,91,90,93],
 ['Houston','HOU','Cougars','d51d38','ffffff',90,98,86,95],
 ['UCLA','UCLA','Bruins','1179c4','ffcb27',91,93,91,89],
 ['Kentucky','UK','Wildcats','153eb0','ffffff',93,89,90,90],
 ['Alabama','ALA','Crimson Tide','ac1539','e3e3e3',96,84,96,87],
 ['UConn','CONN','Huskies','102045','ff3847',91,93,88,93],
 ['Purdue','PUR','Boilermakers','251f1b','e8cd8d',92,90,89,92],
 ['Arizona','ARIZ','Wildcats','172950','f13c57',92,91,87,96],
 ['North Carolina','UNC','Tar Heels','5096ce','e8faff',91,88,85,95],
 ['Michigan','MICH','Wolverines','102b50','ffcb05',90,92,88,94],
 ['Tennessee','TENN','Volunteers','f47a10','ffffff',86,96,86,93],
 ['Auburn','AUB','Tigers','152b48','f6672a',90,93,88,92],
 ['Iowa State','ISU','Cyclones','c7103d','ffcd00',87,96,84,88],
 ['Louisville','LOU','Cardinals','cb1733','ffffff',90,88,90,88],
 ['Wisconsin','WIS','Badgers','c51639','ffffff',90,86,92,87],
 ['Texas Tech','TTU','Red Raiders','a91327','fcfcfc',89,90,91,85],
 ['Indiana','IND','Hoosiers','9b1525','f8ebd7',86,86,86,88],
 ['St. John’s','SJU','Red Storm','c71b32','fcfcfc',88,94,83,92],
 ['BYU','BYU','Cougars','174bbc','ffffff',92,86,93,88],
 ['Villanova','NOVA','Wildcats','163759','8cbde0',86,85,89,84],
 ['Marquette','MARQ','Golden Eagles','173567','ffc632',86,88,86,84],
 ['Memphis','MEM','Tigers','1749ac','d7dce1',85,85,84,86],
 ['Texas','TEX','Longhorns','bc5619','ffffff',87,88,85,89],
 ['Baylor','BAY','Bears','0c503b','ffcc35',89,85,88,89],
 ['Ohio State','OSU','Buckeyes','bd1129','e0e5ea',86,85,86,87],
 ['Oregon','ORE','Ducks','14583f','ffed1c',85,87,84,88],
 ['Maryland','MD','Terrapins','df1331','ffdd26',87,85,87,85],
 ['Iowa','IOWA','Hawkeyes','211f1e','ffc12b',90,83,91,83],
 ['Virginia','UVA','Cavaliers','172a51','f88923',83,90,84,86],
 ['Syracuse','CUSE','Orange','f35b14','10264a',85,85,84,84],
 ['Georgetown','GTWN','Hoyas','13315a','bbc2cb',84,86,82,87],
 ['Indiana State','INST','Sycamores','1555ae','ffffff',81,79,86,78],
 ['UNLV','UNLV','Rebels','cb1b36','eeeeee',81,82,81,83],
 ['San Diego State','SDSU','Aztecs','b9263e','ffffff',83,92,80,88],
 ['Butler','BUT','Bulldogs','173457','fcfcfc',82,83,83,81],
 ['NC State','NCSU','Wolfpack','cb132b','eeeeee',85,86,86,84],
 ['Cincinnati','CIN','Bearcats','bb152f','ffffff',85,89,83,88],
 ['Notre Dame','ND','Fighting Irish','15274b','d1ae68',83,82,85,84],
 ['Davidson','DAV','Wildcats','c91231','f1f1f1',81,79,85,79],
 ['LSU','LSU','Tigers','492f89','ffce2b',86,85,84,85],
 ['Northwestern','NU','Wildcats','562a96','ffffff',81,85,83,83],
 ['Missouri','MIZ','Tigers','28241d','ffbb1d',87,86,85,88]
]
function make([school,abbr,nick,color,trim,off,def,three,reb],id,year=2027){
 let ovr=Math.round(.36*off+.34*def+.15*three+.15*reb)
 const style=year<1986?'Inside out':three>=93?'Perimeter':def>=94?'Lockdown':reb>=93?'Crash the glass':off>=90?'Fast break':'Balanced'
 return {id,school,abbr,nick,color:'#'+color,trim:'#'+trim,off,def,three,reb,ovr,year,season:(year-1)+'–'+String(year).slice(-2),style}
}
export const current=raw.map((t,i)=>make(t,i))
const seasons=[
 [1967,'UCLA',95,98,75,99],[1968,'HOU',94,91,77,95],[1972,'UCLA',97,99,81,99],[1976,'IND',96,98,84,96],[1979,'INST',97,89,92,92],[1979,'MSU',97,95,85,96],
 [1982,'UNC',96,96,88,97],[1983,'NCSU',90,92,86,89],[1983,'HOU',96,94,82,99],[1984,'GTWN',91,99,77,99],[1985,'NOVA',93,93,87,90],[1986,'LOU',94,94,87,95],[1987,'IND',95,93,93,92],[1989,'ILL',96,95,91,94],[1989,'MICH',97,93,93,94],
 [1990,'UNLV',99,97,95,97],[1991,'DUKE',96,96,93,93],[1992,'DUKE',99,95,98,93],[1993,'MICH',97,94,86,98],[1993,'UNC',95,96,92,97],[1994,'ARK',96,97,93,94],[1995,'UCLA',97,94,91,94],[1996,'UK',98,98,96,96],[1997,'ARIZ',95,94,95,89],[1999,'CONN',96,97,93,94],
 [2000,'MSU',93,98,89,99],[2001,'DUKE',99,97,98,92],[2002,'MD',96,94,91,96],[2003,'CUSE',94,95,88,97],[2004,'CONN',96,98,88,99],[2005,'ILL',99,96,99,89],[2005,'UNC',99,95,95,98],[2007,'FLA',97,97,93,98],[2008,'MEM',96,99,87,96],[2008,'DAV',96,88,99,82],[2008,'KU',97,99,96,97],[2009,'UNC',99,93,96,99],
 [2010,'BUT',89,98,87,87],[2011,'CONN',95,96,89,96],[2012,'UK',97,99,91,99],[2013,'LOU',95,99,89,94],[2014,'CONN',94,97,94,93],[2015,'UK',95,99,88,99],[2015,'WIS',99,92,96,94],[2015,'DUKE',99,93,94,94],[2016,'NOVA',97,96,98,88],[2017,'UNC',96,95,89,99],[2018,'NOVA',99,94,99,92],[2019,'UVA',97,99,97,93],[2019,'DUKE',97,98,82,99],
 [2021,'BAY',99,96,99,94],[2021,'GONZ',99,94,95,95],[2021,'ILL',96,94,92,96],[2022,'KU',97,95,93,96],[2023,'SDSU',88,99,86,96],[2023,'CONN',97,97,95,99],[2024,'PUR',99,93,96,99],[2024,'CONN',99,99,95,98],[2025,'FLA',98,96,94,99],[2025,'HOU',94,99,95,97]
]
export const classic=seasons.map(([year,key,...rating],i)=>make([...raw.find(a=>a[1]===key).slice(0,5),...rating],current.length+i,year))
export const teams=current.concat(classic)
export const find=(k,y)=>teams.find(t=>t.abbr===k&&t.year===y).id
export const positions=['PG','SG','SF','PF','C']
export const heights=[6.15,6.38,6.58,6.75,6.98]
export const numbers=[2,11,24,32,35]
export const modeNames=['Play Now','Era vs Era','Tournament','Shootaround']
export const defaultSettings={sound:true,level:2,minutes:20,cam:0,assist:true,graphics:0,venue:0,cupVenue:2}
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b))
export const mix=(a,b,f)=>a+(b-a)*f
export const length=(x,z)=>Math.hypot(x,z)
export function random(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
