import type {Hero} from '../../core/cast'
import {defaultArena,type ArenaId} from './arena'
export type Side=0|1
export type Slot=0|1|2|3|4|5|6|7
export type CardId=string
export type Rarity='rare'|'epic'|'legendary'|'common'
export type Target={kind:'unit';side:Side;slot:Slot}|{kind:'hero';side:Side}|{kind:'row';side:Side;row:0|1}
export type Aim='enemyUnit'|'enemyCharacter'|'enemyRow'|'allyUnit'|'allyCharacter'
export type School='ice'|'fire'|'nature'|'water'|'arcane'|'shadow'|'steel'
export type Trigger='deploy'|'turnEnd'|'damageDealt'|'kill'|'attackUnit'|'spellPlayed'|'copiedPlayed'|'empoweredPlayed'|'allySacrificed'|'secretRevealed'|'death'|'heroAttacked'|'allyHealed'|'allyMechDied'|'defended'|'unitPlayed'
export type Tribe='cultist'|'totem'|'mech'
export type Effect=
 |{kind:'weaken';scope:'target'|'row'|'enemyUnits';amount:number}
 |{kind:'weakDamage';scope:'row'|'enemyUnits'|'randomWeak';maxAttack:number;amount:number}
 |{kind:'grantWard';scope:'source'|'target'|'allAllies'|'randomAlly';count?:number;woundedOnly?:boolean}
 |{kind:'restoreMana';amount:number}
 |{kind:'woundedDamage';scope:'target'|'row'|'enemyUnits'|'randomWounded';base:number;wounded:number}
 |{kind:'executeWounded';threshold:number;otherwise:number}
 |{kind:'counterDamage';amount:number}
 |{kind:'relocate';then?:Effect}
 |{kind:'equipWeapon';card:CardId}
 |{kind:'temperWeapon';attack?:number;durability?:number}
 |{kind:'weaponDamage';base:number;cap:number}
 |{kind:'swarmDamage';scope:'target'|'row';base:number;cap:number}
 |{kind:'resonanceDamage';scope:'target'|'row'|'enemyUnits';base:number;cap:number}
 |{kind:'freeze'}
 |{kind:'poison';scope:'target'|'enemyUnits';amount:number}
 |{kind:'totemDamage';scope:'target'|'randomEnemy';base:number;cap:number}
 |{kind:'buffHand';scope:'randomUnit'|'allUnits';attack?:number;health?:number}
 |{kind:'sacrifice';scope:'target'|'weakestOther';then?:Effect}
 |{kind:'ifUnique';then:Effect}
 |{kind:'cultistDamage';scope:'target'|'hero'|'enemyUnits';base:number;step:number;cap:number}
 |{kind:'armorDamage';scope:'target'|'randomEnemy';base:number;step:number;cap:number}
 |{kind:'healAllies';amount:number}
 |{kind:'armSecrets';cards:readonly CardId[];count:number}
 |{kind:'damage';amount:number;frozenAmount?:number;poisonedAmount?:number;neighbors?:boolean}
 |{kind:'freezeOrDamage';amount:number}
 |{kind:'rowFreeze';amount:number}
 |{kind:'summonIfFrozen';card:CardId;count?:number}
 |{kind:'summon';card:CardId;count:number}
 |{kind:'sequence';effects:readonly Effect[]}
 |{kind:'damageGroup';scope:'row'|'enemyUnits'|'enemies'|'enemyHero';amount:number;freeze?:boolean;frozenOnly?:boolean;poisonedOnly?:boolean;frozenAmount?:number}
 |{kind:'randomDamage';amount:number}
 |{kind:'stripArmor';scope:'target'|'row'|'enemyUnits'}
 |{kind:'buffStats';scope:'source'|'target'|'allAllies'|'otherAllies'|'totems'|'hero'|'tribe'|'targetRow'|'otherSourceRow';tribe?:Tribe;attack?:number;health?:number;armor?:number;minMana?:number}
 |{kind:'heal';amount:number;hero?:boolean;source?:boolean}
 |{kind:'draw';count:number}
 |{kind:'copyCard';from:'target'|'enemyHand'|'enemyDeck';count?:number}
 |{kind:'hunt';amount:number}
 |{kind:'buffAttack';amount:number;temporary?:boolean}
 |{kind:'increaseMana';amount:number}
 |{kind:'bounce'}
 |{kind:'revive';count?:number;maxMana?:number}
 |{kind:'fireSweep';amount:number}
