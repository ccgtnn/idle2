import {honeyTypes,honeyIds,honeyDuration,type Honey} from './apiary-state'
import {recipes,type Item} from './catalog'
import {obj,exact,int,one,tickMax,type SaveRoot} from './save-checks'

// Only goods actually unlocked by the apiary may appear in stocks or paid recipes.
export function honeyLevel(item:Item){
 return Object.hasOwn(honeyTypes,item)?honeyTypes[item as Honey].level:recipes[item]?.apiary??0
}
export function validateApiary(v:SaveRoot,version:number){
 const a=v.apiary
 if(a===undefined)return true
 if(version<5||v.campaign||!obj(a)||!exact(a,['level','serial','job'])||!int(a.level,1,3)||!int(a.serial,0,tickMax))return false
 if(a.job===null)return true
 const j=a.job
 if(!obj(j)||!exact(j,['id','item','startedAt','readyAt'])||!int(j.id,1,a.serial)||j.id!==a.serial||!one(j.item,honeyIds)||!int(j.startedAt,0,v.tick))return false
 const item=j.item as Honey
 return a.level>=honeyTypes[item].level&&j.readyAt===j.startedAt+honeyDuration(item,j.startedAt)
}
