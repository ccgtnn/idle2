import {day} from '../../core/time'
import {credit,pay,type Wallet} from '../../modules/inventory/wallet'
import {editTree,type Edit,initial,decode,encode,enter,checkpoint,portals,foes,alive,type Companion,type Profile} from '../../modules/dungeon/contract'
import type {Game} from '../progress/settle'

type State=Pick<Game,'wallet'|'party'|'dungeon'>
type Start={kind:'start',modern?:true,campaign?:true,tree?:true,hero:Companion,floor:number,fee:number}
type End={kind:'end',key:string,snapshot:string,abandon:boolean}
export type Request=Start|End|Edit
export type DungeonReceipt={type:'dungeon',request:Request,at:number,floor:number,hero:Companion,cost:Wallet,amounts:Wallet}
const portal=(n:number)=>('portal'+n) as 'portal3'|'portal7'|'portal11'
const emptyBag={gold:0,ore:0,crystals:0,inventory:{3:0,7:0,11:0}}
export function projection(s:State,at:number){
 const p=s.dungeon?decode(s.dungeon.base):initial(at)
 return {...p,crystals:s.wallet.crystals??0,gold:s.wallet.gold??0,ore:s.wallet.ore??0,
  inventory:Object.fromEntries(portals.map(n=>[n,s.wallet[portal(n)]??0]))}
}
// V1.0 receipts marked the twentieth floor as a win. Do not promote live runs.
function oldVictory(base:Profile,p:Profile){
 return (p.run?.fight.round===19||p.run?.fight.round===29)&&base.run?.fight.build===undefined&&base.run?.fight.rank===undefined&&p.wins===base.wins+1
}
export function bindRun(base:Profile,text:string,ending=false){
 const p=decode(text,ending),f=p.run?.fight,start=base.run?.fight
 if(!start||!f||JSON.stringify(start.build)!==JSON.stringify(f.build)||start.rank!==f.rank||start.depths?.from!==f.depths?.from||start.seed!==f.seed||start.hero!==f.hero||f.round<start.round||
    p.starts!==base.starts||p.used!==base.used||p.day!==base.day||p.wins!==base.wins+Number(ending&&!!f.hp&&!alive(f)&&(f.round===foes.length-1||oldVictory(base,p)))||
    p.best!==Math.max(base.best,f.round+1)||(p.carry!==0&&p.carry!==base.carry))throw Error('Снимок другого спуска')
 return {...base,run:p.run,carry:ending?base.carry:p.carry,hp:f.hp,best:p.best,stamp:p.stamp}
}
export function dungeonOperation(s:State,r:Request,at:number,id:string):DungeonReceipt{
 if(!Number.isSafeInteger(at)||at<0)throw Error('Неверное время')
 const base=projection(s,at)
 const cost:Wallet={},amounts:Wallet={}
 let next:Profile,hero:Companion,floor:number
 const today=day(at),old=s.dungeon
 const awardDay=old&&old.awardDay>today?old.awardDay:today
 const awards=old?.awardDay===awardDay?[...old.awards]:[]
 if(r.kind==='tree'){
  next=editTree(base,r)
  hero='solo';floor=0
  if(r.fee)cost.crystals=r.fee
 }else if(r.kind==='start'){
  if(r.tree&&(!r.modern||!r.campaign))throw Error('Неверный вход')
  hero=r.hero;floor=r.floor
  if(hero!=='solo'&&((hero!=='cel'&&hero!=='tiger')||!s.party?.book[hero]))throw Error('Нужна полученная SSR-героиня')
  next=enter(base,at,hero,floor,r.fee,r.modern===true,r.campaign===true,r.tree===true)
  if(next===base)throw Error('Условия входа изменились. Проверьте карту.')
  if(floor!==1)cost[portal(floor)]=1
  else if(r.fee)cost.crystals=r.fee
 }else{
  if(r.kind!=='end'||!old?.key||r.key!==old.key||typeof r.abandon!=='boolean')throw Error('Спуск уже завершён')
  const p=bindRun(base,r.snapshot,true),f=p.run!.fight
  hero=f.hero;floor=f.round+1
  next=checkpoint(p,p.run!,at,r.abandon,!r.abandon&&oldVictory(base,decode(r.snapshot,true)))
  if(next.run||r.abandon&&(!f.hp||floor===foes.length&&!alive(f)))throw Error('Неверный итог спуска')
  if(next.crystals>base.crystals)amounts.crystals=next.crystals-base.crystals
  if(next.gold>base.gold)amounts.gold=next.gold-base.gold
  if(next.ore>base.ore)amounts.ore=next.ore-base.ore
  for(const n of portals)if(base.run!.fight.round+1<n&&floor>=n&&!awards.includes(n)){
   awards.push(n);amounts[portal(n)]=1
  }
 }
 s.wallet=credit(pay(s.wallet,cost),amounts)
 s.dungeon={base:encode({...next,...emptyBag}),key:next.run?id:'',awardDay,awards}
 return {type:'dungeon',request:r,at,floor,hero,cost,amounts}
}
export const dungeonKey=(r:Request,at:number)=>r.kind==='tree'?JSON.stringify(['tree',at,r.index,r.reset,r.fee,r.expected]):JSON.stringify(['dungeon',r.kind==='start'&&r.tree?4:r.kind==='start'&&r.campaign?3:r.kind==='start'&&r.modern?2:1,at,r.kind==='end'?[r.key,r.abandon]:[r.hero,r.floor,r.fee]])
