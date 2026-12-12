import { DEG, TAU, START, SIDEREAL, MONTH, AU, clamp, planets, bodies, orbit, number } from './astro.js'
import { sphere, axis, latitude, label, dot, path, rx, ry, rz, v, flat, mint } from './paint.js'

// The opening gallery uses offset phases to make all eight planets visible.
// JPL mode and linear-distance mode use the actual heliocentric angles.
const tracks=[0,.133,.181,.223,.265,.366,.409,.47,.559]
const angles=[0,140,218,300,42,204,19,125,312]
const radii=[.0545,.0108,.0206,.025,.0153,.062,.047,.022,.023]
const spinStart=[.1,0,1.1,-1.46,.2,1.05,.4,.6,.1,0]
const tiltOrientation=(id,view)=>{
  const b=bodies[id]
  const angle=(b.tilt>90?b.tilt-180:b.tilt)*DEG
  return view.clone().multiply(ry([0,0,0,-1.6,0,-1,1.25,0,-.4][id]||0)).multiply(rz(angle))
}
const spin=(id,days)=>(days-START)*TAU/bodies[id].spin+spinStart[id]
const coord=([x,y,z])=>v(x,z,-y)
function makeBelt(){
  let seed=73071
  const rand=()=> ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  return Array.from({length:3800},()=>{
    const a=rand()*TAU,d=(rand()+rand()+rand()-1.5)
    const r=.308+d*.025
    return [r*Math.cos(a), (rand()-.5)*.014,-r*Math.sin(a), .23+rand()**7*1.67+rand()**130*3.35,rand()]
  })
}
const asteroids=makeBelt()
let beltLayer=null,beltCode=''
function drawBelt(c,frame,cx,cy,u,view,m){
  const code=[frame.w,frame.h,cx,cy,u,view.toArray(),m.mode,Math.floor((m.t-START)*4)].join('/')
  if(code!==beltCode){
    beltCode=code
    if(!beltLayer)beltLayer=document.createElement('canvas')
    const g=beltLayer.getContext('2d'),dpr=frame.dpr
    if(beltLayer.width!==c.canvas.width||beltLayer.height!==c.canvas.height){
      beltLayer.width=c.canvas.width;beltLayer.height=c.canvas.height
    }
    g.setTransform(dpr,0,0,dpr,0,0)
    g.clearRect(0,0,frame.w,frame.h)
    const q=view.clone().multiply(ry(TAU*Math.floor((m.t-START)*4)/(4*1640)))
    const point=v()
    const scale=m.mode==='distance'?2.73/(.308*30.07)*.435:1
    for(const [x,y,z,r,f] of asteroids){
      const a=point.set(x,y,z).applyQuaternion(q)
      const px=cx+u*a.x*scale,py=cy-u*a.y*scale
      if(px<0||py<0||px>frame.w||py>frame.h)continue
      const size=r*(1.12+a.z*2.34)*u*scale/1500
      if(size<.14)continue
      g.globalAlpha=(.35+f*.74)*Math.min(1,.82+a.z)
      if(size>1.4){
        dot(g,px,py,size,'#bdaa99')
        dot(g,px+size*Math.sign(a.x)*.28,py+size*.37,size*.91,'#36303a')
      }else{
        g.fillStyle=f<.5?'#e2e6ef':'#f6c591'
        g.fillRect(px,py,Math.max(.72,size*1.6),Math.max(.72,size*1.6))
      }
    }
    g.globalAlpha=1
  }
  c.drawImage(beltLayer,0,0,frame.w,frame.h)
}
export function drawSolar(c,m,frame){
  const {w,h,sz,mobile}=frame
  const portrait=h>w*1.07
  const diagram=m.mode==='diagram',linear=m.mode==='distance'
  const wide=diagram&&!m.top
  const long=portrait?Math.min(h<655?h*.596:h*.674,w*1.54):Math.min(w,h*1.82)
  const compact=Math.min(w*.815,(frame.bottom-frame.top)*.83)
  const u=(m.top?compact:linear?Math.min(w*1.01,(frame.bottom-frame.top)*.99):!diagram?Math.min(w*.84,(frame.bottom-frame.top)*1.13):long)*m.zoom
  const cx=w*(portrait||!wide?.5:.455),cy=portrait?(frame.top+frame.bottom)*.5+28:h*(wide?.457:.50)
  const pitch=clamp((m.top?90:diagram?21:linear?70:36)*DEG+m.pitch,-Math.PI/2,Math.PI/2)
  const roll=wide?(portrait?1.02:.202):0
  const view=rz(roll).multiply(rx(pitch)).multiply(ry(m.yaw))
  const scale=(m.top||!diagram?Math.min(long,u/m.zoom*1.12):Math.min(long,portrait?w*1.28:w,h*1.82))*m.zoom
  const orbs=[]
  const sunRadius=linear?Math.max(3.3,Math.sqrt(m.zoom)*4.1):radii[0]*scale*(wide?1:.61)
  const sun={id:0,x:cx,y:cy,z:0,r:sunRadius,dist:0}
  orbs.push(sun)
  for(const {id,a,period} of planets){
    const orbitModel=orbit(id,m.t)
    const theta=(id===8&&portrait&&h/w>1.57?277:angles[id])*DEG+TAU*(m.t-START)/period
    const r=linear?.435*orbitModel.a/30.07:tracks[id]
    const point=E=>{
      const vec=diagram?flat(E,r):coord(orbitModel.point(E)).multiplyScalar(r/orbitModel.a)
      return vec.multiplyScalar(u).applyQuaternion(view)
    }
    if(m.layers.paths){
      const points=[]
      for(let i=0;i<=320;i++){
        const p=point(i/320*TAU)
        points.push([cx+p.x,cy-p.y])
      }
      const grad=c.createLinearGradient(cx-u*.5,cy,cx+u*.5,cy)
      grad.addColorStop(0,'#a3c6ff8a');grad.addColorStop(.48,'#91afe64f');grad.addColorStop(1,'#92bdfba1')
      path(c,points,grad,linear?1.08:.93)
    }
    const pos=point(diagram?theta:orbitModel.E)
    const x=cx+pos.x,y=cy-pos.y
    const size=linear?(id<5?2.35:4.9)*Math.sqrt(m.zoom):radii[id]*scale*(diagram?1:.59)
    const light=v(cx-x,y-cy,0).normalize()
    light.z=.39-pos.z/u*.41;light.y+=.08;light.normalize()
    const axisQ=diagram&&id===6 ? rz(.35+m.yaw*.08).multiply(rx(pitch-.10)) : tiltOrientation(id,view)
    orbs.push({id,x,y,z:pos.z,r:size,light,axisQ,dist:diagram?a:orbitModel.distance})
    if(id===3&&!linear){
      const offset=flat((m.t-START)*TAU/SIDEREAL+.63,size*1.87).applyQuaternion(view)
      orbs.push({id:9,x:x+offset.x,y:y-offset.y,z:pos.z+offset.z,r:size*.236,axisQ:view,light})
    }
  }
  if(m.layers.belt)drawBelt(c,frame,cx,cy,u,view,m)
  orbs.sort((a,b)=>a.z-b.z)
  frame.objects=orbs
  for(const o of orbs){
    const {id,x,y,r,light,axisQ}=o
    sphere(c,id,x,y,r,axisQ||view,spin(id,m.t),light||v(0,0,1),{poster:true})
    if(m.layers.axes&&id!==9)axis(c,x,y,r,axisQ||view,sz)
    if(m.hover===id){
      c.save();c.beginPath();c.arc(x,y,r+6,0,TAU);c.strokeStyle=mint;c.lineWidth=1.2;c.stroke();c.restore()
    }
  }
  const boxes=[]
  for(const o of [...orbs].reverse()){
    const {x,y,id,r}=o
    if((!m.layers.labels||id===9)&&m.hover!==id)continue
    if(x+r<0||x-r>w||y+r<frame.top||y-r>frame.bottom)continue
    const title=bodies[id].name
    const s=sz*(id===0?1.12:1), bw=title.length*s*.56+4
    const showDist=m.layers.values&&o.dist>0
    const bh=showDist?s*1.3:s*.65
    const avoid=boxes.concat(orbs.filter(a=>a!==o).map(a=>[a.x,a.y,a.r*.88,a.r*.86]))
    if(portrait)avoid.push([w/2,frame.top+42,w/2,45])
    const dy=(id===6&&!diagram?1.97:1)*r+bh+(mobile?2:6)
    const opts=[[x,y+dy],[x,y-dy],[x-r-bw-3,y],[x+r+bw+3,y]]
    if(linear&&id<5&&m.zoom<5){
      const k=orbs.filter(a=>a.id<5&&a.x<x).length
      opts.unshift([cx+(k-2)*Math.max(48,sz*3.8),cy-(60+(k%2)*32)*Math.sqrt(m.zoom)])
    }
    let done=false
    for(let [tx,ty] of opts){
      tx=clamp(tx,bw+3,w-bw-3)
      if(ty-bh<frame.top||ty+bh>frame.bottom)continue
      if(avoid.some(([a,b,ww,hh])=>Math.abs(a-tx)<ww+bw&&Math.abs(b-ty)<hh+bh))continue
      if(linear&&id<5&&m.zoom<5)path(c,[[x,y-r],[tx,ty+bh]],'#bcd1f99c',.8)
      const hot=m.hover===id
      label(c,title,tx,ty-(showDist?s*.59:0),s,hot?mint:'#f6f8ff',600)
      if(showDist)label(c,o.dist.toFixed(2)+' AU',tx,ty+s*.59,s*.78,'#cae1f7',450)
      o.box=[tx,ty,bw,bh];boxes.push(o.box);done=true;break
    }
    if(!done&&id===m.hover)label(c,title,x,y-r-14,s,mint)
  }
  if(linear){
    const unit=m.zoom>=25?.5:m.zoom>=8?1:m.zoom>=3?2:10
    const len=u*.435*unit/30.07, x=w*.055,y=frame.bottom-36
    path(c,[[x,y-4],[x,y],[x+len,y],[x+len,y-4]],'#c9ddfa',1.25)
    label(c,unit+' AU',x+len/2,y+13,sz*.84,'#cedbf0')
  }
}

