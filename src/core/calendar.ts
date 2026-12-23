import {calendarDate,minute} from './time'

// Noon in Yekaterinburg lies within both the civil and game day.
export const noon=(date:string)=>Date.parse(date+'T12:00:00+05:00')
export const previousDate=(date:string)=>calendarDate(noon(date)-1440*minute)
export function shiftMonth(date:string,delta:number){
 const [year,month]=date.split('-').map(Number)
 return new Date(Date.UTC(year,month-1+delta,1)).toISOString().slice(0,10)
}
export function monthDays(date:string){
 const first=shiftMonth(date,0)
 const offset=(new Date(first).getUTCDay()+6)%7
 const count=(noon(shiftMonth(date,1))-noon(first))/(1440*minute)
 return Array.from({length:offset+count},(_,i)=>i<offset?'':calendarDate(noon(first)+(i-offset)*1440*minute))
}
