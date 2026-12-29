<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { enqueue, type Event } from './fx/score'
import { Light } from './fx/light'
import { paint, alive, type Moment, type Focus } from './fx/paint'

const props = defineProps<{ enabled: boolean; running: boolean; done: boolean }>()
const canvas = ref<HTMLCanvasElement>()
let light: Light | undefined, view: Window | undefined, motion: MediaQueryList | undefined
let observer: ResizeObserver | undefined,
  frame = 0,
  last = 0,
  ms = 0,
  width = 0,
  height = 0
let list: Moment[] = []
const points = new Map<number, Focus>()
let movingUntil = 0
const active = () => props.enabled && !motion?.matches && (props.running || (props.done && list.length > 0))
function request() {
  if (view && light && !frame && active()) frame = view.requestAnimationFrame(draw)
}
function measure() {
  const box = canvas.value!.getBoundingClientRect()
  for (const node of canvas.value!.parentElement!.querySelectorAll<HTMLElement>('[data-unit]')) {
    const rect = node.getBoundingClientRect()
    points.set(Number(node.dataset.unit), {
      x: rect.left - box.left + rect.width * 0.5,
      y: rect.top - box.top + rect.height * 0.44,
      radius: rect.width * 0.47,
    })
  }
}
function resize() {
  const el = canvas.value!
  if (!light || !el.clientWidth || !el.clientHeight) return
  width = el.clientWidth
  height = el.clientHeight
  const dpr = Math.min(view!.devicePixelRatio || 1, 2, Math.sqrt(1550000 / (width * height)))
  el.width = Math.round(width * dpr)
  el.height = Math.round(height * dpr)
  light.c.setTransform(el.width / width, 0, 0, el.height / height, 0, 0)
  measure()
  if (!motion?.matches && props.enabled) paint(light, points, list, ms, width, height, !props.done)
}
function draw(stamp: number) {
  frame = 0
  if (!active() || !light) return
  // When idle, drifting motes only need 24 fps.
  if (!list.length && !props.done && last && stamp - last < 40) {
    request()
    return
  }
  if (last) ms += Math.min(100, stamp - last)
  last = stamp
  if (movingUntil > 0) {
    measure()
    if (ms > movingUntil) movingUntil = 0
  }
  if (list.length) list = list.filter((m) => alive(m, ms))
  paint(light, points, list, ms, width, height, !props.done)
  request()
}
function reset() {
  list = []
  light?.c.clearRect(0, 0, width, height)
}
function sync() {
  last = 0
  if (!props.enabled || motion?.matches) reset()
  if (frame) view?.cancelAnimationFrame(frame)
  frame = 0
  request()
}
function show(events: Event[], moved: boolean) {
  if (moved) movingUntil = ms + 500
  if (!light || !props.enabled || motion?.matches || !events.length) return
  list = enqueue(
    list,
    events.map((event) => ({ event, start: ms })),
  )
  request()
}
defineExpose({ show, reset })
watch([() => props.running, () => props.enabled, () => props.done], sync)
onMounted(() => {
  const el = canvas.value!,
    context = el.getContext('2d')
  if (!context) return
  light = new Light(context)
  view = el.ownerDocument.defaultView!
  motion = view.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', sync)
  observer = new ResizeObserver(resize)
  observer.observe(el)
  resize()
  request()
})
onUnmounted(() => {
  view?.cancelAnimationFrame(frame)
  observer?.disconnect()
  motion?.removeEventListener('change', sync)
})
</script>
<template><canvas ref="canvas" aria-hidden="true" class="effects" /></template>
<style scoped>
.effects {
  position: absolute;
  inset: 0;
  height: 100%;
  width: 100%;
  z-index: 3;
  pointer-events: none;
  mix-blend-mode: screen;
}
@media (prefers-reduced-motion: reduce) {
  .effects {
    display: none;
  }
}
</style>
