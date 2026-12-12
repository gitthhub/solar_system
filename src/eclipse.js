// A parameterised transit, not an eclipse-prediction service. All coordinates
// below are fractions of the illustration width. Shadows are projected from
// the two limbs of the extended light source, not from its centre alone.
export function eclipse(m){
  const lunar=m.sub===1, type=m.variant
  const sun={x:.105,y:0,r:lunar?.133:.113}
  const earth={x:lunar?.489:.82,y:0,r:.088}
  const moon={x:lunar?.827:.535,r:lunar?.037:type===2?.034:.049,y:0}
  const blocker=lunar?earth:moon
  const receiver=lunar?moon:earth
  const k=(receiver.x-blocker.x)/(blocker.x-sun.x)
  const umbra=blocker.r+k*(blocker.r-sun.r)
  const pen=blocker.r+k*(blocker.r+sun.r)
  const radius=lunar?moon.r:moon.r*(1+k)
  const occult=lunar?umbra:sun.r*k
  const scale=lunar?1:1+k
  const minDist=type===1?Math.max(radius,occult)*.85:type===3?pen+receiver.r+.028:0
  const x=(m.t-50)/50*(radius+occult)*1.24
  const d=Math.hypot(x,minDist)
  moon.y=d/scale
  if(m.t<50&&minDist===0)moon.y*=-1
  const central=d<=Math.abs(occult-radius)
  const partial=d<occult+radius
  let status=lunar?'满月':'未发生日食'
  if(central) status=lunar?'月全食':radius>occult?'日全食':'日环食'
  else if(partial)status=lunar?'月偏食':'日偏食'
  else if(lunar&&d<pen+radius)status='半影月食'
  return {sun,earth,moon,blocker,receiver,k,umbra,pen,radius,occult,x,d,minDist,central,partial,status,lunar}
}

