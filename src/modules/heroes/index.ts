import {pool,type Hero} from '../../core/cast'
// Idle 1, src/meta/economy/config.ts and src/meta/heroes.ts. Neutral role factors.
export const roster={
 tiger:{name:pool.tiger.name,kind:'Тигрица',role:'Воительница',rarity:pool.tiger.rank,base:[1050,150,100,1]},
 fox:{name:pool.fox.name,kind:'Лисица',role:'Целительница',rarity:pool.fox.rank,base:[800,130,70,1]},
 cel:{name:pool.cel.name,kind:'Нага',role:'Маг',rarity:pool.cel.rank,base:[700,180,55,.9]},
 wolf:{name:pool.wolf.name,kind:'Волчица',role:'Защитница',rarity:pool.wolf.rank,base:[1400,80,160,.8]},
 cat:{name:pool.cat.name,kind:'Кошка',role:'Лучница',rarity:pool.cat.rank,base:[750,170,60,1.2]}
} as const satisfies Record<Hero,unknown>
export type Id=keyof typeof roster
export const ids=Object.keys(pool) as Id[]
export const maxStars=(id:Id)=>({R:3,SR:4,SSR:5})[roster[id].rarity]
export type Progress={stars:number,level:number,breaks:number[]}
export const start=():Progress=>({stars:1,level:1,breaks:[]})
export function duplicate(id:Id,p:Progress){
 validate(id,p)
 return p.stars>=maxStars(id)?{hero:p,shards:1}:{hero:{...p,stars:p.stars+1},shards:0}
}
export const cap=(p:Progress)=>p.stars===5&&p.breaks.includes(95)?100:20+15*p.stars
export function action(p:Progress){
 if(p.level===95&&p.stars===5&&!p.breaks.includes(95))return 'break'
 if(p.level>=cap(p))return 'limit'
 return p.level%10===0&&!p.breaks.includes(p.level)?'break':'level'
}
export function validate(id:Id,p:Progress){
 if(!ids.includes(id)||!p||!Number.isInteger(p.stars)||p.stars<1||p.stars>maxStars(id)||
    !Number.isInteger(p.level)||p.level<1||!Array.isArray(p.breaks)||p.level>cap(p))
  throw Error('Недоступная стадия')
 let index=0
 for(const threshold of [10,20,30,40,50,60,70,80,90,95]){
  if(threshold>p.level||threshold>=20+15*p.stars&&threshold!==95)break
  if(threshold===p.level&&index===p.breaks.length)break
  if(p.breaks[index++]!==threshold)throw Error('Пропущен прорыв')
 }
 if(index!==p.breaks.length)throw Error('Лишний прорыв')
}
export function advance(id:Id,p:Progress):Progress{
 validate(id,p)
 switch(action(p)){
  case 'break':return {...p,breaks:[...p.breaks,p.level]}
  case 'level':return {...p,level:p.level+1}
  case 'limit':return p
 }
}
// Replay the same transitions, retaining both sides of each breakthrough.
export function stages(id:Id,stars:number){
 if(!ids.includes(id)||!Number.isInteger(stars)||stars<1||stars>maxStars(id))throw Error('Недоступная звезда')
 let p={...start(),stars}
 const all=[p]
 while(action(p)!=='limit'){
  p=advance(id,p)
  all.push(p)
 }
 return all
}
export function stats(id:Id,p:Progress){
 validate(id,p)
 const {base,rarity}=roster[id]
 const factor={R:1,SR:1.15,SSR:1.3}[rarity]
 const bonus=(1+p.stars*.15)*(1+(p.level-1)*.05)
 const value=(n:number)=>Math.round(Math.round(n*factor)*bonus)
 return [value(base[0]),value(base[1]),value(base[2]),Math.round(base[3]*factor*bonus*1000)/1000]
}
