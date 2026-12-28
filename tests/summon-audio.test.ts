import {expect,it,vi} from 'vitest'
import {createSummonAudio,openingMs,summonCues,type RevealRank} from '../src/apps/progress/summon-audio'

const ranks:RevealRank[]=['R','SR','SSR']
it('keeps every gate cue inside the visible gate and makes SSR distinct',()=>{
 for(const rank of ranks){
  for(const cue of summonCues(rank,'gate')){
   expect(cue.at+cue.length).toBeLessThanOrEqual(openingMs(rank)/1000)
   expect(cue.attack).toBeLessThan(cue.length)
  }
  expect(summonCues(rank,'result').every(c=>c.at+c.length<1)).toBe(true)
 }
 expect(summonCues('SSR','gate').length).toBeGreaterThan(summonCues('SR','gate').length)
 expect(summonCues('SR','result').length).toBeGreaterThan(summonCues('R','result').length)
})

function fakeContext(){
 const param=()=>({value:0,setValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn()})
 const node=()=>({connect:vi.fn(function<T>(target:T){return target}),disconnect:vi.fn()})
 const gains:ReturnType<typeof node>[]=[]
 const source=()=>({...node(),frequency:param(),start:vi.fn(),stop:vi.fn(),onended:null as null|(()=>void)})
 const sources:ReturnType<typeof source>[]=[]
 const create=()=>{const n=source();sources.push(n);return n}
 const ctx={
  currentTime:42,state:'running',sampleRate:100,destination:{},
  createGain:()=>{const n={...node(),gain:param()};gains.push(n);return n},
  createBuffer:()=>({getChannelData:()=>new Float32Array(100)}),
  createBufferSource:create,createOscillator:create,
  createBiquadFilter:()=>({...node(),frequency:param(),Q:param()}),
  resume:vi.fn(async()=>{}),close:vi.fn(async()=>{}),
 }
 const audio=createSummonAudio(()=>ctx as unknown as AudioContext)
 return {ctx,audio,sources,gains}
}

it('prepares silently and cancels every pending source on skip, including the later SSR swell',()=>{
 const {audio,sources,gains,ctx}=fakeContext()
 audio.play('SSR','gate')
 expect(sources).toHaveLength(0)
 audio.prepare()
 expect(sources).toHaveLength(0)
 audio.play('SSR','gate')
 expect(sources).toHaveLength(summonCues('SSR','gate').length)
 expect(sources.at(-1)!.start).toHaveBeenCalledWith(43.1)
 audio.stop()
 expect(gains[0].disconnect).toHaveBeenCalledOnce()
 expect(sources.every(n=>n.stop.mock.calls.length===2)).toBe(true)
 audio.dispose()
 expect(ctx.close).toHaveBeenCalledOnce()
})

it('replaces the intro with a single result cue, and releases the result bus when finished',()=>{
 const {audio,sources,gains}=fakeContext()
 audio.prepare()
 audio.play('R','gate')
 const length=sources.length
 const nextBus=gains.length
 audio.play('R','result')
 expect(gains[0].disconnect).toHaveBeenCalledOnce()
 const result=sources.slice(length)
 expect(result.length).toBe(summonCues('R','result').length)
 for(const source of result)source.onended?.()
 expect(gains[nextBus].disconnect).toHaveBeenCalledOnce()
 audio.stop()
 expect(gains[nextBus].disconnect).toHaveBeenCalledOnce()
})

it('does not enqueue delayed sound if Web Audio is unavailable or suspended',()=>{
 const {ctx,audio,sources}=fakeContext()
 ctx.state='suspended'
 audio.prepare()
 audio.play('SSR','gate')
 expect(ctx.resume).toHaveBeenCalledOnce()
 expect(sources).toHaveLength(0)
 const blocked=createSummonAudio(()=>{throw new Error('unsupported')})
 expect(()=>{blocked.prepare();blocked.play('SR','result');blocked.dispose()}).not.toThrow()
})
