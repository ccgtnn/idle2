import {changeRelic,type Id} from '../../modules/heroes'
import type {RelicAction} from '../../core/relics'
import type {Party} from './recruit'

export const relicKey=(hero:Id,kind:RelicAction,at:number)=>['relic',1,hero,kind,at].join('/')
export function useRelic(s:{party?:Party},hero:Id,kind:RelicAction,at:number){
 if(!Number.isSafeInteger(at)||at<0)throw Error('Неверное время')
 const p=s.party?.book[hero]
 if(!s.party||!p)throw Error('Героиня недоступна')
 s.party.book[hero]=changeRelic(hero,p,kind)
 return {type:'relic' as const,version:1 as const,hero,kind,at}
}
export type RelicReceipt=ReturnType<typeof useRelic>
