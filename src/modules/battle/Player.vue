<script setup lang="ts">
// Shared playback boundary. Control state belongs to this view, never to the replay.
import { onMounted, onUnmounted, ref, watch } from 'vue'
import Arena from './Arena.vue'
import type { Fight } from './index'
const props = defineProps<{fight: Fight; cleared: boolean; replay: boolean}>()
const speed = defineModel<number>('speed', {required:true})
const emit = defineEmits<{close:[]; complete:[]}>()
const b = props.fight
const step = ref(b.t)
const running = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
function pause() {
  clearInterval(timer)
  running.value = false
}
function render() {
  step.value = b.t
  if (b.outcome !== 'playing') {
    pause()
    emit('complete')
  }
}
function play() {
  pause()
  if (b.outcome !== 'playing') return
  running.value = true
  const rate = speed.value === 4 && props.cleared ? 4 : speed.value === 1 ? 1 : 2
  timer = setInterval(() => { b.step(); render() }, 100 / rate)
}
function finish() {
  pause()
  b.cues = undefined
  while (b.outcome === 'playing') b.step()
  render()
}
function fire(slot:number) {
  const tick = b.t + 1
  if (!props.replay && b.input.manual && !b.input.commands.some(c => c.slot === slot && c.tick === tick))
    b.input.commands.push({tick,slot})
}
watch([speed, () => props.cleared], () => { if (running.value) play() })
onMounted(() => {
  b.cues = []
  play()
})
onUnmounted(() => {
  pause()
})
</script>
<template>
  <Arena :fight="b" :tick="step" :running="running" :cleared="cleared" :replay="replay"
    v-model:speed="speed" @pause="running ? pause() : play()" @fire="fire"
    @finish="finish" @close="pause(); emit('close')"/>
</template>
