// Reference keys correspond to the photo and credit in venues.js. All geometry is approximate.
// Plan, rake (feet per row), aisle pitch, hardwood lightness, logo span, lane, floor identifier.
// PUR additionally uses supplied Mackey view, DUKE uses GoDuke seating map 643796.
const plans={
 ILL:['round',1.54,12,72,15,'#e84a27','STATE FARM CENTER'],
 DUKE:['gallery',1.39,9,74,12,'#07368d','COACH K COURT'],
 KU:['gallery',1.47,11,70,17,'#0051ba','JAMES NAISMITH COURT'],
 ARK:['tier',1.41,14,74,16,'#962336'],GONZ:['compact',1.57,10,72,14,'wood'],
 MSU:['round',1.48,12,76,15,'#154734','IZZO COURT'],
 FLA:['round',1.43,13,74,16,'#16459b'],HOU:['compact',1.53,10,79,12,'#ce1432'],
 UCLA:['tier',1.28,12,71,16,'#347abd','NELL & JOHN WOODEN COURT'],
 UK:['tier',1.36,15,72,17,'#143da0'],ALA:['gallery',1.28,12,77,14,'wood'],
 CONN:['round',1.43,12,76,16,'#142137'],PUR:['round',1.61,11,76,15.8,'#111114','KEADY COURT'],
 ARIZ:['tier',1.55,13,72,14,'#102849'],UNC:['round',1.3,14,68,15,'#80b8dc','ROY WILLIAMS COURT'],
 MICH:['round',1.47,12,76,14,'wood'],TENN:['tier',1.52,14,73,14,'#ff8315','THE SUMMITT'],
 AUB:['compact',1.62,11,75,16,'#182b45'],ISU:['round',1.58,12,73,13,'wood'],
 LOU:['tier',1.39,14,70,16,'#d72235'],WIS:['tier',1.47,14,75,16,'#b4112b'],
 TTU:['round',1.45,13,78,15,'#171719'],IND:['gallery',1.72,10,73,11,'wood','BRANCH MCCRACKEN COURT'],
 SJU:['round',1.38,15,71,15,'#bf102f'],BYU:['round',1.6,12,78,15,'#132a50'],
 NOVA:['compact',1.47,10,75,13,'wood'],MARQ:['tier',1.43,14,69,16,'#192d50'],
 MEM:['tier',1.42,13,77,17,'#184492'],TEX:['tier',1.61,11,71,14,'wood'],
 BAY:['compact',1.49,10,74,15,'#155335'],OSU:['tier',1.41,14,72,17,'#bc1932'],
 ORE:['tier',1.55,12,64,18,'wood','KILKENNY FLOOR'],MD:['tier',1.54,12,74,15,'#16171a'],
 IOWA:['round',1.65,14,73,14,'#151516'],UVA:['tier',1.52,13,72,14,'#172b44'],
 CUSE:['dome',1.22,16,70,16,'#ed651c','JIM BOEHEIM COURT'],GTWN:['tier',1.38,14,74,14,'#152846'],
 INST:['round',1.44,10,70,13,'#215c9e'],UNLV:['round',1.46,13,69,15,'#bd162a'],
 SDSU:['round',1.63,12,72,13,'wood'],BUT:['gallery',1.48,10,71,14,'#162441'],
 NCSU:['tier',1.43,14,73,15,'#d91927'],CIN:['tier',1.55,11,72,14,'wood'],
 ND:['compact',1.39,10,75,15,'#152745'],DAV:['gallery',1.32,9,74,12,'wood'],
 LSU:['round',1.51,11,71,15,'#4d2585'],NU:['compact',1.61,11,75,14,'#512787'],
 MIZ:['tier',1.49,13,74,16,'#171618']
}
export function layout(abbr,kind){
 const [plan,rise,aisle,wood,logo,lane,signature]=kind?[kind===2?'dome':'tier',1.32,15,74,14,null]:plans[abbr]
 return {plan,rise,aisle,wood,logo,lane,signature,approximate:true}
}
