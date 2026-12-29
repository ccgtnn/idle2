import {describe,it,expect} from 'vitest'
import {initial} from '../src/modules/farm'
import {plantAtTap} from '../src/modules/farm/planting'
import {gesture} from '../src/modules/farm/sweep'
import {fieldHint} from '../src/modules/farm/feedback'
import {reachable} from '../src/modules/farm/paths'

describe('manual planting',()=>{
 it('accepts small pointer jitter and ignores long empty drags',()=>{
  const s=initial(),sown:number[][]=[]
  const field={closest:()=>null,getBoundingClientRect:()=>({left:0,top:0,width:400,height:800}),setPointerCapture:()=>{},contains:()=>true}
  const target={closest:()=>null}
  const g=gesture(()=>s,()=>{},(x,y)=>sown.push([x,y]))
  const event=(x:number,y:number,type:string,targetEl=target)=>({pointerId:1,isPrimary:true,button:0,clientX:x,clientY:y,currentTarget:field,target:targetEl,pointerType:type} as unknown as PointerEvent)
  for(const [type,move] of [['mouse',10],['touch',17],['pen',12]] as const){
   g.begin(event(200,400,type));g.move(event(200+move,400,type));g.end(event(200+move,400,type))
  }
  expect(sown).toEqual([[50,50],[50,50],[50,50]])
  g.begin(event(200,400,'mouse'));g.end(event(240,400,'mouse'))
  expect(sown).toHaveLength(3)
  const control={closest:(selector:string)=>selector==='[data-drop]'?null:{}}
  g.begin(event(200,400,'mouse',control as typeof target));g.end(event(200,400,'mouse'))
  expect(sown).toHaveLength(3)
 })
 it('snaps a visible edge tap onto the real pasture and spreads repeated taps',()=>{
  const s=initial();s.grass=[];s.wheat=[]
  const a=plantAtTap(s,50,82,false),b=plantAtTap(s,50,82,false)
  expect(a.ok&&b.ok).toBe(true)
  expect(s.grass).toHaveLength(2)
  expect(s.grass[0].y).toBe(76)
  expect(s.grass.every(p=>reachable(p.x,p.y))).toBe(true)
  expect(Math.hypot(s.grass[0].x-s.grass[1].x,(s.grass[0].y-s.grass[1].y)*1.8)).toBeGreaterThanOrEqual(6)
  expect(s.water).toBe(3)
  expect(plantAtTap(s,50,82,true).ok).toBe(true)
  expect(s.wheat).toHaveLength(1)
 })
 it('does not spend water for invalid, occupied or full fields; rain stays free',()=>{
  const s=initial()
  expect(plantAtTap(s,3,12,false).ok).toBe(false)
  expect(s.water).toBe(5)
  s.grass=Array.from({length:24},(_,i)=>({id:i+2,x:45,y:45}))
  expect(plantAtTap(s,50,50,false).ok).toBe(false)
  expect(s.water).toBe(5)
  s.grass=[{id:10,x:50,y:50},...[7,12].flatMap((r,j)=>Array.from({length:8},(_,i)=>({id:11+j*8+i,x:50+Math.cos(i*Math.PI/4)*r,y:50+Math.sin(i*Math.PI/4)*r/1.8})))]
  expect(plantAtTap(s,50,50,false)).toEqual({ok:false,error:'Рядом уже растут посевы · выбери другое место'})
  expect(s.water).toBe(5)
  s.grass=[];s.water=0
  expect(plantAtTap(s,50,50,false)).toEqual({ok:false,error:'Набери воду в колодце'})
  s.season.active='rain'
  expect(plantAtTap(s,50,50,false).ok).toBe(true)
  expect(s.water).toBe(0)
 })
 it('keeps a direct planting result visible during a predator warning',()=>{
  const s=initial();s.enemy={kind:'fox',hp:2,end:90,icon:11}
  const text=fieldHint(s,'Набери воду в колодце',22,false,true)
  expect(text).toContain('Набери воду')
  expect(text).toContain('Поймай зверя')
 })
})
