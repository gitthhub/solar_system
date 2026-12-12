import { Quaternion, Vector3, Matrix4 } from 'three'
import { DEG, TAU, clamp, bodies } from './astro.js'

const urls=import.meta.glob('./assets/*.{jpg,png}',{query:'?url',eager:true,import:'default'})
const images={}, maps={}, cache=new Map()
const surface=()=>document.createElement('canvas')
export const background=urls['./assets/sky.png']
export const logo=urls['./assets/logo.png']
export const ready=Promise.all(Object.entries(urls).map(async ([path,url])=>{
  const name=path.split('/').pop().split('.')[0]
  const img=new Image()
  img.src=url
  await img.decode()
  images[name]=img
  if(name==='corona'){
    // Unpremultiply the black-backed additive corona onto the transparent
    // foreground layer. This lets stars show through the faint outer wisps.
    const sprite=surface(), ctx=sprite.getContext('2d')
    sprite.width=img.width; sprite.height=img.height; ctx.drawImage(img,0,0)
    const rgba=ctx.getImageData(0,0,img.width,img.height), p=rgba.data
    for(let j=0;j<p.length;j+=4){
      const a=Math.max(p[j],p[j+1],p[j+2])
      p[j+3]=Math.hypot((j/4)%img.width-img.width*.487,Math.floor(j/4/img.width)-img.height*.473)<img.width*.276?255:a
      if(a&&p[j+3]<255)for(let k=0;k<3;k++)p[j+k]*=255/a
    }
    ctx.putImageData(rgba,0,0)
    images[name]=sprite
  }
  if(['sky','logo','corona'].includes(name))return
  const c=surface(), ctx=c.getContext('2d',{willReadFrequently:true})
  const row=[]
  for(let w=2048;w>=128;w/=2) {
    const h=name==='ring'?1:w/2
    c.width=w; c.height=h
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(img,0,0,w,h)
    row.push(ctx.getImageData(0,0,w,h).data)
    if(name==='ring')break
  }
  maps[name]=row
}))
export const v=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const q=(a,b,c,t)=>new Quaternion().setFromAxisAngle(v(a,b,c),t)
export const rx=t=>q(1,0,0,t)
export const ry=t=>q(0,1,0,t)
export const rz=t=>q(0,0,1,t)
export const flat=(a,r=1)=>v(Math.cos(a)*r,0,-Math.sin(a)*r)
export function location(lat,lon){
  const c=Math.cos(lat*DEG)
  return v(c*Math.sin(lon*DEG),Math.sin(lat*DEG),c*Math.cos(lon*DEG))
}
export const font='"Microsoft YaHei UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif'
export const mint='#57ffe3'
export const gold='#ffce79'
export function label(c,s,x,y,size=15,color='#fafcff',weight=550,align='center'){
  c.save()
  c.font=weight+' '+size+'px '+font
  c.textAlign=align; c.textBaseline='middle'
  c.lineJoin='round'
  c.strokeStyle='rgba(0,3,10,.47)'; c.lineWidth=2.4
  c.strokeText(s,x,y)
  c.fillStyle=color; c.shadowColor='#000';c.shadowBlur=5
  c.fillText(s,x,y)
  c.restore()
}
export function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
export function path(c,points,color,width=1,dash=[],fill=false){
  c.save();c.beginPath();c.setLineDash(dash)
  for(const p of points){
    if(p)c.lineTo(p[0],p[1])
    else c.moveTo(-1,-1)
  }
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(color){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  c.restore()
}
export function arrow(c,x1,y1,x2,y2,color,width=1.3,head=8,dash=[]){
  const a=Math.atan2(y2-y1,x2-x1)
  path(c,[[x1,y1],[x2,y2]],color,width,dash)
  c.save(); c.translate(x2,y2);c.rotate(a)
  path(c,[[0,0],[-head,-head*.46],[-head*.76,0],[-head,head*.46]],null,0,[],color)
  c.restore()
}
export function glow(c,x,y,r,stops){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  for (const [at,col] of stops)g.addColorStop(at,col)
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
export function rays(c,x,y,r,h,sz,showText=true){
  c.save()
  glow(c,0,y,Math.max(x*.84,h),[[0,'#ff9d3960'],[.48,'#dd710519'],[1,'#cf620000']])
  c.shadowBlur=9;c.shadowColor='#ffaf30'
  for(let i=-3;i<=3;i++)arrow(c,0,y+i*h/3,x-r,y+i*h/3,'#ffe0a6',1.3,sz*.7)
  c.restore()
  if(showText)label(c,'太阳光', (x-r)/2,y-h-19,sz*.86,gold)
}

// Orthographic ray/sphere intersection. Cache visible normals and UVs in
// the unspun frame. Spin then amounts to moving the texture meridian.
// This works offline on school computers with hardware acceleration disabled.
function raster(slot,n,orientation){
  let box=cache.get(slot)
  if(!box||box.n!==n){
    const canvas=surface()
    canvas.width=canvas.height=n
    const ctx=canvas.getContext('2d')
    const pixels=ctx.createImageData(n,n)
    const count=n*n
    box={canvas,n,ctx,pixels,uv:new Float32Array(2*count),z:new Float32Array(count),
      first:new Int32Array(n),last:new Int32Array(n)}
    cache.set(slot,box)
    for(let y=0;y<n;y++){
      const dy=1-(y+.5)*2/n, d=Math.sqrt(1-dy*dy)
      const a=box.first[y]=Math.max(0,Math.floor((1-d)*n/2))
      box.last[y]=n-a
      for(let x=a;x<n-a;x++){
        const j=y*n+x, dx=(x+.5)*2/n-1, d2=1-dy*dy-dx*dx
        box.z[j]=Math.sqrt(Math.max(0,d2))
        pixels.data[j*4+3]=255*clamp(d2*n*.25+.5,0,1)
      }
    }
  }
  if(!box.orientation || 1-Math.abs(orientation.dot(box.orientation))>1e-9){
    box.orientation=orientation.clone()
    const m=new Matrix4().makeRotationFromQuaternion(orientation).elements
    const {z,uv,first,last}=box
    for(let y=0;y<n;y++){
      const dy=1-(y+.5)*2/n
      for(let x=first[y];x<last[y];x++){
        const j=y*n+x,dx=(x+.5)*2/n-1,dz=z[j]
        const px=dx*m[0]+dy*m[1]+dz*m[2],py=dx*m[4]+dy*m[5]+dz*m[6],pz=dx*m[8]+dy*m[9]+dz*m[10]
        uv[j*2]=.5+Math.atan2(px,pz)/TAU
        uv[j*2+1]=.5-Math.asin(clamp(py,-1,1))/Math.PI
      }
    }
  }
  return box
}

function texture(slot,id,size,orientation,spin,light,style){
  const n=clamp(Math.round(size/2)*2,20,style.hd?1160:720)
  const {ctx,canvas,pixels,uv,z,first,last}=raster(slot,n,orientation)
  const dst=pixels.data
  const mip=clamp(Math.round(Math.log2(2048/(n*3.25))),0,4)
  const w=2048>>mip,mask=w-1, h=w/2
  const map=maps[bodies[id].map][mip], clouds=maps.earth_clouds[mip], night=maps.earth_nightmap[mip]
  const phase=(spin/TAU%1+2)*w
  const lx=light.x,ly=light.y,lz=light.z
  const earth=id===3, sun=id===0, moon=id===9
  const ambient=style.poster?.15:moon?.055:.09
  const atmospheric=earth||id===7||id===8
  for(let y=0;y<n;y++){
    const ny=1-(y+.5)*2/n
    for(let x=first[y];x<last[y];x++){
      const j=y*n+x,p=4*j,nx=(x+.5)*2/n-1,nz=z[j]
      const sx=(uv[j*2]*w-phase)&mask,sy=(uv[2*j+1]*h)&(h-1)
      const k=(sy*w+sx)*4
      let r=map[k],g=map[k+1],b=map[k+2]
      const mu=lx*nx+ly*ny+lz*nz
      const rim=(1-nz)*(1-nz)
      if(sun){
        const f=clamp((g-104)/100,0,1)
        dst[p]=165+f*183+rim*91
        dst[p+1]=36+f*f*235+rim*150
        dst[p+2]=f*f*f*122+rim*68
        continue
      }
      const lit=clamp((mu+.18)*2.8,0,1)
      const intensity=ambient+(style.poster?.68:.72)*Math.sqrt(Math.max(mu,0))+lit*(style.poster?.19:.215)
      if(earth){
        const cloud=clouds[k]*.00345
        r=(r*1.06-14)*(1-cloud)+260*cloud
        g=(g*1.13-10)*(1-cloud)+265*cloud
        b=(b*1.24-5)*(1-cloud)+275*cloud
      }else if(id===5 || id===6){
        r=(r-150)*1.21+157
        g=(g-150)*1.32+144
        b=(b-150)*1.38+135
      }else if(moon){
        r=(r-145)*1.39+181;g=(g-145)*1.39+177;b=(b-145)*1.39+171
      }else if(id===2||id===4){
        r=(r-154)*1.14+164;g=(g-154)*(id===2?1.44:1.02)+148;b=(b-154)*1.16+150
      }else if(id===7||id===8){
        const band=id===7?1+.02*Math.sin(48*uv[2*j+1])+.036*Math.cos(31*uv[2*j+1]):1
        r=r*.81*band;g=g*band;b=b*1.115*band
      }
      const edge=rim*(.18+.82*lit)
      let red=r*intensity,green=g*intensity,blue=b*intensity
      if(earth){
        const dark=(1-lit)*.93
        red+=night[k]*dark; green+=night[k+1]*dark;blue+=night[k+2]*dark
        const haze=(1-nz)*lit
        red+=haze*10;green+=haze*33;blue+=haze*76
      }
      if(atmospheric){
        red+=edge*106;green+=edge*166;blue+=edge*205
      }else{
        red+=edge*59;green+=edge*47;blue+=edge*40
      }
      dst[p]=red;dst[p+1]=green;dst[p+2]=blue
    }
  }
  ctx.putImageData(pixels,0,0)
  return canvas
}
function saturnRing(c,x,y,r,pole,front){
  const data=maps.ring[0]
  const angle=Math.atan2(pole.x,pole.y),ratio=Math.max(.008,Math.abs(pole.z))
  c.save();c.translate(x,y);c.rotate(angle)
  if((pole.z>=0)!==front)c.scale(1,-1)
  c.scale(1,ratio)
  const count=clamp(Math.round(1.4*r),60,380)
  for(let i=0;i<count;i++){
    const k=4*Math.min(2047,Math.floor(2048*i/count))
    const rr=r*(1.12+1.21*i/count)
    c.beginPath();c.arc(0,0,rr,0,Math.PI)
    c.strokeStyle='rgba('+[data[k]*1.6+15,data[k+1]*1.5+9,data[k+2]*1.36+3,Math.min(1,data[k+3]/200)]+')'
    c.lineWidth=1.6*r/count+.45;c.stroke()
  }
  c.restore()
}

export function sphere(c,id,x,y,r,orientation,spin,light,style={}){
  const extent=id===6?2.5:id===0?3:1.12
  if(r<=0||x+r*extent<0||y+r*extent<0||x-r*extent>innerWidth||y-r*extent>innerHeight)return
  const pole=v(0,1,0).applyQuaternion(orientation)
  if(id===6&&!style.noRing)saturnRing(c,x,y,r,pole,false)
  if(id===0){
    glow(c,x,y,r*3.55,[[0,'#ffb539ff'],[.24,'#ff9c22dd'],[.36,'#ff77196b'],[.57,'#fc5e0d22'],[1,'#ff420000']])
    c.save();c.globalCompositeOperation='source-over'
    c.drawImage(images.corona,x-1.72*r,y-1.67*r,r*3.53,r*3.53)
    c.restore()
  }else if(id===3){
    glow(c,x,y,r*1.14,[[0,'#006dff00'],[.865,'#59adff95'],[.9,'#147cff42'],[1,'#1170ff00']])
  }
  const resolution=(style.hd?1.7:1.32)*Math.min(devicePixelRatio,1.5)
  const size=r*2*resolution
  const tile=texture(style.slot??id,id,size,orientation,spin,light,style)
  if(id===0){
    c.save();c.globalAlpha=style.hd?.61:.21
    c.drawImage(tile,x-.972*r,y-.972*r,1.944*r,1.944*r)
    c.restore()
  }else c.drawImage(tile,x-r,y-r,2*r,2*r)
  if(id===6&&!style.noRing)saturnRing(c,x,y,r,pole,true)
}
export function axis(c,x,y,r,orientation,sz,showText=false){
  const n=v(0,1,0).applyQuaternion(orientation)
  for(const k of [-1,1]){
    const x1=x+k*n.x*r*1.4, y1=y-k*n.y*r*1.4
    path(c,[[x,y],[x1,y1]],'#9bffefac',1.15,[5,4])
    if(showText)label(c,k===1?'N':'S',x1,y1-k*12,sz*.87,mint)
  }
  dot(c,x+n.x*r,y-n.y*r,3,mint)
}
export function latitude(c,x,y,r,orientation,lat,color,width=1,dash=[4,3]){
  const line=[]
  for(let j=0;j<=180;j++){
    const p=location(lat,j*2-180).applyQuaternion(orientation)
    if(p.z>=-.001)line.push([x+p.x*r,y-p.y*r])
    else if(line.length){path(c,line,color,width,dash);line.length=0}
  }
  if(line.length)path(c,line,color,width,dash)
}
