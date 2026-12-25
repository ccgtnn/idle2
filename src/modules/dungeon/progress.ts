import {day,minute} from '../../core/time'
import {begin,alive,foes,type Battle} from './battle'
import {layout} from './floors'
import {demoRoster,type Companion} from './companions'
import type {Board} from './index'

export const portals=[3,7,11]
export const healStep=6*minute
export type Run={fight:Battle,board:Board}
export type Profile={
 version:1,stamp:number,hp:number,day:string,used:number,crystals:number,
 inventory:Record<number,number>,best:number,starts:number,wins:number,
 gold:number,ore:number,run:Run|null
}
export function initial(now:number):Profile{
 return {version:1,stamp:now,hp:100,day:day(now),used:0,crystals:1000,
  inventory:{3:1,7:1,11:1},best:0,starts:0,wins:0,gold:0,ore:0,run:null}
}
export function refresh(p:Profile,now:number){
 const date=day(now)
 const reset=date>p.day?{...p,day:date,used:0}:p
 if(p.run||p.hp>=100||now<=p.stamp)return reset
 const steps=Math.floor((now-p.stamp)/healStep)
 return steps?{...reset,hp:Math.min(100,p.hp+steps),stamp:p.stamp+steps*healStep}:reset
}
export const price=(p:Profile)=>p.used===0?0:50*(p.used+1)
export function enter(p:Profile,now:number,hero:Companion,floor:number,quote:number){
 const a=refresh(p,now),fee=price(a)
 if(a.run||!a.hp||fee!==quote||fee>a.crystals||!demoRoster.includes(hero))return p
 if(floor!==1&&(!portals.includes(floor)||!a.inventory[floor]))return p
 const inventory={...a.inventory}
 if(floor!==1)inventory[floor]--
 const seed=43+a.starts
 const fight={...begin(floor-1,hero,seed),hp:a.hp}
 const board=layout(fight.round,seed+fight.round,seed)
 return {...a,inventory,stamp:now,used:a.used+1,crystals:a.crystals-fee,
  starts:a.starts+1,best:Math.max(a.best,floor),run:{fight,board}}
}
export function checkpoint(p:Profile,run:Run,now:number,abandon=false):Profile{
 const f=run.fight
 if(!p.run||p.run.fight.seed!==f.seed||p.run.fight.hero!==f.hero||f.lab)return p
 const win=!!f.hp&&!alive(f)&&f.round===foes.length-1
 const done=abandon||!f.hp||win
 return {...p,stamp:now,hp:f.hp,best:Math.max(p.best,f.round+1),
  wins:p.wins+Number(win),gold:p.gold+(done&&!abandon?f.gold:0),ore:p.ore+(done&&!abandon?f.ore:0),
  run:done?null:run}
}
export const encode=(p:Profile)=>JSON.stringify(p,(_,v)=>v===Infinity?'unlimited':v)
export function decode(text:string):Profile{
 const p:Profile=JSON.parse(text,(k,v)=>k==='remaining'&&v==='unlimited'?Infinity:v)
 const count=(v:number)=>Number.isSafeInteger(v)&&v>=0
 if(p.version!==1||!/^\d{4}-\d{2}-\d{2}$/.test(p.day)||p.hp>100||p.best>foes.length||
  ![p.stamp,p.hp,p.used,p.crystals,p.best,p.starts,p.wins,p.gold,p.ore,...portals.map(i=>p.inventory[i])].every(count))throw Error('profile')
 if(p.run!==null){
  const {fight:f,board:b}=p.run
  if(!demoRoster.includes(f.hero)||f.lab||!f.hp||f.hp!==p.hp||!foes[f.round]||b.n!==foes[f.round].n||
   b.cells.length!==b.n*b.n||!b.cells.every(g=>count(g.kind)&&g.kind<=5)||!Array.isArray(b.rocks)||
   !Array.isArray(b.kinds)||!f.perks||!(f.remaining>0))throw Error('run')
 }
 return p
}
