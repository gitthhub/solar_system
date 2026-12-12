import { DEG, TAU, clamp, sunlight, cities, SIDEREAL, MONTH, tideInfo, phaseInfo, mod } from './astro.js'
import { eclipse } from './eclipse.js'
import { rx,ry,rz,v,flat,location,sphere,axis,latitude,path,arrow,dot,label,rays,gold,mint,glow } from './paint.js'

const white='#dbe7fbaf'
const polar=(x,y,r,a)=>[x+r*Math.cos(a),y-r*Math.sin(a)]
function track(c,point,color=white,dash=[5,5],limit=TAU){
  const coords=Array.from({length:241},(_,i)=>point(i*limit/240))
  path(c,coords,color,1.12,dash)
  for(const i of [22,142])arrow(c,...coords[i].slice(0,2),...coords[i+1].slice(0,2),color,1.5,9)
}
function faceDot(c,x,y,p,size){
  const alpha=p.z>0?1:.75
  c.save();c.globalAlpha=alpha
  dot(c,x,y,size+2,'#08191e')
  dot(c,x,y,size,mint)
  c.restore()
}

export function lunarSystem(c,m,frame){
  const {sx:cx,sy:cy,dim,sz}=frame
  const system=m.scene===1, actual=system&&m.sub===2,tide=!system&&m.sub===1
  const pitch=clamp((system?1.02:Math.PI/2)+m.pitch,.18,Math.PI/2)
  const view=rx(pitch).multiply(ry(m.yaw))
  const period=system?SIDEREAL:MONTH
  const a=Math.PI+TAU*m.t/period
  const dist=dim*.403*m.zoom
  const r=dist/(actual?60.337:system?3.38:tide?2.19:1.87)
  const mr=r*.2727
  const eq=system?view.clone().multiply(rz(5.145*DEG)):view
  const point=theta=>{
    const p=flat(theta,dist).applyQuaternion(eq)
    return [cx+p.x,cy-p.y,p.z]
  }
  const [x,y,z]=point(a)
  const sunAngle=Math.PI+(system?TAU*m.t/365.256:0)
  const sun=flat(sunAngle).applyQuaternion(view)
  const eQ=system?view.clone().multiply(rx(-23.44*DEG)):tide?view:view.clone().multiply(rx(-23.44*DEG))
  const spin=m.t*TAU/(system?.99726968:1)-Math.PI/2
  const face=system&&m.sub===1?Math.PI/2:a-Math.PI/2
  const mQ=eq.clone().multiply(ry(face))
  if(!system&&Math.abs(m.yaw)<.02){
    rays(c,cx,cy,Math.min(cx*.84,dist+mr*1.42),dim*.215,sz)
  }else{
    const len=Math.hypot(sun.x,sun.y)||1
    const sx=sun.x/len,sy=-sun.y/len
    const from=Math.min(cx-.9*sz,dim*.54), to=dim*.33
    for(let k=-1;k<=1;k++){
      const u=cx-sy*k*23,vv=cy+sx*k*23
      arrow(c,u+sx*from,vv+sy*from,u+sx*to,vv+sy*to,'#ffe09ddd',1.45,9)
    }
    label(c,'太阳光',cx+sx*from-sy*37,cy+sy*from+sx*37,sz*.85,gold)
  }
  track(c,point)
  path(c,[[x,y],[cx,cy]],'#dbe8f29c',1,[5,5])
  if(!system)path(c,[[cx+sun.x*dist,cy-sun.y*dist],[cx-sun.x*dist,cy+sun.y*dist]],'#c4d1ea6e',1,[4,5])
  if(tide){
    const {range,bearing}=tideInfo(m.t)
    const p=theta=>{
      const R=r*(1.2+.18*range*Math.cos((theta-bearing)*2))
      const pt=flat(theta,R).applyQuaternion(view)
      return [cx+pt.x,cy-pt.y]
    }
    path(c,Array.from({length:241},(_,i)=>p(i*TAU/240)),'#46e8ff',1.75,[],'#16c7ff55')
    for(const angle of [bearing,bearing+Math.PI]){
      const [xx,yy]=p(angle)
      dot(c,xx,yy,3,'#97f5ff')
    }
  }
  if(actual){
    const run=60*r,b=cy+dim*.43
    path(c,[[cx-run/2,b-4],[cx-run/2,b],[cx+run/2,b],[cx+run/2,b-4]],white)
    label(c,'30 个地球直径 ≈ 38.2 万千米',cx,b+16,sz*.86)
  }
  const moon=()=>{
    sphere(c,9,x,y,mr,mQ,0,sun,{hd:true})
    if(system&&!actual){
      const marker=v(0,0,1).applyQuaternion(mQ)
      const dx=x+marker.x*mr,dy=y-marker.y*mr
      path(c,[[x,y],[dx,dy]],mint,1.2)
      faceDot(c,dx,dy,marker,clamp(mr*.14,3,6))
    }
  }
  if(z<0)moon()
  sphere(c,3,cx,cy,r,eQ,spin,sun,{hd:true})
  if(system&&!actual){
    axis(c,cx,cy,r,eQ,sz)
    latitude(c,cx,cy,r,eQ,0,'#ffffff90',.9)
  }
  if(tide){
    const site=flat(Math.PI+TAU*m.t,r).applyQuaternion(view)
    dot(c,cx+site.x,cy-site.y,5,'#0b1427')
    dot(c,cx+site.x,cy-site.y,3.5,gold)
  }
  if(z>=0)moon()
  if(actual){c.beginPath();c.arc(x,y,Math.max(6,mr+3),0,TAU);c.strokeStyle=mint;c.stroke()}
  label(c,'月球',x,y+(y>cy+dist*.72?-1:1)*(mr+sz*1.18),sz)
  let placeAbove=y>cy+r*.6&&Math.abs(x-cx)<sz*4
  label(c,'地球',cx,cy+(placeAbove?-1:1)*(r*(tide?1.38:1)+sz*1.23),sz)
}