export function drawFocus(c,m,frame){
  const {sx:x,sy:y,dim,sz}=frame
  const id=m.focus,b=bodies[id]
  const r=dim*(id===6?.217:.31)*m.zoom
  const q=rx(m.pitch+.20).multiply(ry(m.yaw)).multiply(rz((b.tilt>90?b.tilt-180:b.tilt)*DEG))
  sphere(c,id,x,y,r,q,spin(id,m.t),v(-.83,.24,.64).normalize(),{hd:true})
  if(m.lines){
    latitude(c,x,y,r,q,0,'#fffffff0',1,[6,4])
    axis(c,x,y,r,q,sz,true)
  }
}
export function drawSizes(c,m,frame){
  const {w,h,sz,top,bottom}=frame
  const vertical=h>w*1.02
  const ids=[[1,2,3,4,5,6,7,8],[0,1,2,3,4,5,6,7,8],[1,2,3,4,9]][m.sub]
  const total=ids.reduce((sum,i)=>sum+bodies[i].r*2,0)
  const begin=vertical?top+103:30,length=vertical?bottom-begin-28:w-60
  const minSlot=vertical?Math.min(length/ids.length*.92,32):0
  const gap=Math.max(minSlot,length*.41/ids.length)
  const unit=Math.min((length-gap*ids.length)/total,(vertical?w*.32:(bottom-top)*.29)/Math.max(...ids.map(i=>bodies[i].r)))*m.zoom
  const mid=vertical?w*.35:(top+bottom)*.515+27
  let pos=begin+length/2-(gap*ids.length+total*unit)/2
  const orbs=[]
  for(const id of ids){
    const b=bodies[id],r=b.r*unit
    const center=pos+r+gap/2
    pos+=gap+r*2
    const x=vertical?mid:center,y=vertical?center:mid
    const offset=(vertical?w*.28:Math.min(h*.23,Math.max(76,unit*(m.sub===1?80000:m.sub===2?6800:72600)+26)))
    const a=vertical?x+Math.max(offset,r+9):x, t=vertical?y:y+Math.max(offset,r+12)
    const s=Math.min(sz,vertical?Math.max(10,Math.min(15,gap/2.6)):Math.max(11,w/78))
    const align=vertical?'left':'center'
    if(id===6){
      // Comparison uses the solid planet, without rings.
      const q=rx(.09+m.pitch).multiply(ry(m.yaw))
      sphere(c,id,x,y,r,q,spin(id,m.t),v(-.42,.21,.92).normalize(),{poster:true,noRing:true})
    }else sphere(c,id,x,y,r,rx(.09+m.pitch).multiply(ry(m.yaw)),spin(id,m.t),v(-.42,.21,.92).normalize(),{poster:true})
    if(r<1.3)dot(c,x,y,r,'#deeafa')
    path(c,vertical?[[x+r+4,y],[a-6,y]]:[[x,y+r+4],[a,t-13]],'#a1c7e67d',.8,[2,3])
    label(c,b.name,a,t-(vertical?s*.65:0),s,m.hover===id?mint:'#fff',550,align)
    label(c,number(b.r*2),a,t+(vertical?s*.65:s*1.48),s*.82,'#c4d6e8',450,align)
    orbs.push({x,y,r,id,box:[a+(vertical?24:0),t,26,19]})
  }
  frame.objects=orbs
  label(c,'平均直径 · 千米',w/2,frame.bottom-9,sz*.87,'#c2d0e2',450)
}
