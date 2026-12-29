import {occupiedHerdSlots,herdLimit} from './breeding-state'
import {breeds,type Breed} from './breed-catalog'
import {breedUnlocked} from './collections'
import {spawn} from './herd'
import type {Farm} from './farm-state'
export function breedError(s:Farm,id:Breed){
 if(!Object.hasOwn(breeds,id))return 'Неизвестная порода'
 const b=breeds[id]
 if(!breedUnlocked(s,id))return 'Заверши коллекцию'
 if(s.animals.some(a=>a.breed===id))return 'Уже на ферме'
 if(occupiedHerdSlots(s)>=herdLimit)return 'Все 7 мест заняты или зарезервированы'
 if(s.money<b.price)return 'Не хватает '+(b.price-s.money)+' мон.'
 return ''
}
export function buyBreed(s:Farm,id:Breed){
 const error=breedError(s,id)
 if(error)return error
 const b=breeds[id]
 s.money-=b.price;s.animals.push({...spawn(s.animals,++s.serial,b.cow),breed:id})
 return ''
}
