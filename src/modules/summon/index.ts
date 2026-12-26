import {pool,type Hero} from '../../core/cast'
export {pool,type Hero}
type Rank=typeof pool[Hero]['rank']
type Featured={[K in Hero]:typeof pool[K]['rank'] extends 'SSR'?K:never}[Hero]
// Historical order is part of the deterministic archive contract.
const original:readonly Hero[]=['cel','tiger','wolf','fox','cat']
export type Banner='normal'|Featured
export const heroes=Object.keys(pool) as Hero[]
export const featured=heroes.filter((id):id is Featured=>pool[id].rank==='SSR')
export const family=(b:Banner)=>b==='normal'?'normal':'featured'
export const limit=50
export const chances={SSR:2.5,SR:30,R:67.5,featured:75}
export type Cursor={seed:number,normal:number,featured:number}
export type Hit={id:Hero,source:Banner|'chest',forced:boolean}
export const initial=(seed=42):Cursor=>({seed,normal:0,featured:0})
// Mulberry32, deterministic for the laboratory. Input and output seeds are uint32.
function roll(seed:number){
 const next=(seed+0x6d2b79f5)>>>0
 let t=Math.imul(next^(next>>>15),next|1)
 t^=t+Math.imul(t^(t>>>7),t|61)
 return {next,value:((t^(t>>>14))>>>0)/4294967296}
}
// Reserve the featured share, then split the rest by positive weights.
export function weighted<T extends string>(entries:readonly {id:T,weight:number}[],focus?:T){
 if(!entries.length||entries.some(e=>!Number.isFinite(e.weight)||e.weight<=0)||
    (focus!==undefined&&!entries.some(e=>e.id===focus)))throw Error('Некорректный пул')
 const total=entries.reduce((n,e)=>e.id===focus?n:n+e.weight,0)
 if(!Number.isFinite(total))throw Error('Сумма весов слишком велика')
 const reserved=focus===undefined?0:entries.length===1?100:chances.featured
 return entries.map(e=>({id:e.id,percent:e.id===focus?reserved:e.weight/total*(100-reserved)}))
}
function group(rank:Rank,b:Banner,legacy=false){
 const entries=(legacy?original:heroes).filter(id=>pool[id].rank===rank).map(id=>({id,weight:pool[id].weight}))
 return weighted(entries,rank==='SSR'&&b!=='normal'?b:undefined)
}
function pick<T extends string>(list:readonly {id:T,percent:number}[],value:number){
 let threshold=0
 for(const e of list){
  threshold+=e.percent
  if(value<threshold/100)return e.id
 }
 return list[list.length-1].id
}
const ranks=(['SSR','SR','R'] as const).map(id=>({id,percent:chances[id]}))
export function odds(id:Hero,source:Banner|'chest'|'chest_sr',pity=0){
 const rank=pool[id].rank
 if(source==='chest_sr')return rank==='SR'?group('SR','normal').find(e=>e.id===id)!.percent:0
 const guaranteed=source==='chest'||pity===limit-1
 const chance=guaranteed?(rank==='SSR'?100:0):chances[rank]
 const entry=group(rank,source==='chest'?'normal':source).find(e=>e.id===id)!
 return chance*entry.percent/100
}
export function draw(c:Cursor,b:Banner,count:number,legacy=false){
 if(legacy&&b!=='normal'&&!original.includes(b))throw Error('Неизвестный старый баннер')
 if(!Number.isInteger(count)||count<1||count>10000||(b!=='normal'&&!featured.includes(b))||
    !Number.isInteger(c.seed)||c.seed<0||c.seed>4294967295||
    [c.normal,c.featured].some(n=>!Number.isInteger(n)||n<0||n>=limit))throw Error('Неверные параметры призыва')
 const groups={SSR:group('SSR',b,legacy),SR:group('SR',b,legacy),R:group('R',b,legacy)}
 const cursor={...c},key=family(b),hits:Hit[]=[]
 for(let i=0;i<count;i++){
  const forced=cursor[key]===limit-1
  const rarity=roll(cursor.seed),who=roll(rarity.next)
  cursor.seed=who.next
  const rank=forced?'SSR':pick(ranks,rarity.value)
  const id=pick(groups[rank],who.value)
  cursor[key]=pool[id].rank==='SSR'?0:cursor[key]+1
  hits.push({id,forced,source:b})
 }
 return {cursor,hits}
}
export type Chests={issued:number,receipts:Record<number,Hit>,seed:number}
export const empty=():Chests=>({issued:0,receipts:{},seed:378})
export function issue(c:Chests){
 if(!Number.isSafeInteger(c.issued+1))throw Error('Лимит сундуков')
 return {...c,issued:c.issued+1}
}
const chestPool={SSR:group('SSR','normal'),SR:group('SR','normal')}
export function chestDraw(seed:number,rank:'SR'|'SSR'='SSR',legacy=false){
 const {next,value}=roll(seed)
 const hit:Hit={source:'chest',forced:false,id:pick(legacy?group(rank,'normal',true):chestPool[rank],value)}
 return {next,hit}
}
export function openChest(c:Chests,request:number){
 if(!Number.isSafeInteger(request)||request<1||request>c.issued)throw Error('Нет сундука')
 const previous=c.receipts[request]
 if(previous)return {state:c,hit:previous,repeated:true}
 const {next,hit}=chestDraw(c.seed)
 return {state:{...c,seed:next,receipts:{...c.receipts,[request]:hit}},hit,repeated:false}
}
function counts(){
 return Object.fromEntries(heroes.map(id=>[id,0])) as Record<Hero,number>
}
export function simulateChests(seed:number,count:number){
 if(!Number.isInteger(count)||count<1||count>10000||!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('Неверная серия')
 const byHero=counts()
 for(let i=0;i<count;i++){
  const {next,hit}=chestDraw(seed)
  seed=next
  byHero[hit.id]++
 }
 return byHero
}
export function simulate(c:Cursor,b:Banner,count:number){
 const result={SSR:0,SR:0,R:0,forced:0,byHero:counts(),longest:0}
 let gap=c[family(b)]
 for(const h of draw(c,b,count).hits){
  const rank=pool[h.id].rank
  result[rank]++
  if(h.forced)result.forced++
  result.longest=Math.max(result.longest,++gap)
  if(rank==='SSR')gap=0
  result.byHero[h.id]++
 }
 return result
}
