import { START, MIN, MAX, MONTH, SIDEREAL, mod, clamp, fromUTC, seasonTime, asDate, formatDate, formatTime } from './astro.js'

export const headings=['太阳系漫游','地月系统','四季变化','昼夜与时差','月相与潮汐','日食与月食']
export const nav=['太阳系','地月系统','四季变化','昼夜时差','月相潮汐','日食月食']
export const modes={
  diagram:['示意比例','展开初始方位，按公转周期运行'],
  orbit:['日期星位','按所选日期估算方位，压缩距离'],
  distance:['真实距离','轨道线性等比例，天体放大显示'],
  size:['直径对比','按平均直径等比例排列天体'],
}
export const subtitles=[
  ['八大行星','加入太阳','岩质天体'],
  ['同步自转','假如不自转','真实比例'],
  ['公转视角','光照视角'],
  ['昼夜交替','世界时钟'],
  ['月相变化','潮汐原理'],
  ['日食','月食'],
]
export const defaultView={zoom:1,yaw:0,pitch:0,top:false,hover:-1}
export const initialLayers={labels:true,paths:true,belt:true,axes:false,values:false}
export const regularSpeeds=[
  [1/1440,'1 分 / 秒'],[1/24,'1 时 / 秒'],[.25,'6 时 / 秒'],[1,'1 天 / 秒'],
  [7,'7 天 / 秒'],[30,'30 天 / 秒'],[90,'90 天 / 秒'],[365.25,'1 年 / 秒'],
]
const hourSpeeds=[[1/86400,'实时'],[1/1440,'1 分 / 秒'],[1/240,'6 分 / 秒'],[1/48,'30 分 / 秒'],[1/24,'1 时 / 秒'],[.125,'3 时 / 秒'],[.25,'6 时 / 秒'],[.5,'12 时 / 秒']]
const lunarSpeeds=[[1/1440,'1 分 / 秒'],[1/24,'1 时 / 秒'],[.125,'3 时 / 秒'],[.25,'6 时 / 秒'],[.5,'12 时 / 秒'],[1,'1 天 / 秒'],[2,'2 天 / 秒'],[4,'4 天 / 秒']]
const eclipseSpeeds=[.5,1,2,4,6,8,12,20].map(x=>[x,x+'% / 秒'])
export const speeds=m=>m.scene===5?eclipseSpeeds:m.scene===3?hourSpeeds:[1,4].includes(m.scene)?lunarSpeeds:regularSpeeds
export function initial(scene=0){
  return {scene,sub:0,focus:null,mode:'diagram',lines:true,layers:{...initialLayers},
    city:0,other:2,lat:40,variant:0,loaded:false,playing:false,
    speed:[3,4,4,4,5,4][scene],
    t:[START,2,seasonTime(2026,1),fromUTC(2026,6,21,4),MONTH/4,50][scene],
    ...defaultView}
}
export function timeLabel(m){
  if(m.scene===3)return formatTime(m.t)+' UTC'
  if(m.scene===5)return '食程 '+Math.round(m.t)+'%'
  if(m.scene===4||m.scene===1)return '第 '+mod(m.t,m.scene===1?SIDEREAL:MONTH).toFixed(1)+' 天'
  return formatDate(m.t).replaceAll('-','.')
}
export function advance(m,amount){
  m.t+=amount
  if(m.scene===5){
    m.t=clamp(m.t,0,100)
    if(m.t===100||m.t===0)m.playing=false
  } else if(m.scene===1||m.scene===4){
    // Keep the solar direction and spin continuous over successive months.
  } else if(m.t>MAX||m.t<MIN){
    m.t=clamp(m.t,MIN,MAX);m.playing=false
  }
}
export const step=m=>[1,1,7,1/24,1,5][m.scene]
export const setSeason=(m,k)=>({playing:false,t:seasonTime(asDate(m.t).getUTCFullYear(),k)})
export function selectPlanet(m,id){
  return {...defaultView,focus:id,playing:false,lines:true,speed:id===0?3:id===1||id===2?4:1}
}
export function selectView(m){
  if(m.scene===0&&m.focus===null&&m.mode!=='size')return {...defaultView,top:!m.top}
  if(m.scene===1||m.scene===4)return {...defaultView,pitch:m.top?0:m.scene===1?.55:-.92,top:!m.top}
  return {...defaultView,pitch:m.top?0:1.22,top:!m.top}
}
