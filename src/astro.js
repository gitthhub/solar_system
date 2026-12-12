// JPL, Approximate Positions of the Planets, Table 1. Ecliptic J2000.
// Each pair of rows gives [a, e, I, L, longitude of perihelion, node]
// and its change per Julian century. Units are AU and degrees.
export const elements = [
  null,
  [[.38709927,.20563593,7.00497902,252.2503235,77.45779628,48.33076593],
   [.00000037,.00001906,-.00594749,149472.67411175,.16047689,-.12534081]],
  [[.72333566,.00677672,3.39467605,181.9790995,131.60246718,76.67984255],
   [.00000390,-.00004107,-.00078890,58517.81538729,.00268329,-.27769418]],
  [[1.00000261,.01671123,-.00001531,100.46457166,102.93768193,0],
   [.00000562,-.00004392,-.01294668,35999.37244981,.32327364,0]],
  [[1.52371034,.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891],
   [.00001847,.00007882,-.00813131,19140.30268499,.44441088,-.29257343]],
  [[5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909],
   [-.00011607,-.00013253,-.00183714,3034.74612775,.21252668,.20469106]],
  [[9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448],
   [-.0012506,-.00050991,.00193609,1222.49362201,-.41897216,-.28867794]],
  [[19.18916464,.04725744,.77263783,313.23810451,170.9542763,74.01692503],
   [-.00196176,-.00004397,-.00242939,428.48202785,.40805281,.04240589]],
  [[30.06992276,.00859048,1.77004347,-55.12002969,44.96476227,131.78422574],
   [.00026291,.00005105,.00035372,218.45945325,-.32241464,-.00508664]],
]
export const DEG = Math.PI / 180
export const TAU = 2 * Math.PI
export const AU = 149597870.7
export const MONTH = 29.53059
export const SIDEREAL = 27.32166
export const DAY = 86400000
export const J2000 = Date.UTC(2000,0,1,12)
export const fromUTC = (y,m,d,h=0) => (Date.UTC(y,m-1,d,h) - J2000) / DAY
export const asDate = t => new Date(Math.round(t * DAY + J2000))
export const START = fromUTC(2026,12,12)
export const MIN = fromUTC(1800,1,1)
export const MAX = fromUTC(2050,12,31,23)+59/1440
export const clamp = (v,a,b)=>Math.min(Math.max(a,v),b)
export const mod = (a,b)=> ((a%b)+b)%b
export const pad = n=>String(n).padStart(2,'0')
export const formatDate = t=>asDate(t).toISOString().slice(0,10)
export const formatTime = t=>asDate(t).toISOString().slice(11,16)
export const number = n=>Math.round(n).toLocaleString('en-US')

