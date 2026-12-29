import {describe,expect,it} from 'vitest'
import {catalog,dispatch,startBattle,type Battle,type Command,type Unit} from '../src/modules/cards/index'
import {planFx} from '../src/modules/cards/fx/plan'
import {rasterSize,pixelBudget} from '../src/modules/cards/fx/player'
import {strikePose} from '../src/modules/cards/fx/impact'
const unit=(card:string,uid:number):Unit=>{
 const c=catalog[card]
 if(c.type!=='unit')throw Error(card)
 return {card,uid,attack:c.attack,health:c.health,maxHealth:c.health,armor:c.armor??0,canAttack:true,heroRestricted:false,frozenUntil:0,tempAttack:0}
}
function setup(id:string){
 const b=startBattle(catalog,[[id],['cultist']]);b.sides[0].mana=10
 for(let i=0;i<4;i++)b.sides[1].board[i]=unit('cultist-guard',21+i)
 return b
}
function plan(b:Battle,a:Command){
 const snapshot=JSON.stringify(b),r=dispatch(catalog,b,a)
 if(!r.ok)throw Error(r.reason)
 const after=JSON.stringify(r.state),p=planFx(catalog,{before:b,after:r.state,command:a})
 expect(JSON.stringify(b)).toBe(snapshot);expect(JSON.stringify(r.state)).toBe(after)
 expect(p.commit).toBeLessThanOrEqual(p.unlock);expect(p.unlock).toBeLessThanOrEqual(p.end)
 expect(p).toEqual(planFx(catalog,{before:b,after:r.state,command:a}))
 return p
}
describe('visual timeline',()=>{
 it('keeps armor, reciprocal damage and deaths at contact',()=>{
  const b=setup('ice-bead');b.sides[0].board[7]=unit('tiger',55)
  const p=plan(b,{kind:'attack',side:0,slot:7,target:{kind:'unit',side:1,slot:0}})
  expect(p.route?.kind).toBe('strike')
  expect(p.cues.filter(c=>c.kind==='impact').map(c=>[c.at,c.start,c.amount,c.armor])).toEqual([
   ['unit-1-0',p.commit,3,1],['unit-0-7',p.commit,2,0]
  ])
  expect(p.unlock).toBeLessThan(p.end)
 })
 it('plans a whole row of ice with correct per-target impacts',()=>{
  const b=setup('white-night')
  const p=plan(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:{kind:'row',side:1,row:0}})
  expect(p.route?.kind).toBe('squall')
  expect(p.cues.filter(c=>c.kind==='impact')).toHaveLength(4)
  expect(p.cues.filter(c=>c.kind==='freeze')).toHaveLength(4)
  for(const c of p.cues)expect(c.start).toBe(p.commit)
 })
 it('uses a pearl for freeze and a lance for frozen-target shatter',()=>{
  const b=setup('ice-bead')
  let p=plan(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,target:{kind:'unit',side:1,slot:0}})
  expect(p.route?.kind).toBe('pearl');expect(p.cues.some(c=>c.kind==='freeze')).toBe(true)
  const x=setup('ice-crack');x.sides[1].board[0]!.frozenUntil=1
  p=plan(x,{kind:'play',side:0,hand:x.sides[0].hand[0].uid,target:{kind:'unit',side:1,slot:0}})
  expect(p.route?.kind).toBe('lance');expect(p.cues.some(c=>c.kind==='death'&&c.tint==='ice')).toBe(true)
 })
 it('legend enters before its spell, thaw only affects a surviving unit',()=>{
  const b=setup('ssr46')
  const p=plan(b,{kind:'play',side:0,hand:b.sides[0].hand[0].uid,slot:0,target:{kind:'unit',side:1,slot:0}})
  expect(p.route?.from).toBe('unit-0-0');expect(p.cues.find(c=>c.kind==='summon')).toMatchObject({legendary:true,start:0})
  b.sides[0].board[0]=unit('tiger',65);b.sides[0].board[0]!.frozenUntil=b.sides[0].turns
  expect(plan(b,{kind:'end',side:0}).cues.some(c=>c.kind==='thaw')).toBe(true)
 })
 it('caps raster memory and returns attackers to the original position',()=>{
  for(const [w,h,dpr] of [[390,844,3],[430,932,4],[2160,3840,2],[0,0,1]]){
   const r=rasterSize(w,h,dpr);expect(r.width*r.height).toBeLessThanOrEqual(pixelBudget);expect(r.width).toBeGreaterThan(0)
  }
  const a={x:1,y:5,r:20},b={x:50,y:100,r:20}
  expect(strikePose(a,b,0,188)).toMatchObject({x:0,y:0})
  const end=strikePose(a,b,382,188)
  expect(Math.abs(end.x)+Math.abs(end.y)).toBeLessThan(.001)
 })
})
