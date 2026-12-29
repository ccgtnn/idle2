import {hasMastery} from './mastery'
import {hasBranch} from './progression'
import {stat} from './inventory'
import type {Economy as E} from './economy-state'

export const refillTime=(e:E)=>Math.max(12,[40,40,40,36,34,32,30,28,26,24][e.levels.well]-(hasBranch(e,'well','iv','b')?8:0)-(hasMastery(e,'well','a')?4:0))
export const irrigationUnlocked=(e:E)=>hasBranch(e,'well','vii','a')
export function setIrrigation(e:E,on:boolean){
 if(on&&!irrigationUnlocked(e))return 'Нужна специализация «Орошение»'
 e.irrigation=on;return ''
}
export function waterCost(e:E,priorPlantings=0){
 return e.season.active==='rain'||hasBranch(e,'well','vii','b')&&(e.waterings+priorPlantings+1)%3===0?0:1
}
export function spendWater(e:E){
 const price=waterCost(e)
 if(e.water<price)return false
 e.water-=price
 if(e.season.active!=='rain')e.waterings++
 return true
}
export const refillThreshold=(e:E)=>hasMastery(e,'well','a')?Math.floor(stat(e,'well')/2):e.levels.well<2?0:e.levels.well===2?2:Math.floor(stat(e,'well')/4)
export function setAutoSow(e:E,on:boolean){
 if(on&&!hasMastery(e,'well','b'))return 'Нужна посевная станция'
 e.autoSow=on;return ''
}
export function refill(e:E){
 if(e.refill||e.water>=stat(e,'well'))return 'Колодец уже полон или наполняется'
 e.refill=e.refillTotal=refillTime(e)
 return ''
}

export function advanceWater(e:E){
 if(e.refill&&!--e.refill)e.water=stat(e,'well')
}
export function autoRefill(e:E){
 if(e.levels.well>0&&!e.refill&&e.season.active!=='rain'&&e.water<=refillThreshold(e))refill(e)
}
