// Isolated fixture pool. Only the receiving collection decides ownership and stars.
export const pool={
 cel:{name:'Селестия',rank:'SSR'},tiger:{name:'Райна',rank:'SSR'},
 wolf:{name:'Эйра',rank:'SR'},fox:{name:'Лисса',rank:'SR'},cat:{name:'Мира',rank:'R'}
} as const
export type Hero=keyof typeof pool
export type Banner='normal'|'cel'|'tiger'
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
function celShare(b:Banner){
 return b==='normal'?50:b==='cel'?chances.featured:100-chances.featured
}
export function odds(id:Hero,source:Banner|'chest'){
 const rank=pool[id].rank
 if(source==='chest')return rank==='SSR'?50:0
 if(rank==='R')return chances.R
 if(rank==='SR')return chances.SR/2
 const share=celShare(source)
 return chances.SSR*(id==='cel'?share:100-share)/100
}
function ssr(b:Banner,r:number):Hero{
 return r<celShare(b)/100?'cel':'tiger'
}
export function draw(c:Cursor,b:Banner,count:number){
 if(!Number.isInteger(count)||count<1||count>10000||!['normal','cel','tiger'].includes(b)||
    !Number.isInteger(c.seed)||c.seed<0||c.seed>4294967295||
    [c.normal,c.featured].some(n=>!Number.isInteger(n)||n<0||n>=limit))throw Error('Неверные параметры призыва')
 const cursor={...c},key=family(b),hits:Hit[]=[]
 for(let i=0;i<count;i++){
  const forced=cursor[key]===limit-1
  const rarity=roll(cursor.seed),who=roll(rarity.next)
  cursor.seed=who.next
  const id=forced||rarity.value<chances.SSR/100?ssr(b,who.value)
   :rarity.value<(chances.SSR+chances.SR)/100?(who.value<.5?'wolf':'fox'):'cat'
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
export function openChest(c:Chests,request:number){
 if(!Number.isSafeInteger(request)||request<1||request>c.issued)throw Error('Нет сундука')
 const previous=c.receipts[request]
 if(previous)return {state:c,hit:previous,repeated:true}
 const {next,value}=roll(c.seed)
 const hit:Hit={source:'chest',forced:false,id:ssr('normal',value)}
 return {state:{...c,seed:next,receipts:{...c.receipts,[request]:hit}},hit,repeated:false}
}
export function simulate(c:Cursor,b:Banner,count:number){
 const result={SSR:0,SR:0,R:0,forced:0,cel:0,tiger:0,longest:0}
 let gap=c[family(b)]
 for(const h of draw(c,b,count).hits){
  const rank=pool[h.id].rank
  result[rank]++
  if(h.forced)result.forced++
  result.longest=Math.max(result.longest,++gap)
  if(rank==='SSR')gap=0
  if(h.id==='cel'||h.id==='tiger')result[h.id]++
 }
 return result
}
