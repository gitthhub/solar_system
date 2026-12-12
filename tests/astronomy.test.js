import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bodies, planets, MIN, MAX, TAU, START, MONTH, fromUTC, orbit, solveKepler, sunlight,
  cityInfo, solarAltitude, seasonTime, daylight, phaseInfo, tideInfo, formatDate } from '../src/astro.js'
import { eclipse } from '../src/eclipse.js'
import { advance, initial } from '../src/model.js'

const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<=tol, a+' vs '+b)
test('Elliptic positions, extrema, Kepler equation and speed are consistent',()=>{
  for (const {id} of planets){
    for(const d of [MIN,0,START,MAX]){
      const {a,e,point,distance,speed}=orbit(id,d)
      near(Math.hypot(...point()),distance)
      near(Math.hypot(...point(0)),a*(1-e))
      near(Math.hypot(...point(Math.PI)),a*(1+e))
      assert.ok(speed>4&&speed<61)
      for(let M=0;M<=TAU;M+=.1){
        const E=solveKepler(M,e)
        near(E-e*Math.sin(E),M,1e-10)
      }
    }
  }
  near(orbit(3,0).distance,.9833,.0002)
  assert.deepEqual(bodies.filter(b=>b.spin<0).map(b=>b.id),[2,7])
})
test('Sun direction points to zenith at the subsolar point',()=>{
  for (let t=START;t<START+366;t+=1.13){
    const {sub,dec}=sunlight(t)
    near(solarAltitude(t,dec,sub),90,.00001)
    near(solarAltitude(t,-dec,sub+180),-90,.00001)
  }
})
test('Equinoxes, solstices and opposite hemispheres',()=>{
  const seasons=[0,1,2,3].map(k=>seasonTime(2026,k))
  assert.deepEqual(seasons.map(formatDate),['2026-03-20','2026-06-21','2026-09-23','2026-12-21'])
  const ds=seasons.map(t=>sunlight(t).dec)
  near(daylight(40,ds[0]),12)
  near(daylight(40,ds[1]),14.844,.002)
  near(daylight(-40,ds[1])+daylight(40,ds[1]),24)
  near(daylight(70,ds[1]),24)
  near(daylight(70,ds[3]),0)
  near(daylight(0,ds[2]),12)
})
test('Civil time, DST, half-hour offsets and date boundaries',()=>{
  const summer=fromUTC(2026,6,21,4),winter=fromUTC(2026,1,21,4)
  assert.equal(cityInfo(summer,0).time,'12:00')
  assert.equal(cityInfo(summer,2).time,'00:00')
  assert.equal(cityInfo(winter,2).time,'23:00')
  assert.equal(cityInfo(winter,2).date,'01/20')
  assert.equal(cityInfo(summer,7).offset,330)
  assert.equal(cityInfo(summer,0).offset,cityInfo(summer,11).offset)
})
test('Lunar cycle, quadrature and spring/neap tides',()=>{
  for(const n of [-1,0,1]){
    for (let k=0;k<4;k++){
      const t=(n+k/4)*MONTH
      near(phaseInfo(t).fraction,[0,.5,1,.5][k])
      near(tideInfo(t).range,k%2===0?1:.54/1.46)
    }
  }
})
test('Shadow geometry distinguishes central, partial, annular and missed events',()=>{
  for(const [sub,variant,status] of [
    [0,0,'日全食'],[0,1,'日偏食'],[0,2,'日环食'],[0,3,'未发生日食'],
    [1,0,'月全食'],[1,1,'月偏食'],[1,3,'满月'],
  ]){
    assert.equal(eclipse({sub,variant,t:50}).status,status)
    assert.equal(eclipse({sub,variant,t:0}).partial,false)
    assert.equal(eclipse({sub,variant,t:100}).partial,false)
  }
})
test('Bounded timelines pause at their limits',()=>{
  for(const [scene,min,max] of [[0,MIN,MAX],[2,MIN,MAX],[3,MIN,MAX],[5,0,100]]){
    const m=initial(scene)
    for(const end of [min,max]){
      m.playing=true
      advance(m,end-m.t+(end===min?-1:1))
      assert.equal(m.t,end)
      assert.equal(m.playing,false)
    }
  }
})
