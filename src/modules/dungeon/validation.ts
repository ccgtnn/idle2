import {talent, validGrowth, maxHp} from './tree'
import {enemyMax} from './battle'
import {rankOf, maxRank} from './ascent'
import {validDepths} from "./depths"
import {foes, capacity, cost} from './battle'
import {validSeries} from './series'
import {catalog, requiresMagic} from './perks'
import {layout, helper, caveRule} from './floors'
import {modes} from './companions'
import {playable} from './index'
import {portals, healStep, type Profile} from './profile'
import {migrateBag} from './migration'
export function decode(text:string,terminal=false):Profile{
 const p:Profile=JSON.parse(text,(k,v)=>k==='remaining'&&v==='unlimited'?Infinity:v)
 const count=(v:number)=>Number.isSafeInteger(v)&&v>=0
 if(!validGrowth(p))throw Error("xp")
 if(!count(p.carry??0)||(p.carry??0)>=healStep||p.version!==1||!/^\d{4}-\d{2}-\d{2}$/.test(p.day)||p.hp>maxHp(p.build)||p.best>foes.length||
  ![p.stamp,p.hp,p.used,p.crystals,p.best,p.starts,p.wins,p.gold,p.ore,...portals.map(i=>p.inventory[i])].every(count))throw Error('profile')
 if(p.daily!==undefined){
  const d=p.daily
  if(!d||typeof d.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!Array.isArray(d.paid)||
   d.paid.some(i=>!count(i)||i>=foes.length)||new Set(d.paid).size!==d.paid.length)throw Error('daily')
 }
 if(p.run!==null){
  const {fight:f,board:b}=p.run
  migrateBag(f)
  if(f.build!==undefined&&(f.rank!==undefined||!f.depths||JSON.stringify(f.build)!==JSON.stringify(p.build??{})))throw Error('build')
  if(talent(f.build,4)!==(f.depths?.second!==undefined)||
    [f.casts,f.waves,f.crits,f.dodged].some(n=>n!==undefined&&!count(n))||
    [f.revived,f.rerolled,f.fast].some(v=>v!==undefined&&typeof v!=='boolean'))throw Error('talents')
  if(f.remainingCards!==undefined){
   const ids=f.remainingCards
   if(!f.build||!Array.isArray(ids)||!ids.length||ids.length>3||new Set(ids).size!==ids.length||
     ids.some(id=>!catalog.some(c=>c.id===id&&c.from<=f.round+1)||(f.hero==='solo'&&requiresMagic(id))||(f.perks[id]??0)>=3))throw Error('draft')
  }
  const floor=foes[f.round]
 if(f.rank!==undefined&&(!count(f.rank)||f.rank>maxRank||(!terminal&&f.rank!==rankOf(p.xp))))throw Error("rank")
  const timer=(v:number)=>Number.isFinite(v)&&v>=0
  if((f.depths!==undefined&&!validDepths(f.depths,f.round,b.n))||!modes.includes(f.hero)||f.lab!==false||(!terminal&&!f.hp)||f.hp!==p.hp||!count(f.round)||!floor||
   f.seed!==42+p.starts||f.rule!==caveRule(f.round,f.seed)||!f.perks||Array.isArray(f.perks)||typeof f.perks!=='object'||
   Object.entries(f.perks).some(([id,v])=>(f.hero==='solo'&&requiresMagic(id))||!catalog.some(c=>c.id===id)||!v||!count(v)||v>3)||
   ![f.enemy,f.add,f.armor,f.ward,f.strikes,f.addStrikes,f.gold,f.ore,f.banked,f.bankedOre,f.stolen,f.charge,f.streak,f.spores].every(count)||
   (f.venom!==undefined&&(f.rule!=='venom'||typeof f.venom!=='boolean'))||
   f.ward>(f.rule==='shell'?16:floor.guard?12:0)||f.enemy>enemyMax(f)||f.add>helper.hp||f.charge>cost*capacity(f)||f.banked>f.gold||f.bankedOre>f.ore||
   ![f.targetAdd,f.summoned,f.chest,f.visited].every(v=>typeof v==='boolean')||
   ![f.elapsed,f.addTime,f.freeze,f.streakMs].every(timer)||f.elapsed>=floor.period||f.addTime>=helper.period||
   !validSeries(f)||(floor.limit?!((f.remaining>0||(terminal&&!f.hp&&f.remaining===0))&&f.remaining<=floor.limit&&timer(f.remaining)):f.remaining!==Infinity)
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
