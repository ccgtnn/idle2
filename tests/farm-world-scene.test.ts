import {describe,it,expect,vi} from 'vitest'
import {iconCell,iconPosition,iconSheets} from '../src/modules/farm/icon-sheet'
import {actorMotion} from '../src/modules/farm/actor-motion'
import {worldScene} from '../src/modules/farm/world-scene'
import {initial} from '../src/modules/farm'
import {canvasBufferSize} from '../src/core/canvas-loop'
import {breedSprite,sprite,type Atlases} from '../src/modules/farm/canvas-sprites'

describe('world Canvas rendering',()=>{
 it('uses the same atlas coordinates as CSS including rectangular sheets',()=>{
  expect(iconCell(72)).toMatchObject({name:'forestArt',x:3,y:1,cols:4,rows:2})
  expect(iconPosition(72)).toBe('100% 100%')
  expect(iconCell(82)).toMatchObject({name:'gestures',x:1,y:2})
  expect(iconPosition(91)).toBe('50% 0%')
  expect(iconPosition(101)).toBe('100% 100%')
  expect(iconCell(102)).toEqual(iconCell(9))
  expect(iconCell(103)).toEqual(iconCell(19))
  expect(canvasBufferSize(1000,1800,420000,1).width*canvasBufferSize(1000,1800,420000,1).height).toBeLessThanOrEqual(420000)
 })
 it('caches a colored frame once, never filters the live canvas, and can draw the original with no OffscreenCanvas',()=>{
  let created=0,paints=0
  class Tile{
   constructor(){created++}
   getContext(){return {filter:'none',drawImage(){paints++}}}
  }
  const atlas={'':{naturalWidth:800,naturalHeight:800}} as unknown as Atlases
  const draws:unknown[][]=[],writes:string[]=[]
  const ctx=new Proxy({},{get:(_,k)=>k==='drawImage'?(...a:unknown[])=>draws.push(a):()=>{},set:(_,k)=>{writes.push(String(k));return true}}) as CanvasRenderingContext2D
  try{
   vi.stubGlobal('OffscreenCanvas',Tile)
   breedSprite(ctx,atlas,4,'sapphire',50,55,64)
   breedSprite(ctx,atlas,4,'sapphire',52,54,64,-1)
   expect(created).toBe(1);expect(paints).toBe(1)
   expect(draws[0][0]).toBe(draws[1][0])
   sprite(ctx,atlas,102,50,55,64)
   sprite(ctx,atlas,102,50,55,64)
   expect(created).toBe(2);expect(paints).toBe(2)
   expect(writes).not.toContain('filter')
   vi.stubGlobal('OffscreenCanvas',undefined)
   breedSprite(ctx,atlas,4,'sapphire',50,55,64)
   expect(draws.at(-1)?.[0]).toBe(atlas[''])
  }finally{vi.unstubAllGlobals()}
 })
 it('interpolates from the visible location, snaps after missed ticks, forgets removed actors',()=>{
  const m=actorMotion()
  m.begin();expect(m.position('a',10,20,1,0)).toEqual({x:10,y:20});m.end()
  m.begin();expect(m.position('a',12,24,2,100)).toEqual({x:10,y:20});m.end()
  m.begin();expect(m.position('a',12,24,2,150)).toEqual({x:11,y:22});m.end()
  m.begin();expect(m.position('a',15,27,3,150)).toEqual({x:11,y:22});m.end()
  m.begin();expect(m.position('a',15,27,3,200)).toEqual({x:13,y:24.5});m.end()
  m.begin();expect(m.position('a',16,29,8,300)).toEqual({x:16,y:29});m.end()
  m.begin();m.end()
  m.begin();expect(m.position('a',2,3,9,310)).toEqual({x:2,y:3});m.end()
 })
 it('draws both layers without changing rules or the saved farm; clears removed foreground objects',()=>{
  const atlas=Object.fromEntries([...iconSheets.map(s=>s.name),'stride'].map(name=>[name,{name,naturalWidth:800,naturalHeight:800}])) as unknown as Atlases
  function mock(){
   const calls:{name:string,args:unknown[]}[]=[]
   const ctx=new Proxy({},{
    get:(_,key)=>key==='measureText'?(t:string)=>({width:t.length*7}):(...args:unknown[])=>{calls.push({name:String(key),args})},
    set:()=>true
   }) as CanvasRenderingContext2D
   return {ctx,calls}
  }
  const farm=initial(),world=worldScene(atlas),ground=mock(),front=mock()
  farm.drops.push({id:++farm.id,item:'twins',x:44,y:48,expires:220})
  farm.enemy={kind:'fox',hp:2,end:90,icon:11}
  const snapshot=JSON.stringify(farm)
  world.draw(ground.ctx,front.ctx,390,844,0,farm,false)
  expect(ground.calls.filter(c=>c.name==='drawImage').length).toBeGreaterThanOrEqual(4)
  expect(front.calls.filter(c=>c.name==='drawImage').length).toBe(4) // egg, two eggs, fox
  expect(JSON.stringify(farm)).toBe(snapshot)
  farm.enemy=null;farm.drops=[]
  world.draw(ground.ctx,front.ctx,390,844,50,farm,false)
  const clears=front.calls.filter(c=>c.name==='clearRect').length
  world.draw(ground.ctx,front.ctx,390,844,100,farm,false)
  expect(front.calls.filter(c=>c.name==='clearRect').length).toBe(clears)
 })
})

it('reuses only the bobbing pickup layer and redraws immediately on changes',()=>{
 const atlas=Object.fromEntries([...iconSheets.map(s=>s.name),'stride'].map(name=>[name,{name,naturalWidth:800,naturalHeight:800}])) as unknown as Atlases
 let clears=0
 const mock=(front=false)=>new Proxy({},{
  get:(_,k)=>k==='measureText'?()=>({width:7}):()=>{if(front&&k==='clearRect')clears++},set:()=>true
 }) as CanvasRenderingContext2D
 const s=initial(),world=worldScene(atlas),base=mock(),front=mock(true)
 const draw=(ms:number,w=390,still=false)=>world.draw(base,front,w,844,ms,s,still)
 draw(0);draw(32)
 expect(clears).toBe(1)
 draw(65)
 expect(clears).toBe(2)
 s.drops[0]={...s.drops[0],id:++s.id}
 draw(70);draw(75,360);draw(80,360,true);draw(220,360,true)
 expect(clears).toBe(5)
 s.enemy={kind:'fox',hp:2,end:90,icon:11}
 draw(245);draw(270)
 expect(clears).toBe(7)
 s.enemy=null;draw(275);s.drops=[];draw(280);draw(320)
 expect(clears).toBe(9)
})
