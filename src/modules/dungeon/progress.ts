import {day,minute} from '../../core/time'
import {begin,alive,foes,capacity,cost,seriesTime,type Battle} from './battle'
import {catalog,requiresMagic} from './perks'
import {layout,helper,caveRule} from './floors'
import {modes,type Companion} from './companions'
import {playable,type Board} from './index'

export const portals=[3,7,11]
export const healStep=6*minute
export type Run={fight:Battle,board:Board}
export type Profile={
 version:1,carry?:number,stamp:number,hp:number,day:string,used:number,crystals:number,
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
export const price=(p:Profile,floor=1)=>floor!==1||p.used===0?0:50*(p.used+1)
export function enter(p:Profile,now:number,hero:Companion,floor:number,quote:number){
 const a=refresh(p,now),fee=price(a,floor)
 if(a.run||!a.hp||fee!==quote||fee>a.crystals||!modes.includes(hero))return p
 if(floor!==1&&(floor>a.best||!portals.includes(floor)||!a.inventory[floor]))return p
 const inventory={...a.inventory}
 if(floor!==1)inventory[floor]--
 const seed=43+a.starts
 const fight={...begin(floor-1,hero,seed),hp:a.hp}
 const board=layout(fight.round,seed+fight.round,seed)
 return {...a,inventory,carry:a.hp===100?0:Math.max(0,now-a.stamp),stamp:now,used:a.used+Number(floor===1),crystals:a.crystals-fee,
  starts:a.starts+1,best:Math.max(a.best,floor),run:{fight,board}}
}
// Only cleared floors are protected. The bag already includes purchases and room rewards.
export function secured(f:Battle){
 return f.hp&&!alive(f)?{gold:f.gold,ore:f.ore}:{gold:f.banked,ore:f.bankedOre}
}
export function checkpoint(p:Profile,run:Run,now:number,abandon=false,legacyWin=false):Profile{
 const f=run.fight
 if(!p.run||p.run.fight.seed!==f.seed||p.run.fight.hero!==f.hero||f.lab)return p
 const win=!!f.hp&&!alive(f)&&(f.round===foes.length-1||legacyWin&&f.round===19)
 const done=abandon||!f.hp||win
 const loot=secured(f)
 const carry=f.hp===100?0:p.carry??0
 return {...p,carry:done?0:carry,stamp:done?Math.max(0,now-carry):now,hp:f.hp,best:Math.max(p.best,f.round+1),
  wins:p.wins+Number(win),gold:p.gold+(done?loot.gold:0),ore:p.ore+(done?loot.ore:0),
  run:done?null:run}
}
export const encode=(p:Profile)=>JSON.stringify(p,(_,v)=>v===Infinity?'unlimited':v)
export function decode(text:string,terminal=false):Profile{
 const p:Profile=JSON.parse(text,(k,v)=>k==='remaining'&&v==='unlimited'?Infinity:v)
 const count=(v:number)=>Number.isSafeInteger(v)&&v>=0
 if(!count(p.carry??0)||(p.carry??0)>=healStep||p.version!==1||!/^\d{4}-\d{2}-\d{2}$/.test(p.day)||p.hp>100||p.best>foes.length||
  ![p.stamp,p.hp,p.used,p.crystals,p.best,p.starts,p.wins,p.gold,p.ore,...portals.map(i=>p.inventory[i])].every(count))throw Error('profile')
 if(p.run!==null){
  const {fight:f,board:b}=p.run
  // Pre-0.9.3 saves promised the entire bag on death. Keep the existing balance once.
  if(f.bankedOre===undefined){f.banked=f.gold;f.bankedOre=f.ore}
  const floor=foes[f.round]
  const timer=(v:number)=>Number.isFinite(v)&&v>=0
  if(!modes.includes(f.hero)||f.lab!==false||(!terminal&&!f.hp)||f.hp!==p.hp||!count(f.round)||!floor||
   f.seed!==42+p.starts||f.rule!==caveRule(f.round,f.seed)||!f.perks||Array.isArray(f.perks)||typeof f.perks!=='object'||
   Object.entries(f.perks).some(([id,v])=>(f.hero==='solo'&&requiresMagic(id))||!catalog.some(c=>c.id===id)||!v||!count(v)||v>3)||
   ![f.enemy,f.add,f.armor,f.ward,f.strikes,f.addStrikes,f.gold,f.ore,f.banked,f.bankedOre,f.stolen,f.charge,f.streak,f.spores].every(count)||
   (f.venom!==undefined&&(f.rule!=='venom'||typeof f.venom!=='boolean'))||
   f.ward>(f.rule==='shell'?16:floor.guard?12:0)||f.enemy>floor.hp||f.add>helper.hp||f.charge>cost*capacity(f)||f.banked>f.gold||f.bankedOre>f.ore||
   ![f.targetAdd,f.summoned,f.chest,f.visited].every(v=>typeof v==='boolean')||
   ![f.elapsed,f.addTime,f.freeze,f.streakMs].every(timer)||f.elapsed>=floor.period||f.addTime>=helper.period||
   f.streakMs>seriesTime(f)||(floor.limit?!((f.remaining>0||(terminal&&!f.hp&&f.remaining===0))&&f.remaining<=floor.limit&&timer(f.remaining)):f.remaining!==Infinity)
  )throw Error('battle')
  const start=layout(f.round,f.seed+f.round,f.seed)
  if(b.n!==floor.n||!count(b.seed)||b.seed>0xffffffff||!count(b.serial)||
   !Array.isArray(b.kinds)||b.kinds.join()!==start.kinds.join()||!b.kinds.every(count)||
   !Array.isArray(b.rocks)||b.rocks.some(k=>!start.rocks.includes(k))||new Set(b.rocks).size!==b.rocks.length||
   !Array.isArray(b.cells)||b.cells.length!==b.n*b.n||
   b.cells.some(g=>!count(g.id)||g.id>b.serial||!b.kinds.includes(g.kind)||
    (g.power!==undefined&&!['row','column','blast','cross','nova'].includes(g.power)))||
   new Set(b.cells.map(g=>g.id)).size!==b.cells.length||!playable(b))throw Error('board')
 }
 return p
}
