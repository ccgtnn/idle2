// Presentation only. The committed receipt chooses the rank, never the other way round.
export type RevealRank='R'|'SR'|'SSR'
export const openingMs=(rank:RevealRank)=>rank==='SSR'?1920:1490
type Phase='gate'|'result'
type Tone={kind:'tone',at:number,length:number,level:number,hz:number,end:number,attack:number}
type Air={kind:'air',at:number,length:number,level:number,hz:number,end:number,attack:number}
type Cue=Tone|Air
const tone=(at:number,length:number,level:number,hz:number,end=hz,attack=.008):Tone=>({kind:'tone',at,length,level,hz,end,attack})
const air=(at:number,length:number,level:number,hz:number,end=hz,attack=.04):Air=>({kind:'air',at,length,level,hz,end,attack})

// Inharmonic crystal resonances, filtered air and low impacts. No soundtrack.
export function summonCues(rank:RevealRank,phase:Phase):Cue[]{
 if(phase==='gate'){
  const duration=openingMs(rank)/1000
  const cues:Cue[]=[
   air(0,.92,.14,270,1800,.36),
   tone(.12,.83,.045,143,216,.38),
   air(duration-.46,.44,.19,610,4200,.28),
  ]
  if(rank!=='R')cues.push(tone(.46,.63,.035,1240,1170,.025),tone(.58,.55,.025,1930,1880,.015))
  if(rank==='SSR')cues.push(
   tone(.67,1.08,.095,83,124,.36),
   air(1.06,.84,.17,350,5200,.6),
   tone(1.1,.72,.047,930,1060,.28),
  )
  return cues
 }
 const cues:Cue[]=[
  air(0,.2,.15,2200,800,.007),
  tone(0,.25,.10,rank==='SSR'?156:260,92),
  tone(.016,.44,.066,rank==='R'?1110:840,rank==='R'?1080:820),
  tone(.016,.36,.032,1733,1700),
 ]
 if(rank!=='R')cues.push(tone(.016,.60,.044,2437,2410))
 if(rank==='SSR')cues.push(
  air(0,.46,.22,400,130,.009),
  tone(0,.48,.15,93,49),
  tone(.02,.85,.095,490,479),
  tone(.02,.78,.062,1387,1372),
  tone(.056,.86,.047,3131,3100),
 )
 return cues
}

export const summonSoundKey='idle2.altar.sound'
export function readSummonSound(){try{return localStorage.getItem(summonSoundKey)!=='off'}catch{return true}}
export function writeSummonSound(enabled:boolean){try{localStorage.setItem(summonSoundKey,enabled?'on':'off')}catch{/* preference only */}}

export function createSummonAudio(makeContext=()=>new AudioContext()){
 let ctx:AudioContext|undefined
 let noise:AudioBuffer|undefined
 let active:{gain:GainNode,nodes:AudioScheduledSourceNode[]}|undefined
 function stop(){
  if(!active)return
  const {gain,nodes}=active
  active=undefined
  // Disconnect immediately: skipped and hidden reveals must not ring later.
  gain.disconnect()
  for(const node of nodes){try{node.stop()}catch{/* already ended */}}
 }
 function prepare(){
  try{
   ctx??=makeContext()
   if(ctx.state!=='running')void ctx.resume().catch(()=>{})
  }catch{/* browser may deny sound */}
 }
 function play(rank:RevealRank,phase:Phase){
  stop()
  const c=ctx
  if(!c||c.state!=='running')return
  try{
   const gain=c.createGain()
   gain.gain.value=.55
   gain.connect(c.destination)
   const sequence={gain,nodes:[] as AudioScheduledSourceNode[]}
   active=sequence
   const now=c.currentTime
   const cues=summonCues(rank,phase)
   let remaining=cues.length
   for(const cue of cues){
    const start=now+cue.at,end=start+cue.length
    const envelope=c.createGain()
    envelope.gain.setValueAtTime(.0001,start)
    envelope.gain.exponentialRampToValueAtTime(cue.level,start+cue.attack)
    envelope.gain.exponentialRampToValueAtTime(.0001,end)
    envelope.connect(gain)
    let node:AudioScheduledSourceNode
    if(cue.kind==='tone'){
     const osc=c.createOscillator()
     osc.frequency.setValueAtTime(cue.hz,start)
     osc.frequency.exponentialRampToValueAtTime(cue.end,end)
     osc.connect(envelope)
     node=osc
    }else{
     if(!noise){
      noise=c.createBuffer(1,c.sampleRate,c.sampleRate)
      const samples=noise.getChannelData(0)
      let seed=273
      for(let i=0;i<samples.length;i++){seed=seed*16807%2147483647;samples[i]=seed/1073741824-1}
     }
     const source=c.createBufferSource(),filter=c.createBiquadFilter()
     source.buffer=noise
     filter.type='bandpass'
     filter.Q.value=.8
     filter.frequency.setValueAtTime(cue.hz,start)
     filter.frequency.exponentialRampToValueAtTime(cue.end,end)
     source.connect(filter).connect(envelope)
     node=source
    }
    sequence.nodes.push(node)
    node.onended=()=>{
     node.disconnect()
     envelope.disconnect()
     if(--remaining===0&&active===sequence){gain.disconnect();active=undefined}
    }
    node.start(start);node.stop(end)
   }
  }catch{stop()}
 }
 function dispose(){stop();if(ctx)void ctx.close().catch(()=>{});ctx=undefined;noise=undefined}
 return {prepare,play,stop,dispose}
}
export type SummonAudio=ReturnType<typeof createSummonAudio>
