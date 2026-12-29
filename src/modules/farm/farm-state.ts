import type {BreedingOwner} from './breeding-state'
import {calendarState} from './calendar'
import {encounterState} from './encounters'
import {journeyState} from './journey'
import {pets} from './helpers'
import type {Item} from './catalog'
import {economy,type Economy} from './economy-state'
import {animal,type Point} from './herd'
import {traps} from './traps'

type Drop=Point & {id:number,item:Item,expires:number}
function fresh(campaign=false){
 return {...economy(),...journeyState(),...encounterState(),...calendarState(),campaign,harvest:0,serial:2,tick:0,id:1,seed:17,animals:[animal(1,false,36,48),animal(2,false,70,68)],
 grass:[{id:-1,x:54,y:33},{id:-2,x:42,y:70}],drops:[{id:1,item:'egg',x:78,y:49,expires:220}] as Drop[],
 wheat:[] as (Point & {id:number,ready:number,grow:number})[],...traps(),...pets()}
}
export type Farm=ReturnType<typeof fresh>&BreedingOwner&Economy
export function initial(campaign=false):Farm{return fresh(campaign)}
