import { memo, useEffect, useRef } from 'react'
import { advance, speeds, setSeason, selectPlanet, defaultView } from './model.js'
import { clamp } from './astro.js'
import { ready, background } from './paint.js'
import { drawSolar, drawFocus, drawSizes } from './solar.js'
import { lunarSystem, seasons, dayNight, eclipses } from './lessons.js'

const painters=[drawSolar,lunarSystem,seasons,dayNight,lunarSystem,eclipses]
function measure(canvas,c){
  const w=innerWidth,h=innerHeight
  const dpr=Math.min(2,devicePixelRatio)
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  }
  c.setTransform(dpr,0,0,dpr,0,0)
  const mobile=matchMedia('(max-width: 760px), (max-aspect-ratio: 9/10)').matches&&!(h<=520&&w>h)
  const panel=document.querySelector('.panel')?.getBoundingClientRect()
  const top=document.querySelector('header').getBoundingClientRect().bottom
  const bottom=document.querySelector('.dock').getBoundingClientRect().top-9
  const areaWidth=panel&&!mobile?panel.left-8:panel?w-43:w
  const contentBottom=panel&&mobile?panel.top-5:bottom
  const start=top+(mobile?78:Math.min(54,h*.058))
  const sy=(start+contentBottom)/2
  const dim=Math.max(72,Math.min(areaWidth*.822,(contentBottom-start)*.987))
  return {w,h,dpr,top,bottom,areaWidth,contentBottom,sx:areaWidth*.512,sy,
    mobile,dim,sz:mobile?12:clamp(w*.01215,14,21),objects:[],hotspots:[]}
}
function hit(frame,x,y){
  let best
  for(const o of frame.objects){
    const b=o.box
    if((x-o.x)**2+(y-o.y)**2<Math.max(o.r,10)**2||
       (b&&Math.abs(b[0]-x)<b[2]&&Math.abs(b[1]-y)<b[3]))best=o.id
  }
  if(best!==undefined)return best
  for(const o of frame.hotspots){
    if((x-o.x)**2+(y-o.y)**2<o.r*o.r)return o.k+20
  }
  return -1
}
export const Stage=memo(function Stage({runtime,update}){
  const ref=useRef(null)
  useEffect(()=>{
    const canvas=ref.current,c=canvas.getContext('2d')
    const rt=runtime.current
    let id,last=0,reported=0,disposed=false,frame
    let grab=null,pinch=0
    const touches=new Map()
    const distance=()=>{
      const [a,b]=touches.values()
      return Math.hypot(a[0]-b[0],a[1]-b[1])
    }
    const mark=()=>{rt.dirty=true}
    const wheel=e=>{
      e.preventDefault()
      const m=rt.m
      m.zoom=clamp(m.zoom*Math.exp(-e.deltaY*.00135),.26,m.mode==='distance'&&m.focus===null?48:4.2);rt.report()
      mark()
    }
    const down=e=>{
      if(!frame)return
      canvas.setPointerCapture(e.pointerId)
      touches.set(e.pointerId,[e.clientX,e.clientY])
      if(touches.size===2){pinch=distance();grab=null;return}
      const {yaw,pitch}=rt.m
      grab={x:e.clientX,y:e.clientY,yaw,pitch,moved:false}
      canvas.style.cursor='grabbing'
    }
    const move=e=>{
      if(!frame)return
      const m=rt.m,x=e.clientX,y=e.clientY
      if(touches.has(e.pointerId))touches.set(e.pointerId,[x,y])
      if(touches.size===2){
        const d=distance()
        m.zoom=clamp(m.zoom*d/Math.max(1,pinch),.26,m.mode==='distance'?48:4.2)
        pinch=d;rt.report();mark();return
      }
      if(!grab){
        const hovered=hit(frame,x,y)
        canvas.style.cursor=hovered===-1?(m.scene===5?'default':'grab'):'pointer'
        if(m.hover!==hovered){m.hover=hovered;mark()}
        return
      }
      const dx=x-grab.x,dy=y-grab.y
      if(Math.hypot(dx,dy)<4&&!grab.moved)return
      grab.moved=true
      if(m.scene===5){
        m.t=clamp(m.t+(x-(grab.prev??grab.x))*120/frame.areaWidth,0,100)
        m.playing=false;grab.prev=x
      }else{
        m.yaw=grab.yaw+dx*.007
        m.pitch=clamp(grab.pitch+dy*.0065,-2.8,1.57)
      }
      m.hover=-1;mark()
    }
    const up=e=>{
      touches.delete(e.pointerId)
      if(grab&&!grab.moved&&e.type!=='pointercancel'){
        const target=hit(frame,e.clientX,e.clientY)
        const m=rt.m
        if(target>=20)update(setSeason(m,target-20))
        else if(target!==-1)update(selectPlanet(m,target))
      }
      grab=null
      rt.report()
      canvas.style.cursor=rt.m.scene===5?'default':'grab'
    }
    const clearHover=()=>{rt.m.hover=-1;mark()}
    const events={pointerdown:down,pointerup:up,pointercancel:up,pointermove:move,pointerleave:clearHover,wheel}
    for(const [k,fn] of Object.entries(events))canvas.addEventListener(k,fn,{passive:false})
    const invalidate=()=>{frame=null;mark()}
    rt.layout=invalidate
    window.addEventListener('resize',invalidate)
    const pauseDelta=()=>{last=0}
    document.addEventListener('visibilitychange',pauseDelta)
    const paint=now=>{
      id=requestAnimationFrame(paint)
      const m=rt.m
      const run=m.playing&&!rt.blocked
      if(now-last<1000/60-.6&&!rt.dirty)return
      const dt=last?Math.min((now-last)/1000,.16):0
      last=now
      if(!run&&!rt.dirty)return
      if(run)advance(m,dt*speeds(m)[m.speed][0])
      if(!frame||frame.key!==rt.layoutKey){
        frame=measure(canvas,c)
        frame.key=rt.layoutKey
      }
      frame.objects=[];frame.hotspots=[]
      c.clearRect(0,0,frame.w,frame.h)
      const painter=m.focus!==null?drawFocus:m.scene===0&&m.mode==='size'?drawSizes:painters[m.scene]
      painter(c,m,frame)
      if((run&&now-reported>95)||(!m.playing&&reported!==-1)||m.scene===5&&grab){
        rt.report();reported=m.playing?now:-1
      }
      rt.dirty=false
    }
    ready.then(()=>{
      if(disposed)return
      update({loaded:true,playing:rt.m.scene===0&&!matchMedia('(prefers-reduced-motion: reduce)').matches})
      id=requestAnimationFrame(paint)
    }).catch(err=>{console.error(err);update({error:true})})
    return ()=>{
      disposed=true
      cancelAnimationFrame(id)
      for(const [k,fn] of Object.entries(events))canvas.removeEventListener(k,fn)
      window.removeEventListener('resize',invalidate)
      document.removeEventListener('visibilitychange',pauseDelta)
    }
  },[runtime,update])
  return <div className="stage" style={{backgroundImage:'url("'+background+'")'}}>
    <canvas ref={ref} aria-label="三维天体演示，可拖动、缩放或点选天体" />
  </div>
})
