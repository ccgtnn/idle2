// External clock adapter for standalone screens. Rules only consume supplied dates.
import {calendarDate} from './time'
export const currentDate=()=>calendarDate(Date.now())
