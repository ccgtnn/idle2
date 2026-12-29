import {goods,slots,space,recipes,type Basket,type Site,type Item} from './catalog'
type Contract={id:string,name:string,tier:0|1|2,cost:Basket,bonus:number,reputation:number}
export const contracts:readonly Contract[]=[
 {id:'inn',name:'Трактир «Золотой колос»',tier:0,cost:{bread:8,cake:5,egg:6},bonus:105,reputation:3},
 {id:'bakery',name:'Пекари Фелларии',tier:0,cost:{fineFlour:8,flour:6,bun:6},bonus:150,reputation:3},
 {id:'market',name:'Молочный ряд',tier:0,cost:{milk:10,cheese:6,butter:4},bonus:165,reputation:3},
 {id:'festival',name:'Праздничная ярмарка',tier:1,cost:{maltBread:10,bun:10,cake:8},bonus:330,reputation:5},
 {id:'brewers',name:'Гильдия солодовников',tier:1,cost:{malt:12,fineFlour:10,wheat:12},bonus:260,reputation:5},
 {id:'cheesemongers',name:'Сырная палата',tier:1,cost:{agedCheese:10,butter:10,cheese:10},bonus:460,reputation:5},
 {id:'banquet',name:'Большой пир Фелларии',tier:2,cost:{feastPie:8,maltBread:12,bun:16},bonus:1250,reputation:8},
 {id:'granary',name:'Купеческая биржа',tier:2,cost:{grainMix:15,malt:15,fineFlour:14},bonus:700,reputation:8},
 {id:'delicacies',name:'Дворцовые деликатесы',tier:2,cost:{creamCheese:14,agedCheese:14,butter:12},bonus:1320,reputation:8}
]
export const tiers=[
 {name:'Местные поставки',level:3,rep:5},
 {name:'Гильдейские поставки',level:6,rep:15},
 {name:'Большие караваны',level:8,rep:30}
] as const
export const ranks=[
 {name:'Новичок',at:0},{name:'Поставщик',at:5},{name:'Партнёр гильдии',at:15},{name:'Мастер поставок',at:30},{name:'Почётный купец',at:55}
] as const
type Active={serial:number,id:string,bonus:number,delivered:Basket,shipping:boolean}
type Receipt={serial:number,id:string,bonus:number,reputation:number}
export const guildState=()=>({guild:{active:null as Active|null,serial:0,receipts:[] as Receipt[],auto:false}})
type GuildOwner=ReturnType<typeof guildState>&{completed:number[],levels:Record<Site,number>}
export const reputation=(s:GuildOwner)=>s.completed.reduce((a,b)=>a+b,0)+s.guild.receipts.reduce((a,r)=>a+r.reputation,0)
export function guildRank(s:GuildOwner){
 const points=reputation(s),index=ranks.reduce((last,r,i)=>points>=r.at?i:last,0)
 return {points,current:ranks[index],next:ranks[index+1]}
}
export function contractById(id:string){return contracts.find(c=>c.id===id)}
export function contractUnlocked(s:GuildOwner,c:Contract){
 const tier=tiers[c.tier]
 return s.levels.cart>=tier.level&&reputation(s)>=tier.rep
}
export function activeContract(s:GuildOwner){return s.guild.active&&contractById(s.guild.active.id)||null}
export function contractRemaining(s:GuildOwner):Basket{
 const c=activeContract(s),a=s.guild.active
 if(!c||!a)return {}
 const b:Basket={}
 for(const k of goods){const n=(c.cost[k]??0)-(a.delivered[k]??0);if(n>0)b[k]=n}
 return b
}
// Remaining goods promised to the guild are protected from unrelated automatic actions.
// Cargo in flight is already removed from stock, so don't reserve its quantity twice.
export function contractReserve(s:GuildOwner&{cargo:Basket}):Basket{
 const b=contractRemaining(s)
 if(s.guild.active?.shipping)for(const k of goods)if(b[k])b[k]=Math.max(0,b[k]!-(s.cargo[k]??0))
 return b
}
export function previewGuildBonus(s:GuildOwner,c:Contract,ordinaryBonus:number,seal:boolean){
 // Snapshot at acceptance; later rank/upgrades don't recalculate promised rewards.
 return Math.floor(ordinaryBonus*(seal?1.25:1)*(reputation(s)>=55?1.10:1))
}
export function acceptContract(s:GuildOwner,id:string,bonus:number){
 const c=contractById(id)
 if(!c||!contractUnlocked(s,c))return 'Контракт ещё недоступен'
 if(s.guild.active)return 'Сначала закончи или отмени текущий контракт'
 s.guild.active={serial:++s.guild.serial,id,bonus,delivered:{},shipping:false}
 s.guild.auto=false
 return ''
}
export function cancelContract(s:GuildOwner){
 const a=s.guild.active
 if(!a)return 'Нет активного контракта'
 if(a.shipping)return 'Дождись возвращения повозки'
 s.guild.active=null;s.guild.auto=false
 return ''
}
export function contractAuto(s:GuildOwner,on:boolean){
 if(on&&(!s.guild.active||s.levels.cart<6))return 'Автопоставка доступна с VII уровня при активном контракте'
 s.guild.auto=on;return ''
}
export function contractLoad(s:GuildOwner&{stock:Basket,trip:number},capacity:number,keep?:(k:Item)=>number):Basket{
 if(s.trip||!s.guild.active)return {}
 const remaining=contractRemaining(s),b:Basket={}
 let left=capacity
 // Stable catalog order. Can ship a partial order; never use unrequested cargo.
 for(const k of goods){
  const n=Math.min(remaining[k]??0,(s.stock[k]??0)-(keep?.(k)??0),Math.floor(left/space(k)))
  if(n>0){b[k]=n;left-=n*space(k)}
 }
 return b
}
export function finishesContract(s:GuildOwner,cargo:Basket){
 const remaining=contractRemaining(s)
 return !!s.guild.active&&slots(remaining)>0&&goods.every(k=>(cargo[k]??0)>=(remaining[k]??0))
}
// Return is the only event that counts delivered goods and creates the one-off premium receipt.
export function finishContractShipment(s:GuildOwner,cargo:Basket){
 const a=s.guild.active,c=activeContract(s)
 if(!a?.shipping||!c)return
 a.shipping=false
 for(const k of goods)if(cargo[k])a.delivered[k]=(a.delivered[k]??0)+cargo[k]!
 if(!slots(contractRemaining(s))){
  s.guild.receipts.push({serial:a.serial,id:a.id,bonus:a.bonus,reputation:c.reputation})
  s.guild.active=null;s.guild.auto=false
 }
}

