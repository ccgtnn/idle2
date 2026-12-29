import type {Farm} from './farm-state'
import {occupiedHerdSlots,herdLimit} from './breeding-state'
import {discardMissingParents} from './breeding'
import {breeds} from './breed-catalog'
import {landing} from './paths'
import {spawn,graze,starvation} from './herd'
import {animalPrice} from './animal-care'
import {predator} from './traps'
import {drop} from './harvest'

function roll(s:Farm){s.seed=s.seed*16807%2147483647;return s.seed/2147483647}
export function buy(s:Farm,cow:boolean){
 const price=animalPrice(cow)
 if(s.money<price||occupiedHerdSlots(s)>=herdLimit)return 'Не хватает монет или мест (максимум 7)'
 s.money-=price;s.animals.push(spawn(s.animals,++s.serial,cow));return ''
}
export function feedHerd(s:Farm){
 graze(s.animals,s.grass,s.tick,s.enemy?.blockedX?undefined:predator(s),()=>roll(s),a=>{
  const rare=a.breed&&!a.satiety?breeds[a.breed].item:undefined
  drop(s,landing(a,s.animals,s.drops),a.cow?'milk':'egg',rare)
 })
}
export function removeStarved(s:Farm){
 if(!s.campaign)return false
 const before=s.animals.length
 for(let i=before-1;i>=0;i--)if(s.animals[i].hunger>=starvation)s.animals.splice(i,1)
 if(s.animals.length===before)return false
 discardMissingParents(s)
 return true
}