export function seasons(c,m,frame){
  const {sx:x,sy:y,dim,sz}=frame
  const {lon,dec,sub}=sunlight(m.t)
  if(m.sub===1){
    const r=dim*.292*m.zoom
    const view=rx(m.pitch).multiply(ry(m.yaw))
    const q=view.clone().multiply(rz(dec*DEG))
    const light=v(-1,0,0).applyQuaternion(view)
    if(Math.abs(m.yaw)<.05)rays(c,x,y,r*1.15,r*.88,sz)
    sphere(c,3,x,y,r,q,-Math.PI/2-sub*DEG,light,{hd:true})
    axis(c,x,y,r,q,sz,true)
    for (const lat of [0,23.44,-23.44,66.56,-66.56])latitude(c,x,y,r,q,lat,'#ffffffa3')
    latitude(c,x,y,r,q,m.lat,mint,2,[])
    const p=location(m.lat,0).applyQuaternion(q)
    label(c,Math.abs(m.lat)+'°'+(m.lat===0?'':m.lat>0?'N':'S'),x+r*p.x,y-r*p.y-14,sz*.9,mint)
    const hit=location(dec,-90).applyQuaternion(q)
    if(hit.z>=-.01)dot(c,x+r*hit.x,y-r*hit.y,5,gold)
    return
  }
  const view=rx(clamp(.56+m.pitch,.08,1.54)).multiply(ry(m.yaw))
  const radial=dim*.454*m.zoom
  const R=dim*.077*m.zoom
  const point=angle=>{
    const p=flat(angle,radial).applyQuaternion(view)
    return [x+p.x,y-p.y,p.z]
  }
  const q=view.clone().multiply(rz(23.44*DEG))
  const a=(lon-90)*DEG
  track(c,point,white,[])
  const current=point(a)
  const ghosts=[]
  for(let i=0;i<4;i++){
    const u=(i-1)*Math.PI/2
    const [xx,yy]=point(u)
    const near=Math.hypot(current[0]-xx,current[1]-yy)<R*1.55
    if(!near){
      c.save();c.globalAlpha=.55
      sphere(c,3,xx,yy,R*.68,q,i*Math.PI/2,flat(u+Math.PI).applyQuaternion(view),{slot:'season'+i})
      axis(c,xx,yy,R*.68,q,sz);c.restore()
    }
    const text=['春分','夏至','秋分','冬至'][i]
    const ty=yy+(yy<y-R?-1:1)*(1.43*R+sz*.7)
    ghosts.push([text,xx,ty,near])
    frame.hotspots.push({x:xx,y:yy,r:R*1.4,k:i},{x:xx,y:ty,r:sz*1.7,k:i})
  }
  const [xx,yy,zz]=current
  const active=()=>{
    const light=flat(a+Math.PI).applyQuaternion(view)
    sphere(c,3,xx,yy,R,q,m.t*TAU/.99726968,light)
    axis(c,xx,yy,R,q,sz,true)
    latitude(c,xx,yy,R,q,0,'#ffffffcb')
  }
  if(zz<0)active()
  sphere(c,0,x,y,dim*.107*m.zoom,view,m.t*TAU/25.05,v(0,0,1))
  if(zz>=0)active()
  for(const [text,tx,ty,near] of ghosts)label(c,text,tx,ty,sz,near?mint:'#ffffff')
}

