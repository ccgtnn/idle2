export const skies=[
 {id:21,name:'Янтарница',title:'Медовый дождь',tint:'#ffc46c',path:1,recipes:[0,3,9],gift:'По 3 ед. своего ресурса за ступень'},
 {id:22,name:'Лунная вуаль',title:'Полярное сияние',tint:'#81f0ec',path:2,recipes:[1,6,10],gift:'Ещё одна бабочка за ступень'},
 {id:23,name:'Искрокрыл',title:'Лиловая гроза',tint:'#edafff',path:3,recipes:[4,5,7,8],gift:'По 6 секунд ускорения текущей варки за ступень'}
]
export const skyWing=(id:number)=>skies.find(v=>v.id===id)
export const freshSky=()=>({last:-1,haul:[0,0,0]})
export const period=240000,duration=90000
export function forecastSky(now:number,last:number){
 const turn=Math.floor(now/period),start=turn*period
 const active=now<start+duration,claimed=turn===last
 const sky=skies[turn%skies.length],next=skies[(turn+1)%skies.length]
 return {turn,sky,next,active,claimed,available:active&&!claimed,until:start+duration,again:start+period}
}
export function countdown(ms:number){
 const n=Math.max(0,Math.ceil(ms/1000))
 return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
