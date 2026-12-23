import {layout} from './buildings.js'
import {current} from './data.js'
import {arenas} from './assets.js'
// Each entry contains the floor name, location and backdrop inflection point.
const buildings=[
 ["State Farm Center","Champaign, IL",0.55],
 ["Cameron Indoor Stadium","Durham, NC",0.43],
 ["Allen Fieldhouse","Lawrence, KS",0.53],
 ["Bud Walton Arena","Fayetteville, AR",0.5],
 ["McCarthey Athletic Center","Spokane, WA",0.52],
 ["Breslin Center","East Lansing, MI",0.5],
 ["Exactech Arena","Gainesville, FL",0.47],
 ["Fertitta Center","Houston, TX",0.55],
 ["Pauley Pavilion","Los Angeles, CA",0.54],
 ["Rupp Arena","Lexington, KY",0.58],
 ["Coleman Coliseum","Tuscaloosa, AL",0.5],
 ["Gampel Pavilion","Storrs, CT",0.55],
 ["Mackey Arena","West Lafayette, IN",0.47],
 ["McKale Center","Tucson, AZ",0.53],
 ["Dean E. Smith Center","Chapel Hill, NC",0.59],
 ["Crisler Center","Ann Arbor, MI",0.43],
 ["Thompson-Boling Arena","Knoxville, TN",0.58],
 ["Neville Arena","Auburn, AL",0.63],
 ["Hilton Coliseum","Ames, IA",0.54],
 ["KFC Yum! Center","Louisville, KY",0.43],
 ["Kohl Center","Madison, WI",0.55],
 ["United Supermarkets Arena","Lubbock, TX",0.55],
 ["Assembly Hall","Bloomington, IN",0.41],
 ["Madison Square Garden","New York, NY",0.66],
 ["Marriott Center","Provo, UT",0.32],
 ["Finneran Pavilion","Villanova, PA",0.54],
 ["Fiserv Forum","Milwaukee, WI",0.42],
 ["FedExForum","Memphis, TN",0.6],
 ["Moody Center","Austin, TX",0.56],
 ["Foster Pavilion","Waco, TX",0.5],
 ["Schottenstein Center","Columbus, OH",0.45],
 ["Matthew Knight Arena","Eugene, OR",0.49],
 ["Xfinity Center","College Park, MD",0.46],
 ["Carver-Hawkeye Arena","Iowa City, IA",0.48],
 ["John Paul Jones Arena","Charlottesville, VA",0.51],
 ["JMA Wireless Dome","Syracuse, NY",0.48],
 ["Capital One Arena","Washington, DC",0.49],
 ["Hulman Center","Terre Haute, IN",0.49],
 ["Thomas & Mack Center","Las Vegas, NV",0.51],
 ["Viejas Arena","San Diego, CA",0.45],
 ["Hinkle Fieldhouse","Indianapolis, IN",0.52],
 ["Lenovo Center","Raleigh, NC",0.48],
 ["Fifth Third Arena","Cincinnati, OH",0.45],
 ["Purcell Pavilion","Notre Dame, IN",0.53],
 ["John M. Belk Arena","Davidson, NC",0.36],
 ["Pete Maravich Assembly Center","Baton Rouge, LA",0.54],
 ["Welsh-Ryan Arena","Evanston, IL",0.45],
 ["Mizzou Arena","Columbia, MO",0.51],
 ["T-Mobile Arena","Las Vegas, NV",0.48],
 ["Ford Field","Detroit, MI",0.5]
]
export const venueNames=['Home court','Neutral site','National finals','Conference']
export function venue(team,kind=0){
 const school=current.find(s=>s.abbr===team.abbr)
 const index=kind===1||kind===3?48:kind===2?49:school.id
 const [name,city,stands]=buildings[index]
 const photo=arenas.has(index)?'img/arenas/'+index+'.webp':'img/stands.webp'
 const look=kind===3?{color:'#14294a',trim:'#ecb242',school:'Conference',nick:'Championship',abbr:'CONF'}:kind===2?{color:'#188579',trim:'#d79f56',school:'National Finals',nick:'Detroit',abbr:'DET'}:
  kind===1?{color:'#364258',trim:'#ff6b24',school:'CBB Live',nick:'Las Vegas',abbr:'CBB'}:team
 return {accuracy:'approximation',season:'2026–27 unverified',rights:'original in-engine render',layout:layout(team.abbr,kind),name,city,stands,photo,thumb:photo,kind,
  label:venueNames[kind],id:school.id,color:look.color,trim:look.trim,school:look.school,nick:look.nick,abbr:look.abbr}
}
