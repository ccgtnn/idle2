// At most five characters in the bar. Truncate to avoid advertising unearned units.
export function compact(n:number){
 if(n<10000)return String(n)
 const group=Math.min(5,Math.floor((String(n).length-1)/3))
 const whole=Math.floor(n/1000**group)
 const digit=whole<10?Math.floor(n/(1000**group/10))%10:0
 return String(whole)+(digit?','+digit:'')+['','К','М','G','T','P'][group]
}
