import {other,slots,type Battle,type BattleEvent,type CardId,type Catalog,type Command,type Fighter,type HeroPowerId,type Weapon,type School,type Result,type Side,type Slot,type Target,type Trigger,type Unit} from './model'
import {aims,attackTargets,heroAttackTargets,heroPowerTargets,sameTarget,unitAt} from './targets'
import {heroPowers,validWeapon} from './hero'
import {applyEffect,type EffectContext} from './effects'
import {armSecret,secretError,secretMatches,type SecretSignal} from './secrets'
import {advanceSeed,shuffleDeck} from './random'
import {openingProblem,openingSize,replaceOpening} from './opening'
const limit=10
const validSide=(side:Side)=>side===0||side===1
function fresh(deck:readonly CardId[],health:number,power:HeroPowerId,weapon:Weapon|null):Fighter{
 return {health,maxHealth:health,power,powerUsed:false,weapon:weapon?{...weapon}:null,heroAttacked:false,armor:0,mana:0,maxMana:0,turns:0,deck:[...deck],hand:[],board:Array(8).fill(null),grave:[],fatigue:0,secrets:[],cultistsFallen:0,spellsThisTurn:0,uniqueDeck:new Set(deck).size===deck.length}
}
function log(b:Battle,event:BattleEvent){b.events.push(event)}
function damage(b:Battle,t:Target,amount:number,bypassWard=false){
 const v=t.kind==='hero'?b.sides[t.side]:unitAt(b,t)
 if(!v||amount<=0)return false
 if(!bypassWard&&'ward' in v&&v.ward){delete v.ward;log(b,{type:'wardBreak',side:t.side,target:t,amount});return false}
 const absorbed=Math.min(v.armor,amount);v.armor-=absorbed;v.health-=amount-absorbed
 log(b,{type:'damage',side:t.side,amount,absorbed,target:t})
 return true
}
function heal(c:Catalog,b:Battle,t:Target,amount:number,react=true){
 const v=t.kind==='hero'?b.sides[t.side]:unitAt(b,t)
 if(!v||v.health<=0||amount<=0)return
 const restored=Math.min(amount,Math.max(0,v.maxHealth-v.health))
 v.health+=restored
 log(b,{type:'heal',side:t.side,amount:restored,target:t})
 // Only actual restoration triggers listeners; healing caused directly by a
 // healing listener is non-reentrant. Snapshot live units before reactions.
 if(react&&restored>0)for(const u of [...b.sides[t.side].board])if(u&&u.health>0&&b.sides[t.side].board.some(v=>v?.uid===u.uid))
  trigger(c,b,t.side,u,'allyHealed',t)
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
   if(u&&u.health<=0){b.sides[side].board[slot]=null;b.sides[side].grave.push(u.card);const card=c[u.card];if(card?.type==='unit'&&card.tribe==='cultist')b.sides[side].cultistsFallen++;dead.push({side,slot,unit:u});log(b,{type:'death',side,card:u.card,target:{kind:'unit',side,slot}})}
  }
  if(!dead.length)break
  // Only living witnesses already on the board can observe this death batch.
  // Replacement summons cannot witness an earlier death.
  const witnessed=(unit:Unit):Trigger[]=>{
   const card=c[unit.card],triggers:Trigger[]=[]
   if(unit.sacrificed)triggers.push('allySacrificed')
   if(card?.type==='unit'&&card.tribe==='mech')triggers.push('allyMechDied')
   return triggers
  }
  const witnesses=dead.some(d=>witnessed(d.unit).length)?b.sides.map(f=>f.board.filter((u):u is Unit=>!!u&&u.health>0)):null
  for(const {side,unit} of dead)trigger(c,b,side,unit,'death')
  if(witnesses)for(const {side,unit} of dead)for(const on of witnessed(unit)){
   for(const w of witnesses[side])if(w.health>0&&b.sides[side].board.some(u=>u?.uid===w.uid))trigger(c,b,side,w,on)
  }
 }
 if(b.sides[0].health<=0||b.sides[1].health<=0)b.winner=b.sides[0].health<=0?(b.sides[1].health<=0?'draw':1):0
}
function summon(c:Catalog,b:Battle,side:Side,id:CardId,slot:Slot):Unit{
 const card=c[id]
 if(card?.type!=='unit'||b.sides[side].board[slot])throw Error('Invalid summon')
 const u:Unit={uid:b.nextId++,card:id,attack:card.attack,health:card.health,maxHealth:card.health,armor:card.armor??0,canAttack:!!card.rush,heroRestricted:!!card.rush,frozenUntil:0,tempAttack:0,...(card.ward?{ward:true as const}:{})}
 b.sides[side].board[slot]=u;log(b,{type:'summon',side,card:id,target:{kind:'unit',side,slot}});return u
}
function context(c:Catalog,b:Battle,side:Side,source?:Unit,target?:Target,playedSchool?:School,healReacts=true):EffectContext{
 return {catalog:c,state:b,side,source,target,playedSchool,damage:(t,n,bypassWard)=>damage(b,t,n,bypassWard),heal:(t,n)=>heal(c,b,t,n,healReacts),draw:()=>draw(b,side),freeze:t=>freeze(b,t),summon:(s,id,slot)=>summon(c,b,s,id,slot),choose:n=>advanceSeed(b,n)}
}
function trigger(c:Catalog,b:Battle,side:Side,u:Unit,on:Trigger,target?:Target,school?:School){
 const card=c[u.card]
 if(card?.type!=='unit')return
 for(const ability of card.abilities)if(ability.on===on&&(!ability.school||ability.school===school))applyEffect(context(c,b,side,u,target,school,on!=='allyHealed'),ability.effect)
}
// A reaction consumes its own card before resolving. Snapshot the armed list
// so a newly armed secret can never fire on the event that armed it.
function reactSecrets(c:Catalog,b:Battle,owner:Side,signal:SecretSignal){
 const f=b.sides[owner]
 for(const id of [...f.secrets]){
  const card=c[id],i=f.secrets.indexOf(id)
  if(i<0||card?.type!=='secret'||!secretMatches(c,b,owner,id,signal))continue
  f.secrets.splice(i,1)
  log(b,{type:'secretReveal',side:owner,card:id,target:{kind:'hero',side:owner}})
  applyEffect(context(c,b,owner,undefined,'target' in signal?signal.target:undefined),card.effect)
  sweep(c,b)
  if(b.winner!==null)break
  for(const u of [...f.board])if(u&&u.health>0){
   trigger(c,b,owner,u,'secretRevealed');sweep(c,b)
   if(b.winner!==null)break
  }
 }
}
function draw(b:Battle,side:Side){
 const f=b.sides[side],card=f.deck.shift()
 if(!card){damage(b,{kind:'hero',side},++f.fatigue);return}
 if(f.hand.length<limit){f.hand.push({uid:b.nextId++,card});log(b,{type:'draw',side,card})}
}
function begin(c:Catalog,b:Battle,side:Side){
 b.active=side;b.turn++;const f=b.sides[side];f.turns++;f.maxMana=Math.min(10,f.maxMana+1);f.mana=f.maxMana;f.powerUsed=false;f.heroAttacked=false;f.spellsThisTurn=0
 for(const u of f.board)if(u){u.canAttack=true;u.heroRestricted=false;u.followupUsed=false}
 log(b,{type:'turn',side});draw(b,side);sweep(c,b)
}
export function startBattle(c:Catalog,decks:readonly [readonly CardId[],readonly CardId[]],options:{seed?:number;health?:number|readonly [number,number];armor?:readonly [number,number];shuffle?:boolean|readonly [boolean,boolean];powers?:readonly [HeroPowerId,HeroPowerId];weapons?:readonly [Weapon|null,Weapon|null];opening?:boolean}={}):Battle{
 for(const deck of decks)for(const id of deck)if(!c[id])throw Error('Unknown card '+id)
 const hp=typeof options.health==='number'?[options.health,options.health]:options.health??[24,24]
 if(hp.length!==2||hp.some(h=>!Number.isSafeInteger(h)||h<1))throw Error('Invalid health')
 const armor=options.armor??[0,0]
 if(armor.length!==2||armor.some(a=>!Number.isSafeInteger(a)||a<0))throw Error('Invalid armor')
 const powers=options.powers??['mage','priest'],weapons=options.weapons??[null,null]
 for(const side of [0,1] as const){
  if(!heroPowers[powers[side]])throw Error('Invalid hero power')
  if(weapons[side]&&!validWeapon(weapons[side]!))throw Error('Invalid weapon')
 }
 const b:Battle={sides:[fresh(decks[0],hp[0],powers[0],weapons[0]),fresh(decks[1],hp[1],powers[1],weapons[1])],active:0,turn:0,nextId:1,seed:(options.seed??1)>>>0,winner:null,events:[],revision:0}
 b.sides[0].armor=armor[0];b.sides[1].armor=armor[1]
 for(const side of [0,1] as const)if(options.shuffle===true||Array.isArray(options.shuffle)&&options.shuffle[side])shuffleDeck(b,b.sides[side].deck)
 for(const s of [0,1] as const)for(let i=0;i<openingSize&&b.sides[s].deck.length;i++)draw(b,s)
 if(options.opening)b.opening=true;else begin(c,b,0)
 return b
}
export function validate(c:Catalog,b:Battle,a:Command):string|null{
 if(b.winner!==null)return 'Бой завершён'
 if(!validSide(a.side)||a.side!==b.active)return 'Сейчас не ваш ход'
 if(a.kind==='mulligan')return openingProblem(b,a.uids)
 if(b.opening)return 'Сначала выберите стартовую руку'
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
 const secret=secretError(c,f,card.id);if(secret)return secret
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
 if(a.kind==='mulligan'){replaceOpening(n,a.uids);log(n,{type:'mulligan',side:0,amount:a.uids.length});begin(c,n,0);return {ok:true,state:n}}
 if(a.kind==='concede'){n.winner=other(a.side);log(n,{type:'end',side:a.side});return {ok:true,state:n}}
 if(a.kind==='play'){
  const i=f.hand.findIndex(h=>h.uid===a.hand),played=f.hand[i],card=c[played.card],empowered=card.type==='unit'&&!!(played.attackBonus||played.healthBonus),listeners=played.copied||empowered||card.type==='unit'?new Set(f.board.flatMap(u=>u?[u.uid]:[])):null;f.hand.splice(i,1);f.mana-=card.mana;log(n,{type:'play',side:a.side,card:card.id})
  if(card.type==='unit'){
   const u=summon(c,n,a.side,card.id,a.slot!);u.attack+=played.attackBonus??0;u.health+=played.healthBonus??0;u.maxHealth+=played.healthBonus??0;trigger(c,n,a.side,u,'deploy',a.target)
   sweep(c,n)
   reactSecrets(c,n,other(a.side),{kind:'enemyUnitPlayed',target:{kind:'unit',side:a.side,slot:a.slot!},uid:u.uid})
  }else if(card.type==='secret')armSecret(c,n,a.side,card.id)
  else if(card.type==='weapon'){
   applyEffect(context(c,n,a.side),{kind:'equipWeapon',card:card.id})
  }else{
   f.spellsThisTurn++
   applyEffect(context(c,n,a.side,undefined,a.target),card.effect);sweep(c,n)
   if(n.winner===null)for(const u of [...f.board])if(u&&u.health>0)trigger(c,n,a.side,u,'spellPlayed',undefined,card.school)
   sweep(c,n)
   reactSecrets(c,n,other(a.side),{kind:'enemySpellPlayed'})
  }
  if(listeners){
   sweep(c,n)
   if(n.winner===null)for(const u of [...f.board])if(u&&u.health>0&&listeners.has(u.uid)){
    if(card.type==='unit')trigger(c,n,a.side,u,'unitPlayed');if(played.copied)trigger(c,n,a.side,u,'copiedPlayed');if(empowered)trigger(c,n,a.side,u,'empoweredPlayed');sweep(c,n);if(n.winner!==null)break
   }
  }
 }else if(a.kind==='attack'){
  const source=f.board[a.slot]!,t=a.target,defender=unitAt(n,t)
  source.canAttack=false
  const back={kind:'unit',side:a.side,slot:a.slot} as const
  if(t.kind==='hero'){
   log(n,{type:'attack',side:a.side,card:source.card,target:t})
   reactSecrets(c,n,t.side,{kind:'heroAttackedByUnit',target:back,uid:source.uid})
  }else{
   if(defender)trigger(c,n,a.side,source,'attackUnit',t)
   log(n,{type:'attack',side:a.side,card:source.card,target:t})
  }
  // A lethal ambush consumes the attack without hitting the hero, even if a
  // death trigger immediately fills the attacker's former slot.
  if(n.winner===null&&f.board[a.slot]?.uid===source.uid&&source.health>0){
   const dealt=source.attack+source.tempAttack,retaliation=defender?defender.attack+defender.tempAttack:0
   const dealtHit=damage(n,t,dealt),returnedHit=defender?damage(n,back,retaliation):false
   if(dealtHit)trigger(c,n,a.side,source,'damageDealt',t)
   if(defender&&returnedHit)trigger(c,n,t.side,defender,'damageDealt',back)
   if(defender&&defender.health>0)trigger(c,n,t.side,defender,'defended',back)
   if(defender&&defender.health<=0)trigger(c,n,a.side,source,'kill',t)
   if(defender&&source.health<=0)trigger(c,n,t.side,defender,'kill',back)
  }
 }else if(a.kind==='heroPower'){
  const power=heroPowers[f.power]
  f.mana-=power.cost;f.powerUsed=true
  log(n,{type:'heroPower',side:a.side,power:power.id,target:a.target})
  applyEffect(context(c,n,a.side,undefined,a.target),power.effect)
 }else if(a.kind==='heroAttack'){
  const weapon=f.weapon!,defender=unitAt(n,a.target),listeners=new Set(f.board.flatMap(u=>u?[u.uid]:[]))
  f.heroAttacked=true
  log(n,{type:'heroAttack',side:a.side,target:a.target})
  const retaliation=defender?defender.attack+defender.tempAttack:0
  damage(n,a.target,weapon.attack)
  if(defender){
   const back:Target={kind:'hero',side:a.side}
   if(damage(n,back,retaliation))trigger(c,n,a.target.side,defender,'damageDealt',back)
   if(defender.health>0)trigger(c,n,a.target.side,defender,'defended',back)
   if(f.health<=0)trigger(c,n,a.target.side,defender,'kill',back)
  }
  if(--weapon.durability===0){f.weapon=null;log(n,{type:'weaponBreak',side:a.side,target:{kind:'hero',side:a.side}})}
  sweep(c,n)
  if(n.winner===null)for(const u of [...f.board])if(u&&u.health>0&&listeners.has(u.uid)){
   trigger(c,n,a.side,u,'heroAttacked',a.target);sweep(c,n);if(n.winner!==null)break
  }
 }else if(a.kind==='end'){
  for(const u of [...f.board])if(u&&u.health>0){trigger(c,n,a.side,u,'turnEnd');sweep(c,n);if(n.winner!==null)break}
  // Poison ticks once at the end of its owner's turn, after end-of-turn
  // abilities. Simultaneous poison casualties are swept together.
  if(n.winner===null){
   for(const slot of slots){
    const u=f.board[slot];if(!u||u.health<=0||!u.poison)continue
    const amount=u.poison,target={kind:'unit',side:a.side,slot} as const
    if(amount===1)delete u.poison;else u.poison=amount-1
    log(n,{type:'poisonTick',side:a.side,target,card:u.card,amount});damage(n,target,amount)
   }
   sweep(c,n)
  }
  for(const u of f.board)if(u){u.tempAttack=0;if(u.frozenUntil&&f.turns>=u.frozenUntil)u.frozenUntil=0}
  if(n.winner===null)begin(c,n,other(a.side))
 }
 sweep(c,n);return {ok:true,state:n}
}
