import {breedingParent,type BreedingOwner} from './breeding-state'
import {breeds} from './breed-catalog'
import type {Animal,AnimalTrait} from './forage'

export const animalPrice=(cow:boolean)=>cow?60:40
export const animalName=(a:Pick<Animal,'cow'|'id'|'breed'>)=> (a.breed?breeds[a.breed].name:a.cow?'Корова':'Курица')+' №'+a.id
export const traits={
 fast:{name:'Скороспелая',detail:'Продукты выходят чаще при прежнем расходе корма'},
 efficient:{name:'Экономная',detail:'Три продукта с одной порции травы вместо двух'}
} as const satisfies Record<AnimalTrait,{name:string,detail:string}>
export const cycle=(cow:boolean,trait?:AnimalTrait)=>trait==='fast'?(cow?80:50):(cow?100:60)
export const mealYield=(trait?:AnimalTrait)=>trait==='efficient'?3:2
export const interval=(a:Pick<Animal,'cow'|'trait'>)=>cycle(a.cow,a.trait)
export const mealCapacity=(a:Pick<Animal,'cow'|'trait'>)=>interval(a)*mealYield(a.trait)
export const trainingPrice=(a:Pick<Animal,'cow'>)=>animalPrice(a.cow)*2
export const salePrice=(a:Pick<Animal,'cow'|'breed'>)=>(a.breed?breeds[a.breed].price:animalPrice(a.cow))/2

type Herd={animals:Animal[],money:number}&BreedingOwner
export function trainingError(s:Herd,id:number,trait:AnimalTrait){
 const a=s.animals.find(x=>x.id===id)
 if(!a)return 'Животного уже нет на ферме'
 if(breedingParent(s,id))return 'Животное участвует в разведении'
 if(!Object.hasOwn(traits,trait))return 'Нет такой специализации'
 if(a.trait)return 'Специализация уже выбрана'
 if(s.money<trainingPrice(a))return 'Не хватает '+(trainingPrice(a)-s.money)+' мон.'
 return ''
}
export function trainAnimal(s:Herd,id:number,trait:AnimalTrait){
 const error=trainingError(s,id,trait)
 if(error)return error
 const i=s.animals.findIndex(a=>a.id===id),a=s.animals[i]
 // Rescale only remaining time; ceil(satiety / interval) (outstanding output)
 // is unchanged. The third output of efficient care starts on the NEXT meal.
 const satiety=Math.ceil(a.satiety*cycle(a.cow,trait)/interval(a))
 s.money-=trainingPrice(a)
 s.animals.splice(i,1,{...a,trait,satiety})
 return ''
}
export function saleError(s:Herd,id:number){
 if(!s.animals.some(a=>a.id===id))return 'Животного уже нет на ферме'
 if(breedingParent(s,id))return 'Животное участвует в разведении'
 if(s.animals.length<2)return 'Оставь хотя бы одно животное'
 return ''
}
export function sellAnimal(s:Herd,id:number){
 const error=saleError(s,id)
 if(error)return error
 const i=s.animals.findIndex(a=>a.id===id)
 s.money+=salePrice(s.animals[i])
 s.animals.splice(i,1)
 return ''
}
