import {pool,castIds,type Hero} from '../../core/cast'
import {kits} from './kits'
// Collection growth uses Idle I bases. Battle has its own normalized combat stats.
const bases:Record<string,readonly number[]>={
 'воин':[1050,150,100,1], 'лекарь':[800,130,70,1], 'маг':[700,180,55,.9],
 'страж':[1400,80,160,.8], 'стрелок':[750,170,60,1.2], 'поддержка':[900,130,85,1]
}
function profile(id:Hero){
 const {name,kind,role,rank}=pool[id]
 const combatRole=kits[name][0]
 const base=bases[combatRole]
 if(!base)throw Error('Неизвестная роль '+name)
 return {name,kind:kind[0].toUpperCase()+kind.slice(1),role,combatRole,rarity:rank,base}
}
export const roster=Object.fromEntries(castIds.map(id=>[id,profile(id)])) as Record<Hero,ReturnType<typeof profile>>
export type Id=Hero
export const ids=castIds
export const maxStars=(id:Id)=>({R:3,SR:4,SSR:18})[roster[id].rarity]
export type Progress={stars:number,level:number,breaks:number[]}
export const start=():Progress=>({stars:1,level:1,breaks:[]})
export function duplicate(id:Id,p:Progress){
 validate(id,p)
 return p.stars>=maxStars(id)?{hero:p,shards:1}:{hero:{...p,stars:p.stars+1},shards:0}
}
export const ceiling=(stars:number)=>stars<5?20+15*stars:stars<=10?30*stars:Infinity
export const cap=(p:Progress)=>ceiling(p.stars)
export const starLabel=(n:number)=>n<=5?n+'★':n<=10?'Красная '+(n-5)+'★':'Особая '+(n-10)+'✦'
export const starColor=(n:number)=>n<=5?'#ffda78':n<=10?'#ff717b':'#8feaff'
export function action(p:Progress){
 if(p.level===95&&p.stars>=5&&!p.breaks.includes(95))return 'break'
 if(p.level>=cap(p))return 'limit'
 return p.level%10===0&&!p.breaks.includes(p.level)?'break':'level'
}
export function validate(id:Id,p:Progress){
 if(!ids.includes(id)||!p||!Number.isInteger(p.stars)||p.stars<1||p.stars>maxStars(id)||
    !Number.isSafeInteger(p.level)||p.level<1||!Array.isArray(p.breaks)||p.level>cap(p))
  throw Error('Недоступная стадия')
 let index=0
 for(const threshold of [10,20,30,40,50,60,70,80,90,95]){
  if(threshold>p.level||threshold>=cap(p))break
  if(threshold===p.level&&index===p.breaks.length)break
  if(p.breaks[index++]!==threshold)throw Error('Пропущен прорыв')
 }
 // From 100 only the current paid breakthrough needs storage.
 if(p.level>=100&&p.level%10===0&&p.level<cap(p)&&p.breaks[index]===p.level)index++
 if(index!==p.breaks.length)throw Error('Лишний прорыв')
}
export function advance(id:Id,p:Progress):Progress{
 validate(id,p)
 switch(action(p)){
  case 'break':return {...p,breaks:[...p.breaks,p.level]}
  case 'level':return {...p,level:p.level+1,breaks:p.level>=100?p.breaks.filter(n=>n<=95):p.breaks}
  case 'limit':return p
 }
}
// Replay the same transitions, retaining both sides of each breakthrough.
export function stages(id:Id,stars:number,page=0){
 if(!ids.includes(id)||!Number.isInteger(stars)||stars<1||stars>maxStars(id))throw Error('Недоступная звезда')
 if(!Number.isSafeInteger(page)||page<0||page>0&&stars<=10||!Number.isSafeInteger(page*300+300))throw Error('Недоступная страница')
 let p={...start(),stars}
 if(page)p={stars,level:page*300+1,breaks:[10,20,30,40,50,60,70,80,90,95]}
 const all=[p]
 while(action(p)!=='limit'&&(p.level<(page+1)*300||action(p)==='break')){
  p=advance(id,p)
  all.push(p)
 }
 return all
}
export function stats(id:Id,p:Progress){
 validate(id,p)
 const {base,rarity}=roster[id]
 const factor={R:1,SR:1.15,SSR:1.3}[rarity]
 const bonus=(1+p.stars*.15)*(1+(p.level-1)*.05)
 const value=(n:number)=>Math.round(Math.round(n*factor)*bonus)
 return [value(base[0]),value(base[1]),value(base[2]),Math.round(base[3]*factor*bonus*1000)/1000]
}

export {kits} from './kits'
export const skillSlots=['Базовая атака','Авто I · 6 с','Авто II · 9 с','Пассивный навык','Ульта · 100 энергии']
