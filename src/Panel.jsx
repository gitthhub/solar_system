import { useLayoutEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, Axis3D, Clock3, Earth, Eye, Focus, Moon, Orbit, Sun, Waves, X } from 'lucide-react'
import { bodies, orbit, number, AU, mod, MONTH, SIDEREAL, sunlight, solarAltitude, daylight, cities, cityInfo, phaseInfo, tideInfo, formatDate, formatTime, asDate, fromUTC, pad } from './astro.js'
import { setSeason, selectPlanet, defaultView } from './model.js'
import { eclipse } from './eclipse.js'
import { drawInset } from './lessons.js'

export function Range({label,min=0,max,step=.01,value,onChange}){
  return <input aria-label={label} type="range" min={min} max={max} step={step} value={value}
    onChange={e=>onChange(Number(e.target.value))} style={{'--level':100*(value-min)/(max-min)+'%'}}/>
}
export function Choices({list,value,select,className='choices'}){
  return <div className={className}>{list.map((s,k)=>
    <button key={s} aria-pressed={value===k} onClick={()=>select(k)}>{s}</button>)}</div>
}
function Inset({m,small=false}){
  const ref=useRef()
  useLayoutEffect(()=>{
    const el=ref.current
    const draw=()=>{
      const w=el.clientWidth,h=el.clientHeight,ratio=Math.min(devicePixelRatio,2)
      if(!w||!h||!m.loaded)return
      if(el.width!==Math.round(w*ratio)||el.height!==Math.round(h*ratio)){
        el.width=w*ratio;el.height=h*ratio
      }
      const ctx=el.getContext('2d')
      ctx.setTransform(ratio,0,0,ratio,0,0)
      drawInset(ctx,m,w,h)
    }
    draw()
    const ob=new ResizeObserver(draw);ob.observe(el)
    return ()=>ob.disconnect()
  },[m])
  return <canvas ref={ref} className={'inset'+(small?' short':'')} aria-label={m.scene===5?'食象示意':m.sub?'观测点潮位变化':'月球的向阳面'}/>
}
function Readings({rows}){
  return <dl>{rows.map(([k,d])=><div key={k}><dt>{k}</dt><dd>{d}</dd></div>)}</dl>
}
function Heading({icon:Icon,children}){return <h2><Icon/>{children}</h2>}
function Stats({title,children}){return <div className="stats"><strong>{title}</strong><span>{children}</span></div>}
function Toggle({active,label,toggle}){
  return <button className="toggle" aria-pressed={active} onClick={toggle}><Axis3D/>{label}<i/></button>
}

