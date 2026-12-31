import {bank,family,form,maxClock,open,tree} from './catalog'
import {seedling,type Grove,type Plant} from './state'
import {cap,element} from './traits'
import {capture,schedule} from './traps'
import {bottle,oldest,storageCap} from './lab'
import {interval} from './harvest'
export {interval}
export function tick(s:Grove,now:number){
 if(!Number.isSafeInteger(now))return false
 s.clock=Math.max(s.clock,Math.min(maxClock,now))
 let dirty=bottle(s)
 for(const side of [0,1])if(capture(s,side))dirty=true
 const caps=[cap(s,0),cap(s,1)]
 for(const [i,p] of s.beds.entries()){
  if(!p||p.next>s.clock)continue
  const max=storageCap(p,caps[bank(i)])
  if(p.stored>=max)continue
  const cycles=1+Math.floor((s.clock-p.next)/interval)
  p.stored=Math.min(max,p.stored+cycles)
  p.next+=cycles*interval
  dirty=true
 }
 return dirty
}
export {tonicBonus,amberYield,yieldAt,gather,gatherAll} from './harvest'
export function plant(s:Grove,i:number,k:number,fromStock=false){
 if(!open(s.size,i)||s.beds[i]||!Number.isInteger(k))return false
 if(fromStock){
  const p=s.stock[k]
  if(!p)return false
  s.stock.splice(k,1)
  p.next=Math.max(p.next,s.clock+interval)
  s.beds[i]=p
 }else{
  if(k<0||k>=tree.length||s.supply<1)return false
  s.supply--
  s.beds[i]=seedling(k*4,s.clock)
 }
 schedule(s,bank(i))
 return true
}
export function storePlant(s:Grove,i:number){
 const p=s.beds[i]
 if(!p||s.stock.length>=48)return false
 s.stock.push(p)
 s.beds[i]=null
 schedule(s,bank(i))
 return true
}
export function swap(s:Grove,i:number,j:number){
 if(!s.beds[i]||i===j||!open(s.size,j))return false
 const a=s.beds[i]
 s.beds[i]=s.beds[j]
 s.beds[j]=a
 schedule(s,bank(i))
 if(bank(i)!==bank(j))schedule(s,bank(j))
 return true
}
export function evolve(s:Grove,i:number,id:number){
 const p=s.beds[i],f=form(id)
 if(!p||!Number.isInteger(id)||!f||form(p.id)||family(p.id)!==family(id)||s.supply<1||s.materials[f.cost]<1)return false
 s.supply--
 s.materials[f.cost]--
 p.id=id
 s.known[id]=true
 schedule(s,bank(i))
 return true
}
export function specialize(s:Grove,i:number,path:1|2){
 const p=s.beds[i]
 if(!p||p.path||!form(p.id)||(path!==1&&path!==2)||s.supply<2)return false
 const k=oldest(s,element(p))
 if(k<0)return false
 s.supply-=2
 s.bottles[k]--
 p.path=path
 schedule(s,bank(i))
 return true
}
export function expand(s:Grove){
 if(s.size>=16||s.supply<4||s.materials.some(v=>v<2))return false
 s.supply-=4
 s.materials=s.materials.map(v=>v-2)
 s.size+=4
 return true
}
