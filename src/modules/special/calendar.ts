export const months='Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'.split(' ')
const genitive='января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ')
export function label(date:string,short=false){
 const [,month,day]=date.split('-').map(Number)
 const name=genitive[month-1]
 return day+' '+(short?(month===5?'мая':name.slice(0,3)):name)
}
export const sleepTime=(minutes:number)=>minutes?Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0'):'—'
