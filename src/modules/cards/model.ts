import type {Hero} from '../../core/cast'
import {defaultArena,type ArenaId} from './arena'
export type Side=0|1
export type Slot=0|1|2|3|4|5|6|7
export type CardId=string
export type Rarity='rare'|'epic'|'legendary'|'common'
export type Target={kind:'unit';side:Side;slot:Slot}|{kind:'hero';side:Side}|{kind:'row';side:Side;row:0|1}
export type Aim='enemyUnit'|'enemyCharacter'|'enemyRow'
export type Trigger='deploy'|'turnEnd'|'damageDealt'|'kill'|'attackUnit'|'spellPlayed'
export type Effect=
 |{kind:'freeze'}
 |{kind:'damage';amount:number;frozenAmount?:number;neighbors?:boolean}
 |{kind:'freezeOrDamage';amount:number}
 |{kind:'rowFreeze';amount:number}
 |{kind:'summonIfFrozen';card:CardId}
 |{kind:'buffAttack';amount:number;temporary?:boolean}
 |{kind:'increaseMana';amount:number}
 |{kind:'bounce'}
 |{kind:'revive'}
 |{kind:'fireSweep';amount:number}
export interface Ability {on:Trigger;effect:Effect}
interface CardBase {id:CardId;name:string;art:string;rarity:Rarity;mana:number;text:string;school?:'ice'|'fire';hero?:Hero;unlockAt?:number}
export interface UnitCard extends CardBase {type:'unit';attack:number;health:number;armor?:number;taunt?:boolean;rush?:boolean;aim?:Aim;abilities:readonly Ability[];token?:boolean}
export interface SpellCard extends CardBase {type:'spell';aim:Aim;effect:Effect}
export type Card=UnitCard|SpellCard
export type Catalog=Readonly<Record<CardId,Card>>
export interface Unit {uid:number;card:CardId;attack:number;health:number;maxHealth:number;armor:number;canAttack:boolean;heroRestricted:boolean;frozenUntil:number;tempAttack:number}
export interface HandCard {uid:number;card:CardId}
export type HeroPowerId='mage'|'priest'
export interface Weapon {id:string;name:string;attack:number;durability:number;art?:string}
export interface Fighter {health:number;maxHealth:number;power:HeroPowerId;powerUsed:boolean;weapon:Weapon|null;heroAttacked:boolean;armor:number;mana:number;maxMana:number;turns:number;deck:CardId[];hand:HandCard[];board:(Unit|null)[];grave:CardId[];fatigue:number}
export interface Battle {sides:[Fighter,Fighter];active:Side;turn:number;nextId:number;seed:number;winner:Side|'draw'|null;events:BattleEvent[];revision:number}
export type BattleEvent={type:'play'|'attack'|'damage'|'freeze'|'summon'|'death'|'draw'|'turn'|'bounce'|'buff'|'end'|'heroPower'|'heal'|'heroAttack'|'weaponBreak';side:Side;power?:HeroPowerId;card?:CardId;amount?:number;absorbed?:number;target?:Target}
export type Command=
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
