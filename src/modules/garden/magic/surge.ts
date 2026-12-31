import {bank,limit,resources,seconds} from './catalog'
import {hour,sail,hive,eye} from './secrets'
import {bottle,storageCap,portions} from './queue'
import {neighbours} from './journal'
import {cap} from './traits'
import {rareId,wingNames} from './rare'
import {full} from './traps'
import {recipes} from './formula'
import type {Grove} from './model'

export const surgeNames=['','Сжатие времени','Лунный зов','Янтарная волна','Поглощение']
export function surgePlan(s:Grove,i:number,item:number){
 const p=s.beds[i]
 if(!p?.mutation||!Number.isInteger(i))return null
 const side=bank(i),c=s.cages[side],wait=p.next-s.clock-30000
 const reason=wait>0?'Восстановление · '+seconds(wait):p.stored<2?'Созрело порций · '+p.stored+'/2':''
 const name=surgeNames[p.mutation]
 function plan(text:string,apply?:()=>void){
  return {name,text,reason,apply:reason?undefined:apply}
 }
 switch(p.mutation){
  case hour:{
   const jobs=s.job?[s.job,...s.queue].slice(0,3):[]
   if(!jobs.length)return plan('Начни варку. Всплеск завершит до трёх варок из начала очереди.')
   return plan('Сразу готовы · '+jobs.map(j=>recipes[j.id].name+' ×'+('amount' in j?j.amount:portions(j))).join(' → '),()=>{
    for(const job of jobs){
     s.job!.ready=s.clock
     bottle(s)
    }
   })
  }
  case sail:{
   const id=rareId(p.bloom)
   if(id<0)return null
   if(full(c))return plan('Забери улов, чтобы освободить место для бабочки.')
   if(c.bait!==undefined)return plan('Дождись поимки по приманке.')
   return plan('В ловушку прилетит '+wingNames[id]+' ×1.',()=>{
    c.catches.push(id)
    s.caught[id]=true
    if(full(c))c.next=0
   })
  }
  case hive:{
   const space=cap(s,side)
   const gains=neighbours(i).flatMap(j=>{
    const q=s.beds[j]
    if(!q)return []
    const n=Math.min(2,storageCap(q,space)-q.stored)
    return n>0?[{q,j,n}]:[]
   })
   if(!gains.length)return plan('Нужны соседи со свободным местом под урожай. Волна даёт каждому до двух порций.')
   return plan('Урожай соседей · '+gains.map(({j,n})=>'№'+(j+1)+' +'+n).join(' · '),()=>{
    for(const {q,n} of gains)q.stored+=n
   })
  }
  case eye:{
   if(!Number.isInteger(item)||!resources[item])return null
   if(p.care?.rate)return plan('Заверши живой полив. Око поглощает только обычные зелья.')
   if(!p.charges)return plan('Полей обычным зельем. Око даст по 5 единиц ресурса за каждый оставшийся заряд.')
   const n=p.charges*5
   if(s.materials[item]+n>limit)return plan('Не хватает места для ресурса.')
   return plan('Исчезнет полив «'+recipes[p.tonic].name+'» ×'+p.charges+'. '+resources[item]+' +'+n+'.',()=>{
    s.materials[item]+=n
    p.tonic=-1
    p.charges=0
   })
  }
  default:return null
 }
}
export function surge(s:Grove,i:number,item:number,expected:string){
 const next=surgePlan(s,i,item)
 if(!next?.apply||next.text!==expected)return false
 next.apply()
 const p=s.beds[i]!
 p.stored-=2
 p.next=s.clock+90000
 return true
}
