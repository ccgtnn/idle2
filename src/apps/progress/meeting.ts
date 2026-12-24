import {respond,type Answer,type Encounter} from '../../modules/bonds'
import type {Party} from './recruit'

type State={party?:Party,meeting?:Encounter}
export function validateMeeting({meeting,party}:State){
 if(meeting===undefined)return
 if(!meeting||typeof meeting!=='object'||Array.isArray(meeting))throw Error('Ошибка памяти встречи')
 const first=respond(undefined,meeting.greeting,false)
 if(meeting.invitation!==undefined)respond(first,meeting.invitation,!!party?.book.cel)
}
export const meetingKey=(answer:Answer,at:number)=>['meeting',1,answer,at].join('/')
export function meet(s:State,answer:Answer,at:number){
 if(!Number.isSafeInteger(at)||at<0)throw Error('Неверное время')
 s.meeting=respond(s.meeting,answer,!!s.party?.book.cel)
 return {type:'meeting' as const,version:1,answer,at}
}
export type MeetingReceipt=ReturnType<typeof meet>
