import {layout} from './buildings.js'
import {current} from './data.js'
import {arenas} from './assets.js'
// Each entry contains the floor name, location, inflection point between the stands
// and hardwood in the arena photo, and the source page for the venue guide.
const buildings=[
 ["State Farm Center","Champaign, IL",0.55,"https://seatgeek.com/ncaa-basketball-tickets"],
 ["Cameron Indoor Stadium","Durham, NC",0.43,"https://www.stadiumjourney.com/stadiums/stadium-journey-s-top-25-college-basketball-arenas-of-2024"],
 ["Allen Fieldhouse","Lawrence, KS",0.53,"https://www.ncaa.com/news/basketball-men/article/2025-09-30/top-10-college-basketball-arenas-ranked-andy-katz"],
 ["Bud Walton Arena","Fayetteville, AR",0.5,"https://www.ncaa.com/news/basketball-men/andy-katz-basketball/2022-09-28/top-places-watch-mens-college-basketball-ranked-andy-katz"],
 ["McCarthey Athletic Center","Spokane, WA",0.52,"https://www.si.com/college/gonzaga/basketball/photos-gonzaga-basketball-fans-get-first-look-at-revamped-team-during-kraziness-in-the-kennel"],
 ["Breslin Center","East Lansing, MI",0.5,"https://www.espn.com/womens-college-basketball/game/_/gameId/401825981/oakland-michigan-st"],
 ["Exactech Arena","Gainesville, FL",0.47,"https://www.dadot.com/exactech-arena"],
 ["Fertitta Center","Houston, TX",0.55,"https://stories.uh.edu/magazine/magazine/online-stories/basketball-march-madness-2024/"],
 ["Pauley Pavilion","Los Angeles, CA",0.54,"https://dailybruin.com/2022/01/26/gallery-no-7-ucla-mens-basketball-trounces-no-3-arizona-at-home"],
 ["Rupp Arena","Lexington, KY",0.58,"https://www.nbbj.com/work/central-bank-center-renovation-rupp-arena"],
 ["Coleman Coliseum","Tuscaloosa, AL",0.5,"https://rolltide.com/news/2019/11/11/free-shuttle-service-to-be-provided-at-mens-basketball-contests"],
 ["Gampel Pavilion","Storrs, CT",0.55,"https://uconnhuskies.com/facilities/harry-a-gampel-pavilion/3"],
 ["Mackey Arena","West Lafayette, IN",0.47,"https://seatgeek.com/blog/mackey-arena-complete-guide-to-events-and-visiting-purdues-iconic-arena"],
 ["McKale Center","Tucson, AZ",0.53,"https://www.si.com/college/2014/11/17/arizona-fully-upgrades-mckale-center-in-six-months"],
 ["Dean E. Smith Center","Chapel Hill, NC",0.59,"https://goheels.com/news/2026/8/20/tar-heels-announce-non-conference-mens-basketball-schedule"],
 ["Crisler Center","Ann Arbor, MI",0.43,"https://www.foxsports.com/college-basketball/michigan-state-spartans-vs-michigan-wolverines-mar-08-2026-game-boxscore-262685"],
 ["Thompson-Boling Arena","Knoxville, TN",0.58,"https://utsports.com/news/2019/7/25/mens-basketball-vols-fans-fed-the-floor-at-an-elite-rate-at-thompson-boling-arena"],
 ["Neville Arena","Auburn, AL",0.63,"https://www.theplainsman.com/article/2025/07/plainsmans-choice-best-student-organization-the-jungle"],
 ["Hilton Coliseum","Ames, IA",0.54,"https://cyclones.com/news/2019/7/25/mens-basketball-isu-ranks-15th-nationally-in-mbb-attendance"],
 ["KFC Yum! Center","Louisville, KY",0.43,"https://gocards.com/news/2025/8/25/mens-basketball-cardinals-announce-full-non-conference-schedule"],
 ["Kohl Center","Madison, WI",0.55,"https://uwbadgers.com/news/2020/1/28/mens-basketball-stripe-out-the-kohl-center-on-saturday-feb-1"],
 ["United Supermarkets Arena","Lubbock, TX",0.55,"https://texastech.com/news/2025/10/2/mens-basketball-tech-announces-updated-basketball-parking-ticket-info"],
 ["Assembly Hall","Bloomington, IN",0.41,"https://www.espn.com/mens-college-basketball/story/_/id/11666278/top-10-court-designs-college-basketball"],
 ["Madison Square Garden","New York, NY",0.66,"https://stormthepaint.com/posts/st-johns-basketball-finalizes-home-venues-including-three-major-matchups-in-queens"],
 ["Marriott Center","Provo, UT",0.32,"https://www.deseret.com/2015/12/1/20577856/about-utah-a-big-deal-just-got-bigger/"],
 ["Finneran Pavilion","Villanova, PA",0.54,"https://www.foxsports.com/college-basketball/saint-josephs-pa-hawks-vs-villanova-wildcats-dec-02-2020-game-boxscore-221974"],
 ["Fiserv Forum","Milwaukee, WI",0.42,"https://gomarquette.com/news/2024/9/12/mens-basketball-mubb-announces-2024-25-big-east-conference-schedule"],
 ["FedExForum","Memphis, TN",0.6,"https://gotigersgo.com/news/2024/10/30/mens-basketball-announces-promotion-schedule-for-2024-25"],
 ["Moody Center","Austin, TX",0.56,"https://www.walterpmoore.com/projects/university-texas-austin-moody-center"],
 ["Foster Pavilion","Waco, TX",0.5,"https://www.cbssports.com/college-basketball/news/the-court-report-why-programs-should-follow-baylor-downsize-arenas-for-better-college-basketball-experience/"],
 ["Schottenstein Center","Columbus, OH",0.45,"https://ohiostatebuckeyes.com/sports/2022/11/18/best-fans"],
 ["Matthew Knight Arena","Eugene, OR",0.49,"https://www.eugenecascadescoast.org/sports-blog/post/flexible-indoor-multi-purpose-courts/"],
 ["Xfinity Center","College Park, MD",0.46,"https://dcist.com/story/16/02/12/the-home-court-a-visit-to-the-unive/"],
 ["Carver-Hawkeye Arena","Iowa City, IA",0.48,"https://www.aol.com/sweltering-conditions-expected-march-madness-032147548.html"],
 ["John Paul Jones Arena","Charlottesville, VA",0.51,"https://www.johnpauljonesarena.com/p/about"],
 ["JMA Wireless Dome","Syracuse, NY",0.48,"https://www.syracuse.edu/campus-life/highlights/jma-wireless-dome/"],
 ["Capital One Arena","Washington, DC",0.49,"https://www.espn.com/mens-college-basketball/game/_/gameId/401822894"],
 ["Hulman Center","Terre Haute, IN",0.49,"https://gosycamores.com/news/2024/4/6/basketball-schertz-resigns-as-indiana-state-head-mens-basketball-coach.aspx"],
 ["Thomas & Mack Center","Las Vegas, NV",0.51,"https://unlvrebels.com/news/2025/10/16/mens-basketball-basketball-court-at-thomas-mack-center-to-be-rededicated-in-honor-of-jerry-and-lois-tarkanian.aspx"],
 ["Viejas Arena","San Diego, CA",0.45,"https://medium.com/jms-reports/san-diego-the-sports-city-that-once-was-and-can-be-2802865ae04f"],
 ["Hinkle Fieldhouse","Indianapolis, IN",0.52,"https://www.espn.com/womens-college-basketball/playbyplay/_/gameId/401825640"],
 ["Lenovo Center","Raleigh, NC",0.48,"https://seatgeek.com/ncaa-basketball-tickets/acc"],
 ["Fifth Third Arena","Cincinnati, OH",0.45,"https://www.skanska.com/us/en/construction/buildings/sports/fifth-third-arena-renovation"],
 ["Purcell Pavilion","Notre Dame, IN",0.53,"https://www.espn.com/womens-college-basketball/game/_/gameId/401819662/north-carolina-notre-dame"],
 ["John M. Belk Arena","Davidson, NC",0.36,"https://davidsonwildcats.com/news/2018/10/1/mens-basketball-mini-packs-and-individual-game-tickets-now-on-sale"],
 ["Pete Maravich Assembly Center","Baton Rouge, LA",0.54,"https://lsusports.net/news/2023/10/25/lsu-basketball-non-conference-single-game-sec-mini-plans-now-on-sale-for-2023-24-season/"],
 ["Welsh-Ryan Arena","Evanston, IL",0.45,"https://nusports.com/news/2025/9/18/northwestern-announces-2025-26-mens-basketball-big-ten-schedule"],
 ["Mizzou Arena","Columbia, MO",0.51,"https://www.thetelegraph.com/sports/article/dennis-gates-invites-espn-college-gameday-mizzou-20210376.php"],
 ["T-Mobile Arena","Las Vegas, NV",0.48,"https://goduke.com/news/2021/3/5/mens-basketball-duke-gonzaga-to-clash-on-black-friday-in-las-vegas"],
 ["Ford Field","Detroit, MI",0.5,"https://www.wxyz.com/news/ford-field-to-host-2027-ncaa-final-four"]
]
export const venueNames=['Home court','Neutral site','March Madness','Conference']
export function venue(team,kind=0){
 const school=current.find(s=>s.abbr===team.abbr)
 const index=kind===1||kind===3?48:kind===2?49:school.id
 const [name,city,stands,credit]=buildings[index]
 const photo=arenas.has(index)?'img/arenas/'+index+'.webp':'img/stands.webp'
 const look=kind===3?{color:'#14294a',trim:'#ecb242',school:'Conference',nick:'Championship',abbr:'CONF'}:kind===2?{color:'#188579',trim:'#d79f56',school:'Final Four',nick:'Detroit 2027',abbr:'DET'}:
  kind===1?{color:'#364258',trim:'#ff6b24',school:'CBB Live',nick:'Las Vegas',abbr:'CBB'}:team
 return {accuracy:'approximation',season:'2026–27 unverified',rights:'commercial clearance pending',reference:index===0?'https://fightingillini.com/documents/download/2026/11/8/1-Media_001-010.pdf':credit,layout:layout(team.abbr,kind),name,city,stands,credit,photo,thumb:index===0?'img/arenas/illinois.jpg':photo,kind,
  label:venueNames[kind],id:school.id,color:look.color,trim:look.trim,school:look.school,nick:look.nick,abbr:look.abbr}
}
