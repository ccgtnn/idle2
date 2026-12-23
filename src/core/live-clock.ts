// External clock adapter for standalone screens. Rules only consume supplied dates.
import {calendarDate} from './time'
export const currentTime=()=>Date.now()
export const currentDate=()=>calendarDate(currentTime())