// Mean radii in km, sidereal spin and orbital period in days.
// Tilts above 90° express retrograde spin. Use the positive period about
// the tilted pole, or the signed period about its north-pointing opposite.
export const bodies = [
  ['太阳','SUN','sun','G 型主序星',695700,25.05,0,7.25,274,1988400,
    '太阳的能量来自核心的核聚变。它是气体和等离子体组成的恒星，赤道自转一周约需 25 天，两极附近则要约 35 天。'],
  ['水星','MERCURY','mercury','类地行星',2439.4,58.6462,87.969,0.034,3.70,.3301,
    '水星每绕太阳两圈就自转三圈。它的一个太阳日约为 176 个地球日，比它的一年还要长。'],
  ['金星','VENUS','venus_atmosphere','类地行星',6051.8,-243.018,224.701,177.36,8.87,4.867,
    '金星自转极慢，方向也与地球相反。从表面看，太阳从西方升起。浓厚的二氧化碳大气使它成为最热的行星。'],
  ['地球','EARTH','earth_daymap','类地行星',6371.0084,.99726968,365.256,23.44,9.80,5.97217,
    '相对遥远恒星，地球约 23 小时 56 分自转一周。由于同时在公转，它还要再转约 4 分钟才迎来下一个太阳正午。'],
  ['火星','MARS','mars','类地行星',3389.5,1.02595676,686.98,25.19,3.71,.6417,
    '火星表面的氧化铁呈现出红褐色。它的自转轴倾角与地球相近，也有四季，但一年约为地球的 1.88 倍。'],
  ['木星','JUPITER','jupiter','气态巨行星',69911,.41354,4332.59,3.13,24.79,1898.125,
    '木星体积最大，自转却最快，一天不足 10 小时。交替的明暗云带随大气流动，大红斑是一场持续了数百年的风暴。'],
  ['土星','SATURN','saturn','气态巨行星',58232,.44401,10759.22,26.73,10.44,568.317,
    '土星环由无数冰粒和岩屑组成，越靠近土星的颗粒绕行越快。拖动视角，从侧面感受光环有多薄。'],
  ['天王星','URANUS','uranus','冰巨行星',25362,-.71833,30687.15,97.77,8.87,86.81,
    '天王星几乎躺在轨道面上滚动。一次公转约需 84 年，极区连续白昼或黑夜最长可达约 42 个地球年。'],
  ['海王星','NEPTUNE','neptune','冰巨行星',24622,.67125,60190,28.32,11.15,102.409,
    '海王星接收的阳光只有地球附近的约九百分之一。它的大气中仍有强烈风暴，风速可超过每小时 2,000 千米。'],
  ['月球','MOON','moon','地球的天然卫星',1737.4,SIDEREAL,SIDEREAL,6.68,1.62,.07346,
    '月球绕地球一周和自转一周用时相同，因此总是大致以同一面朝向地球。月球背面也会被阳光照亮。'],
].map(([name,en,map,type,r,spin,period,tilt,g,mass,story],id)=>({
  id,name,en,map,type,r,spin,period,tilt,g,mass,story, a:elements[id]?.[0][0] || 0,
}))
export const planets = bodies.slice(1,9)

export function solveKepler(M,e){
  let E=M
  for (let j=0;j<6;j++) E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E))
  return E
}

// Return position as a function of eccentric anomaly, also used to draw
// the actual ellipse. Screen projection is separate from orbital geometry.
export function orbit(id,days) {
  const [values,rates]=elements[id]
  let [a,e,i,l,peri,node]=values.map((v,j)=>v+rates[j]*days/36525)
  const E=solveKepler(mod((l-peri)*DEG,TAU),e)
  const w=(peri-node)*DEG
  i*=DEG
  node*=DEG
  const ci=Math.cos(i), si=Math.sin(i),cw=Math.cos(w), sw=Math.sin(w)
  const cn=Math.cos(node), sn=Math.sin(node),minor=a*Math.sqrt(1-e*e)
  const point=(u=E)=>{
    const x=a*(Math.cos(u)-e),y=minor*Math.sin(u)
    const p=cw*x-sw*y, q=sw*x+cw*y
    return [cn*p-sn*ci*q,sn*p+cn*ci*q,si*q]
  }
  const distance=a*(1-e*Math.cos(E))
  return {a,e,E,point,distance,speed:29.7847*Math.sqrt(2/distance-1/a)}
}

