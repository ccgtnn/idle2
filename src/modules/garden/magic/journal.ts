import type {Grove} from './model'
import {bank,limit,open,sum} from './catalog'
import {element} from './traits'
import {oldest} from './lab'

export const lessons=[
 {name:'Пробуждение',goal:'Придай растению стихию',help:'Выбери любую ветвь. Для первой охоты удобно превратить Кристаллолист в Инеевое древо.',reward:'По 2 ед. каждого ингредиента',items:[2,2,2,2,2,2],
  done:(s:Grove)=>s.known.some((known,id)=>known&&id%4!==0)},
 {name:'Первый полёт',goal:'Поймай стихийную бабочку',help:'Открой ловушку на поляне с изменённым растением. Освободи место и выбери нужный вид. Медовка встречается повсюду и здесь не засчитывается.',reward:'3 кристалла и 3 ед. янтаря',items:[3,0,0,3,0,0],
  done:(s:Grove)=>s.caught.slice(1).some(Boolean)},
 {name:'Первый настой',goal:'Приготовь стихийное зелье',help:'Забери улов и выбери рецепт своей бабочки. Дождись готовности флакона. Медовый настой не засчитывается.',reward:'Охота за четырьмя хранительницами',items:[0,0,0,0,0,0],
  done:(s:Grove)=>sum(s.brews.slice(1))>0}
]
export function claim(s:Grove,id:number){
 const q=lessons[id]
 if(!q||s.journal.step!==id||!q.done(s))return false
 q.items.forEach((v,i)=>{s.materials[i]=Math.min(limit,s.materials[i]+v)})
 s.journal.step++
 return true
}
export const guardians=[
 {name:'Двукрылка',route:[1,7],potion:6,benefit:'Растения рядом с другой стихией дают +1 за каждый сбор.'},
 {name:'Ночная корона',route:[2,10,5],potion:5,benefit:'Новые настои готовятся на 25% быстрее после действия катализаторов.'},
 {name:'Хозяйка рощи',route:[3,9,6],potion:3,benefit:'Каждое растение накапливает на 3 сбора больше, в том числе в закрытой игре.'},
 {name:'Грозовая стрела',route:[4,2,1,7],potion:4,benefit:'За один полёт в каждую ловушку попадает на одну бабочку больше, если хватает места.'}
]
// Paths may turn, but never cross the avenue or reuse a bed.
export function neighbours(i:number){
 return [i-4,i^1,i+4].filter(j=>j>=0&&j<16&&bank(i)===bank(j))
}
export function trace(s:Grove,route:number[]){
 let best:number[]=[]
 function extend(chain:number[],i:number){
  const f=s.beds[i]
  if(!f||element(f)!==route[chain.length]||chain.includes(i))return
  const next=[...chain,i]
  if(next.length>best.length)best=next
  if(next.length<route.length)for(const j of neighbours(i))extend(next,j)
 }
 for(let i=0;i<16&&best.length<route.length;i++)extend([],i)
 return best
}
export function clue(s:Grove,id:number){
 const g=guardians[id],path=trace(s,g.route)
 const needs=g.route[path.length]
 const candidates=path.length&&needs?neighbours(path[path.length-1]).filter(i=>!path.includes(i)&&open(s.size,i)):[]
 const slot=oldest(s,g.potion)
 return {path,needs,candidates,slot,ready:!needs&&slot>=0}
}
export function summon(s:Grove,id:number){
 const j=s.journal
 if(!Number.isInteger(id)||!guardians[id]||j.step!==lessons.length||j.found[id])return false
 const {ready,slot}=clue(s,id)
 if(!ready)return false
 s.bottles[slot]--
 j.found[id]=true
 j.active=id
 const next=j.found.indexOf(false)
 j.focus=next<0?id:next
 return true
}
export function activate(s:Grove,id:number){
 const j=s.journal
 if(!Number.isInteger(id)||!j.found[id]||j.active===id)return false
 j.active=id
 return true
}
export function track(s:Grove,id:number){
 const j=s.journal
 if(!Number.isInteger(id)||!guardians[id]||j.found[id]||j.focus===id||j.step<lessons.length)return false
 j.focus=id
 return true
}
