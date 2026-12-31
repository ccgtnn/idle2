import {type Garden,type Cell,type Flower,maxTime,maxCoins,maxSeeds,maxDecorStock} from './index'
import {total,ornaments,unlocked,decorSlots,exhibitionCount} from './catalog'
export const saveKey='idle2.fellaria.garden.v1'
function obj(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==='object'&&!Array.isArray(v)}
const int=(x:unknown,a:number,b:number)=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=a&&x<=b
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const stamp=(v:unknown)=>int(v,0,maxTime)
const commonKeys=['version','started','clock','coins','capacity','cells','seeds','discovered','decorStock','cross']
type Legacy=Omit<Garden,'version'|'cells'|'decor'|'awards'>&{version:1,cells:Cell[]}
function migrate(s:Legacy):Garden{
 const decor:(number|null)[]=decorSlots.map(()=>null),stock=[...s.decorStock]
 const cells=s.cells.map(f=>{
  if(f?.kind!=='decor')return f as Flower|null
  const target=decorSlots.findIndex((d,i)=>d.decor===f.decor&&decor[i]===null)
  if(target>=0)decor[target]=f.decor
  else stock[f.decor]++
  return null
 })
 return {...s,version:2,cells,decor,decorStock:stock,awards:Array(exhibitionCount).fill(false)}
}
export function decode(raw:string):Garden|null{
 if(raw.length>100000)return null
 let s:unknown
 try{s=JSON.parse(raw)}catch{return null}
 if(!obj(s)||(s.version!==1&&s.version!==2))return null
 const legacy=s.version===1
 if(!exact(s,legacy?commonKeys:[...commonKeys,'decor','awards'])||
  !int(s.started,0,maxTime-200000)||!int(s.clock,0,maxTime-200000)||Number(s.started)>Number(s.clock)||!int(s.coins,0,maxCoins)||![8,12,16].includes(Number(s.capacity))||typeof s.capacity!=='number')return null
 if(!Array.isArray(s.seeds)||s.seeds.length!==total||!s.seeds.every(n=>int(n,0,maxSeeds)))return null
 if(!Array.isArray(s.discovered)||s.discovered.length!==total||!s.discovered.every(n=>typeof n==='boolean'))return null
 if(!Array.isArray(s.decorStock)||s.decorStock.length!==ornaments.length||!s.decorStock.every(n=>int(n,0,legacy?maxSeeds:maxDecorStock)))return null
 if(!Array.isArray(s.cells)||s.cells.length!==16||!s.cells.every((f,i)=>{
  if(f===null)return true
  if(!unlocked(Number(s.capacity),i)||!obj(f))return false
  if(f.kind==='decor')return legacy&&exact(f,['kind','decor'])&&int(f.decor,0,ornaments.length-1)
  return f.kind==='flower'&&exact(f,['kind','cultivar','readyAt','collectAt','watered'])&&int(f.cultivar,0,total-1)&&stamp(f.readyAt)&&stamp(f.collectAt)&&Number(f.readyAt)<=Number(f.collectAt)&&typeof f.watered==='boolean'
 }))return null
 if(s.cross!==null&&(!obj(s.cross)||!exact(s.cross,['cultivar','readyAt'])||!int(s.cross.cultivar,1,total-1)||Number(s.cross.cultivar)%5===0||!stamp(s.cross.readyAt)))return null
 if(legacy)return migrate(s as Legacy)
 if(!Array.isArray(s.decor)||s.decor.length!==decorSlots.length||!s.decor.every((d,i)=>d===null||d===decorSlots[i].decor)||
 !Array.isArray(s.awards)||s.awards.length!==exhibitionCount||!s.awards.every(a=>typeof a==='boolean'))return null
 return s as Garden
}
export const encode=(s:Garden)=>JSON.stringify(s)
