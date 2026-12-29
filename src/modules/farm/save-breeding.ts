import {breedingOrderIds,breedingOrders,breedingTerms,generationOf,matchesOrder,herdLimit} from './breeding-state'
import {traits} from './animal-care'
import {obj,int,exact,one,arr,tickMax,type SaveRoot} from './save-checks'
import type {Animal,Lineage} from './forage'
import type {BreedingOrder} from './breeding-state'

const validTrait=(v:unknown)=>v===null||one(v,Object.keys(traits))
export function validLineage(v:unknown,childId:number):v is Lineage{
 return obj(v)&&exact(v,['parents','generation','trait'])&&arr(v.parents,2)&&v.parents.length===2&&
  v.parents.every(id=>int(id,1,childId-1))&&v.parents[0]!==v.parents[1]&&int(v.generation,1,childId-1)&&validTrait(v.trait)
}

export function validateBreeding(v:SaveRoot,version:number){
 const animals=v.animals as Animal[],state=v.breeding
 if(state===undefined)return animals.every(a=>!a.lineage)
 if(version<4||!obj(state)||!exact(state,['serial','job','receipts'])||!int(state.serial,1,tickMax)||!arr(state.receipts,breedingOrderIds.length))return false
 const seen=new Set<BreedingOrder>()
 let lastId=0,lastTick=-1
 for(const r of state.receipts){
  if(!obj(r)||!exact(r,['id','order','tick','coins'])||!int(r.id,lastId+1,state.serial)||!one(r.order,breedingOrderIds)||
   !int(r.tick,lastTick+1,v.tick))return false
  const order=r.order as BreedingOrder
  if(seen.has(order)||r.coins!==breedingOrders[order].reward)return false
  seen.add(order);lastId=r.id;lastTick=r.tick
 }
 for(const a of animals){
  const l=a.lineage
  if(!l)continue
  if(a.breed||l.trait!==null&&a.trait!==l.trait)return false
  const living=l.parents.map(id=>animals.find(a=>a.id===id)).filter(a=>a!==undefined)
  if(living.some(p=>p.cow!==a.cow||generationOf(p)>=l.generation))return false
  if(living.length===2&&l.generation!==1+Math.max(...living.map(generationOf)))return false
 }
 if(state.job===null)return true
 const j=state.job
 if(v.campaign||!obj(j)||!exact(j,['id','parents','generation','cow','trait','breed','order','fee','started','readyAt'])||
  j.id!==state.serial||!int(j.id,lastId+1,state.serial)||!arr(j.parents,2)||j.parents.length!==2||j.parents[0]===j.parents[1]||
  !int(j.started,Math.max(0,lastTick),v.tick)||!int(j.generation,1,v.serial)||!validTrait(j.trait))return false
 const parents=j.parents as unknown[]
 const a=animals.find(a=>a.id===parents[0]),b=animals.find(a=>a.id===parents[1])
 if(!a||!b||a.cow!==b.cow||j.cow!==a.cow||j.trait!==(a.trait??null)||j.generation!==1+Math.max(generationOf(a),generationOf(b)))return false
 if(j.order!==null){
  if(!one(j.order,breedingOrderIds)||seen.has(j.order as BreedingOrder)||!matchesOrder(a,j.order as BreedingOrder)||j.breed!==breedingOrders[j.order as BreedingOrder].breed)return false
 }else if(j.breed!==null||animals.length>=herdLimit)return false
 const terms=breedingTerms(a,j.order as BreedingOrder|null)
 return j.fee===terms.fee&&j.readyAt===j.started+terms.duration
}
