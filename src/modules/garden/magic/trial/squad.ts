import {rank} from '../care/effects'
import {artFor} from '../wings/catalog'
import type {Grove,Plant} from '../model'
import {form,family,effects,elements,type Effect} from '../catalog'
import {eye,hive,hour,sail} from '../secrets'

export const roles=['Удар','Заслон','Лечение']
export const positions=(s:Grove)=>roles.map((_,r)=>s.beds.findIndex(p=>p?.role===r))
export function selected(s:Grove,slots:number[]){
 if(slots.length!==roles.length||new Set(slots).size!==roles.length||
    !roles.every((_,r)=>Number.isInteger(slots[r])&&!!s.beds[slots[r]]))return null
 return slots.map(n=>s.beds[n]!)
}
export function assign(s:Grove,slots:number[]){
 const team=slots.length?selected(s,slots):[]
 if(!team)return false
 for(const p of [...s.beds,...s.stock])if(p?.role!==undefined)delete p.role
 team.forEach((p,r)=>{p.role=r})
 return true
}
export function draft(s:Grove){
 const a=positions(s)
 const available=s.beds.flatMap((p,i)=>p&&!a.includes(i)?[{i,stats:profile(p)}]:[])
 const key=['hit','block','heal'] as const
 return a.map((i,r)=>{
  if(i>=0)return i
  const stat=key[r]
  available.sort((u,v)=>v.stats[stat]-u.stats[stat])
  return available.shift()?.i??-1
 })
}
export function put(a:number[],role:number,i:number){
 const next=a.slice(),from=a.indexOf(i)
 if(from>=0)next[from]=a[role]
 next[role]=i
 return next
}

const bonus={
 hit:'урон',block:'блок',heal:'лечение',charge:'энергия',burst:'урон бури'
}
type Bonus=Partial<Record<keyof typeof bonus,number>>
const roots:Bonus[]=[{block:4},{charge:3},{hit:3},{heal:4},{hit:3},{burst:6}]
const affinity:Bonus[]=[{},{block:8},{heal:7,hit:2},{heal:12},{charge:7},{burst:16},{heal:5,charge:4},{hit:7},{hit:4},{block:12},{}]
const boosts:Record<Effect,Bonus>={lure:{charge:4},root:{block:7},lab:{burst:10},yield:{hit:5},double:{hit:3,charge:2},dew:{heal:8}}
const powers:Record<number,string>={
 [hour]:'При запасе менее 50 энергии даёт ещё 14.',
 [sail]:'Блокирует ещё 15 при силе атаки врага от 80.',
 [hive]:'Лечит ещё на 15 при половине здоровья или ниже.',
 [eye]:'Против брони добавляет 16 к силе удара.'
}
export function profile(p:Plant){
 const f=form(p.id)
 const totals={hit:0,block:0,heal:0,charge:0,burst:0}
 const notes:string[]=[]
 function add(label:string,b:Bonus){
  const parts=[]
  for(const key of Object.keys(b) as (keyof Bonus)[]){
   const n=b[key]!
   totals[key]+=n
   parts.push(bonus[key]+' +'+n)
  }
  if(parts.length)notes.push(label+' · '+parts.join(', '))
 }
 if(!f)add('Росток',roots[family(p.id)])
 else{
  add(elements[f.element],affinity[f.element])
  if(f.element===8)notes.push('Яд отменяет лечение врага.')
  if(f.element===10)notes.push('Тень обходит броню и защищает энергию.')
  const talents=[f.passive]
  if(p.path)talents.push(f.paths[p.path-1])
  for(const t of talents)add(effects[t][0],boosts[t])
  if(p.bloom)add('Высшая форма',{hit:2,block:3})
  if(p.gift===1)add('Редкий зов',{charge:4})
  if(p.gift===2)add('Живой источник',{heal:6})
  const pulse=rank(p,3)
  if(pulse)add('Импульс',{charge:3*pulse})
  if(p.mutation)notes.push(powers[p.mutation])
 }
 const skill=artFor(p.skill)
 if(skill)notes.push('Крылья · '+skill.name+' · '+skill.description)
 return {...totals,notes,skill:p.skill??0,element:f?.element??0,mutation:p.mutation}
}
export type Squad=ReturnType<typeof profile>[]
export const squad=(s:Grove)=>selected(s,positions(s))?.map(profile)
export function extra(p:Squad[number]|undefined,energy:number,wounded:boolean,power:number,armor:number){
 return {
  hit:(p?.hit??0)+(p?.mutation===eye&&armor?16:0),
  block:(p?.block??0)+(p?.mutation===sail&&power>=80?15:0),
  heal:(p?.heal??0)+(p?.mutation===hive&&wounded?15:0),
  charge:(p?.charge??0)+(p?.mutation===hour&&energy<50?14:0),
  burst:p?.burst??0,poison:p?.element===8,shadow:p?.element===10
 }
}