function Planet({m,update,go}){
  const b=bodies[m.focus],info=b.a?orbit(b.id,m.t):null
  const spin=Math.abs(b.spin)
  const rows=[['平均直径',number(b.r*2)+' km'],['直径比地球',(b.r/6371).toFixed(2)+' 倍'],
    ['自转周期',(spin<2?(24*spin).toFixed(2)+' 小时':spin.toFixed(2)+' 天')+(b.spin<0?' · 逆行':'')],
    ['自转轴倾角',b.tilt+'°']]
  if(b.period)rows.push(['公转周期',b.period>=1000?(b.period/365.25).toFixed(2)+' 年':b.period.toFixed(2)+' 天'])
  if(info){
    rows.push(['轨道半长轴',b.a.toFixed(3)+' AU'],['离心率',info.e.toFixed(4)])
    if(m.mode==='orbit'||m.mode==='distance'){
      rows.push(['当前日距',info.distance.toFixed(3)+' AU'],['轨道速度',info.speed.toFixed(2)+' km/s'])
    }else rows.push(['近日点 / 远日点',[(1-info.e)*b.a,(1+info.e)*b.a].map(n=>n.toFixed(2)).join(' / ')+' AU'])
  }else if(b.id===9)rows.push(['地月平均距离','384,400 km'])
  rows.push(['表面重力',b.g+' m/s²'],['质量比地球',(b.mass/5.97217).toLocaleString('zh-CN',{maximumSignificantDigits:4})+' 倍'])
  const close=()=>update({...defaultView,focus:null,speed:3})
  return <>
    <div className="planet-title"><div><h2>{b.name}<small>{b.en}</small></h2><span>{b.type}</span></div>
      <button aria-label="关闭天体详情" onClick={close}><X/></button></div>
    <p>{b.story}</p>
    <Readings rows={rows}/>
    <Toggle label="自转轴与赤道" active={m.lines} toggle={()=>update({lines:!m.lines})}/>
    <div className="around">
      <button onClick={()=>update(selectPlanet(m,mod(b.id-1,10)))}><ArrowLeft/>{bodies[mod(b.id-1,10)].name}</button>
      {(b.id===3||b.id===9)&&<button className="text-accent" onClick={()=>go(1)}>地月系统</button>}
      <button onClick={()=>update(selectPlanet(m,(b.id+1)%10))}>{bodies[(b.id+1)%10].name}<ArrowRight/></button>
    </div>
  </>
}
function EarthMoon({m,update}){
  const n=mod(m.t,SIDEREAL)
  const synchronous=m.sub!==1
  return <>
    <Heading icon={Orbit}>{['总是同一面','如果月球不自转','地月的真实尺度'][m.sub]}</Heading>
    <Stats title={(360*n/SIDEREAL).toFixed(1)+'°'}>绕地球公转 · 已过 {n.toFixed(2)} 天</Stats>
    <p>{[
      '青色圆点标记月面上的同一位置。月球每公转一周，也沿同一方向自转一周，所以这个点始终朝向地球。这个现象叫潮汐锁定。',
      '现在固定月球相对远方恒星的方向。把进度从起点拉到半圈，观察标记转到背离地球的一侧。此时地球上的人会看到月球背面。',
      '地月中心的平均距离约等于 30.2 个地球直径。此处半径与间距共用同一比例。试着切到俯视角，消除透视缩短。'
    ][m.sub]}</p>
    <Readings rows={m.sub===2?[
      ['地球直径','12,742 km'],['月球直径','3,475 km'],['平均中心距','384,400 km'],['光单程用时','约 1.28 秒']
    ]:[['月球自转角',synchronous?(n/SIDEREAL*360).toFixed(1)+'°':'0°'],['恒星月','27.32 天'],['朔望月','29.53 天'],['月轨倾角','约 5.15°']]}/>
    <p className="note">{m.sub===2?'以地球为参照，示意平均圆轨道。':'地月系统也在绕太阳运动。月球回到相同月相，还需要多走约 2.2 天。'}</p>
    <Choices list={['起点','¼ 圈','半圈','¾ 圈']} value={Math.abs(n/SIDEREAL*4-Math.round(n/SIDEREAL*4))<.02?Math.round(n/SIDEREAL*4):-1} select={k=>update({playing:false,t:SIDEREAL*k/4})}/>
    <Range label="月球公转进度" max={SIDEREAL} value={n} onChange={t=>update({playing:false,t:Math.min(t,SIDEREAL-.001)})}/>
  </>
}
const latitudeName=lat=>Math.abs(lat)<.05?'赤道 0°':Math.abs(lat).toFixed(1)+'°'+(lat>0?' N':lat<0?' S':'')
function Seasons({m,update}){
  const {dec,lon}=sunlight(m.t)
  const current=Math.floor(lon/90)%4
  const day=daylight(m.lat,dec)
  const polarHorizon=Math.abs(m.lat)===90&&Math.abs(dec)<1e-7
  const close=Math.abs(lon/90-Math.round(lon/90))<.015?Math.round(lon/90)%4:-1
  const k=close<0?current:close
  return <>
    <Heading icon={Sun}>地轴与阳光</Heading>
    <Stats title={(close>=0?['春分','夏至','秋分','冬至'][k]+' · ':'')+'北半球'+['春季','夏季','秋季','冬季'][k]}>
      太阳直射 {latitudeName(dec)}　南半球{['秋季','冬季','春季','夏季'][k]}</Stats>
    <p>{m.sub===0?'地轴相对轨道面的垂线倾斜约 23.44°，一年内朝向几乎不变。图中四个位置代表同一颗地球在不同季节的样子。':
    '青线标出所选纬度，金点是太阳直射点。太阳越高，同一束光照亮的面积越小，地面单位面积得到的能量就越多。'}</p>
    <Choices list={['春分','夏至','秋分','冬至']} value={close} select={k=>update(setSeason(m,k))}/>
    <div className="between"><span>观测纬度</span><b>{latitudeName(m.lat)}</b></div>
    <Range min={-90} max={90} step={.5} value={m.lat} label="观测纬度" onChange={lat=>update({lat})}/>
    {polarHorizon?<p className="highlight">极点处太阳中心贴近地平线。</p>:<Readings rows={[[day>=24?'极昼':day<=0?'极夜':'白昼时长',Math.floor(Math.round(day*60)/60)+' 小时 '+Math.round(day*60)%60+' 分'],
      ['正午太阳高度',(90-Math.abs(m.lat-dec)).toFixed(1)+'°'],['夜晚时长',(24-day).toFixed(2)+' 小时']]}/>}
    <p className="note">试一试，将纬度调到北纬 70°，比较夏至和冬至。日长忽略大气折射和太阳视直径。</p>
  </>
}

