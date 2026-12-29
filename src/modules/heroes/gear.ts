import {castIds,type Hero} from '../../core/cast'
import type {GearBonus} from '../../core/combat-stats'

export const slots=['Меч','Доспех','Щит','Браслет'] as const
export const statNames=['Здоровье','Атака','Защита','Скорость атаки']
export const tiers=['Обычная','Необычная','Редкая','Эпическая','Легендарная','Мифическая']
export const unlock=[1,5,10,15,20,25]
export const primary=[1,2,0,3]
export type Gear={id:number,slot:number,tier:number,level:number,extra:number,owner?:Hero}
export const validSlot=(slot:number)=>Number.isInteger(slot)&&slot>=0&&slot<slots.length
export const levelCap=(tier:number)=>5*(tier+1)
export const gearName=(item:Gear)=>slots[item.slot]+' · ур. '+item.level
export const worn=(items:Gear[],hero:Hero,slot:number)=>items.find(x=>x.slot===slot&&x.owner===hero)
export const nextExtra=(slot:number,extra:number)=>{
 const next=(extra+1)%4
 return next===primary[slot]?(next+1)%4:next
}
// Tenths of a percent, in the same order as the combat profile.
export function bonus(item:Gear):GearBonus{
 const values:GearBonus=[0,0,0,0]
 const stat=primary[item.slot]
 values[stat]=(30+item.tier*30+(item.level-1)*4)/(stat===3?2:1)
 if(item.tier>=1)values[item.extra]=(10+item.tier*4)/(item.extra===3?2:1)
 return values
}
export function equipped(items:Gear[]|undefined,hero:Hero){
 const result:GearBonus=[0,0,0,0]
 for(const item of items??[])if(item.owner===hero)bonus(item).forEach((v,i)=>result[i]+=v)
 return result.some(Boolean)?result:undefined
}
export function assign(items:Gear[],item:Gear,hero:Hero){
 if(item.owner)throw Error('Вещь уже надета')
 const old=worn(items,hero,item.slot)
 if(old)delete old.owner
 item.owner=hero
}
export function bestFree(items:Gear[],hero:Hero){
 let changed=0
 for(let slot=0;slot<slots.length;slot++){
  const old=worn(items,hero,slot)
  let best=old
  for(const item of items)if(!item.owner&&item.slot===slot&&
   (!best||bonus(item)[primary[slot]]>bonus(best)[primary[slot]]))best=item
  if(best&&best!==old){assign(items,best,hero);changed++}
 }
 return changed
}
export function validateGear(items:Gear[],last:number,has:(hero:Hero)=>boolean){
 const taken=new Set<string>(),ids=new Set<number>()
 if(!Array.isArray(items))throw Error('Повреждён инвентарь')
 for(const x of items){
  if(!x||!validSlot(x.slot)||!Number.isSafeInteger(x.id)||x.id<1||x.id>last||ids.has(x.id)||
   !Number.isInteger(x.tier)||x.tier<0||x.tier>=tiers.length||!Number.isInteger(x.level)||x.level<1||x.level>levelCap(x.tier)||
   !validSlot(x.extra)||x.extra===primary[x.slot])throw Error('Повреждена экипировка')
  ids.add(x.id)
  if(x.owner!==undefined){
   const key=x.owner+'/'+x.slot
   if(!castIds.includes(x.owner)||!has(x.owner)||taken.has(key))throw Error('Неверный владелец вещи')
   taken.add(key)
  }
 }
}
