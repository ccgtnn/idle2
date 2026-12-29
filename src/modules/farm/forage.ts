import type {Breed} from './breed-catalog'
export type Point={x:number,y:number}
export type AnimalTrait='fast'|'efficient'
export type Lineage={parents:[number,number],generation:number,trait:AnimalTrait|null}
type Mood='walk'|'look'|'eat'|'rest'|'flee'
export type Animal=Point & {
 id:number,cow:boolean,dir:number,frame:number,mood:Mood,
 satiety:number,hunger:number,rest:number,goal?:Point,food?:Point,trait?:AnimalTrait,breed?:Breed,lineage?:Lineage
}

// Reserve close patches first. Hungry animals get priority in the final 15 seconds.
export function assignFood(animals:Animal[],grass:Point[],urgentAt:number){
 if(!grass.length)return
 const hungry=animals.filter(a=>!a.satiety&&a.mood!=='flee')
 const taken=new Set<Point>()
 for(let n=0;n<Math.min(hungry.length,grass.length);n++){
  let priority=false,best=Infinity,chosen:Animal|undefined,food:Point|undefined
  for(const a of hungry){
   const urgent=a.hunger>=urgentAt
   if(a.food||(!urgent&&priority))continue
   for(const g of grass){
    if(taken.has(g))continue
    const d=(a.x-g.x)**2+((a.y-g.y)*1.8)**2
    if((urgent&&!priority)||d<best){priority=urgent;best=d;chosen=a;food=g}
   }
  }
  if(!chosen||!food)break
  taken.add(food)
  chosen.food=food;chosen.goal=undefined;chosen.rest=0
 }
}
