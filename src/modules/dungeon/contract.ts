import type {Edit} from './tree'
export {editTree,type Edit} from './tree'
// Public gameplay API. The application supplies the wallet and owns the transaction.
import type {Companion} from './companions'
import type {Profile,Run} from './progress'
export type {Profile,Run,Companion}
export {decode,encode,checkpoint,enter,portals,secured,initial} from './progress'
export {foes,alive} from './battle'
export interface JourneyHost {
 warning?:string
 profile:Profile
 edit(e:Edit):Promise<Profile>
 start(hero:Companion,floor:number,fee:number):Promise<Profile>
 record(next:Profile,run:Run,abandon:boolean,at:number):Promise<Profile>|void
 close():void
}
export {demoRoster as playableCompanions} from './companions'
