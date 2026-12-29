import type {Farm} from './farm-state'
import type {Point} from './forage'
import {plotLimit,plotCount,plant} from './field-crops'
import {freePatch,patchFits} from './planting'
import {keepOnPath} from './paths'
import {waterCost} from './water'

export type Crop='grass'|'wheat'
type Quote={count:number,cost:number}
const rowSize=3
const rows=[43,53,63,34,71,48,58].map(y=>[35,44,53,62,71].map(x=>({x,y})))
function wheatRow(existing:Point[],limit:number){
 let best:Point[]=[]
 for(const row of rows){
  let line:Point[]=[]
  for(const p of row){
   if(!patchFits(p,existing)){line=[];continue}
   line.push(p)
   if(line.length===limit)return line
   if(line.length>best.length)best=line
  }
 }
 return best
}
function grassPatches(s:Farm,existing:Point[],limit:number){
 // Existing grass covers one animal each, including grass that has not yet been reserved.
 const hungry=s.animals.filter(a=>!a.satiety&&a.mood!=='flee')
 const need=Math.min(limit,hungry.length-s.grass.length)
 const chosen:Point[]=[]
 if(need<=0)return chosen
 for(const a of hungry.sort((a,b)=>b.hunger-a.hunger)){
  if(a.food)continue
  const p={x:a.x,y:a.y}
  keepOnPath(p)
  const spot=freePatch(p,existing)
  if(!spot)continue
  chosen.push(spot);existing.push(spot)
  if(chosen.length===need)break
 }
 return chosen
}
// The preview and the action use identical water rules and plot limits.
// Positions never enter the save until the player confirms the displayed quantity.
function plan(s:Farm,crop:Crop){
 let limit=0,available=s.water
 const room=Math.min(rowSize,plotLimit-plotCount(s))
 while(limit<room){
  const cost=waterCost(s,limit)
  if(available<cost)break
  available-=cost;limit++
 }
 let spots:Point[]=[]
 if(limit){
  const occupied=[...s.grass,...s.wheat]
  spots=crop==='grass'?grassPatches(s,occupied,limit):wheatRow(occupied,limit)
 }
 let cost=0
 for(let i=0;i<spots.length;i++)cost+=waterCost(s,i)
 const count=spots.length
 const reason=count?'':room<=0?'Поле заполнено':!limit?'Нет воды':
  crop==='wheat'?'Нет места':s.animals.some(a=>!a.satiety&&a.mood==='flee')?'Испугались':
  s.animals.filter(a=>!a.satiety).length<=s.grass.length?'Корма хватает':'Тесно у стада'
 return {count,cost,spots,reason}
}
export function fieldQuote(s:Farm,crop:Crop){
 const {count,cost,reason}=plan(s,crop)
 return {count,cost,reason}
}
export function plantBatch(s:Farm,crop:Crop,shown:Quote){
 if(crop!=='grass'&&crop!=='wheat')return 'Выбери культуру'
 const next=plan(s,crop)
 if(!next.count)return next.reason
 if(next.cost!==shown.cost||next.count!==shown.count)return 'Условия изменились. Проверь расход воды'
 for(const p of next.spots)plant(s,p.x,p.y,crop==='wheat')
 return ''
}
