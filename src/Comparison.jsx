import { useEffect, useRef, useState } from 'react'
import { Table2, X, ChevronsUpDown } from 'lucide-react'
import { planets, number, AU, elements } from './astro.js'
import { selectPlanet } from './model.js'
const fields=[
  ['轨道半长轴','AU',p=>p.a],
  ['平均直径','千米',p=>p.r*2],
  ['地球直径倍数','倍',p=>p.r/6371],
  ['公转周期','天',p=>p.period],
  ['自转周期','小时',p=>Math.abs(p.spin)*24],
  ['自转轴倾角','度',p=>p.tilt],
  ['离心率','',p=>elements[p.id][0][1]],
  ['轨道倾角','度',p=>Math.abs(elements[p.id][0][2])],
]
export default function Comparison({update,close,model}){
  const [sort,setSort]=useState({key:0,order:1})
  const [km,setKm]=useState(false)
  const ref=useRef(null)
  useEffect(()=>{
    const dialog=ref.current
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  const by=fields[sort.key][2]
  const rows=planets.slice().sort((a,b)=>sort.order*(by(a)-by(b)))
  const cell=(p,j)=>{
    const v=fields[j][2](p)
    if(j===0)return km?number(v*AU/10000):v.toFixed(3)
    if(j===1)return number(v)
    if(j===4)return v.toFixed(2)+(p.spin<0?' 逆':'')
    if(j===5||j===7)return v.toFixed(2)+'°'
    return v.toFixed(j===6?4:2)
  }
  return <dialog className="glass comparison" aria-label="行星数据对比" ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="modal-wrap">
      <div className="between"><h2><Table2/>行星数据对比</h2><button aria-label="关闭" onClick={close}><X/></button></div>
      <div className="between">
        <span>点击列名排序，点击行星查看特写</span>
        <div className="choices">{['AU','万千米'].map((s,i)=><button key={s} aria-pressed={+km===i} onClick={()=>setKm(!!i)}>{s}</button>)}</div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>行星</th>{fields.map(([s,unit],i)=>
            <th key={s} aria-sort={sort.key!==i?'none':sort.order===1?'ascending':'descending'}>
              <button onClick={()=>setSort({key:i,order:sort.key===i?-sort.order:1})}>{s}<ChevronsUpDown/></button>
              <small>{i===0&&km?'万千米':unit||'—'}</small>
            </th>)}</tr></thead>
          <tbody>{rows.map(p=><tr key={p.id}>
            <th><button onClick={()=>{update(selectPlanet(model,p.id));close()}}>{p.name}</button></th>
            {fields.map(([s],j)=><td key={s}>{cell(p,j)}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
      <p>日距以轨道半长轴表示。公转和自转周期相对遥远恒星计量，单位为地球日和小时。“逆”表示逆向自转。轨道倾角以 J2000 黄道面为参考。</p>
    </div>
  </dialog>
}
