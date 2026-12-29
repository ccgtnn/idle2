import {castIds,type Hero} from '../../core/cast'
import type {GearBonus} from '../../core/combat-stats'

export const slots=['Меч','Доспех','Щит','Браслет'] as const
export const statNames=['Здоровье','Атака','Защита','Скорость атаки']
export const tiers=['Обычная','Необычная','Редкая','Эпическая','Легендарная','Мифическая']
export const unlock=[1,5,10,15,20,25]
export const primary=[1,2,0,3]
// Permanent set IDs and v1 bonus values: historical fights use these same bonuses.
export const gearSets={
 bastion:{name:'Оплот',mark:'◆',color:'#8ee4c0',two:[0,30],four:[2,50]},
 blade:{name:'Клинок',mark:'✦',color:'#ffc177',two:[1,30],four:[1,50]},
 storm:{name:'Буря',mark:'↯',color:'#82cfff',two:[3,15],four:[3,25]},
} as const
export type GearSet=keyof typeof gearSets
export const gearSetIds=Object.keys(gearSets) as GearSet[]
export const isGearSet=(id:unknown):id is GearSet=>typeof id==='string'&&Object.hasOwn(gearSets,id)
export const setEffect=([stat,value]:readonly [number,number])=>statNames[stat]+' +'+value/10+'%'
export type Gear={id:number,slot:number,tier:number,level:number,extra:number,owner?:Hero,set?:GearSet}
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
// A set counts distinct equipped slots, not all copies owned by the player.
function counts(loadout:readonly Gear[]){
 return gearSetIds.map(id=>({id,count:new Set(loadout.filter(x=>x.set===id).map(x=>x.slot)).size}))
}
export const setProgress=(items:readonly Gear[]|undefined,hero:Hero)=>counts((items??[]).filter(x=>x.owner===hero))
export function loadoutBonus(loadout:readonly Gear[]):GearBonus{
 const result:GearBonus=[0,0,0,0]
 for(const item of loadout)bonus(item).forEach((v,i)=>result[i]+=v)
 for(const {id,count} of counts(loadout)){
  const set=gearSets[id]
  if(count>=2)result[set.two[0]]+=set.two[1]
  if(count>=4)result[set.four[0]]+=set.four[1]
 }
 return result
}
export function equipped(items:Gear[]|undefined,hero:Hero){
 const result=loadoutBonus((items??[]).filter(x=>x.owner===hero))
 return result.some(Boolean)?result:undefined
}
export function assign(items:Gear[],item:Gear,hero:Hero){
 if(item.owner)throw Error('Вещь уже надета')
 const old=worn(items,hero,item.slot)
 if(old)delete old.owner
 item.owner=hero
}
// For histories with no set items, retain the original slot-by-slot rule.
export function bestFree(items:Gear[],hero:Hero){
 if(items.some(x=>x.set&&(!x.owner||x.owner===hero)))return bestSetLoadout(items,hero)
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
// Generic score: speed bonuses have half the per-piece budget, so count them twice.
// Reduce to one best candidate per slot + set. At most 4^4 combinations, no Cartesian
// product over the whole inventory. Equal scores preserve worn equipment.
const score=(b:GearBonus)=>b[0]+b[1]+b[2]+2*b[3]
function bestSetLoadout(items:Gear[],hero:Hero){
 const current=slots.map((_,slot)=>worn(items,hero,slot))
 const groups=current.map((old,slot)=>{
  const best=new Map<GearSet|undefined,Gear>()
  if(old)best.set(old.set,old)
  for(const item of items)if(!item.owner&&item.slot===slot){
   const prev=best.get(item.set)
   if(!prev||score(bonus(item))>score(bonus(prev)))best.set(item.set,item)
  }
  return best.size?[...best.values()]:[undefined]
 })
 let result=current,top=score(loadoutBonus(current.filter((x):x is Gear=>!!x))),changes=0
 function visit(picks:(Gear|undefined)[]){
  if(picks.length===slots.length){
   const value=score(loadoutBonus(picks.filter((x):x is Gear=>!!x)))
   const n=picks.filter((x,i)=>x!==current[i]).length
   if(value>top||value===top&&n<changes){top=value;changes=n;result=picks}
   return
  }
  for(const candidate of groups[picks.length])visit([...picks,candidate])
 }
 visit([])
 for(const item of result)if(item&&!item.owner)assign(items,item,hero)
 return changes
}
export function validateGear(items:Gear[],last:number,has:(hero:Hero)=>boolean){
 const taken=new Set<string>(),ids=new Set<number>()
 if(!Array.isArray(items))throw Error('Повреждён инвентарь')
 for(const x of items){
  if(!x||!validSlot(x.slot)||!Number.isSafeInteger(x.id)||x.id<1||x.id>last||ids.has(x.id)||
   !Number.isInteger(x.tier)||x.tier<0||x.tier>=tiers.length||!Number.isInteger(x.level)||x.level<1||x.level>levelCap(x.tier)||
   !validSlot(x.extra)||x.extra===primary[x.slot]||x.set!==undefined&&!isGearSet(x.set))throw Error('Повреждена экипировка')
  ids.add(x.id)
  if(x.owner!==undefined){
   const key=x.owner+'/'+x.slot
   if(!castIds.includes(x.owner)||!has(x.owner)||taken.has(key))throw Error('Неверный владелец вещи')
   taken.add(key)
  }
 }
}
