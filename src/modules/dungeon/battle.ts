import {stat, maxHp} from './tree'
import {deal, enhanced, extraPick} from './fortune'
import {raise, value} from './perks'
import {foes} from './floors'
import {type Battle, chargeAfter, alive, cost, begin, prepare, explore} from './combatState'
import {room} from './encounters'
export {room,visit} from './encounters'
export {foes} from './floors'
export {damage,switchTarget,tick} from './enemy'
export {resolveWave} from './wave'
export {ultimate,cast} from './ultimates'
export {type Battle,capacity,alive,cost,enemyMax,begin,explore,equip} from './combatState'
export {factor,startMove,seriesTime} from './series'
export function draft(s:Battle,first=false){
 if(room(s)>=0||(first&&!alive(s))||!s.hp||s.picked===(first?s.round:s.round+1))return []
 const round=first?s.round:s.round+1
 if(!foes[round]||(first?(!s.lab||s.round!==0||s.picked!==-1):(alive(s)||(!s.lab&&round%5!==0))))return []
 return deal(s,round)
}
export function choose(s:Battle,id:string,first=false){
 const cards=draft(s,first)
 if(!cards.some(p=>p.id===id))return s
 let perks=raise(s.perks,id)
 if(enhanced(s))perks=raise(perks,id)
 if(cards.length>1&&extraPick(s))return {...s,perks,remainingCards:cards.filter(p=>p.id!==id).map(p=>p.id)}
 const next={...s,perks,remainingCards:undefined,picked:first?s.round:s.round+1}
 return first?enter(next):next
}
function enter(s:Battle){
 return {...s,armor:Math.min(30+value(s.perks,'fort'),stat(s.build,'armor')+value(s.perks,'start')+Math.floor(s.charge/cost)*value(s.perks,'aegis')),hp:Math.min(maxHp(s.build),s.hp+value(s.perks,'rest'))}
}
export function advance(s:Battle){
 if(s.hp<=0||alive(s)||!foes[s.round+1]||room(s)>=0||draft(s).length)return s
 const next=enter({...begin(s.round+1,s.hero,s.seed,s.lab),rank:s.rank,build:s.build,revived:s.revived,perks:s.perks,
  hp:s.hp,charge:chargeAfter(s,0),banked:s.gold,bankedOre:s.ore,gold:s.gold,ore:s.ore})
 return prepare(s.depths?explore(next,s.depths):next)
}
