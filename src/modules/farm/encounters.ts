import {exchange,exchangeError,stat} from './inventory'
import type {Economy} from './economy-state'
import {arm,baitError,guardError,hireGuard,type traps} from './traps'
import type {Basket} from './catalog'

type Choice={title:string,description:string,icon:number,price:number}&(
 {kind:'exchange',cost:Basket,received:Basket}|{kind:'grow'|'water'|'bait'|'guard'}
)
type Encounter={title:string,icon:number,description:string,choices:readonly Choice[]}
export const encounters={
 trader:{title:'Лесной торговец',icon:68,description:'Пополнить запасы по дорожной цене. Выбери один товар.',
  choices:[
   {kind:'exchange',title:'Пшеница ×3',description:'На склад сразу',icon:22,price:18,cost:{},received:{wheat:3}},
   {kind:'exchange',title:'Яйца ×2',description:'На склад сразу',icon:9,price:14,cost:{},received:{egg:2}}
  ]},
 gardener:{title:'Садовник',icon:72,description:'Предлагает помощь с поливом или посевами.',
  choices:[
   {kind:'water',title:'Пополнить воду',description:'До 3 воды сразу',icon:65,price:0},
   {kind:'grow',title:'Подкормить посевы',description:'Ускорить растущую пшеницу до 4 с',icon:22,price:4}
  ]},
 ranger:{title:'Лесной следопыт',icon:41,description:'Поможет поймать зверя или уберечь товары.',
  choices:[
   {kind:'bait',title:'Приманка со скидкой',description:'Следующий зверь попадёт в ловушку',icon:42,price:4},
   {kind:'guard',title:'Охрана склада',description:'45 с защиты от кражи всех товаров',icon:1,price:5}
  ]},
 cook:{title:'Путевой повар',icon:63,description:'Готов обменять сырьё на готовую выпечку без ожидания.',
  choices:[
   {kind:'exchange',title:'2 яйца → кекс',description:'Кекс на склад сразу',icon:10,price:0,cost:{egg:2},received:{cake:1}},
   {kind:'exchange',title:'Мука + яйцо → хлеб',description:'Хлеб на склад сразу',icon:63,price:0,cost:{flour:1,egg:1},received:{bread:1}}
  ]}
} as const satisfies Record<string,Encounter>
type Kind=keyof typeof encounters
const sequence:readonly Kind[]=['trader','gardener','ranger','cook']
export const encounterDelay=240,encounterPeriod=550,encounterDuration=200
type Active={id:number,kind:Kind,end:number}
export const encounterState=()=>({encounter:{serial:0,next:encounterDelay,active:null as Active|null}})
type Field=ReturnType<typeof encounterState>&Economy&ReturnType<typeof traps>&{
 tick:number,wheat:{ready:number}[]
}
export function advanceEncounter(s:Field){
 const e=s.encounter
 if(e.active&&s.tick>=e.active.end)e.active=null
 if(s.tick<e.next)return
 const id=++e.serial
 e.active={id,kind:sequence[(id-1)%sequence.length],end:s.tick+encounterDuration}
 e.next=s.tick+encounterPeriod
}
const growing=(s:Field)=>s.wheat.filter(p=>p.ready-s.tick>10)
function choiceError(s:Field,c:Choice){
 if(s.money<c.price)return 'Не хватает '+(c.price-s.money)+' мон.'
 switch(c.kind){
  case 'exchange':return exchangeError(s,c.cost,c.received,c.price)
  case 'water':return s.refill?'Колодец уже наполняется':s.water>=stat(s,'well')?'Колодец полон':''
  case 'grow':return growing(s).length?'':'Нет растущих посевов'
  case 'bait':return baitError(s,c.price)
  case 'guard':return guardError(s,c.price)
 }
}
export function encounterChoices(s:Field){
 const a=s.encounter.active
 if(!a||s.tick>=a.end)return []
 return encounters[a.kind].choices.map(c=>{
  const detail=c.kind==='water'?'Вода +'+Math.min(3,stat(s,'well')-s.water):
   c.kind==='grow'?'Посевов: '+growing(s).length+' · рост до 4 с быстрее':c.description
  return {...c,detail,error:choiceError(s,c)}
 })
}
export function chooseEncounter(s:Field,id:number,index:number){
 const a=s.encounter.active
 if(!a||a.id!==id||s.tick>=a.end)return 'Предложение уже закончилось'
 if(!Number.isInteger(index)||index<0)return 'Нет такого предложения'
 const c:Choice|undefined=encounters[a.kind].choices[index]
 if(!c)return 'Нет такого предложения'
 const error=choiceError(s,c)
 if(error)return error
 // Consume the active ID exactly once, only after a successful command.
 switch(c.kind){
  case 'exchange':exchange(s,c.cost,c.received,c.price);break
  case 'water':s.water=Math.min(stat(s,'well'),s.water+3);break
  case 'grow':s.money-=c.price;for(const p of growing(s))p.ready=Math.max(s.tick+1,p.ready-40);break
  case 'bait':arm(s,c.price);break
  case 'guard':hireGuard(s,c.price);break
 }
 s.encounter.active=null
 return ''
}
export function skipEncounter(s:Field,id:number){
 const a=s.encounter.active
 if(!a||a.id!==id||s.tick>=a.end)return false
 s.encounter.active=null
 return true
}
