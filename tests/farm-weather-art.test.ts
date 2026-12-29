import {describe,it,expect} from 'vitest'
import {canvasBufferSize} from '../src/core/canvas-loop'
import {drawAtmosphere,hasAtmosphere} from '../src/modules/farm/weather-art'
import {graphicsMode,nextGraphics} from '../src/modules/farm/graphics-mode'
import type {EventKind} from '../src/modules/farm/season'
import type {SeasonKey} from '../src/modules/farm/calendar'

function trace(weather:EventKind|null,season:SeasonKey,w:number,h:number,ms:number){
 const calls:[string,...unknown[]][]=[]
 const ctx=new Proxy({},{
  get:(_,name)=>(...params:unknown[])=>calls.push([String(name),...params]),
  set:(_,name,value)=>{calls.push([String(name),value]);return true}
 }) as CanvasRenderingContext2D
 drawAtmosphere(ctx,w,h,ms,weather,season)
 return calls
}
describe('Canvas atmosphere',()=>{
 it('preserves the economy preference and cycles exclusively through the two renderers and economy',()=>{
  expect(graphicsMode('low')).toBe('low')
  expect(graphicsMode('css')).toBe('css')
  expect(graphicsMode('normal')).toBe('canvas')
  expect(graphicsMode(null)).toBe('canvas')
  expect(nextGraphics(nextGraphics(nextGraphics('canvas')))).toBe('canvas')
  expect(nextGraphics('canvas')).toBe('css')
  expect(nextGraphics('css')).toBe('low')
 })
 it('caps the transparent buffer independently of display density',()=>{
  expect(canvasBufferSize(320,568)).toEqual({width:320,height:568})
  const large=canvasBufferSize(1080,1920)
  expect(large.width*large.height).toBeLessThanOrEqual(200000)
  expect(large.width/large.height).toBeCloseTo(1080/1920,2)
  expect(canvasBufferSize(0,100)).toEqual({width:0,height:0})
 })
 it('only mounts a layer when weather or seasonal particles are needed',()=>{
  expect(hasAtmosphere(null,'spring')).toBe(false)
  expect(hasAtmosphere('fair','summer')).toBe(false)
  expect(hasAtmosphere(null,'winter')).toBe(true)
  expect(hasAtmosphere('fair','autumn')).toBe(true)
  for(const w of ['rain','wind','sun','gold'] as const)expect(hasAtmosphere(w,'spring')).toBe(true)
 })
 it('renders deterministically, with a bounded number of particles and finite geometry',()=>{
  for(const w of [null,'rain','wind','sun','gold','fair'] as const){
   for(const season of ['spring','winter','autumn'] as const){
    const a=trace(w,season,390,844,12345)
    expect(a).toEqual(trace(w,season,390,844,12345))
    expect(a.length).toBeLessThan(250)
    for(const [, ...args] of a)for(const v of args)if(typeof v==='number')expect(Number.isFinite(v)).toBe(true)
   }
  }
  expect(trace('rain','winter',390,844,100)).toEqual(trace('rain','spring',390,844,100))
  expect(trace('wind','winter',390,844,100)).toEqual(trace('wind','spring',390,844,100))
  expect(trace('rain','spring',390,844,100)).not.toEqual(trace('rain','spring',390,844,150))
 })
})
