// Declarative hidden one-shot cards; this module owns the capacity and arming
// rules. The engine resolves matching reactions at explicit command boundaries.
import type {Battle,CardId,Catalog,Fighter,Side,Target} from './model'
import {unitAt,vacant} from './targets'
export const secretLimit=3
export function canArmSecret(c:Catalog,f:Fighter,id:CardId){
 return c[id]?.type==='secret'&&f.secrets.length<secretLimit&&!f.secrets.includes(id)
}
export function secretError(c:Catalog,f:Fighter,id:CardId):string|null{
 if(c[id]?.type!=='secret')return null
 if(f.secrets.includes(id))return 'Этот секрет уже установлен'
 if(f.secrets.length>=secretLimit)return 'Не более 3 секретов'
 return null
}
export function armSecret(c:Catalog,b:Battle,side:Side,id:CardId){
 const f=b.sides[side]
 if(!canArmSecret(c,f,id))return false
 f.secrets.push(id)
 b.events.push({type:'secretArmed',side,card:id,target:{kind:'hero',side}})
 return true
}
export type SecretSignal=
 |{kind:'heroAttackedByUnit'|'enemyUnitPlayed';target:Extract<Target,{kind:'unit'}>;uid:number}
 |{kind:'enemySpellPlayed'}
export function secretMatches(c:Catalog,b:Battle,owner:Side,id:CardId,signal:SecretSignal){
 const card=c[id]
 if(card?.type!=='secret'||card.trigger!==signal.kind||b.winner!==null||b.active===owner)return false
 if(card.requiresSpace&&vacant(b,owner)===undefined)return false
 if('target' in signal){
  const u=unitAt(b,signal.target)
  if(!u||u.uid!==signal.uid||u.health<=0||signal.target.side===owner)return false
 }
 return true
}
