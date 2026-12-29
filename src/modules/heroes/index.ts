import {pool,castIds,type Hero} from '../../core/cast'
import {relicFor,relicStars,type RelicAction} from '../../core/relics'
import {kits} from './kits'
export * from './gear'
import {combatStats,roles,outfit,type GearBonus} from '../../core/combat-stats'
function profile(id:Hero){
 const {name,kind,role,rank}=pool[id]
 const combatRole=kits[name][0]
 const base=roles[combatRole as keyof typeof roles]
 if(!base)throw Error('Неизвестная роль '+name)
 return {name,kind:kind[0].toUpperCase()+kind.slice(1),role,combatRole,rarity:rank,base}
}
export const roster=Object.fromEntries(castIds.map(id=>[id,profile(id)])) as Record<Hero,ReturnType<typeof profile>>
export type Id=Hero
export const ids=castIds
export const maxStars=(id:Id)=>({R:3,SR:4,SSR:18})[roster[id].rarity]
export type Progress={stars:number,level:number,breaks:number[],relic?:'stored'|'equipped'}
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
 if(p.relic!==undefined&&(!relicFor(id)||p.stars<relicStars||!['stored','equipped'].includes(p.relic)))throw Error('Недоступный личный артефакт')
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
export function changeRelic(id:Id,p:Progress,kind:RelicAction):Progress{
 validate(id,p)
 if(!relicFor(id)||p.stars<relicStars)throw Error('Артефакт недоступен')
 if(kind==='awaken'&&p.relic===undefined||kind==='equip'&&p.relic==='stored')return {...p,relic:'equipped'}
 if(kind==='remove'&&p.relic==='equipped')return {...p,relic:'stored'}
 throw Error('Проверьте состояние артефакта')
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
export function stats(id:Id,p:Progress,gear?:GearBonus){
 validate(id,p)
 const {combatRole,rarity}=roster[id]
 const unit=outfit(combatStats(castIds.indexOf(id),combatRole,rarity,p.level,p.stars),gear)
 return [unit.hp,unit.atk,unit.def,unit.speed]
}

export {kits} from './kits'
export const skillSlots=['Базовая атака','Авто I · 6 с','Авто II · 9 с','Пассивный навык','Ульта · 100 энергии']