export function dayNight(c,m,frame){
  const {sx:x,sy:y,dim,sz}=frame
  const {dec,sub}=sunlight(m.t)
  const r=dim*.33*m.zoom
  const [,lat,lon]=cities[m.city]
  const meridian=m.sub===0?sub+90:lon
  const q=rx(clamp(m.pitch+lat*DEG*.32,-1.48,1.48)).multiply(ry(m.yaw))
  const spin=-meridian*DEG
  const orient=(p,l)=>location(p,l-meridian).applyQuaternion(q)
  const light=orient(dec,sub)
  if(!m.sub&&Math.abs(m.yaw)<.04){
    c.save();c.translate(x,y);c.rotate(dec*DEG);c.translate(-x,-y)
    rays(c,x,y,r*1.16,r*.57,sz,false)
    c.restore()
  }
  sphere(c,3,x,y,r,q,spin,light,{hd:true})
  if(m.lines){
    latitude(c,x,y,r,q,0,'#e9fafbcc',1,[6,3])
    for(let i=0;i<360;i+=15){
      let line=[]
      for(let b=-90;b<=90;b+=3){
        const p=orient(b,i)
        if(p.z>=0)line.push([x+p.x*r,y-p.y*r])
      }
      if(line.length)path(c,line,i===0?'#ffd092ae':'#bacce64a',.85)
    }
    axis(c,x,y,r,q,sz,true)
  }
  const sunPos=orient(dec,sub)
  if(sunPos.z>-.015){
    const px=x+r*sunPos.x,py=y-r*sunPos.y
    dot(c,px,py,5,gold);label(c,'直射点',px,py+20,sz*.85,gold)
  }
  const marks=[]
  for(const i of [m.city,m.other]){
    const [s,p,l]=cities[i],at=orient(p,l)
    if(at.z<-.002)continue
    const xx=x+at.x*r,yy=y-at.y*r
    const color=m.city===i?mint:'#f7fbff'
    dot(c,xx,yy,6,'#061423');dot(c,xx,yy,3.7,color)
    const up=marks.some(([mx,my])=>Math.abs(mx-xx)<65&&Math.abs(my-yy)<33)?1:-1
    const ly=yy+19*up
    label(c,s,xx,ly,sz,color)
    marks.push([xx,yy])
  }
  if(!m.sub&&Math.abs(m.yaw)<.04){
    label(c,'白昼',x-r*.63,y+r*.43,sz,'#ffdd9e')
    label(c,'黑夜',x+r*.63,y+r*.43,sz,'#d7dfff')
  }
}
export function eclipses(c,m,frame){
  const {sx,sy,areaWidth,dim,sz}=frame
  const f=eclipse(m), {sun,earth,moon,blocker,receiver,lunar}=f
  const span=Math.min(areaWidth*.89,dim*(dim<140?1.85:1.48))*m.zoom
  const origin=sx-span*.5,y=sy
  const px=x=>origin+span*x,py=t=>y+span*t
  const x1=px(blocker.x),x2=px(receiver.x),y1=py(blocker.y)
  const end=receiver.x+receiver.r*1.28
  function extent(at,kind){
    const k=(at-blocker.x)/(blocker.x-sun.x)
    const mid=blocker.y*(1+k)
    const r=blocker.r+k*(blocker.r+kind*sun.r)
    return [py(mid-r),py(mid+r)]
  }
  path(c,[[origin,y],[px(1),y]],'#dce3ff79',1,[5,5])
  const drawShadow=(kind)=>{
    const [p1,p2]=extent(blocker.x,kind),[p3,p4]=extent(end,kind)
    path(c,[[x1,p1],[px(end),p3],[px(end),p4],[x1,p2]],null,0,[],kind===1?'#8391c039':'#01020bcc')
    const lines=kind===1?'#b9c4e392':'#ffd49bba'
    for(const k of [0,1]){
      const start=py((k*2-1)*-kind*sun.r)
      path(c,[[px(sun.x),start],[px(end),k?p4:p3]],lines,.92,kind===1?[5,4]:[])
    }
  }
  drawShadow(1);drawShadow(-1)
  const onRight=v(-1,0,.1).normalize()
  sphere(c,0,px(sun.x),y,sun.r*span,rx(0),0,v(0,0,1))
  sphere(c,3,px(earth.x),y,earth.r*span,rz(.24),-1.5+m.t*.008,onRight)
  sphere(c,9,px(moon.x),py(moon.y),moon.r*span,rx(0),0,onRight)
  c.save()
  c.beginPath();c.arc(x2,py(receiver.y),receiver.r*span,0,TAU);c.clip()
  for(const sign of [1,-1]){
    const [p1,p2]=extent(receiver.x-receiver.r,sign),[p3,p4]=extent(end,sign)
    path(c,[[x2-receiver.r*span,p1],[px(end),p3],[px(end),p4],[x2-receiver.r*span,p2]],null,0,[],
      sign===1?'#00031852':lunar?'#9f26069d':'#02030cee')
  }
  c.restore()
  for(const [s,b] of [['太阳',sun],['地球',earth],['月球',moon]])label(c,s,px(b.x),py(b.y)+(b.r*span+sz*1.43),sz)
  const guideX=blocker.x+(receiver.x-blocker.x)*.52
  const [p1,p2]=extent(guideX,1)
  const gx=px(guideX)
  if(m.lines){
    label(c,'半影',gx,p1-sz*.84,sz*.83,'#d6ddff')
    label(c,'本影',gx,(p1+p2)/2,sz*.83,'#ffe0a4')
    if(!lunar&&m.variant===2)label(c,'伪本影',px(end),py(0)-sz*1.35,sz*.8,'#ffd391')
  }
}

