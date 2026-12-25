import {tradeAt,bonuses,offers,raise,value,type Ranks} from './perks'
import {companions,type Companion} from './companions'
import type {Wave} from './index'
import {caveRule,chamber,foes,helper} from './floors'
export {foes}
export const cost=9
export const seriesTime=(s:Battle)=>3000+value(s.perks,'tempo')
export function factor(streak:number){
 return [1,1,1.2,1.4,1.6,1.8,2,2.25,2.5,2.75,3][Math.min(streak,10)]
}
// Once per legal player swap, shared by every wave of its cascade.
export function startMove(s:Battle){
 return {...s,streak:s.streak+1,streakMs:seriesTime(s)}
}
export type Battle=ReturnType<typeof begin>&{venom?:boolean}
export const capacity=(s:Battle)=>s.hero==='solo'?0:5+value(s.perks,'reserve')
function chargeAfter(s:Battle,delta:number){
 return Math.min(cost*capacity(s),s.charge+delta)
}
export function begin(round=0,hero:Companion='cel',seed=42,lab=false){
 const f=foes[round]
 if(!f)throw RangeError('floor')
 return {round,hero,seed,lab,streak:0,streakMs:0,rule:caveRule(round,seed),spores:0,visited:false,perks:{} as Ranks,picked:-1,freeze:0,hp:100,armor:0,enemy:f.hp,elapsed:0,strikes:0,charge:0,gold:0,ore:0,
  ward:caveRule(round,seed)==='shell'?16:f.guard?12:0,add:f.duo?helper.hp:0,addTime:0,addStrikes:0,targetAdd:false,summoned:false,
  chest:!!f.thief,banked:0,bankedOre:0,stolen:0,remaining:f.limit??Infinity}
}
export const alive=(s:Battle)=>s.enemy+s.add>0
export function room(s:Battle){
 return s.visited||!s.hp||alive(s)?-1:chamber(s.round,s.seed)
}
export function visit(s:Battle,choice:0|1){
 const id=room(s)
 if(id<0||(choice!==0&&choice!==1))return s
 const next={...s,visited:true}
 const trade=tradeAt(id,s.hero==='solo')
 if(trade){
  if(choice===1)next.hp=Math.min(100,s.hp+12)
  else {
   if(s[trade.currency]<trade.price||(s.perks[trade.id]??0)>=3)return s
   next[trade.currency]-=trade.price
   next.banked=Math.min(next.banked,next.gold)
   next.bankedOre=Math.min(next.bankedOre,next.ore)
   next.perks=raise(s.perks,trade.id)
  }
 }else if(id===0){
  if(choice===0)next.hp=Math.min(100,s.hp+25)
  else {
   if(s.charge>=cost*capacity(s))return s
   next.charge=chargeAfter(s,cost)
  }
 }else if(id===1){
  if(choice===0)next.gold+=120
  else next.ore+=90
 }else if(choice===0){
  if(s.hp<=10)return s
  next.hp-=10;next.gold+=200
 }else next.hp=Math.min(100,s.hp+12)
 return next
}
export function draft(s:Battle,first=false){
 if(room(s)>=0||(first&&!alive(s))||!s.hp||s.picked===(first?s.round:s.round+1))return []
 const round=first?s.round:s.round+1
 if(!foes[round]||(first?(!s.lab||s.round!==0||s.picked!==-1):(alive(s)||(!s.lab&&round%5!==0))))return []
 return offers(s.perks,(s.seed^Math.imul(round+1,2654435761))>>>0,round,s.hero==='solo')
}
export function choose(s:Battle,id:string,first=false){
 if(!draft(s,first).some(p=>p.id===id))return s
 const next={...s,perks:raise(s.perks,id),picked:first?s.round:s.round+1}
 return first?enter(next):next
}
function enter(s:Battle){
 return {...s,armor:Math.min(30+value(s.perks,'fort'),value(s.perks,'start')+Math.floor(s.charge/cost)*value(s.perks,'aegis')),hp:Math.min(100,s.hp+value(s.perks,'rest'))}
}
export function advance(s:Battle){
 if(s.hp<=0||alive(s)||!foes[s.round+1]||room(s)>=0||draft(s).length)return s
 return enter({...begin(s.round+1,s.hero,s.seed,s.lab),perks:s.perks,
  hp:s.hp,charge:chargeAfter(s,0),banked:s.gold,bankedOre:s.ore,gold:s.gold,ore:s.ore})
}
export function damage(s:Battle){
 const pattern=foes[s.round].hits
 return pattern[s.strikes%pattern.length]+(s.rule==='vein'?2:s.venom?8:s.spores)
}
export function switchTarget(s:Battle){
 return s.add&&s.enemy?{...s,targetAdd:!s.targetAdd}:s
}
export function tick(s:Battle,ms:number,boardBusy=false){
 if(!s.hp||!alive(s)||!Number.isFinite(ms)||ms<=0)return s
 const f=foes[s.round],next={...s}
 if(!boardBusy){
  next.streakMs=Math.max(0,s.streakMs-ms)
  if(!next.streakMs)next.streak=0
 }
 function hurt(amount:number){
  const blocked=Math.min(amount,next.armor)
  if(blocked)next.charge=chargeAfter(next,value(s.perks,'block'))
  next.armor-=blocked
  next.hp=Math.max(0,next.hp-amount+blocked)
 }
 while(ms>0&&next.hp){
  if(next.freeze>0){
   const pause=Math.min(ms,next.freeze,next.remaining)
   next.freeze-=pause;ms-=pause;next.remaining-=pause
   if(!next.remaining)next.hp=0
   continue
  }
  const a=next.enemy?f.period-next.elapsed:Infinity
  const b=next.add?helper.period-next.addTime:Infinity
  const dt=Math.min(ms,a,b,next.remaining)
  ms-=dt;next.remaining-=dt
  if(next.enemy)next.elapsed+=dt
  if(next.add)next.addTime+=dt
  if(!next.remaining){next.hp=0;break}
  if(dt===a){
   hurt(damage(next));next.strikes++;next.elapsed=0
   if(s.rule==='venom')next.venom=next.strikes%2===0
   if(s.rule==='shell'&&next.strikes%3===0)next.ward=16
   if(s.rule==='spores')next.spores=Math.min(5,next.spores+1)
   if(s.rule==='bloom')next.enemy=Math.min(f.hp,next.enemy+4)
   if(f.guard&&next.strikes%2===0)next.ward=12
   if(f.thief){
    const stolen=Math.min(3,next.gold-next.banked)
    next.gold-=stolen;next.stolen+=stolen
   }
  }
  if(dt===b&&next.hp){hurt(helper.hits[0]);next.addStrikes++;next.addTime=0}
 }
 return next
}
function hit(s:Battle,amount:number){
 if(!amount||!alive(s))return s
 if(s.targetAdd){
  const add=Math.max(0,s.add-amount)
  return {...s,add,targetAdd:add>0}
 }
 const f=foes[s.round],blocked=Math.min(amount,s.ward)
 const enemy=Math.max(0,s.enemy-amount+blocked)
 const summon=f.king&&!s.summoned&&enemy<=f.hp/2&&enemy>0
 const add=summon?helper.hp:s.add
 return {...s,enemy,ward:s.ward-blocked,add,summoned:s.summoned||!!summon,targetAdd:!enemy&&!!add}
}
export function resolveWave(s:Battle,w:Pick<Wave,'before'|'removed'>,chain=1){
 if(!s.hp)return s
 const count=[0,0,0,0,0,0]
 for(const k of w.removed)count[w.before[k].kind]++
 const [sword,shield,heart,coin,star,pick]=count
 const open=s.chest&&w.removed.includes(24)
 const multiplier=1+Math.floor(s.round/3)
 const r=s.perks
 const [attack,guard,heal,wealth,power,metal]=bonuses(r,count,chain)
 const base=sword*companions[s.hero].sword
 const rhythm=chain===1&&s.streak>0&&s.streak%3===0?value(r,'rhythm'):0
 const gain=star+power+(star&&s.rule==='eclipse'?2:0)+(star&&s.round>=6&&s.hero==='cel'?1:0)
  +(heart&&s.round>=6?value(r,'pulse'):0)
 const charge=chargeAfter(s,gain)
 const surge=(s.charge+gain-charge)*value(r,'surge')
 const health=s.hp+rhythm+heart*(s.rule==='bloom'?2:1)+heal+Math.ceil(base*value(r,'leech')/100)
 const extra=Math.ceil(Math.max(0,health-100)*value(r,'overflow')/100)
 const armor=Math.min(30+value(r,'fort'),s.armor+pick*value(r,'steel')+shield*(s.rule==='eclipse'?1:2)+guard+extra)
 const boost=(amount:number)=>Math.round(amount*factor(s.streak))
 const strike=surge+boost(base)+attack+(s.hp<=40?sword*value(r,'blood'):0)+(sword?Math.ceil(armor*value(r,'bash')/100):0)
 const ward=s.rule==='shell'?Math.max(0,s.ward-4*pick):s.ward
 return hit({...s,ward,...(s.venom&&heart?{venom:false}:{}),armor,spores:heart?0:s.spores,hp:Math.min(100,health),
  gold:s.gold+boost(coin*multiplier)+wealth+pick*value(r,'mine')+(open?20+s.stolen:0),
  ore:s.ore+boost(pick*multiplier*(s.rule==='vein'?2:1))+metal+coin*value(r,'forge'),
  chest:s.chest&&!open,stolen:open?0:s.stolen,
  charge},strike)
}
// Resolve one activation as a fixed sequence, without retargeting overkill.
export function ultimate(s:Battle):Battle[]{
 if(s.hero==='solo'||!s.hp||!alive(s)||s.charge<cost||s.round<6)return []
 const paid={...s,charge:chargeAfter(s,-cost+value(s.perks,'refund')),hp:Math.min(100,s.hp+value(s.perks,'renew'))}
 if(s.hero==='cel')return [hit({...paid,freeze:s.freeze+4000},24)]
 const steps:Battle[]=[]
 let next=paid
 for(let i=0;i<3&&alive(next)&&next.targetAdd===s.targetAdd;i++){
  next=hit(next,12)
  steps.push(next)
 }
 return steps
}
export function cast(s:Battle){return ultimate(s).at(-1)??s}
