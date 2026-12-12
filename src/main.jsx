import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {createRoot} from 'react-dom/client'
import { BookOpen, Check, ChevronDown, ChevronLeft, Layers, Ruler, LocateFixed, Maximize, Minimize, Plus, Minus,
  Mouse, Info, Calendar, SkipBack, SkipForward, Play, Pause, RotateCcw, Orbit, Timer, List, Telescope, Table2 } from 'lucide-react'
import { clamp, bodies, SIDEREAL, MONTH, DAY, J2000, MAX, MIN, formatDate, formatTime, mod } from './astro.js'
import { Stage } from './Stage.jsx'
import { logo } from './paint.js'
import Panel,{Choices,Range} from './Panel.jsx'
import Guide from './Guide.jsx'
import Comparison from './Comparison.jsx'
import { initial, defaultView, subtitles, headings, nav, modes, speeds, step, advance, timeLabel, selectView, selectPlanet } from './model.js'
import './styles.css'

function IconButton({title,onClick,children,className='',...props}){
  return <button type="button" className={'icon '+className} title={title} aria-label={title} onClick={onClick} {...props}>{children}</button>
}
function Header({scene,go,open}){
  const [full,setFull]=useState(false)
  useEffect(()=>{
    const sync=()=>setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange',sync)
    return ()=>document.removeEventListener('fullscreenchange',sync)
  },[])
  const fullscreen=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
      else throw Error()
    }catch{open('fullscreen')}
  }
  return <header>
    <button className="brand" aria-label="星轨 ORBITA 首页" onClick={()=>go(0)}>
      <img src={logo} alt=""/><span><b>星轨</b><small>ORBITA</small></span>
    </button>
    <nav aria-label="演示主题">
      {nav.map((s,k)=><button key={s} aria-current={scene===k?'page':undefined} onClick={()=>go(k)}>{s}</button>)}
    </nav>
    <div className="actions">
      <button className="guide-link" onClick={()=>open('guide')}><BookOpen/>讲解指南</button><i className="divider"/>
      <IconButton title={full?'退出全屏':'全屏'} onClick={fullscreen}>{full?<Minimize/>:<Maximize/>}</IconButton>
    </div>
  </header>
}

