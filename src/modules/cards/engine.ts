import {other,slots,type Battle,type BattleEvent,type CardId,type Catalog,type Command,type Fighter,type HeroPowerId,type Weapon,type School,type Result,type Side,type Slot,type Target,type Trigger,type Unit} from './model'
import {aims,attackTargets,heroAttackTargets,heroPowerTargets,sameTarget,unitAt} from './targets'
import {heroPowers,validWeapon} from './hero'
import {applyEffect,type EffectContext} from './effects'
const limit=10
const validSide=(side:Side)=>side===0||side===1
const advanceSeed=(state:Battle,count:number)=>{
 state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0
 return Math.floor(state.seed/4294967296*count)
}
function fresh(deck:readonly CardId[],health:number,power:HeroPowerId,weapon:Weapon|null):Fighter{
 return {health,maxHealth:health,power,powerUsed:false,weapon:weapon?{...weapon}:null,heroAttacked:false,armor:0,mana:0,maxMana:0,turns:0,deck:[...deck],hand:[],board:Array(8).fill(null),grave:[],fatigue:0}
}
function log(b:Battle,event:BattleEvent){b.events.push(event)}
function damage(b:Battle,t:Target,amount:number){
 const v=t.kind==='hero'?b.sides[t.side]:unitAt(b,t)
 if(!v||amount<=0)return
 const absorbed=Math.min(v.armor,amount);v.armor-=absorbed;v.health-=amount-absorbed
 log(b,{type:'damage',side:t.side,amount,absorbed,target:t})
}
function heal(b:Battle,t:Target,amount:number){
 const v=t.kind==='hero'?b.sides[t.side]:unitAt(b,t)
 if(!v||v.health<=0||amount<=0)return
 const restored=Math.min(amount,Math.max(0,v.maxHealth-v.health))
 v.health+=restored
 log(b,{type:'heal',side:t.side,amount:restored,target:t})
}
function freeze(b:Battle,t:Target){
 const u=unitAt(b,t)
 if(!u||u.health<=0||t.kind!=='unit')return
 u.frozenUntil=Math.max(u.frozenUntil,b.sides[t.side].turns+1)
 log(b,{type:'freeze',side:t.side,target:t,card:u.card})
}
function sweep(c:Catalog,b:Battle){
 // Resolve simultaneous casualties before any death trigger. New casualties are
 // processed in stable slot order, never reusing an already removed instance.
 while(true){
  const dead:{side:Side;slot:Slot;unit:Unit}[]=[]
  for(const side of [0,1] as const)for(const slot of slots){
   const u=b.sides[side].board[slot]
   if(u&&u.health<=0){b.sides[side].board[slot]=null;b.sides[side].grave.push(u.card);dead.push({side,slot,unit:u});log(b,{type:'death',side,card:u.card,target:{kind:'unit',side,slot}})}
  }
  if(!dead.length)break
  for(const {side,unit} of dead)trigger(c,b,side,unit,'death')
 }
 if(b.sides[0].health<=0||b.sides[1].health<=0)b.winner=b.sides[0].health<=0?(b.sides[1].health<=0?'draw':1):0
}
function summon(c:Catalog,b:Battle,side:Side,id:CardId,slot:Slot):Unit{
 const card=c[id]
 if(card?.type!=='unit'||b.sides[side].board[slot])throw Error('Invalid summon')
 const u:Unit={uid:b.nextId++,card:id,attack:card.attack,health:card.health,maxHealth:card.health,armor:card.armor??0,canAttack:!!card.rush,heroRestricted:!!card.rush,frozenUntil:0,tempAttack:0}
 b.sides[side].board[slot]=u;log(b,{type:'summon',side,card:id,target:{kind:'unit',side,slot}});return u
}
function context(c:Catalog,b:Battle,side:Side,source?:Unit,target?:Target,playedSchool?:School):EffectContext{
 return {catalog:c,state:b,side,source,target,playedSchool,damage:(t,n)=>damage(b,t,n),heal:(t,n)=>heal(b,t,n),draw:()=>draw(b,side),freeze:t=>freeze(b,t),summon:(s,id,slot)=>summon(c,b,s,id,slot),choose:n=>advanceSeed(b,n)}
}
function trigger(c:Catalog,b:Battle,side:Side,u:Unit,on:Trigger,target?:Target,school?:School){
 const card=c[u.card]
 if(card?.type!=='unit')return
 for(const ability of card.abilities)if(ability.on===on&&(!ability.school||ability.school===school))applyEffect(context(c,b,side,u,target,school),ability.effect)
}
function draw(b:Battle,side:Side){
 const f=b.sides[side],card=f.deck.shift()
 if(!card){damage(b,{kind:'hero',side},++f.fatigue);return}
 if(f.hand.length<limit){f.hand.push({uid:b.nextId++,card});log(b,{type:'draw',side,card})}
}
function begin(c:Catalog,b:Battle,side:Side){
 b.active=side;b.turn++;const f=b.sides[side];f.turns++;f.maxMana=Math.min(10,f.maxMana+1);f.mana=f.maxMana;f.powerUsed=false;f.heroAttacked=false
 for(const u of f.board)if(u){u.canAttack=true;u.heroRestricted=false;u.followupUsed=false}
 log(b,{type:'turn',side});draw(b,side);sweep(c,b)
}
export function startBattle(c:Catalog,decks:readonly [readonly CardId[],readonly CardId[]],options:{seed?:number;health?:number;shuffle?:boolean;powers?:readonly [HeroPowerId,HeroPowerId];weapons?:readonly [Weapon|null,Weapon|null]}={}):Battle{
 for(const deck of decks)for(const id of deck)if(!c[id])throw Error('Unknown card '+id)
 const hp=options.health??24
 if(!Number.isInteger(hp)||hp<1)throw Error('Invalid health')
 const powers=options.powers??['mage','priest'],weapons=options.weapons??[null,null]
 for(const side of [0,1] as const){
  if(!heroPowers[powers[side]])throw Error('Invalid hero power')
  if(weapons[side]&&!validWeapon(weapons[side]!))throw Error('Invalid weapon')
 }
 const b:Battle={sides:[fresh(decks[0],hp,powers[0],weapons[0]),fresh(decks[1],hp,powers[1],weapons[1])],active:0,turn:0,nextId:1,seed:(options.seed??1)>>>0,winner:null,events:[],revision:0}
 if(options.shuffle)for(const f of b.sides)for(let i=f.deck.length-1;i>0;i--){const j=advanceSeed(b,i+1);[f.deck[i],f.deck[j]]=[f.deck[j],f.deck[i]]}
 for(const s of [0,1] as const)for(let i=0;i<3&&b.sides[s].deck.length;i++)draw(b,s)
 begin(c,b,0);return b
}
export function validate(c:Catalog,b:Battle,a:Command):string|null{
 if(b.winner!==null)return 'Бой завершён'
 if(!validSide(a.side)||a.side!==b.active)return 'Сейчас не ваш ход'
 if(a.kind==='end'||a.kind==='concede')return null
 const f=b.sides[a.side]
 if(a.kind==='attack'){
  if(!slots.includes(a.slot)||!a.target||!attackTargets(c,b,a.side,a.slot).some(t=>sameTarget(t,a.target)))return 'Нельзя атаковать эту цель'
  return null
 }
 if(a.kind==='heroPower'){
  if(f.powerUsed)return 'Способность уже использована'
  if(f.mana<heroPowers[f.power].cost)return 'Недостаточно маны'
  return a.target&&heroPowerTargets(b,a.side).some(t=>sameTarget(t,a.target))?null:'Недопустимая цель'
 }
 if(a.kind==='heroAttack')return a.target&&heroAttackTargets(c,b,a.side).some(t=>sameTarget(t,a.target))?null:'Герой не может атаковать эту цель'
 if(a.kind!=='play')return 'Неизвестная команда'
 const hand=f.hand.find(h=>h.uid===a.hand),card=hand&&c[hand.card]
 if(!card)return 'Карты нет в руке'
 if(f.mana<card.mana)return 'Недостаточно маны'
 if(card.type!=='unit'&&a.slot!==undefined)return 'Этой карте не нужна ячейка'
 if(card.type==='unit'&&(a.slot===undefined||!slots.includes(a.slot)||f.board[a.slot]))return 'Выберите свободную ячейку'
 const choices=card.aim?aims(b,a.side,card.aim):[]
 if(card.aim&&(choices.length||card.type==='spell')&&(!a.target||!choices.some(t=>sameTarget(t,a.target!))))return 'Выберите допустимую цель'
 if(a.target&&(!card.aim||!choices.some(t=>sameTarget(t,a.target!))))return 'Недопустимая цель'
 return null
}
export function dispatch(c:Catalog,b:Battle,a:Command):Result{
 const reason=validate(c,b,a);if(reason)return {ok:false,state:b,reason}
 const n:Battle=structuredClone(b);n.events=[];n.revision++
 const f=n.sides[a.side]
 if(a.kind==='concede'){n.winner=other(a.side);log(n,{type:'end',side:a.side});return {ok:true,state:n}}
 if(a.kind==='play'){
  const i=f.hand.findIndex(h=>h.uid===a.hand),played=f.hand[i],card=c[played.card],listeners=played.copied?new Set(f.board.flatMap(u=>u?[u.uid]:[])):null;f.hand.splice(i,1);f.mana-=card.mana;log(n,{type:'play',side:a.side,card:card.id})
  if(card.type==='unit'){const u=summon(c,n,a.side,card.id,a.slot!);trigger(c,n,a.side,u,'deploy',a.target)}
  else if(card.type==='weapon'){
   f.weapon={id:card.id,name:card.name,attack:card.attack,durability:card.durability,art:card.art}
   log(n,{type:'equip',side:a.side,card:card.id,target:{kind:'hero',side:a.side}})
  }else{
   applyEffect(context(c,n,a.side,undefined,a.target),card.effect);sweep(c,n)
   if(n.winner===null)for(const u of [...f.board])if(u&&u.health>0)trigger(c,n,a.side,u,'spellPlayed',undefined,card.school)
  }
  if(listeners){
   sweep(c,n)
   if(n.winner===null)for(const u of [...f.board])if(u&&u.health>0&&listeners.has(u.uid)){
    trigger(c,n,a.side,u,'copiedPlayed');sweep(c,n);if(n.winner!==null)break
   }
  }
 }else if(a.kind==='attack'){
  const source=f.board[a.slot]!,t=a.target,defender=unitAt(n,t)
  source.canAttack=false
  if(defender)trigger(c,n,a.side,source,'attackUnit',t)
  log(n,{type:'attack',side:a.side,card:source.card,target:t})
  const back:Target={kind:'unit',side:a.side,slot:a.slot}
  const dealt=source.attack+source.tempAttack,retaliation=defender?defender.attack+defender.tempAttack:0
  damage(n,t,dealt)
  if(defender)damage(n,back,retaliation)
  if(dealt>0)trigger(c,n,a.side,source,'damageDealt',t)
  if(defender&&retaliation>0)trigger(c,n,t.side,defender,'damageDealt',back)
  if(defender&&defender.health<=0)trigger(c,n,a.side,source,'kill',t)
  if(defender&&source.health<=0)trigger(c,n,t.side,defender,'kill',back)
 }else if(a.kind==='heroPower'){
  const power=heroPowers[f.power]
  f.mana-=power.cost;f.powerUsed=true
  log(n,{type:'heroPower',side:a.side,power:power.id,target:a.target})
  if(power.kind==='damage')damage(n,a.target,power.amount)
  else heal(n,a.target,power.amount)
 }else if(a.kind==='heroAttack'){
  const weapon=f.weapon!,defender=unitAt(n,a.target)
  f.heroAttacked=true
  log(n,{type:'heroAttack',side:a.side,target:a.target})
  const retaliation=defender?defender.attack+defender.tempAttack:0
  damage(n,a.target,weapon.attack)
  if(defender){
   const back:Target={kind:'hero',side:a.side}
   damage(n,back,retaliation)
   if(retaliation>0)trigger(c,n,a.target.side,defender,'damageDealt',back)
   if(f.health<=0)trigger(c,n,a.target.side,defender,'kill',back)
  }
  if(--weapon.durability===0){f.weapon=null;log(n,{type:'weaponBreak',side:a.side,target:{kind:'hero',side:a.side}})}
 }else if(a.kind==='end'){
  for(const u of [...f.board])if(u&&u.health>0){trigger(c,n,a.side,u,'turnEnd');sweep(c,n);if(n.winner!==null)break}
  for(const u of f.board)if(u){u.tempAttack=0;if(u.frozenUntil&&f.turns>=u.frozenUntil)u.frozenUntil=0}
  if(n.winner===null)begin(c,n,other(a.side))
 }
 sweep(c,n);return {ok:true,state:n}
}
