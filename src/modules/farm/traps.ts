import type {FarmEvent} from './events'
import {goods,products,space} from './catalog'
import {type economy,stat,used} from './economy'

type Beast='fox'|'bear'
type Intruder={kind:Beast,blockedX?:number,hp:number,end:number,icon:number}
type Cage={kind:Beast,end:number,x:number,y:number}
export const baitPrice=8
export const traps=()=>({armed:false,enemy:null as Intruder|null,cage:null as Cage|null})
type Yard=ReturnType<typeof traps>&ReturnType<typeof economy>&{tick:number}

export function arm(s:Yard){
 if(s.armed)return 'Ловушка уже готова'
 if(s.enemy)return 'Лови зверя касаниями'
 if(s.money<baitPrice)return 'На приманку нужно '+baitPrice+' монет'
 s.money-=baitPrice
 s.armed=true
 return 'Ловушка поймает следующего зверя'
}
export const predator=(s:Yard)=>s.enemy?{x:s.enemy.blockedX??56+(s.enemy.end-s.tick)/3,y:55}:undefined
function catchBeast(s:Yard,kind:Beast,x:number){
 s.enemy=null
 s.cage={kind,x,y:55,end:s.tick+180}
 return 'Забери клетку · нужно '+space(kind)+' места'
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
 if(free<space(c.kind))return 'На складе свободно '+free+' из нужных '+space(c.kind)
 s.stock[c.kind]=(s.stock[c.kind]??0)+1
 s.cage=null
 events?.push({kind:'pickup',item:c.kind,x:c.x,y:c.y})
 return products[c.kind][0]+' на складе · продай на рынке'
}
export function visit(s:Yard){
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
  const guarded=s.enemy.blockedX!==undefined
  s.enemy=null
  if(guarded)return 'Собака прогнала хищника'
  const k=goods.find(k=>space(k)===1&&s.stock[k])
  if(k){s.stock[k]!--;return 'Хищник унёс товар'}
  return 'Хищник ушёл ни с чем'
 }
 return ''
}
