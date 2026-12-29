import {stat, talent, type Build} from './tree'
import {type Luck} from './fortune'
import {type Effects} from './strikes'
import {seriesTime} from './series'
import {depths, type Depths} from './depths'
import {value, type Ranks} from './perks'
import {type Companion} from './companions'
import {caveRule, foes, helper} from './floors'
import {type Series} from './series'
export const cost=9
export type Battle=ReturnType<typeof begin>&Series&Effects&Luck&{venom?:boolean,depths?:Depths}
export const capacity=(s:Battle)=>s.hero==='solo'?0:5+stat(s.build,'capacity')+value(s.perks,'reserve')
export function chargeAfter(s:Battle,delta:number){
 return Math.min(cost*capacity(s),s.charge+delta)
}
export function begin(round=0,hero:Companion='cel',seed=42,lab=false){
 const f=foes[round]
 if(!f)throw RangeError('floor')
 return {round,hero,seed,lab,streak:0,streakMs:0,rule:caveRule(round,seed),spores:0,visited:false,perks:{} as Ranks,picked:-1,freeze:0,hp:100,armor:0,enemy:f.hp,elapsed:0,strikes:0,charge:0,gold:0,ore:0,
  ward:caveRule(round,seed)==='shell'?16:f.guard?12:0,add:f.duo?helper.hp:0,addTime:0,addStrikes:0,targetAdd:false,summoned:false,
  chest:!!f.thief,banked:0,bankedOre:0,stolen:0,remaining:f.limit??Infinity}
}
export function explore(f:Battle,previous?:Depths):Battle{
 const n=foes[f.round].n,d=depths(f.round,f.seed,n,f.hero,previous)
 if(talent(f.build,4)){d.second=(d.rim+Math.floor(n/2))%n;d.extra=previous?.extra??[]}
 return {...f,depths:d}
}
export function enemyMax(f:Pick<Battle,'round'|'build'>){
 const hp=foes[f.round].hp
 return f.build?Math.round(hp*(1+Math.max(0,f.round-29)*.021)):hp
}
export function equip(f:Battle,build:Build):Battle{
 const e={...f,build,armor:stat(build,'armor')}
 e.charge=chargeAfter(e,stat(build,'mana'))
 return prepare(explore(e))
}
export function prepare(s:Battle):Battle{
 if(s.build)s={...s,enemy:enemyMax(s)}
 const level=stat(s.build,'start')
 return level?{...s,level,streak:level,streakMs:seriesTime(s)}:s
}
export const alive=(s:Battle)=>s.enemy+s.add>0
