import {minute,clock} from '../../core/time'
export function instant(now:number,time:string,yesterday:boolean){
 const minutes=(s:string)=>Number(s.slice(0,2))*60+Number(s.slice(3))
 return now+(minutes(time)-minutes(clock(now))-(yesterday?1440:0))*minute
}