export interface Ability {on:Trigger;effect:Effect;school?:School}
interface CardBase {id:CardId;name:string;art:string;rarity:Rarity;mana:number;text:string;school?:School;hero?:Hero;unlockAt?:number}
export interface UnitCard extends CardBase {type:'unit';attack:number;health:number;armor?:number;ward?:true;taunt?:boolean;rush?:boolean;aim?:Aim;abilities:readonly Ability[];token?:boolean;tribe?:Tribe}
export interface SpellCard extends CardBase {type:'spell';aim?:Aim;effect:Effect}
export interface WeaponCard extends CardBase {type:'weapon';aim?:never;attack:number;durability:number}
export type SecretTrigger='heroAttackedByUnit'|'enemyUnitPlayed'|'enemySpellPlayed'
export interface SecretCard extends CardBase {type:'secret';aim?:never;trigger:SecretTrigger;requiresSpace?:boolean;effect:Effect}
export type Card=UnitCard|SpellCard|WeaponCard|SecretCard
export type Catalog=Readonly<Record<CardId,Card>>
export interface Unit {uid:number;card:CardId;attack:number;health:number;maxHealth:number;armor:number;canAttack:boolean;heroRestricted:boolean;frozenUntil:number;tempAttack:number;followupUsed?:boolean;poison?:number;ward?:true;sacrificed?:true}
export interface HandCard {uid:number;card:CardId;copied?:true;attackBonus?:number;healthBonus?:number}
export type HeroPowerId='mage'|'priest'|'order-snare'|'order-bulwark'|'order-echo'|'order-brand'|'order-judgment'|'order-toxin'|'order-effigy'|'order-augment'|'order-tribute'|'order-bastion'|'order-procession'|'order-collapse'
export interface Weapon {id:string;name:string;attack:number;durability:number;art?:string}
export interface Fighter {health:number;maxHealth:number;power:HeroPowerId;powerUsed:boolean;weapon:Weapon|null;heroAttacked:boolean;armor:number;mana:number;maxMana:number;turns:number;deck:CardId[];hand:HandCard[];board:(Unit|null)[];grave:CardId[];fatigue:number;secrets:CardId[];cultistsFallen:number;uniqueDeck:boolean;spellsThisTurn:number}
export interface Battle {sides:[Fighter,Fighter];active:Side;turn:number;nextId:number;seed:number;winner:Side|'draw'|null;events:BattleEvent[];revision:number;opening?:true}
export type BattleEvent={type:'weaponBuff'|'poison'|'poisonTick'|'handBuff'|'sacrifice'|'mulligan'|'play'|'attack'|'damage'|'freeze'|'summon'|'death'|'draw'|'turn'|'bounce'|'buff'|'end'|'heroPower'|'heal'|'heroAttack'|'weaponBreak'|'equip'|'copy'|'armor'|'armorLoss'|'mana'|'extraAttack'|'secretArmed'|'secretReveal'|'move'|'weaken'|'ward'|'wardBreak'|'restoreMana';side:Side;power?:HeroPowerId;card?:CardId;amount?:number;absorbed?:number;healthGain?:number;armorGain?:number;durabilityGain?:number;count?:number;target?:Target;from?:Target}
export type Command=
 |{kind:'mulligan';side:0;uids:readonly number[]}
 |{kind:'play';side:Side;hand:number;slot?:Slot;target?:Target}
 |{kind:'attack';side:Side;slot:Slot;target:Target}
 |{kind:'heroPower';side:Side;target:Target}
 |{kind:'heroAttack';side:Side;target:Target}
 |{kind:'end';side:Side}
 |{kind:'concede';side:Side}
export type Result={ok:true;state:Battle}|{ok:false;state:Battle;reason:string}
export interface HeroStars {id:Hero;stars:number}
export interface Settings {animations:boolean;hints:boolean;confirmEnd:boolean;arena:ArenaId}
export const defaultSettings:Settings={animations:true,hints:true,confirmEnd:false,arena:defaultArena}
export const slots:readonly Slot[]=[0,1,2,3,4,5,6,7]
export const other=(side:Side):Side=>side===0?1:0

/** One accepted command. Presentation may replay snapshots without changing rules. */
export interface BattleStep {before:Battle;after:Battle;command:Command}
