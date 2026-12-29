import type {FarmEvent} from './events'
import {goods,products,space} from './catalog'
import type {Economy} from './economy-state'
import {stat,used,storageSpace} from './inventory'

type Beast='fox'|'bear'
type Intruder={kind:Beast,blockedX?:number,hp:number,end:number,icon:number}
type Cage={kind:Beast,end:number,x:number,y:number}
export const baitPrice=8
export const traps=()=>({armed:false,guardUntil:0,enemy:null as Intruder|null,cage:null as Cage|null})
type Yard=ReturnType<typeof traps>&Economy&{tick:number}

export function baitError(s:Yard,price=baitPrice){
 if(!Number.isSafeInteger(price)||price<0)return 'Некорректная цена'
 if(s.armed)return 'Ловушка уже готова'
 if(s.enemy)return 'Лови зверя касаниями'
 if(s.money<price)return 'На приманку нужно '+price+' монет'
 return ''
}
export function arm(s:Yard,price=baitPrice){
 const error=baitError(s,price)
 if(error)return error
 s.money-=price
 s.armed=true
 return 'Ловушка поймает следующего зверя'
}
export const guardDuration=450
export function guardError(s:Yard,price:number){
 if(!Number.isSafeInteger(price)||price<0)return 'Некорректная цена'
 if(s.levels.store>=2)return 'Склад III уже защищён'
 if(s.guardUntil>s.tick)return 'Охрана уже действует'
 if(s.money<price)return 'Не хватает '+(price-s.money)+' мон.'
 return ''
}
export function hireGuard(s:Yard,price:number){
 const error=guardError(s,price)
 if(error)return error
 s.money-=price;s.guardUntil=s.tick+guardDuration
 return ''
}
export const predator=(s:Yard)=>s.enemy?{x:s.enemy.blockedX??56+(s.enemy.end-s.tick)/3,y:55}:undefined
function catchBeast(s:Yard,kind:Beast,x:number){
 s.enemy=null
 s.cage={kind,x,y:55,end:s.tick+180}
 return 'Забери клетку · нужно '+storageSpace(s,kind)+' места'
}
export function catchTap(s:Yard){
 const p=predator(s)
 if(!s.enemy||!p)return ''
 if(--s.enemy.hp)return ''
 return catchBeast(s,s.enemy.kind,p.x)
}
export function storeCage(s:Yard,events?:FarmEvent[]){
 const c=s.cage
 if(!c)return ''
 const free=stat(s,'store')-used(s)
 if(free<storageSpace(s,c.kind))return 'На складе свободно '+free+' из нужных '+storageSpace(s,c.kind)
 s.stock[c.kind]=(s.stock[c.kind]??0)+1
 s.cage=null
 events?.push({kind:'pickup',item:c.kind,x:c.x,y:c.y})
 return products[c.kind][0]+' на складе · продай на рынке'
}
export function visit(s:Yard,events?:FarmEvent[]){
 if(s.cage&&s.tick>=s.cage.end){
  s.cage=null
  return 'Зверь выбрался из клетки'
 }
 if(s.tick%340===300){
  const bear=Math.floor(s.tick/340)%2,kind=bear?'bear':'fox'
  if(s.armed){
   s.armed=false
   return catchBeast(s,kind,83)
  }
  s.enemy={kind,icon:11+bear,hp:bear?4:2,end:s.tick+90}
 }
 if(s.enemy&&s.tick>=s.enemy.end){
  const {blockedX,icon}=s.enemy
  const guarded=blockedX!==undefined
  const exposed=goods.find(k=>space(k)===1&&s.stock[k])
  const watch=s.guardUntil>s.tick
  const k=guarded||watch||s.levels.store>=2?undefined:goods.find(k=>space(k)===1&&s.stock[k]&&(s.levels.store===0||['egg','milk','wheat'].includes(k)))
  events?.push({kind:'escape',icon,x:blockedX??56,y:55,loot:k})
  s.enemy=null
  if(guarded)return 'Собака прогнала хищника'
  if(k){s.stock[k]!--;return 'Хищник унёс товар'}
  if(watch&&exposed)return 'Охрана защитила запасы'
  if(exposed)return 'Склад защитил запасы'
  return 'Хищник ушёл ни с чем'
 }
 return ''
}
