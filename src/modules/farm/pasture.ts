import type {Farm} from './farm-state'
import type {FarmEvent} from './events'
import {calendarBoundary,settleCalendar} from './calendar'
import {forecast} from './season'
import {advance} from './economy'
import {advanceHarvest,gatherHarvest} from './harvest'
import {visit} from './traps'
import {tendField} from './field-crops'
import {feedHerd,removeStarved} from './field-herd'
import {advanceJourney} from './journey'
import {advanceEncounter} from './encounters'

export {initial,type Farm} from './farm-state'
export {plant} from './field-crops'
export {collect} from './harvest'
export {buy} from './field-herd'

// Order is part of the replay contract. Credit old-season actions before the new tick,
// then settle this tick's arrivals before automation, feeding and collection.
export function step(s:Farm,events?:FarmEvent[]){
 calendarBoundary(s,s.tick+1)
 s.tick++
 forecast(s.season,s.tick)
 const sum=advance(s,events)
 advanceHarvest(s)
 const event=visit(s,events)
 if(s.revenue>=180)s.campaign=false
 tendField(s)
 feedHerd(s)
 gatherHarvest(s,events)
 const lost=removeStarved(s)
 advanceJourney(s)
 advanceEncounter(s)
 settleCalendar(s)
 return lost?'Животное погибло от голода':event?event:sum?'+'+sum+' монет':''
}
