import {draw,chestDraw,initial,heroes,featured,type Cursor,type Banner,type Hero} from '../../modules/summon'
import {start,duplicate,validate,type Progress} from '../../modules/heroes'
import {credit,pay,type Wallet} from '../../modules/inventory/wallet'

export type Source=Banner|'chest_sr'|'chest_ssr'
export type Party={cursor:Cursor,chestSeed:number,book:Partial<Record<Hero,Progress>>}
type Draft={party?:Party,wallet:Wallet}
export const payment=(source:Source)=>source==='normal'?'ticket_normal':
 source==='chest_sr'||source==='chest_ssr'?source:'ticket_gold'
export const signature=(src:Source,n:number,at:number)=>['recruit',1,src,n,at].join('/')
const seedOk=(x:number)=>Number.isInteger(x)&&x>=0&&x<=0xffffffff
export function validateParty(p?:Party){
 if(p===undefined)return
 if(!p?.cursor||!p.book||Array.isArray(p.book)||typeof p.book!=='object'||
  !seedOk(p.chestSeed)||!seedOk(p.cursor.seed)||[p.cursor.normal,p.cursor.featured].some(n=>!Number.isInteger(n)||n<0||n>=50))
  throw Error('Повреждён прогресс призывов')
 for(const id of Object.keys(p.book) as Hero[]){
  if(!heroes.includes(id))throw Error('Неизвестная героиня')
  validate(id,p.book[id]!)
 }
}
export function recruit(s:Draft,source:Source,count:number,at:number,seed:number,version:1|2|3=3){
 const chest=source==='chest_sr'||source==='chest_ssr'
 if(!Number.isSafeInteger(at)||at<0||!seedOk(seed)||(!chest&&source!=='normal'&&!featured.includes(source))||
  (count!==1&&count!==10))throw Error('Некорректный призыв')
 validateParty(s.party)
 const cost:Wallet={[payment(source)]:count}
 const wallet=pay(s.wallet,cost)
 const previous=s.party??{cursor:initial(seed),chestSeed:(seed^0x1f532cf3)>>>0,book:{}}
 const party:Party={...previous,book:{...previous.book}}
 const before=party.cursor.seed
 const hits=[]
 if(chest){
  for(let i=0;i<count;i++){
   const {hit,next}=chestDraw(party.chestSeed,source==='chest_sr'?'SR':'SSR',version<3)
   party.chestSeed=next
   hits.push(hit)
  }
 }else{
  const batch=draw(party.cursor,source,count,version<3)
  party.cursor=batch.cursor
  hits.push(...batch.hits)
 }
 let shards=0
 const results=hits.map(({id,forced})=>{
  const old=party.book[id]
  const {hero,shards:extra}=old?(version===1&&old.stars===5?{hero:old,shards:1}:duplicate(id,old)):{hero:start(),shards:0}
  party.book[id]=hero
  shards+=extra
  return {id,forced,stars:hero.stars,shard:!!extra,fresh:!old}
 })
 const amounts:Wallet=shards?{shard:shards}:{}
 s.wallet=credit(wallet,amounts)
 s.party=party
 return {type:'recruit' as const,version,at,source,count,before,results,cost,amounts}
}
export type Recruitment=ReturnType<typeof recruit>
