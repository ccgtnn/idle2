import {plotLimit} from './field-crops'
import {breeds,breedIds,type Breed} from './breed-catalog'
import {validLineage} from './save-breeding'
import {breedUnlocked} from './collections'
import type {Farm} from './farm-state'
import {encounters} from './encounters'
import {mealCapacity,traits} from './animal-care'
import type {AnimalTrait} from './forage'
import {obj,int,num,bool,one,keys,exact,arr,allInt,point,type R,type SaveRoot} from './save-checks'

// Field entities, references and time-bounded encounters.
export function validatePasture(v:SaveRoot,version:number){
 if(!arr(v.animals,7)||!arr(v.grass,plotLimit)||!arr(v.wheat,plotLimit)||!arr(v.drops,300)||v.grass.length+v.wheat.length>plotLimit)return false
 const ids=new Set<number>(),dropItems=['egg','milk','wheat','twins','nectar','amber',...(version>=3?['sapphireEgg','lunarMilk']:[])]
 for(const [list,type] of [[v.grass,'grass'],[v.wheat,'wheat'],[v.drops,'drop']] as const)for(const p of list){
  if(!obj(p)||!point(p)||!int(p.id,type==='grass'?-2:1,v.id)||p.id===0||ids.has(p.id))return false
  ids.add(p.id)
  if(type==='wheat'&&(!exact(p,['id','x','y','ready','grow'])||!int(p.ready,(v.tick as number)+1)||!one(p.grow,[40,80])))return false
  if(type==='drop'&&(!exact(p,['id','x','y','item','expires'])||!one(p.item,dropItems)||!int(p.expires,(v.tick as number)+1)))return false
  if(type==='grass'&&!exact(p,['id','x','y']))return false
 }
 const animalIds=new Set<number>(),seenBreeds=new Set<Breed>()
 for(const a of v.animals){
  if(!obj(a)||!point(a)||!keys(a,['id','cow','x','y','dir','frame','mood','satiety','hunger','rest','goal','food',...(version>=2?['trait']:[]),...(version>=3?['breed']:[]),...(version>=4?['lineage']:[])])||
   !int(a.id,1,v.serial)||animalIds.has(a.id)||!bool(a.cow)||!one(a.dir,[-1,1])||!int(a.frame,0,101)||
   !one(a.mood,['walk','look','eat','rest','flee'])||(a.trait!==undefined&&!one(a.trait,Object.keys(traits)))||!int(a.satiety,0,mealCapacity({cow:a.cow,trait:a.trait as AnimalTrait|undefined}))||!int(a.hunger)||!int(a.rest,0,30))return false
  if(a.breed!==undefined){
   if(!one(a.breed,breedIds))return false
   const id=a.breed as Breed
   if(breeds[id].cow!==a.cow||seenBreeds.has(id)||!breedUnlocked(v as unknown as Farm,id))return false
   seenBreeds.add(id)
  }
  if(a.lineage!==undefined&&!validLineage(a.lineage,a.id))return false
  animalIds.add(a.id)
  if(a.goal!==undefined&&(!point(a.goal)||!exact(a.goal,['x','y'])))return false
  if(a.food!==undefined&&(!obj(a.food)||!point(a.food)||!v.grass.some(p=>obj(p)&&p.id===(a.food as R).id&&p.x===(a.food as R).x&&p.y===(a.food as R).y)))return false
 }
 if(!obj(v.pets)||!keys(v.pets,['cat','dog'])||!Object.values(v.pets).every(p=>obj(p)&&point(p)&&exact(p,['x','y','dir','frame','rest','badge'])&&one(p.dir,[-1,1])&&int(p.frame,0,101)&&int(p.rest,0,12)&&(p.badge===null||int(p.badge,0,version>=3?103:101))))return false
 if(v.enemy!==null&&(!obj(v.enemy)||!keys(v.enemy,['kind','hp','end','icon','blockedX'])||!one(v.enemy.kind,['fox','bear'])||
  !int(v.enemy.hp,1,v.enemy.kind==='fox'?2:4)||!int(v.enemy.end,v.tick+1)||v.enemy.icon!==(v.enemy.kind==='fox'?11:12)||(v.enemy.blockedX!==undefined&&!num(v.enemy.blockedX))))return false
 if(v.cage!==null&&(!obj(v.cage)||!point(v.cage)||!exact(v.cage,['kind','end','x','y'])||!one(v.cage.kind,['fox','bear'])||!int(v.cage.end,v.tick+1)))return false
 if(!obj(v.encounter)||!exact(v.encounter,['serial','next','active'])||!allInt(v.encounter,['serial','next']))return false
 if(v.encounter.active!==null){
  const a=v.encounter.active
  if(!obj(a)||!exact(a,['id','kind','end'])||a.id!==v.encounter.serial||!int(a.id,1)||!one(a.kind,Object.keys(encounters))||!int(a.end,v.tick+1))return false
 }
 return true
}