function DayNight({m,update}){
  const A=cityInfo(m.t,m.city),B=cityInfo(m.t,m.other),minutes=A.offset-B.offset
  const diff=Math.abs(minutes),frac=mod(m.t+.5,1)
  const sy=sunlight(m.t)
  const choose=(a,b)=>update({city:a,other:b,...defaultView})
  const setClock=u=>update({playing:false,t:Math.floor(m.t+.5)-.5+u})
  return <>
    <Heading icon={Clock3}>{m.sub?'同一刻，不同地点':'追踪晨昏线'}</Heading>
    <p>{m.sub?'平均太阳时每向东 15° 约早 1 小时。法定时区由各地规定，并可随夏令时改变。图中经线按 15° 间隔绘制。':
      '地球自西向东自转，面向太阳的一半是白天。观察城市标记如何穿过晨昏线。背向观察者的城市会暂时隐藏。'}</p>
    {[[A,m.city],[B,m.other]].map(([info,j],k)=><div key={k} className="city">
      <div><select aria-label={k?'对比城市':'观测城市'} value={j} onChange={e=>{
        const i=Number(e.target.value)
        if(i===m.city||i===m.other)choose(m.other,m.city)
        else if(k)choose(m.city,i)
        else choose(i,m.other)
      }}>{cities.map(([s],i)=><option key={s} value={i}>{s}</option>)}</select><span>{info.utc}</span></div>
      <div><b>{info.time}</b><span>{info.date} · {info.alt>=0?'白昼':'夜晚'}</span></div>
    </div>)}
    <p className="highlight">{minutes===0?A.name+'与'+B.name+'法定时间相同':A.name+'比'+B.name+(minutes>0?'快 ':'慢 ')+Math.floor(diff/60)+' 小时'+(diff%60?' '+diff%60+' 分':'')}</p>
    <div className="between"><span>{formatDate(m.t)}</span><b>{formatTime(m.t)} UTC</b></div>
    <Range label="世界时" max={1439} step={1} value={Math.floor(frac*1440+1e-6)} onChange={val=>setClock(val/1440)}/>
    <Readings rows={[[A.name+'太阳高度',A.alt.toFixed(1)+'°'],['太阳直射经度',Math.abs(sy.sub).toFixed(1)+(sy.sub>0?'° E':'° W')]]}/>
    <Toggle active={m.lines} label="经线与地轴" toggle={()=>update({lines:!m.lines})}/>
  </>
}
const phaseStories=[
  '月球在太阳方向附近，向阳面背对地球，通常看不到月面。只有靠近月轨交点，月影才可能落在地球上。',
  '日落后望向西方，可以看到一弯细月。月球离太阳的视角逐渐增大，亮面也一天比一天宽。',
  '从地球看，月球与太阳的方向相差约 90°。以月球北极朝上为例，右半边明亮。上弦月约在正午升起，午夜落下。',
  '月球逐渐移向与太阳相反的方向。此时亮面超过一半，入夜时很容易看到这轮渐圆的月亮。',
  '地球位于太阳与月球之间，几乎整个向阳面都能被我们看到。满月大约在日落时升起，日出时落下。',
  '满月过后，月球在天空中升起得越来越晚。地球上能看到的亮面逐日缩小，仍超过月面的半数。',
  '月球走完约四分之三个朔望周期。此时与太阳的方向又相差约 90°，亮起的是与上弦月相反的一半。',
  '天亮前望向东方，可见一弯残月。月球逐渐靠近太阳所在的方向，不久又将迎来新月。'
]
function Phases({m,update}){
  const {name,index,age,fraction,major}=phaseInfo(m.t)
  const {range,level}=tideInfo(m.t)
  return <>
    <Heading icon={m.sub?Waves:Eye}>{m.sub?'观测点的潮位':'从地球看月球'}</Heading>
    <div className="visual">
      <Inset m={m} small={!!m.sub}/>
      {m.sub?<Stats title={range>.95?'接近大潮':range<.45?'接近小潮':'潮差变化中'}>
        {name} · 相对潮差 {Math.round(range*100)}%</Stats>:
        <Stats title={name}>月龄 {age.toFixed(1)} 天 · 亮面 {(fraction*100).toFixed(0)}%</Stats>}
    </div>
    {m.sub?<><p>月球对地球近侧和远侧的引力不同，使两侧海面都相对隆起。新月、满月时日月引潮作用叠加，两次弦月时部分抵消。</p>
      <p className="note">金点随地球自转。曲线展示前后各约 12 小时的理想潮位，当前为 {level.toFixed(2)}。现实潮时还受水深、海岸形状等影响。</p></>:
      <p>{phaseStories[index]}</p>}
    <Choices list={['新月','上弦','满月','下弦']} value={major} select={k=>update({playing:false,t:k*MONTH/4})}/>
    <Range label="月龄" max={MONTH} value={age} onChange={t=>update({playing:false,t:Math.min(t,MONTH-.001)})}/>
  </>
}
function Eclipses({m,update}){
  const {lunar,status}=eclipse(m)
  const variants=lunar?['月全食','月偏食','错开']:['日全食','日偏食','日环食','错开']
  const keys=lunar?[0,1,3]:[0,1,2,3]
  const stories=lunar?[
    '满月靠近交点时，月球能完全进入地球本影。地球大气让部分红光折射进本影，月面会呈现铜红色。',
    '月球只有一部分进入地球本影。注意暗区的弧形边缘，它来自地球投向太空的影子。','',
    '即使是满月，月球也可能从地影上方或下方经过。月球轨道相对地球轨道倾斜约 5.15°。'
  ]:[
    '新月靠近交点时，月球的影子可能扫过地球。本影内可见日全食，半影内只能见到日偏食。',
    '从选定地点看，月球只遮住一部分太阳。不同地点在同一次日食里看到的遮挡程度也不同。',
    '月球离地球较远时，视直径可能比太阳小。本影尖端未到地面，伪本影中的观测者能看见一圈亮环。',
    '月球轨道相对地球轨道倾斜约 5.15°，大多数新月会从太阳上方或下方经过，月影也会错过地球。'
  ]
  return <>
    <Heading icon={lunar?Moon:Sun}>从地面看{lunar?'月球':'太阳'}</Heading>
    <div className="visual">
      <Inset m={m} small/>
      <Stats title={status}>{lunar?'太阳 → 地球 → 月球':'太阳 → 月球 → 地球'}</Stats>
    </div>
    <Choices list={variants} value={keys.indexOf(m.variant)} select={k=>update({variant:keys[k],t:50,playing:false})}/>
    <p>{stories[m.variant]}</p>
    <Range label="食程进度" max={100} step={.1} value={m.t} onChange={t=>update({t,playing:false})}/>
    <div className="between time-ticks">{['接近','食甚附近','远离'].map((s,k)=><button key={s} onClick={()=>update({t:k*50,playing:false})}>{k===1&&m.variant===3?'最近':s}</button>)}</div>
    <Toggle active={m.lines} label="标记影区" toggle={()=>update({lines:!m.lines})}/>
    {!lunar&&<p className="note warn">观测太阳须使用合格的专用日食眼镜。普通墨镜不能保护眼睛。</p>}
  </>
}
export default function Panel(props){
  const {m,collapsed,hide}=props
  const Content=m.focus!==null?Planet:[null,EarthMoon,Seasons,DayNight,Phases,Eclipses][m.scene]
  if(!Content)return null
  return <aside className={'panel glass'+(collapsed?' collapsed':'')} key={m.scene+'-'+m.focus+'-'+m.sub}>
    <button className="grip" aria-label={collapsed?'展开讲解':'收起讲解'} onClick={hide}><span/></button>
    <div className="panel-body"><Content {...props}/></div>
  </aside>
}
