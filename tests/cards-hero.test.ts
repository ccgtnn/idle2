import {describe,it,expect} from 'vitest'
import {catalog,dispatch,startBattle,heroAttackTargets,heroPowerTargets,trainingOpponentSteps,type Battle,type Command,type Target,type Unit,type Weapon} from '../src/modules/cards/index'
import {planFx} from '../src/modules/cards/fx/plan'
const hero=(side:0|1):Target=>({kind:'hero',side})
const at=(side:0|1,slot:0|1):Target=>({kind:'unit',side,slot})
const sword:Weapon={id:'test-sword',name:'Клинок',attack:3,durability:2}
function battle(weapon:Weapon|null=null){
 const b=startBattle(catalog,[Array(12).fill('ice-bead'),Array(12).fill('cultist')],{weapons:[weapon,null]})
 b.sides[0].mana=2;return b
}
function unit(card:string,uid:number):Unit{
 const c=catalog[card];if(c.type!=='unit')throw Error(card)
 return {uid,card,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0}
}
function act(b:Battle,a:Command){
 const r=dispatch(catalog,b,a);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);return r.state
}
describe('hero powers and weapon attacks',()=>{
 it('mage uses two mana once per turn, ignores provocation and can select the enemy hero',()=>{
  let b=battle()
  b.sides[1].board[0]=unit('cultist-guard',50)
  const action:Command={kind:'heroPower',side:0,target:hero(1)}
  expect(heroPowerTargets(b,0)).toContainEqual(hero(1))
  const snapshot=JSON.stringify(b),n=act(b,action)
  expect(JSON.stringify(b)).toBe(snapshot);expect(n.sides[1].health).toBe(23);expect(n.sides[0].mana).toBe(0)
  expect(n.sides[0].powerUsed).toBe(true)
  const p=planFx(catalog,{before:b,after:n,command:action})
  expect(p.route).toMatchObject({kind:'ember',from:'power-0',to:'hero-1'})
  expect(p.cues.find(c=>c.kind==='impact')?.start).toBe(p.commit)
  n.sides[0].mana=10;expect(dispatch(catalog,n,action).ok).toBe(false)
  expect(dispatch(catalog,b,{kind:'heroPower',side:0,target:hero(0)}).ok).toBe(false)
  b=act(act(n,{kind:'end',side:0}),{kind:'end',side:1})
  expect(b.sides[0].powerUsed).toBe(false)
 })
 it('mage damage is absorbed by armor and can kill a creature',()=>{
  let b=battle();b.sides[1].board[0]=unit('cultist',51);b.sides[1].board[0]!.health=1
  b.sides[1].board[0]!.armor=1
  const a:Command={kind:'heroPower',side:0,target:at(1,0)}
  const n=act(b,a)
  expect(n.sides[1].board[0]?.armor).toBe(0);expect(n.sides[1].board[0]?.health).toBe(1)
  b.sides[1].board[0]!.armor=0
  expect(act(b,a).sides[1].board[0]).toBeNull()
 })
 it('priest heals living allies only, caps health, and does not restore armor',()=>{
  let b=act(battle(),{kind:'end',side:0});b.sides[1].mana=2;b.sides[1].health=23;b.sides[1].armor=1
  const a:Command={kind:'heroPower',side:1,target:hero(1)}
  const n=act(b,a)
  expect(n.sides[1].health).toBe(24);expect(n.sides[1].armor).toBe(1)
  expect(n.events.find(e=>e.type==='heal')?.amount).toBe(1)
  expect(planFx(catalog,{before:b,after:n,command:a}).route).toMatchObject({kind:'heal',from:'power-1',to:'hero-1'})
  expect(dispatch(catalog,b,{kind:'heroPower',side:1,target:hero(0)}).ok).toBe(false)
  b.sides[1].board[1]=unit('cultist-guard',70);b.sides[1].board[1]!.health=1
  expect(act(b,{kind:'heroPower',side:1,target:at(1,1)}).sides[1].board[1]?.health).toBe(3)
 })
 it('empty weapon slot is closed; equipped hero attacks once, respects provocation, takes retaliation and spends durability',()=>{
  expect(heroAttackTargets(catalog,battle(),0)).toEqual([])
  expect(dispatch(catalog,battle(),{kind:'heroAttack',side:0,target:hero(1)}).ok).toBe(false)
  let b=battle(sword);b.sides[1].board[0]=unit('cultist-guard',50)
  expect(heroAttackTargets(catalog,b,0)).toEqual([at(1,0)])
  const a:Command={kind:'heroAttack',side:0,target:at(1,0)}
  let n=act(b,a)
  expect(n.sides[0].health).toBe(22);expect(n.sides[0].weapon?.durability).toBe(1);expect(sword.durability).toBe(2)
  expect(n.sides[1].board[0]?.health).toBe(2);expect(n.sides[0].heroAttacked).toBe(true)
  expect(dispatch(catalog,n,a).ok).toBe(false)
  expect(dispatch(catalog,n,{kind:'heroPower',side:0,target:hero(1)}).ok).toBe(true)
  n=act(act(n,{kind:'end',side:0}),{kind:'end',side:1})
  n=act(n,a);expect(n.sides[0].weapon).toBeNull();expect(n.events.some(e=>e.type==='weaponBreak')).toBe(true)
 })
 it('scripted priest uses a legal heal when mana is available',()=>{
  const b=act(battle(),{kind:'end',side:0});b.sides[1].mana=2;b.sides[1].health=22
  const steps=trainingOpponentSteps(b),step=steps.find(s=>s.command.kind==='heroPower')
  expect(step?.after.sides[1].health).toBe(24)
  expect(steps).toEqual(trainingOpponentSteps(b))
 })
})
