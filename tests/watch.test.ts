import {expect,it} from 'vitest'
import {runInNewContext} from 'node:vm'
import {pool} from '../src/core/cast'
import {watchScript} from '../scripts/watch.mjs'

function engine(){
 // Run the same module order as the shipped game without decoding the atlases.
 const scope={window:{},Image:class{},URL,URLSearchParams,performance,setTimeout,clearTimeout,TextEncoder,TextDecoder}
 return runInNewContext(watchScript()+'\n;({RP,vt,At,applyQuarry,scoutInfo,mo,he,Rf,freezeFilm,wetChain})',scope)
}
const team=Object.entries(pool).map(([id,h])=>({id,name:h.name,copies:1,stars:1}))
it('watch maps every owned heroine, with no trial roster leaking into play',()=>{
 const a=engine()
 expect(a.RP([],false)).toHaveLength(0)
 for(const h of team){
  const matches=a.RP([h],false)
  expect(matches).toHaveLength(1)
  expect(matches[0]).toMatchObject(h)
 }
})
it('watch saves future orders and reactions independently of the campaign ledger',()=>{
 const a=engine(),members=a.RP(team,false),run=new a.vt(members,a.At(),0,false,1,1)
 run.world.gold=500
 expect(run.place(0,2)).toBe(true)
 expect(run.place(1,3)).toBe(true)
 const [poison,fire]=run.world.units
 expect(a.applyQuarry(fire,10,6)).toBe(true)
 expect(a.applyQuarry(poison,1,6)).toBe(false)
 expect(run.launch()).toBe(true)
 const enemy=a.mo(run.world,3)
 a.he(run.world,fire,enemy)
 a.Rf(run.world,poison,enemy)
 a.he(run.world,fire,enemy)
 expect(enemy.max-enemy.hp).toBe(10)
 const copy=a.vt.resume(run.checkpoint(),members,1)
 expect(copy.world.units[1].quarry[10]).toBe(6)
 expect(copy.world.blends[0]).toBe(1)
 const before=copy.checkpoint()
 for(let wave=1;wave<=30;wave++){
  const intel=a.scoutInfo(copy.world,wave)
  expect(intel.rows.some((u:{k:number})=>u.k===6)).toBe(wave%10===0)
 }
 expect(copy.checkpoint()).toBe(before)
})
