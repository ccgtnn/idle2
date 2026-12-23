// Idle 1, src/meta/economy/config.ts and src/meta/heroes.ts. Neutral role factors.
export const roster={
 cel:{name:'Селестия',kind:'Нага',role:'Маг',rarity:'SSR',base:[700,180,55,.9]},
 wolf:{name:'Эйра',kind:'Волчица',role:'Защитница',rarity:'SR',base:[1400,80,160,.8]},
 cat:{name:'Мира',kind:'Кошка',role:'Лучница',rarity:'R',base:[750,170,60,1.2]}
} as const
export type Id=keyof typeof roster
export const ids=Object.keys(roster) as Id[]
export const maxStars=(id:Id)=>({R:3,SR:4,SSR:5})[roster[id].rarity]
export type Progress={stars:number,level:number,breaks:number[]}
export const start=():Progress=>({stars:1,level:1,breaks:[]})
export function duplicate(id:Id,p:Progress){
 return p.stars>=maxStars(id)?{hero:p,shards:1}:{hero:{...p,stars:p.stars+1},shards:0}
}
export const cap=(p:Progress)=>p.stars===5&&p.breaks.includes(95)?100:20+15*p.stars
export function action(p:Progress){
 if(p.level===95&&p.stars===5&&!p.breaks.includes(95))return 'break'
 if(p.level>=cap(p))return 'limit'
 return p.level%10===0&&!p.breaks.includes(p.level)?'break':'level'
}
export function advance(p:Progress):Progress{
 switch(action(p)){
  case 'break':return {...p,breaks:[...p.breaks,p.level]}
  case 'level':return {...p,level:p.level+1}
  case 'limit':return p
 }
}
// Replay the same transitions, retaining both sides of each breakthrough.
export function stages(id:Id,stars:number){
 if(!Number.isInteger(stars)||stars<1||stars>maxStars(id))throw Error('Недоступная звезда')
 let p={...start(),stars}
 const all=[p]
 while(action(p)!=='limit'){
  p=advance(p)
  all.push(p)
 }
 return all
}
export function stats(id:Id,p:Progress){
 const {base,rarity}=roster[id]
 const factor={R:1,SR:1.15,SSR:1.3}[rarity]
 const bonus=(1+p.stars*.15)*(1+(p.level-1)*.05)
 const value=(n:number)=>Math.round(Math.round(n*factor)*bonus)
 return [value(base[0]),value(base[1]),value(base[2]),Math.round(base[3]*factor*bonus*1000)/1000]
}
