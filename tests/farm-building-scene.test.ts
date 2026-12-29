import {describe,it,expect} from 'vitest'
import {initial} from '../src/modules/farm'
import {facadeAnchor,facadeBox,tierCell,tierPosition} from '../src/modules/farm/facade-art'
import {buildingScene} from '../src/modules/farm/building-scene'
import {iconSheets} from '../src/modules/farm/icon-sheet'
import {sites} from '../src/modules/farm/catalog'
import type {Atlases} from '../src/modules/farm/canvas-sprites'

const atlas=Object.fromEntries([...iconSheets.map(s=>s.name),'tierArt'].map(name=>[name,{name,naturalWidth:1200,naturalHeight:1200}])) as unknown as Atlases
function renderer(){
 const draws:unknown[][]=[],rotations:number[]=[],ellipses:number[][]=[]
 const ctx=new Proxy({},{
  get:(_,key)=>key==='drawImage'?(...a:unknown[])=>draws.push(a):key==='rotate'?(v:number)=>rotations.push(v):key==='ellipse'?(...a:number[])=>ellipses.push(a):()=>{},
  set:()=>true
 }) as CanvasRenderingContext2D
 const scene=buildingScene(atlas)
 return {draws,rotations,ellipses,scene,ctx,clear(){draws.length=rotations.length=ellipses.length=0}}
}
describe('building Canvas facades',()=>{
 it('shares all twelve upgraded atlas cells and the DOM anchor coordinates',()=>{
  for(const tier of [1,2]){
   const cells=sites.map(s=>tierCell(s,tier))
   expect(new Set(cells.map(c=>c.x+3*c.y)).size).toBe(6)
   for(const site of sites){
    const c=tierCell(site,tier)
    expect(tierPosition(site,tier)).toBe(c.x*50+'% '+c.y*100/3+'%')
    const box=facadeBox(site,tier,390,844)
    expect(box.size).toBeGreaterThan(80)
   }
  }
  expect(facadeAnchor('mill',0).x).toBeCloseTo(.577)
  expect(facadeAnchor('oven',2,2)).toEqual({x:.4,y:.68})
 })
 it('draws six bases, the rotor, job particles and fire without changing the saved state',()=>{
  const s=initial()
  Object.assign(s.levels,Object.fromEntries(sites.map(site=>[site,6])))
  s.refill=8;s.refillTotal=10
  s.jobs.mill={output:'flour',ticks:6,duration:13,qty:1}
  s.jobs.oven={output:'bread',ticks:10,duration:20,qty:1}
  s.jobs.dairy={output:'cheese',ticks:10,duration:20,qty:1}
  const r=renderer(),saved=JSON.stringify(s)
  r.scene.draw(r.ctx,390,844,900,s,false)
  expect(r.draws.filter(d=>d[0]===atlas.tierArt)).toHaveLength(6)
  expect(r.rotations).toHaveLength(1)
  expect(r.ellipses.length).toBeGreaterThan(12)
  const active=r.ellipses.length
  r.clear();r.scene.draw(r.ctx,390,844,900,s,true)
  expect(r.rotations).toHaveLength(0)
  expect(r.ellipses.length).toBeLessThan(active)
  expect(JSON.stringify(s)).toBe(saved)
 })
 it('moves the cart smoothly, skips offscreen artwork, restores it on return',()=>{
  const s=initial();s.levels.cart=6;s.tripTotal=90;s.trip=90
  const r=renderer()
  const cart=()=>r.draws.find(d=>d[0]===atlas.tierArt)
  r.scene.draw(r.ctx,390,844,0,s,true);const home=cart()![5] as number
  r.clear();s.trip=89;s.tick++;r.scene.draw(r.ctx,390,844,100,s,false)
  // At the first interpolation frame the cart is still at its previous position.
  expect(cart()).toBeDefined()
  r.clear();r.scene.draw(r.ctx,390,844,150,s,true)
  expect(cart()![5]).toBeGreaterThan(home)
  r.clear();s.trip=45;s.tick+=44;r.scene.draw(r.ctx,390,844,200,s,false)
  expect(cart()).toBeUndefined()
  r.clear();s.trip=0;s.tick+=45;r.scene.draw(r.ctx,390,844,300,s,false)
  expect(cart()![5]).toBe(home)
 })
})