// Approximate apparent ecliptic longitude, declination, equation of time
// and Greenwich longitude of the subsolar point from mean solar elements.
export function sunlight(day) {
  const g=(357.529+.98560028*day)*DEG, L=280.459+.98564736*day
  const lon=mod(L+1.915*Math.sin(g)+.020*Math.sin(2*g),360)
  const e=(23.439-.00000036*day)*DEG
  const ra=Math.atan2(Math.cos(e)*Math.sin(lon*DEG),Math.cos(lon*DEG))/DEG
  const dec=Math.asin(Math.sin(e)*Math.sin(lon*DEG))/DEG
  const eq=mod(L-ra+180,360)-180
  const sub=mod(180-day*360-eq,360)-180
  return {dec,lon,sub,eq}
}
export function seasonTime(year,k) {
  let d=fromUTC(year,3+3*k,21,12)
  for(let i=0;i<4;i++) d-=(mod(sunlight(d).lon-90*k+180,360)-180)/.9856
  return d
}
export function daylight(lat,dec) {
  if(Math.abs(dec)<1e-7)return 12
  const cosH=-Math.tan(lat*DEG)*Math.tan(dec*DEG)
  return Math.acos(clamp(cosH,-1,1))*24/Math.PI
}
export function solarAltitude(day,lat,longitude){
  const {dec,sub}=sunlight(day)
  const p=lat*DEG, d=dec*DEG
  return Math.asin(clamp(Math.sin(p)*Math.sin(d)+Math.cos(p)*Math.cos(d)*Math.cos((longitude-sub)*DEG),-1,1))/DEG
}
export const cities=[
  ['北京',39.9,116.4,'Asia/Shanghai'],['伦敦',51.51,-.13,'Europe/London'],
  ['纽约',40.71,-74,'America/New_York'],['悉尼',-33.87,151.21,'Australia/Sydney'],
  ['东京',35.68,139.69,'Asia/Tokyo'],['巴黎',48.86,2.35,'Europe/Paris'],
  ['洛杉矶',34.05,-118.24,'America/Los_Angeles'],['新德里',28.61,77.21,'Asia/Kolkata'],
  ['开普敦',-33.92,18.42,'Africa/Johannesburg'],['雷克雅未克',64.15,-21.94,'Atlantic/Reykjavik'],
  ['新加坡',1.35,103.82,'Asia/Singapore'],['乌鲁木齐',43.83,87.62,'Asia/Shanghai'],
  ['圣保罗',-23.55,-46.63,'America/Sao_Paulo'],['奥克兰',-36.85,174.76,'Pacific/Auckland'],
  ['檀香山',21.31,-157.86,'Pacific/Honolulu'],['特罗姆瑟',69.65,18.96,'Europe/Oslo'],
]
const formatters = new Map()
export function cityInfo(t,index){
  const [name,lat,lng,zone]=cities[index]
  if(!formatters.has(zone)){
    formatters.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,hourCycle:'h23',
      year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}))
  }
  const data=Object.fromEntries(formatters.get(zone).formatToParts(asDate(t)).map(p=>[p.type,p.value]))
  const offset=Math.round((fromUTC(+data.year,+data.month,+data.day,+data.hour)+data.minute/1440-
    Math.floor((asDate(t).getTime()-J2000)/60000)/1440)*1440)
  const utc='UTC'+(offset>=0?'+':'−')+Math.floor(Math.abs(offset)/60)+(offset%60?':'+pad(Math.abs(offset)%60):'')
  return {name,offset,utc,time:data.hour+':'+data.minute,date:data.month+'/'+data.day,alt:solarAltitude(t,lat,lng)}
}
export function phaseInfo(t) {
  const age=mod(t,MONTH), angle=age*TAU/MONTH
  const q=mod(Math.round(age*8/MONTH),8)
  const major=mod(Math.round(age*4/MONTH),4)
  const near=Math.abs(age*4/MONTH-Math.round(age*4/MONTH))<.04
  const index=near ? major*2 : 1+2*Math.floor(age*4/MONTH)
  const fraction=(1-Math.cos(angle))/2
  const names=['新月','蛾眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月']
  return {age,angle,index,name:names[index],fraction,major:near?major:-1,nearest:q}
}
// The tide-generating potential varies as mass / distance^3.
// Combine the two semidiurnal harmonics in a frame facing the Sun.
export function tideInfo(t){
  const {angle}=phaseInfo(t)
  const x=Math.cos(2*angle)+.46, y=Math.sin(2*angle)
  const range=Math.hypot(x,y)/1.46
  const level=(Math.cos(2*(TAU*t-angle))+.46*Math.cos(2*TAU*t))/1.46
  return {bearing:Math.atan2(y,x)/2,range,level}
}
