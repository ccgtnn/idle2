import {breedingOrders,breedingTerms,breedingState,occupiedHerdSlots,herdLimit,generationOf,matchesOrder,orderDone,
 type BreedingOwner,type BreedingOrder,type BreedingJob} from './breeding-state'
import {spawn} from './herd'
import type {Animal} from './forage'
type Yard=BreedingOwner&{animals:Animal[],serial:number,tick:number,money:number,campaign:boolean}
export function breedingError(s:Yard,primaryId:number,partnerId:number,order:BreedingOrder|null){
 if(s.campaign)return 'Питомник доступен в свободной игре'
 if(s.breeding?.job)return 'Сначала заверши текущую работу'
 if(order!==null&&!Object.hasOwn(breedingOrders,order))return 'Неизвестный заказ'
 if(order!==null&&orderDone(s,order))return 'Заказ уже выполнен'
 const a=s.animals.find(x=>x.id===primaryId),b=s.animals.find(x=>x.id===partnerId)
 if(!a||!b||a.id===b.id)return 'Выбери двух разных родителей'
 if(a.cow!==b.cow)return 'Родители должны быть одного вида'
 if(order!==null&&!matchesOrder(a,order))return 'Первый родитель должен подходить под заказ'
 if(order===null&&occupiedHerdSlots(s)>=herdLimit)return 'Нужно свободное место в стаде'
 if(!a.satiety||!b.satiety)return 'Накорми обоих родителей'
 if(a.mood==='flee'||b.mood==='flee')return 'Дождись, пока животные успокоятся'
 const {fee}=breedingTerms(a,order)
 if(s.money<fee)return 'Не хватает '+(fee-s.money)+' мон.'
 return ''
}
export function startBreeding(s:Yard,primaryId:number,partnerId:number,order:BreedingOrder|null=null){
 const error=breedingError(s,primaryId,partnerId,order)
 if(error)return error
 const a=s.animals.find(x=>x.id===primaryId)!,b=s.animals.find(x=>x.id===partnerId)!
 const {fee,duration}=breedingTerms(a,order)
 if(!s.breeding)s.breeding=breedingState()
 const state=s.breeding
 const job:BreedingJob={id:++state.serial,parents:[a.id,b.id],generation:1+Math.max(generationOf(a),generationOf(b)),
  cow:a.cow,trait:a.trait??null,breed:order===null?null:breedingOrders[order].breed,order,fee,started:s.tick,readyAt:s.tick+duration}
 s.money-=fee
 state.job=job
 return ''
}
export function finishBreeding(s:Yard,id:number){
 const state=s.breeding,job=state?.job
 if(!job||job.id!==id)return 'Работа уже завершена или заменена'
 if(s.tick<job.readyAt)return 'Потомство ещё растёт'
 if(!job.parents.every(id=>s.animals.some(a=>a.id===id)))return 'Родителя больше нет на ферме. Отмени работу'
 if(job.order!==null){
  if(orderDone(s,job.order))return 'Заказ уже выполнен'
  const coins=breedingOrders[job.order].reward
  state!.receipts.push({id:job.id,order:job.order,tick:s.tick,coins})
  s.money+=coins
 }else{
  if(s.animals.length>=herdLimit)return 'Освободи место в стаде'
  const child=spawn(s.animals,++s.serial,job.cow)
  if(job.trait)child.trait=job.trait
  child.lineage={parents:[...job.parents],generation:job.generation,trait:job.trait}
  s.animals.push(child)
 }
 state!.job=null
 return ''
}
export function cancelBreeding(s:Yard,id:number){
 const job=s.breeding?.job
 if(!job||job.id!==id)return 'Работа уже завершена или заменена'
 s.breeding!.job=null
 return ''
}
// Only the simulated clock decides readiness. If a legacy challenge removes a
// parent, release the reservation without creating a child or refunding the fee.
export function discardMissingParents(s:Yard){
 const job=s.breeding?.job
 if(job&&!job.parents.every(id=>s.animals.some(a=>a.id===id))){s.breeding!.job=null;return true}
 return false
}
