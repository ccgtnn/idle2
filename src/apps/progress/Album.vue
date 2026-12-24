<script setup lang="ts">
import {computed,ref,nextTick} from 'vue'
import {album,factions} from './album'
import type {Party} from './recruit'
const props=defineProps<{book?:Party['book'],busy:boolean}>()
const panel=ref<HTMLDialogElement>(),viewer=ref<HTMLDialogElement>()
const group=ref(0),index=ref(0)
const visible=computed(()=>album.filter(c=>c.faction===factions[group.value]))
const card=computed(()=>album[index.value])
const status=computed(()=>{
 const id=card.value.id
 return !id?'Вне призыва':props.book?.[id]?'В коллекции':'Доступна в призывах'
})
function open(n:number){
 index.value=n-1
 nextTick(()=>viewer.value?.showModal())
}
function move(delta:number){
 index.value=(index.value+delta+album.length)%album.length
 group.value=Math.floor(index.value/10)
}
let start=0
function swipe(e:TouchEvent){
 const dx=e.changedTouches[0].clientX-start
 if(Math.abs(dx)>55)move(dx<0?1:-1)
}
</script>
<template>
 <button class="entry" :disabled="busy" @click="panel?.showModal()">✦ Альбом SSR · {{album.length}} героинь <span>›</span></button>
 <dialog ref="panel" class="album" aria-label="Альбом SSR">
  <div class="bar"><strong>Альбом SSR</strong><button aria-label="Закрыть альбом" @click="panel?.close()">✕</button></div>
  <div class="groups">
   <button v-for="(f,i) in factions" :key="f" :aria-pressed="group===i" @click="group=i">{{f}}</button>
  </div>
  <div class="grid">
   <button v-for="c in visible" :key="c.number" class="tile" @click="open(c.number)">
    <img v-if="c.src" :src="c.src" alt="" loading="lazy" decoding="async">
    <span v-else class="seal">{{c.name[0]}}</span>
    <small>{{String(c.number).padStart(2,'0')}}</small>
    <b>{{c.name}}</b>
   </button>
  </div>
 </dialog>
 <dialog ref="viewer" class="viewer" aria-label="Просмотр героини" @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)">
  <div class="bar"><span>{{card.faction}} · {{card.number}} / {{album.length}}</span><button aria-label="К альбому" @click="viewer?.close()">✕</button></div>
  <div class="canvas" @touchstart="start=$event.touches[0].clientX" @touchend="swipe">
   <img v-if="card.src" :src="card.src" :alt="card.name">
   <div v-else><span class="seal">{{card.name[0]}}</span>Иллюстрация готовится</div>
  </div>
  <div class="pager">
   <button aria-label="Предыдущая" @click="move(-1)">‹</button>
   <div aria-live="polite"><strong>{{card.name}}</strong><div>{{card.kind}} · {{card.role}}</div><small>{{status}}</small></div>
   <button aria-label="Следующая" @click="move(1)">›</button>
  </div>
 </dialog>
</template>
<style scoped>
.entry{width:100%;margin-top:12px;font-weight:700;letter-spacing:.3px}
.entry span{float:right;margin-right:8px}
dialog{box-sizing:border-box;border:0;margin:auto;padding:max(8px,env(safe-area-inset-top)) 10px max(12px,env(safe-area-inset-bottom));width:min(100%,500px);max-width:100%;height:100dvh;max-height:100dvh;background:radial-gradient(ellipse at top,#244459,#10182b 70%);color:#fff1cf;overscroll-behavior:contain;font:14px/1.35 system-ui}
dialog::backdrop{background:#050b18ed}
.bar,.pager{display:flex;align-items:center;justify-content:space-between;gap:5px}
.bar button,.pager button{width:44px;flex:none;font-size:22px}
strong{font:700 21px Georgia,serif;color:#ffe2a0}
.groups{display:flex;flex-wrap:wrap;gap:5px;margin:10px 0 14px}
.groups button{flex:auto;padding:3px 7px;font-size:12px}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.album .grid .tile{padding:0;overflow:hidden;position:relative;min-width:0}
.tile img,.seal{display:block;width:100%;aspect-ratio:2/3;object-fit:cover}
.tile small{position:absolute;top:3px;left:3px;background:#0e1529cf;padding:2px 4px;border-radius:5px;color:#ffe2a0}
.tile b{display:block;padding:6px 0;font-size:clamp(11px,3.3vw,15px)}
.seal{display:grid;place-items:center;font:italic 36px Georgia;color:#efcf91;background:radial-gradient(circle,#365268 24%,#b7955d 25%,#18263c 26%,#273753 42%,#101728)}
.viewer[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:6px;text-align:center;background:#080e19;width:100%}
.canvas{min-height:0;touch-action:pan-y pinch-zoom;display:grid;place-items:center;grid-template:100% / 100%}
.canvas img{width:100%;height:100%;object-fit:contain}
.canvas .seal{width:140px;margin:0 auto 12px;border:1px solid #ad915c;border-radius:12px}
.pager{font-size:13px}.pager small{color:#9edccc}
</style>
