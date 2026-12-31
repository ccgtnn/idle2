import {artFor} from './catalog'
export function empower(id:number,damage:number,armor:number){
 return {
  block:id===1?42:id===2?26:0,
  reflect:id===2?Math.min(26,damage):id===6?(armor?44:32):0,
  heal:id===3?40:0,
  charge:id===5?44:0,
  guard:id===1,
  siphon:id===4
 }
}
export const skillName=(id:number)=>artFor(id)?.name??''