function Menu({kind,name,icon,menu,open,children,extra=''}){
  return <div className={'menu '+kind+' '+extra}>
    <button className="menu-trigger" aria-expanded={menu===kind} onClick={()=>open(menu===kind?'':kind)}>{icon}{name}<ChevronDown className="chev"/></button>
    {menu===kind&&<div className="popover glass">{children}</div>}
  </div>
}
function Finder({m,update,menu,open}){
  return <Menu name="天体列表" icon={<List/>} kind="finder" menu={menu} open={open}>
    <div className="planets">{bodies.map(b=><button key={b.id} aria-pressed={m.focus===b.id} onClick={()=>{update(selectPlanet(m,b.id));open('')}}>{b.name}</button>)}</div>
  </Menu>
}
function TitleTools({m,update,menu,open}){
  const patch=p=>{update(p);open('')}
  const heading=m.focus!==null?'天体特写':m.scene===0&&m.mode==='size'?'直径对比':headings[m.scene]
  const props={m,update,menu,open}
  const subSwitch=(sub)=>{
    const changes={sub,...defaultView}
    if(m.scene===5)Object.assign(changes,{t:50,variant:0,playing:false})
    if(m.scene===4)changes.speed=sub?1:5
    patch(changes)
  }
  return <div className="title-tools">
    <h1>{heading}</h1>
    <div className="under-title">
      {m.focus!==null?<><button className="glass small" onClick={()=>patch({focus:null,...defaultView,speed:3})}><ChevronLeft/>返回总览</button><Finder {...props}/></>:
        m.scene===0?<><Menu name={modes[m.mode][0]} kind="mode" icon={<Ruler/>} menu={menu} open={open}>
          {Object.entries(modes).map(([key,[s,desc]])=>
            <button key={key} aria-pressed={m.mode===key} onClick={()=>patch({mode:key,sub:0,...defaultView,playing:false})}>
              <span>{s}<small>{desc}</small></span>{key===m.mode&&<Check/>}
            </button>)}
          <div className="menu-rule"/>
          <button onClick={()=>open('table')}><span>行星数据对比</span><Table2/></button>
          <button onClick={()=>open('finder')}><span>选择天体</span><Telescope/></button>
        </Menu>
        {m.mode==='size'?<Choices className="segment glass" list={subtitles[0]} value={m.sub} select={subSwitch}/>:
          <Menu name="图层" kind="layers" menu={menu} open={open} icon={<Layers/>}>
            {Object.entries({labels:'天体名称',paths:'公转轨道',belt:'小行星带',axes:'自转轴',values:m.mode==='diagram'?'轨道半长轴':'实时日距'}).map(([key,s])=>
              <button key={key} className="toggle" aria-pressed={m.layers[key]} onClick={()=>update({layers:{...m.layers,[key]:!m.layers[key],...(key==='values'&&!m.layers.values?{labels:true}:{})}})}>{s}<i/></button>)}
            <div className="menu-rule"/><button onClick={()=>open('about')}><Info/>模型说明</button>
          </Menu>}
        {menu==='finder'&&<Finder {...props}/>}
        </>:<Choices className="segment glass" list={subtitles[m.scene]} value={m.sub} select={subSwitch}/>}
    </div>
  </div>
}
function ClockMenu({m,apply}){
  if([1,4,5].includes(m.scene)){
    const length=m.scene===1?SIDEREAL:m.scene===4?MONTH:100
    return <div className="clock-menu">
      <strong>{m.scene===5?'食程进度':m.scene===1?'恒星月 · 27.32 天':'朔望月 · 29.53 天'}</strong>
      <Choices list={m.scene===5?['起点','中点','终点']:['起点','¼ 圈','半圈','¾ 圈']} value={-1} select={k=>apply({t:length*k/(m.scene===5?2:4)})}/>
    </div>
  }
  const submit=e=>{
    e.preventDefault()
    const form=new FormData(e.target)
    const t=(Date.parse(form.get('date')+'T'+form.get('time')+':00Z')-J2000)/DAY
    if(Number.isFinite(t))apply({t:clamp(t,MIN,MAX)})
  }
  return <form className="clock-menu" onSubmit={submit}>
    <strong>模拟时间 · UTC</strong>
    <input aria-label="模拟日期" type="date" min="1800-01-01" max="2050-12-31" defaultValue={formatDate(m.t)} required name="date"/>
    <input aria-label="模拟时刻" type="time" defaultValue={formatTime(m.t)} required name="time"/>
    {m.scene===0&&m.mode==='diagram'&&<small>指定日期后切换到「日期星位」。</small>}
    <div><button type="button" onClick={()=>apply({t:clamp((Date.now()-J2000)/DAY,MIN,MAX)})}>此刻</button>
      <button className="primary" type="submit">应用</button></div>
  </form>
}
function Dock({m,menu,open,update,play,jump,reset}){
  const options=speeds(m)
  const apply=p=>{update({...p,...(m.scene===0&&m.mode==='diagram'?{mode:'orbit',...defaultView}:{}),playing:false});open('')}
  const unit=['1 天','1 天','7 天','1 小时','1 天','5%'][m.scene]
  return <div className="dock glass">
    <Menu icon={m.scene===5?<Timer/>:<Calendar/>} name={timeLabel(m)} kind="calendar" menu={menu} open={open}>
      <ClockMenu m={m} apply={apply}/>
    </Menu>
    <i className="divider"/>
    <div className="playback">
      <IconButton title={'后退 '+unit} onClick={()=>jump(-1)}><SkipBack fill="currentColor"/></IconButton>
      <IconButton title={m.playing?'暂停':'播放'} className="play" onClick={play}>
        {m.playing?<Pause strokeWidth={0} fill="currentColor"/>:<Play fill="currentColor"/>}
      </IconButton>
      <IconButton title={'前进 '+unit} onClick={()=>jump(1)}><SkipForward fill="currentColor"/></IconButton>
    </div>
    <i className="divider"/>
    <div className="rate">
      <div className="speed-range">
        <Range label="播放速度" value={m.speed} max={options.length-1} step={1} onChange={speed=>update({speed})}/>
        <div>{options.map(([k])=><i key={k}/>)}</div>
      </div>
      <Menu name={options[m.speed][1]} kind="speeds" menu={menu} open={open}>
        {options.map(([,s],speed)=><button key={s} aria-pressed={m.speed===speed} onClick={()=>{update({speed});open('')}}>{s}{m.speed===speed&&<Check/>}</button>)}
      </Menu>
    </div>
    <i className="divider"/>
    <IconButton title="重置当前演示" onClick={reset}><RotateCcw/></IconButton>
  </div>
}
function CameraTools({m,update}){
  const zoom=factor=>update({zoom:clamp(m.zoom*factor,.26,m.mode==='distance'&&m.focus===null?48:4.2)})
  return <div className="camera">
    <div className="glass">
      <IconButton title="放大" onClick={()=>zoom(1.26)}><Plus/></IconButton>
      <IconButton title="缩小" onClick={()=>zoom(1/1.26)}><Minus/></IconButton>
      <IconButton title="恢复视角" onClick={()=>update(defaultView)}><LocateFixed/></IconButton>
    </div>
    {m.scene!==5&&m.mode!=='size'&&<IconButton title={m.top?'返回默认视角':'切换观察角度'} className="glass" aria-pressed={m.top} onClick={()=>update(selectView(m))}><svg viewBox="0 0 30 24" stroke="currentColor" fill="none" strokeLinecap="round"><path d="M7 15A8.6 8.6 0 1 1 23 15 M8.5 17.4A8.5 8.5 0 0 0 21.5 17.4"/><path d="M5 11Q2 12 1 14 C-1 20 29 15 29 10 Q29 8 25 8"/></svg></IconButton>}
  </div>
}
function App(){
  const [m,setModel]=useState(()=>initial())
  const [menu,setMenu]=useState('')
  const [collapsed,setCollapsed]=useState(false)
  const runtime=useRef(null)
  if(!runtime.current)runtime.current={m:{...m},dirty:true}
  const rt=runtime.current
  rt.report=()=>setModel({...rt.m})
  const update=useCallback(p=>{
    const r=runtime.current
    Object.assign(r.m,p)
    r.dirty=true
    r.report()
  },[])
  const open=useCallback(key=>{
    runtime.current.blocked=['guide','about','calendar','fullscreen','table'].includes(key)
    setMenu(key)
  },[])
  const go=scene=>{
    open('');setCollapsed(false)
    update({...initial(scene),loaded:m.loaded,playing:scene===0&&!matchMedia('(prefers-reduced-motion: reduce)').matches})
  }
  const play=()=>{
    const s=rt.m
    if(s.scene===5&&s.t>=100)s.t=0
    if([0,2,3].includes(s.scene)&&s.t>=MAX)s.t=initial(s.scene).t
    update({playing:!s.playing})
  }
  const jump=direction=>{
    advance(rt.m,step(rt.m)*direction)
    update({playing:false})
  }
  const reset=()=>{
    const base=initial(m.scene)
    const multiple=m.scene===0&&m.focus!==null
    const speed=multiple?selectPlanet(m,m.focus).speed:m.scene===4&&m.sub?1:base.speed
    update({...base,loaded:m.loaded,mode:m.mode,focus:m.focus,sub:m.sub,speed,
      t:m.scene===5?0:base.t,variant:m.variant})
  }
  const dialog=menu==='guide'||menu==='about'||menu==='table'
  useLayoutEffect(()=>{
    rt.layoutKey=[m.scene,m.sub,m.focus,m.mode,collapsed].join('.')
    rt.layout?.()
  },[m.scene,m.sub,m.focus,m.mode,collapsed])
  useEffect(()=>{
    const outside=e=>{
      if(!dialog&&!e.target.closest('.menu')&&menu!=='fullscreen')open('')
    }
    const keys=e=>{
      if(e.key==='Escape'){
        if(menu)open('')
        else if(rt.m.focus!==null)update({...defaultView,focus:null,speed:3})
        return
      }
      if(dialog||e.altKey||e.ctrlKey||e.metaKey||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return
      if(e.code==='Space'){
        if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return
        e.preventDefault();play()
      }
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();jump(e.key==='ArrowLeft'?-1:1)}
      if(e.key.toLowerCase()==='r')update(defaultView)
    }
    window.addEventListener('pointerdown',outside)
    window.addEventListener('keydown',keys)
    return ()=>{
      window.removeEventListener('pointerdown',outside)
      window.removeEventListener('keydown',keys)
    }
  },[menu])
  const panel=!!m.scene||m.focus!==null
  const props={m,menu,open,update}
  return <main className={(panel?'lesson ':'')+(m.mode==='size'?'sizes ':'')+(collapsed?'compact ':'')+'scene-'+m.scene}>
    <Stage runtime={runtime} update={update}/>
    <Header scene={m.scene} go={go} open={open}/>
    <TitleTools {...props}/>
    <CameraTools m={m} update={update}/>
    <Panel m={m} update={update} go={go} collapsed={collapsed} hide={()=>setCollapsed(s=>!s)}/>
    <Dock {...props} play={play} jump={jump} reset={reset}/>
    <div className="hint"><Mouse/>{m.scene===5?'拖动演示':'拖动旋转'} · 滚轮缩放</div>
    <button className="model-info" onClick={()=>open('about')}><Info/>模型说明</button>
    {menu==='table'&&<Comparison update={update} model={m} close={()=>open('')}/>}
    {dialog&&menu!=='table'&&<Guide scene={m.scene} about={menu==='about'} open={open} go={go} onClose={()=>open('')}/>}
    {menu==='fullscreen'&&<button className="toast glass" onClick={()=>open('')}>当前浏览器限制全屏，试试浏览器的全屏模式。点击关闭</button>}
    {!m.loaded&&<div className="loading"><img src={logo} alt=""/>{m.error?'贴图载入失败，请重新打开文件':'正在载入星轨…'}</div>}
  </main>
}
createRoot(document.getElementById('root')).render(<App/>)