// Conservative production plan, calculated from the undelivered target, available stock,
// and the fixed outputs of accepted batches. Don't count perks that haven't triggered yet.
const recipeDepth=(k:Item):number=>{
 const r=recipes[k]
 return r?1+Math.max(0,...goods.filter(i=>r.cost[i]).map(recipeDepth)):0
}
const productionOrder=[...goods].sort((a,b)=>recipeDepth(b)-recipeDepth(a))
export function guildProductionPlan(s:GuildOwner&{stock:Basket,cargo:Basket,jobs:Partial<Record<string,{output:Item,qty:number}>>,waiting:Partial<Record<string,{item:Item,qty:number}[]>>}){
 const needed=contractReserve(s),available={...s.stock},raw:Basket={},batches:Basket={}
 for(const job of Object.values(s.jobs))if(job)available[job.output]=(available[job.output]??0)+job.qty
 for(const queue of Object.values(s.waiting))for(const b of queue??[])available[b.item]=(available[b.item]??0)+b.qty
 for(const k of productionOrder){
  const missing=Math.max(0,(needed[k]??0)-(available[k]??0))
  if(!missing)continue
  const r=recipes[k]
  if(!r){raw[k]=missing;continue}
  batches[k]=missing
  for(const ingredient of goods)if(r.cost[ingredient])needed[ingredient]=(needed[ingredient]??0)+missing*r.cost[ingredient]!
 }
 return {raw,batches,required:needed}
}
