import {assign,bestFree,gearName,levelCap,nextExtra,slots,tiers,unlock,validSlot,validateGear,gearSets,isGearSet,type GearSet,type Gear,type Id} from '../../modules/heroes'
import {credit,pay,type Wallet} from '../../modules/inventory/wallet'
import type {Party} from './recruit'

export type Recipe={slot:number,tier:number,count:number,set?:GearSet} // slot 4 smelts ingots
type Queue=Recipe&{ready:number}
export type Forge={level:number,last:number,at:number,mined:number,items:Gear[],queue?:Queue}
type State={wallet:Wallet,party?:Party,forge?:Forge}
export type SmithAction={kind:'build'|'mine'|'collect'|'expand'}|({kind:'craft'}&Recipe)|
 {kind:'equip',id:number,hero:Id}|{kind:'best',hero:Id}|
 {kind:'remove'|'salvage'|'improve'|'promote'|'reforge',id:number}|{kind:'attune',id:number,set:GearSet}
export const smithKey=(action:SmithAction,at:number)=>'smith/1/'+at+'/'+JSON.stringify(action)
const natural=(n:number)=>Number.isSafeInteger(n)&&n>=0
const maxLevel=25
const interval=180000
export const oreReady=(f:Forge,at:number)=>Math.max(0,Math.min(480,Math.floor((at-f.mined)/interval)))
export const expandPrice=(level:number)=>({ore:1000+350*(level-1),gold:500*level})
export const improvePrice=(item:Gear)=>({ore:30+15*(item.level-1),gold:100*item.level})
export const promotePrice=(item:Gear)=>({ingot:item.tier+1,gold:500*(item.tier+1)})
export const reforgePrice={ore:150}
export const refund=(item:Gear)=>({ore:30*(1+item.tier)+10*(item.level-1)})
export const canPay=(wallet:Wallet,cost:Wallet)=>Object.entries(cost).every(([key,n])=>(wallet[key as keyof Wallet]??0)>=n)
export const costText=(cost:Wallet)=>[cost.ore&&cost.ore+' руды',cost.gold&&cost.gold+' золота',cost.ingot&&'Слиток ×'+cost.ingot].filter(Boolean).join(' · ')
export function recipe(level:number,r:Recipe){
 if(!Number.isInteger(r.count)||r.count<1||r.count>10||!Number.isInteger(r.tier)||r.tier<0||
    r.tier>=tiers.length||unlock[r.tier]>level||!(validSlot(r.slot)||r.slot===4&&r.tier===0)||
    r.set!==undefined&&(!isGearSet(r.set)||r.slot===4))
  throw Error('Рецепт недоступен')
 const n=r.slot===4?1:r.tier+1
 const ore=Math.ceil((r.slot===4?60:100*n)*(101-level)/100)*r.count
 return {cost:{ore,gold:200*n*r.count},duration:Math.ceil(8*n*(101-level)/100)*r.count*1000}
}
// Pre-release v1 receipts included the old display name for the same slot.
export const smithInfo=(info:string)=>info.replace(/^Сапоги · /,slots[3]+' · ')
export const recipeName=(r:Recipe)=>(r.slot===4?'Слиток':slots[r.slot]+' · '+tiers[r.tier]+(r.set?' · '+gearSets[r.set].name:''))+' ×'+r.count
export function validateForge(s:State){
 const f=s.forge
 if(f===undefined)return
 if(!f||!natural(f.level)||f.level<1||f.level>maxLevel||!natural(f.last)||!natural(f.at)||
    !natural(f.mined)||f.mined>f.at)throw Error('Повреждены данные кузницы')
 validateGear(f.items,f.last,h=>!!s.party?.book[h])
 if(f.items.some(item=>unlock[item.tier]>f.level))throw Error('Недоступная редкость')
 if(f.queue!==undefined){
  if(!f.queue||!natural(f.queue.ready))throw Error('Повреждена очередь')
  recipe(f.level,f.queue)
 }
}
export function smith(s:State,a:SmithAction,at:number){
 validateForge(s)
 if(!natural(at)||at<(s.forge?.at??0))throw Error('Проверьте время устройства')
 if((a.kind==='build')===!!s.forge)throw Error('Проверьте состояние кузницы')
 const f:Forge=s.forge?{...s.forge,at,items:s.forge.items.map(i=>({...i}))}:{level:1,last:0,at,mined:at,items:[]}
 let title='',info='',cost:Wallet={},amounts:Wallet={}
 if('hero' in a&&(!s.party||!Object.hasOwn(s.party.book,a.hero)))throw Error('Героиня недоступна')
 switch(a.kind){
  case 'build':title='Кузница открыта';amounts={ore:100};info='Первый запас руды';break
  case 'mine':{
   const ore=oreReady(f,at)
   if(!ore)throw Error('Руда ещё не добыта')
   amounts={ore};f.mined=at-(at-f.mined)%interval;title='Добыча руды';break
  }
  case 'expand':
   if(f.level>=maxLevel)throw Error('Достигнут предел кузницы')
   cost=expandPrice(f.level);f.level++;title='Кузница · ур. '+f.level;break
  case 'craft':{
   if(f.queue)throw Error('Кузница занята')
   const plan=recipe(f.level,a)
   cost=plan.cost
   f.queue={slot:a.slot,tier:a.tier,count:a.count,ready:at+plan.duration,...(a.set?{set:a.set}:{})}
   title='Запущено производство';info=recipeName(a);break
  }
  case 'collect':{
   const q=f.queue
   if(!q||at<q.ready)throw Error('Заказ ещё не готов')
   if(q.slot===4)amounts={ingot:q.count}
   else for(let i=0;i<q.count;i++){
    const id=++f.last
    f.items.push({id,slot:q.slot,tier:q.tier,level:1,extra:nextExtra(q.slot,id%4),...(q.set?{set:q.set}:{})})
   }
   title='Заказ получен';info=recipeName(q);delete f.queue;break
  }
  case 'best':{
   const changed=bestFree(f.items,a.hero)
   if(!changed)throw Error('Среди свободных вещей нет более сильных')
   title='Экипировано · '+changed;break
  }
  default:{
   if(!('id' in a))throw Error('Неизвестное действие')
   const item=f.items.find(x=>x.id===a.id)
   if(!item)throw Error('Вещь недоступна')
   switch(a.kind){
    case 'equip':assign(f.items,item,a.hero);title='Надето';break
    case 'remove':
     if(!item.owner)throw Error('Вещь уже снята')
     delete item.owner;title='Снято';break
    case 'salvage':
     if(item.owner)throw Error('Сначала снимите вещь')
     amounts=refund(item);f.items=f.items.filter(x=>x!==item);title='Разобрано';break
    case 'improve':
     if(item.level>=levelCap(item.tier))throw Error('Достигнут предел уровня')
     cost=improvePrice(item);item.level++;title='Улучшение';break
    case 'promote':
     if(item.level!==levelCap(item.tier)||item.tier+1>=tiers.length||unlock[item.tier+1]>f.level)throw Error('Повышение редкости недоступно')
     cost=promotePrice(item);item.tier++;title='Новая редкость · '+tiers[item.tier];break
    case 'attune':
     if(item.set!==undefined||!isGearSet(a.set))throw Error('Комплект уже выбран или недоступен')
     item.set=a.set;title='Печать комплекта · '+gearSets[a.set].name;break
    case 'reforge':
     if(!item.tier)throw Error('Нет дополнительной характеристики')
     cost=reforgePrice;item.extra=nextExtra(item.slot,item.extra);title='Перековка';break
    default:throw Error('Неизвестное действие')
   }
   info=gearName(item)+' №'+item.id+(item.set?' · '+gearSets[item.set].name:'')
  }
 }
 const wallet=credit(pay(s.wallet,cost),amounts)
 validateForge({...s,forge:f})
 s.wallet=wallet;s.forge=f
 return {type:'smith' as const,version:1 as const,action:a,at,title,info,cost,amounts}
}
export type SmithReceipt=ReturnType<typeof smith>
