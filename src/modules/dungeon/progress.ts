import {maxHp, experience} from './tree'
import {equip} from './battle'
import {rankOf, train} from './ascent'
import {day} from '../../core/time'
import {settleDiamonds} from "./depths"
import {begin, explore, alive, foes, type Battle} from './battle'
import {layout} from './floors'
import {modes, type Companion} from './companions'
import {portals, healStep, type Run, type Profile} from './profile'
export {portals,healStep,type Run,type Profile} from './profile'
export function initial(now:number):Profile{
 return {version:1,stamp:now,hp:100,day:day(now),used:0,crystals:1000,
  inventory:{3:1,7:1,11:1},best:0,starts:0,wins:0,gold:0,ore:0,run:null}
}
export function refresh(p:Profile,now:number){
 const date=day(now)
 const reset=date>p.day?{...p,day:date,used:0}:p
 if(p.run||p.hp>=maxHp(p.build)||now<=p.stamp)return reset
 const steps=Math.floor((now-p.stamp)/healStep)
 return steps?{...reset,hp:Math.min(maxHp(p.build),p.hp+steps),stamp:p.stamp+steps*healStep}:reset
}
export const price=(p:Profile,floor=1)=>floor!==1||p.used===0?0:50*(p.used+1)
export function enter(p:Profile,now:number,hero:Companion,floor:number,quote:number,modern=true,campaign=true,tree=false){
 const a=refresh(p,now),fee=price(a,floor)
 if(a.run||!a.hp||fee!==quote||fee>a.crystals||!modes.includes(hero))return p
 if(floor!==1&&(floor>a.best||!portals.includes(floor)||!a.inventory[floor]))return p
 const inventory={...a.inventory}
 if(floor!==1)inventory[floor]--
 const seed=43+a.starts
 const start={...begin(floor-1,hero,seed),hp:a.hp}
 let fight:Battle=modern?explore(start):start
 if(tree)fight=equip(fight,a.build??{})
 else if(campaign&&modern)fight.rank=rankOf(a.xp)
 const board=layout(fight.round,seed+fight.round,seed)
 return {...a,inventory,carry:a.hp===maxHp(a.build)?0:Math.max(0,now-a.stamp),stamp:now,used:a.used+Number(floor===1),crystals:a.crystals-fee,
  starts:a.starts+1,best:Math.max(a.best,floor),run:{fight,board}}
}
// Only cleared floors are protected. The bag already includes purchases and room rewards.
export function secured(f:Battle){
 return f.hp&&!alive(f)?{gold:f.gold,ore:f.ore}:{gold:f.banked,ore:f.bankedOre}
}
export function checkpoint(p:Profile,run:Run,now:number,abandon=false,legacyWin=false):Profile{
 const f=run.fight
 if(!p.run||p.run.fight.seed!==f.seed||p.run.fight.hero!==f.hero||f.lab)return p
 const win=!!f.hp&&!alive(f)&&(f.round===foes.length-1||legacyWin&&[19,29].includes(f.round))
 const done=abandon||!f.hp||win
 const loot=secured(f)
 const reward=done&&f.depths?settleDiamonds(f.depths,f.round-Number(!f.hp||alive(f)),day(now),p.daily,f.build,f.seed):null
 const prior=p.daily?.date===reward?.daily.date?p.daily?.paid.length??0:0
 const skill=reward&&f.build&&f.depths?experience(p,f.depths.from,f.round-Number(!f.hp||alive(f))):reward&&f.rank!==undefined?{xp:train(p.xp??0,prior,reward.daily.paid.length)}:{}
 const carry=f.hp===maxHp(p.build)?0:p.carry??0
 return {...p,...skill,...(reward?{daily:reward.daily,crystals:p.crystals+reward.earned}:{}),carry:done?0:carry,stamp:done?Math.max(0,now-carry):now,hp:f.hp,best:Math.max(p.best,f.round+1),
  wins:p.wins+Number(win),gold:p.gold+(done?loot.gold:0),ore:p.ore+(done?loot.ore:0),
  run:done?null:run}
}
export const encode=(p:Profile)=>JSON.stringify(p,(_,v)=>v===Infinity?'unlimited':v)
export {decode} from './validation'
