import {neighbours} from '../journal'
import {surge,surgePlan} from '../surge'
import type {Grove,Plant} from '../model'

export type Step={i:number,item:number,mutation:number,text:string}
export const maxSteps=4
export const linkSeconds=15
export function linked(s:Grove,a:number,b:number){
 const first=s.beds[a]?.mutation,second=s.beds[b]?.mutation
 return !!first&&!!second&&first!==second&&neighbours(a).includes(b)
}
export function stepFor(s:Grove,i:number,item:number):Step|null{
 const plan=surgePlan(s,i,item)
 const mutation=s.beds[i]?.mutation
 return plan?.apply&&mutation?{i,item,mutation,text:plan.text}:null
}

// Isolate the mutable parts of surge, including pending orders from nursery plants.
// Other garden systems (journeys, trials, research etc.) are read-only here.
function projection(s:Grove):Grove{
 const plant=(p:Plant)=>({...p})
 return {...s,beds:s.beds.map(p=>p&&plant(p)),stock:s.stock.map(plant),
  cages:s.cages.map(c=>({...c,catches:c.catches.slice()})),caught:s.caught.slice(),
  materials:s.materials.slice(),job:s.job&&{...s.job},queue:s.queue.slice(),
  brews:s.brews.slice(),bottles:s.bottles.slice(),twins:s.twins.slice()}
}
export function previewChain(s:Grove,steps:Step[]){
 if(steps.length>maxSteps)return null
 const result=projection(s)
 const saved=steps.map(()=>0)
 for(const [k,step] of steps.entries()){
  const {i,item,mutation,text}=step
  if(!mutation||result.beds[i]?.mutation!==mutation||steps.findIndex(t=>t.i===i)!==k||
    !surge(result,i,item,text))return null
  if(k>0&&linked(s,steps[k-1].i,i)){
   saved[k-1]+=linkSeconds
   saved[k]+=linkSeconds
  }
 }
 steps.forEach(({i},k)=>result.beds[i]!.next-=saved[k]*1000)
 return {result,saved}
}

export function runChain(s:Grove,steps:Step[]){
 if(!steps.length)return false
 // The timer may have advanced between rendering and tapping. Recheck all steps
 // against one snapshot, then replay synchronously, preserving Vue object identity.
 const preview=previewChain(s,steps)
 if(!preview)return false
 for(const {i,item,text} of steps)surge(s,i,item,text)
 steps.forEach(({i},k)=>s.beds[i]!.next=preview.result.beds[i]!.next)
 return true
}
