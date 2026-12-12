import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, Info, X, ExternalLink } from 'lucide-react'
import { nav } from './model.js'
import { bodies, number } from './astro.js'

const classes=[
  ['哪颗行星的一年最短？','在比例菜单中打开「行星数据对比」，按公转周期排序。把速度调到每秒 30 天，观察水星和海王星走过的角度。再切到「日期星位」，观察水星经过近日点时的速度。','轨道越大，公转周期通常越长。对绕同一恒星的行星，公转周期的平方与轨道半长轴的立方成正比。行星沿椭圆运动，在相等时间里扫过相等面积，靠近太阳时运动更快。'],
  ['月球为什么总以同一面朝向地球？','把月球调到起点，观察青色标记。分别在「同步自转」和「假如不自转」下走过半圈，再用「真实比例」比较地月距离。','相对恒星，月球公转一次和自转一次都约需 27.32 天。真实轨道略呈椭圆，月球还会有轻微的天平动，因此长期累计能看到超过一半的月面。'],
  ['南北半球为什么季节相反？','切换夏至和冬至，对比地轴朝向。进入「光照视角」，把纬度从北纬 40° 拉到南纬 40°，记录白昼时长和正午太阳高度。','夏半年白昼较长，阳光也较直射，地表能得到更多能量。地球约在 1 月初最接近太阳，那时北半球正值冬季。'],
  ['同一时刻，哪些城市已经是明天？','选择北京和纽约，移动世界时滑杆。再将日期在 1 月和 7 月之间切换，观察夏令时。对比北京和乌鲁木齐，看看同一法定时间下的日照差别。','地球相对太阳平均每小时转过 15°。法定时间按时区统一，太阳高度还会受经度和纬度影响。晨昏线把昼半球和夜半球分开。'],
  ['为什么每月通常有两次大潮？','按新月、上弦、满月、下弦的顺序点选，观察亮面。再到「潮汐原理」重复操作，将速度降到每秒 1 小时，追踪金色观测点。','除月食外，月球始终约有一半被太阳照亮。新月和满月时，太阳和月球的引潮作用沿同一轴线增强。理想半日潮中，相邻两次高潮约隔 12 小时 25 分钟。'],
  ['为什么新月不一定发生日食？','在「日食」中将进度调到中点，比较全食与环食。选「错开」看影子落在哪里。换成月食，再观察是谁挡住了阳光。','月球轨道与黄道面相交于两个交点，只有新月或满月恰在交点附近才可能发生食。月全食时，部分阳光穿过地球大气，短波光更易被散射，向月球折射的光偏红。']
]
const sources=[
  ['NASA / JPL · 行星轨道根数','https://ssd.jpl.nasa.gov/planets/approx_pos.html'],
  ['NASA / JPL · 行星物理参数','https://ssd.jpl.nasa.gov/planets/phys_par.html'],
  ['NASA · 地球四季','https://spaceplace.nasa.gov/seasons/en/'],
  ['NASA · 月球与月相','https://science.nasa.gov/moon/moon-phases/'],
  ['NASA · 日食和月食原理','https://science.nasa.gov/eclipses/geometry/'],
  ['NASA · 安全观测太阳','https://science.nasa.gov/eclipses/safety/'],
  ['NOAA · 大潮和小潮','https://oceanservice.noaa.gov/facts/springtide.html'],
  ['Solar System Scope · 天体贴图','https://www.solarsystemscope.com/textures/'],
  ['CC BY 4.0 许可','https://creativecommons.org/licenses/by/4.0/'],
]
export default function Guide({scene,about,onClose,go,open}){
  const [k,setK]=useState(scene)
  const ref=useRef()
  useEffect(()=>{
    const d=ref.current
    d.showModal()
    return ()=>d.close()
  },[])
  return <dialog className="glass" aria-label={about?'模型说明':'讲解指南'} ref={ref} onCancel={onClose}
    onClick={e=>{if(e.target===ref.current)onClose()}}>
    <div className="modal-wrap">
      <div className="between"><h2>{about?<Info/>:<BookOpen/>}{about?'模型说明':'讲解指南'}</h2><button onClick={onClose} aria-label="关闭"><X/></button></div>
      {about?<>
        <h3>比例与时间</h3>
        <p>「示意比例」将行星分散放置，采用平均公转周期和示意圆轨道，日期标记模拟时间。选择「日期星位」或在日历中指定日期，可用 JPL 参数近似计算该时刻的方位。所有日期和时间输入均以 UTC 为准。</p>
        <p>「日期星位」压缩半长轴，保留椭圆形状与倾角。「真实距离」按同一尺度绘制轨道，行星放大为标记。切到俯视再缩放，查看内行星。比例菜单中的「行星数据对比」可按各参数排序。1 天文单位（AU）约为 1.496 亿千米。直径对比不含行星环。</p>
        <h3>计算范围与近似</h3>
        <p>星位适用 1800 至 2050 年，地球位置以地月质心近似。总览中的月球相位仅作示意。自转以恒星日计，极轴方位和起始经度用于演示。快速播放时，画面采样可能使自转看似变慢或反向。点选行星可慢放。</p>
        <p>讲解场景各自计时。地月运动使用平均周期，月相图以月北朝上显示。理想潮位叠加日月半日分量并夸大形变。食象按光线几何示意，天体尺度和食程经调整。潮汐和食象均不用于实地预报。</p>
        <p>四季和昼夜用简化太阳位置，忽略大气折射、地形和太阳视半径。时钟使用浏览器的 IANA 时区数据。世界时滑杆覆盖当前 UTC 日。</p>
        <h3>数据与图像来源</h3>
        <p>球面纹理由 Solar System Scope 提供，按 CC BY 4.0 授权，渲染时调整色彩、光照与云层。星空背景、太阳日冕和标志由 AI 辅助生成，星空不代表观测星图。小行星带的粒子数量与大小仅作示意。</p>
        <div className="sources">{sources.map(([s,url])=><a key={s} href={url} target="_blank" rel="noreferrer">{s}<ExternalLink/></a>)}</div>
      </>:<>
        <div className="guide-tabs">{nav.map((s,i)=><button key={s} aria-pressed={k===i} onClick={()=>setK(i)}>{s}</button>)}</div>
        <h3>{classes[k][0]}</h3>
        <p>{classes[k][1]}</p>
        <div className="instruct">{classes[k][2]}</div>
        <button className="primary" onClick={()=>go(k)}>进入{nav[k]}演示 <ArrowRight/></button>
        <h3>演示操作</h3>
        <p>点击天体查看参数，拖动旋转，滚轮或双指缩放。点日期可跳转时间，点速度可选择倍速。按空格播放或暂停，左右方向键逐步调整，R 恢复视角。</p>
        <button className="link" onClick={()=>open('about')}><Info/> 查看模型说明与数据来源</button>
      </>}
    </div>
  </dialog>
}
