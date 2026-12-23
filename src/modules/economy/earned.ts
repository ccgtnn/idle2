import {balance as b} from './balance'
export {balance} from './balance'
type Resource=keyof typeof b.hourly
type Bonus=keyof typeof b.loot
type Event={kind:keyof typeof b.rates,from:number,units:number}
export type RateState={seed:number,reps:Partial<Record<'pushups'|'squats'|'abs',number>>,carry:Partial<Record<Resource,number>>}
export type Grant=Partial<Record<Resource|Bonus|'crystals',number>>

function draw(state:RateState){
 // An independent saved stream, never shared with summoning.
 state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0
 let n=state.seed/4294967296*1000
 for(const id of Object.keys(b.loot) as Bonus[]){
  n-=b.loot[id]
  if(n<0)return id
 }
 return null
}
// Mutate only the private transaction draft. Carry millionths of hourly rate × minutes.
export function quote(state:RateState,{kind,from,units}:Event,chapter:number){
 if(!Number.isSafeInteger(chapter)||chapter<1||!Number.isSafeInteger(units)||!Number.isSafeInteger(from)||from<0||units<=from)throw Error('Неверный результат')
 const [fixed,minutes]=b.rates[kind],delta=units-from
 const duration=minutes*delta
 const amounts:Grant={crystals:fixed*delta}
 if(!Number.isSafeInteger(duration))throw Error('Слишком большое значение')
 for(const id of Object.keys(b.hourly) as Resource[]){
  const rate=Math.round(b.hourly[id]*b.growth**(chapter-1)*1e6)
  const accrued=rate*duration+(state.carry[id]??0)
  if(!Number.isSafeInteger(accrued))throw Error('Слишком большое начисление')
  const whole=Math.floor(accrued/60e6)
  if(whole)amounts[id]=whole
  state.carry[id]=accrued%60e6
 }
 let attempts=kind==='excellent'?0:Number(from===0)
 if(kind==='pushups'||kind==='squats'||kind==='abs'){
  const total=(state.reps[kind]??0)+delta
  attempts=Math.floor(total/b.threshold)
  state.reps[kind]=total%b.threshold
 }
 if(attempts>10000)throw Error('Проверьте число повторений')
 const rolls:(Bonus|null)[]=[]
 for(let i=0;i<attempts;i++){
  const id=draw(state)
  rolls.push(id)
  if(id)amounts[id]=(amounts[id]??0)+1
 }
 return {duration,amounts,rolls}
}
