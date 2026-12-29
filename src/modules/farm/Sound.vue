<script setup lang="ts">
import {onUnmounted,watch} from 'vue'
import {mealCapacity} from './animal-care'
import type {Farm} from './farm-state'
const props=defineProps<{farm:Farm,quiet:boolean}>()
let ctx:AudioContext|undefined,master:GainNode|undefined,air:GainNode|undefined,filter:BiquadFilterNode|undefined
let noise:AudioBufferSourceNode|undefined,noiseBuffer:AudioBuffer|undefined
function stopNoise(){
 const source=noise
 noise=undefined
 if(source){try{source.stop()}catch{}source.disconnect()}
}
function weather(){
 if(!air||!filter||!ctx)return
 const sky=props.farm.season.active,at=ctx.currentTime
 air.gain.cancelScheduledValues(at)
 filter.frequency.cancelScheduledValues(at)
 // Zero-gain audio still consumes resources. Keep a single loop only while needed.
 if(props.quiet||sky!=='rain'&&sky!=='wind'){
  stopNoise();air.gain.setValueAtTime(0,at);return
 }
 filter.frequency.setTargetAtTime(sky==='rain'?3700:490,at,.22)
 air.gain.setTargetAtTime(sky==='rain'?.14:.22,at,.3)
 if(noise)return
 if(!noiseBuffer){
  noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const samples=noiseBuffer.getChannelData(0)
  let seed=241
  for(let i=0;i<samples.length;i++){seed=seed*16807%2147483647;samples[i]=seed/1073741824-1}
 }
 noise=ctx.createBufferSource()
 noise.buffer=noiseBuffer;noise.loop=true;noise.connect(filter);noise.start()
}
function unlock(){
 if(props.quiet)return
 try{
  if(ctx){if(ctx.state==='suspended')void ctx.resume().then(weather).catch(()=>{});return}
  ctx=new AudioContext()
  master=ctx.createGain();master.gain.value=.38;master.connect(ctx.destination)
  air=ctx.createGain();air.gain.value=0
  filter=ctx.createBiquadFilter();filter.type='lowpass'
  filter.connect(air).connect(master)
  weather()
 }catch{ /* Audio remains optional on devices without Web Audio. */ }
}
function tone(from:number,to:number,length:number,delay=0,volume=.18,type:OscillatorType='sine'){
 if(!ctx||!master||props.quiet)return
 const at=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
 o.type=type;o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+length)
 g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(volume,at+.012)
 g.gain.exponentialRampToValueAtTime(.0001,at+length)
 o.connect(g).connect(master);o.onended=()=>{o.disconnect();g.disconnect()};o.start(at);o.stop(at+length+.01)
}
let previousBlock=false,previousBadge=false,nextVoice=0,lastPickup=-1
function play(hz:number){
 if(hz===820&&ctx){
  if(ctx.currentTime-lastPickup<.045)return
  lastPickup=ctx.currentTime
 }
 if(hz===540){
  for(let n=0;n<5;n++)tone(380+n*77,980+n*114,.09,n*.055,.085)
 }
 else if(hz===820){tone(750,920,.14);tone(1180,1180,.21,.055,.12)}
 else tone(hz,hz*.72,.17,0,.15,'triangle')
}
watch(()=>props.quiet,quiet=>{
 if(!master||!ctx){if(!quiet)unlock();return}
 master.gain.cancelScheduledValues(ctx.currentTime)
 master.gain.setValueAtTime(quiet?0:.38,ctx.currentTime)
 if(quiet){stopNoise();void ctx.suspend().catch(()=>{})}
 else{void ctx.resume().then(weather).catch(()=>{})}
})
watch(()=>props.farm.season.active,kind=>{
 weather()
 if(kind==='fair'||kind==='gold')[523,659,784].forEach((hz,i)=>tone(hz,hz,.35,i*.105,.14))
})
watch(()=>props.farm.tick,t=>{
 const s=props.farm
 if(!t){nextVoice=0;return}
 if(props.quiet)return
 if(t>=nextVoice){
  const fed=s.animals.find(a=>a.mood==='eat'&&a.satiety===mealCapacity(a))
  if(fed){
   nextVoice=t+22
   if(fed.cow){
    tone(135,102,.76,0,.24,'triangle');tone(271,204,.64,.04,.075)
   }else{
    tone(690,350,.12,0,.12,'triangle');tone(830,465,.17,.14,.11,'triangle')
   }
  }
 }
 if(s.refill===s.refillTotal-1)for(let i=0;i<4;i++)tone(260+i*80,610+i*90,.14,i*.16,.07)
 if(s.pets.dog&&s.enemy?.blockedX&&!previousBlock){
  tone(230,95,.14,0,.16,'triangle');tone(285,104,.16,.2,.13,'triangle')
 }
 previousBlock=!!s.enemy?.blockedX
 if(s.pets.cat?.badge!=null&&!previousBadge)tone(610,980,.19,0,.08)
 previousBadge=s.pets.cat?.badge!=null
 if(s.trip===s.tripTotal-1){tone(270,185,.21);tone(230,140,.22,.15)}
 if(s.enemy?.end===t+90){
  const f=s.enemy.kind==='fox'?460:130
  tone(f,f*.62,.32,0,.18,'triangle');tone(f*1.05,f*.73,.18,.28,.12,'triangle')
 }
 if(s.trip===1)[1046,1318,1568,2093].forEach((f,i)=>tone(f,f,.24,i*.073,.11))
 if(t%113===48&&!s.enemy&&s.season.active!=='rain'){
  tone(1670,2300,.14,0,.055);tone(1950,1430,.19,.13,.045)
 }
 if(Object.values(s.jobs).some(j=>j?.ticks===1))tone(988,988,.38,0,.14,'triangle')
})
onUnmounted(()=>{stopNoise();void ctx?.close().catch(()=>{})})
defineExpose({unlock,play})
</script>
<template><span hidden/></template>
