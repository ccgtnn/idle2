// Economy coordinator: public compatibility surface; domain commands live with their owners.
import {upgradeCost,type Site} from './catalog'
import {milestoneAt,type Branch} from './progression'
import type {FarmEvent} from './events'
import type {Economy as E} from './economy-state'
import {fillStations,advanceProduction,autoProduction} from './production'
import {advanceWater,autoRefill} from './water'
import {advanceTrade,autoTrade} from './trade'
export {economy,type Economy,type Route} from './economy-state'
export {stat,storageSpace,storageSlots,used,canSpend,exchangeError,exchange,autoCanSpend} from './inventory'
export {queueLimit,stationLimit,stationLimitAt,activeJobs,nextJob,hasFreeStation,recipeUnlocked,canQueue,duration,untilPerk,untilExtra,planRecipe,craft,autoUnlocked,setProductionAuto,setOvenAuto,productionAuto} from './production'
export {refillTime,irrigationUnlocked,setIrrigation,waterCost,spendWater,refillThreshold,setAutoSow,refill} from './water'
export {travelTime,shipmentQuote,orderBonus,ship,deliver,guildBonus,startContract,guildCargo,guildPayment,shipContract,setRoute} from './trade'

export function upgrade(e:E,b:Site,choice?:Branch){
 const price=upgradeCost(b,e.levels[b])
 if(!price)return 'Максимальный уровень'
 const stage=milestoneAt(e.levels[b]+1)
 if(stage&&choice!=='a'&&choice!=='b')return 'Выбери специализацию'
 if(!stage&&choice!==undefined)return 'На этом уровне нет выбора'
 if(e.money<price)return 'Не хватает '+(price-e.money)+' мон.'
 e.money-=price;e.levels[b]++
 if(stage&&choice)(e.paths[b]??={})[stage]=choice
 if(b==='mill'||b==='dairy'||b==='oven'){
  if([1,2,3,6].includes(e.levels[b]))e.perkBatches[b]=0
  fillStations(e,b)
 }
 return ''
}

// Preserve one deterministic transaction order: refill, jobs, returns, then automation.
export function advance(e:E,events?:FarmEvent[]){
 if(e.routeDelay)e.routeDelay--
 advanceWater(e)
 advanceProduction(e,events)
 const sum=advanceTrade(e,events)
 autoRefill(e)
 autoProduction(e)
 autoTrade(e)
 return sum
}