export function drawInset(c,m,w,h){
  c.clearRect(0,0,w,h)
  const x=w/2,y=h/2,r=Math.min(h*(m.scene===5?.305:.425),w*.22)
  if(m.scene===4&&m.sub===0){
    const {angle}=phaseInfo(m.t)
    sphere(c,9,x,y,r,rx(0),0,v(Math.sin(angle),0,-Math.cos(angle)),{slot:'preview',hd:true})
  }else if(m.scene===4){
    const X=t=>4+(w-8)*t,Y=value=>y-value*h*.345
    path(c,[[4,y],[w-4,y]],'#b5d3ee77',1,[4,4])
    const pts=Array.from({length:193},(_,i)=>[X(i/192),Y(tideInfo(m.t+(i/192-.5)*1.035).level)])
    path(c,[...pts,[X(1),h],[X(0),h]],null,0,[],'#37edd420')
    path(c,pts,mint,2)
    path(c,[[x,6],[x,h]],gold,1,[4,4])
    dot(c,x,pts[96][1],4,gold)
  }else if(m.scene===5){
    const f=eclipse(m)
    const k=r/(f.lunar?f.radius:f.occult)
    const u=x+f.x*k, t=y+f.minDist*k
    if(!f.lunar){
      sphere(c,0,x,y,r,rx(0),0,v(0,0,1),{slot:'preview'})
      dot(c,u,t,k*f.radius,'#03060b')
    }else{
      sphere(c,9,x,y,r,rx(0),0,v(0,0,1),{slot:'preview'})
      c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip()
      glow(c,u,t,f.pen*k,[[0,'#431002ee'],[f.umbra/f.pen*.85,'#9e330cdb'],[f.umbra/f.pen,'#59150dd7'],[.49,'#1b111387'],[1,'#0a0e1900']])
      c.restore()
    }
  }
}
