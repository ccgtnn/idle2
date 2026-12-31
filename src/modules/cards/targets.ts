import {other,slots,type Aim,type Battle,type Catalog,type Side,type Slot,type Target} from './model'
import {heroPowers,validWeapon} from './hero'
export const unitAt=(battle:Battle,t:Target|undefined)=>t?.kind==='unit'?battle.sides[t.side]?.board[t.slot]??null:null
export const sameTarget=(a:Target,b:Target)=>a.kind===b.kind&&a.side===b.side&&(a.kind==='hero'||(a.kind==='unit'&&b.kind==='unit'&&a.slot===b.slot)||(a.kind==='row'&&b.kind==='row'&&a.row===b.row))
export const unitTargets=(b:Battle,side:Side):Target[]=>slots.filter(slot=>b.sides[side].board[slot]).map(slot=>({kind:'unit',side,slot}))
export function aims(b:Battle,side:Side,aim:Aim):Target[]{
 const enemy=other(side)
 if(aim==='enemyRow')return ([0,1] as const).map(row=>({kind:'row',side:enemy,row}))
 const ally=aim==='allyUnit'||aim==='allyCharacter',recipient=ally?side:enemy
 const targets=unitTargets(b,recipient)
 if(aim==='enemyCharacter'||aim==='allyCharacter')targets.push({kind:'hero',side:recipient})
 return targets
}
// Normal attacks share the same provocation rule for heroes and creatures.
function combatTargets(c:Catalog,b:Battle,side:Side,heroRestricted=false):Target[]{
 const all=unitTargets(b,other(side)),taunts=all.filter(t=>{const v=unitAt(b,t);const card=v&&c[v.card];return card?.type==='unit'&&card.taunt})
 if(taunts.length)return taunts
 if(!heroRestricted)all.push({kind:'hero',side:other(side)})
 return all
}
export function heroAttackTargets(c:Catalog,b:Battle,side:Side):Target[]{
 const f=b.sides[side]
 if(b.opening||b.winner!==null||b.active!==side||f.heroAttacked||!f.weapon||!validWeapon(f.weapon))return []
 return combatTargets(c,b,side)
}
export function heroPowerTargets(b:Battle,side:Side):Target[]{
 const f=b.sides[side],p=heroPowers[f.power]
 if(b.opening||b.winner!==null||b.active!==side||f.powerUsed||f.mana<p.cost)return []
 if(p.requiresSpace&&vacant(b,side)===undefined)return []
 if(p.aim==='self')return [{kind:'hero',side}]
 if(p.aim==='enemyHero')return [{kind:'hero',side:other(side)}]
 return aims(b,side,p.aim)
}
export function attackTargets(c:Catalog,b:Battle,side:Side,slot:Slot):Target[]{
 const f=b.sides[side],u=f.board[slot]
 if(b.opening||b.winner!==null||b.active!==side||!u||!u.canAttack||u.frozenUntil!==0||u.attack+u.tempAttack<=0)return []
 return combatTargets(c,b,side,u.heroRestricted)
}
export const vacant=(b:Battle,side:Side)=>slots.find(slot=>!b.sides[side].board[slot])
