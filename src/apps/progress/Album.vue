<script setup lang="ts">
import {computed,ref,nextTick} from 'vue'
import {album,factions,ranks} from './album'
import {kits,skillSlots} from '../../modules/heroes'
import type {Party} from './recruit'
const props=defineProps<{book?:Party['book'],busy:boolean}>()
const panel=ref<HTMLDialogElement>(),viewer=ref<HTMLDialogElement>()
const group=ref(0),index=ref(0)
const themes=[
 ['#ff4146','M4 3Q22 2 21 20L4 3ZM3 21 20 4M15 4h5v5'],
 ['#3995ff','M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14q4-2 8 0'],
 ['#36d781','M12 21V10M7 6l5-4 5 4-5 5zM12 19Q3 19 2 10q9 0 10 9 1-9 10-9-1 9-10 9'],
 ['#b376ff','M12 2A10 10 0 1 0 22 14Q9 17 12 2ZM18 3v6m-3-3h6'],
 ['#ffc439','M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2']
]
const rank=ref<typeof ranks[number]>('SSR')
const availableRanks=computed(()=>ranks.filter(r=>album.some(c=>c.rank===r&&c.faction===factions[group.value])))
function selectGroup(i:number){
 group.value=i
 if(!availableRanks.value.includes(rank.value))filter('SSR')
}
const deck=computed(()=>album.filter(c=>c.rank===rank.value))
const visible=computed(()=>deck.value.filter(c=>c.faction===factions[group.value]))
const card=computed(()=>deck.value[index.value]??album[0])
function filter(r:typeof ranks[number]){
 index.value=0
 rank.value=r
}
const showSkills=ref(false)
const kit=computed(()=>kits[card.value.name])
const status=computed(()=>{
 const id=card.value.id
 return !id?'Вне призыва':props.book?.[id]?'В коллекции':'Доступна в призывах'
})
function open(key:string){
 showSkills.value=false
 index.value=deck.value.findIndex(c=>c.key===key)
 nextTick(()=>viewer.value?.showModal())
}
function move(delta:number){
 index.value=(index.value+delta+deck.value.length)%deck.value.length
 group.value=factions.indexOf(card.value.faction)
}
let start=0
function swipe(e:TouchEvent){
 const dx=e.changedTouches[0].clientX-start
 if(Math.abs(dx)>55)move(dx<0?1:-1)
}
</script>
<template>
 <button class="entry" :disabled="busy" @click="panel?.showModal()">✦ Альбом героинь · {{album.length}} <span>›</span></button>
 <Teleport to="body">
 <dialog :style="{'--accent':themes[group][0]}" ref="panel" class="album" aria-label="Альбом героинь">
  <div class="bar"><strong>Альбом героинь</strong><button aria-label="Закрыть альбом" @click="panel?.close()">✕</button></div>
  <div class="groups">
   <button v-for="(f,i) in factions" :key="f" :style="{'--accent':themes[i][0]}" :aria-label="f" :aria-pressed="group===i" @click="selectGroup(i)">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path :d="themes[i][1]"/></svg>
   </button>
  </div>
  <h2>{{factions[group]}}</h2>
  <div class="ranks">
   <button v-for="r in availableRanks" :key="r" :aria-pressed="rank===r" @click="filter(r)">{{r}} <small>{{album.filter(c=>c.faction===factions[group]&&c.rank===r).length}}</small></button>
  </div>
  <div v-if="!visible.length" class="empty">✧<p>Героини {{rank}} появятся позже</p><button @click="filter('SSR')">Смотреть SSR</button></div>
  <div class="grid">
   <button v-for="c in visible" :key="c.key" class="tile" @click="open(c.key)">
    <img v-if="c.src" :src="c.src" alt="" loading="lazy" decoding="async">
    <span v-else class="seal">{{c.name[0]}}</span>
    <small>{{c.rank}}</small>
    <b>{{c.name}}</b>
   </button>
  </div>
 </dialog>
 <dialog :style="{'--accent':themes[group][0]}" ref="viewer" class="viewer" aria-label="Просмотр героини" @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)">
  <div class="bar"><span>{{card.faction}} · {{card.rank}} · {{index+1}} / {{deck.length}}</span><button class="switch" :aria-pressed="showSkills" @click="showSkills=!showSkills">{{showSkills?'Арт':'Навыки'}}</button><button aria-label="К альбому" @click="viewer?.close()">✕</button></div>
  <section v-if="showSkills" :key="card.key" class="skills">
   <header><img :src="card.src" alt=""><div><strong>{{card.name}}</strong><div>{{kit[0]}} · {{kit[0]==='воин'||kit[0]==='страж'?'передний':'задний'}} ряд</div></div></header>
   <div v-for="(label,i) in skillSlots" :key="label" class="skill">
    <small>{{label}}</small><div>{{kit[i+1]}}</div>
   </div>
   <p>{{card.rank==='SSR'?'5 обычных ★ · ур. 150 → 5 красных ★ · ур. 300 → 1–8 особых ✦ · без предела уровня':card.rank==='SR'?'4★ · до уровня 80':'3★ · до уровня 65'}}</p>
   <p>План автобоя · урон и лечение от атаки, щиты от максимума здоровья цели. В защите поселения действуют отдельные умения.</p>
  </section>
  <div v-else class="canvas" @touchstart="start=$event.touches[0].clientX" @touchend="swipe">
   <img v-if="card.src" :src="card.src" :alt="card.name">
   <div v-else><span class="seal">{{card.name[0]}}</span>Иллюстрация готовится</div>
  </div>
  <div class="pager">
   <button aria-label="Предыдущая" @click="move(-1)">‹</button>
   <div aria-live="polite"><strong>{{card.name}}</strong><div>{{card.kind}} · {{card.role}}</div><small>{{status}}</small></div>
   <button aria-label="Следующая" @click="move(1)">›</button>
  </div>
 </dialog>
</Teleport>
</template>
<style scoped>
.entry{width:100%;margin-top:12px;font-weight:700;letter-spacing:.3px}
.entry span{float:right;margin-right:8px}
dialog{box-sizing:border-box;border:0;margin:auto;padding:max(8px,env(safe-area-inset-top)) 10px max(12px,env(safe-area-inset-bottom));width:min(100%,500px);max-width:100%;height:100dvh;max-height:100dvh;background:radial-gradient(ellipse at top,color-mix(in srgb,var(--accent) 28%,#11182b),#0b1020 460px);color:#fff1cf;overscroll-behavior:contain;font:14px/1.35 system-ui}
dialog::backdrop{background:#050b18ed}
.bar,.pager{display:flex;align-items:center;justify-content:space-between;gap:5px}
.bar button,.pager button{width:44px;flex:none;font-size:22px}
strong{font:700 21px Georgia,serif;color:#ffe2a0}
dialog button{border:1px solid #ffffff30;border-radius:12px;color:inherit;background:#080d1d80;min-height:44px;font:inherit;cursor:pointer}
.groups,.ranks{display:flex;gap:7px;margin:10px 0 14px}
.groups button,.ranks button{flex:1;color:color-mix(in srgb,var(--accent) 75%,white);border-color:color-mix(in srgb,var(--accent) 55%,transparent)}
.groups button{background:color-mix(in srgb,var(--accent) 18%,#111427);height:51px}
.groups svg{display:block;margin:auto;width:27px}
.groups button[aria-pressed=true],.ranks button[aria-pressed=true]{background:var(--accent);color:#080e1d;box-shadow:0 0 15px color-mix(in srgb,var(--accent) 32%,transparent),inset 0 0 0 1px #ffffff75}
h2{text-align:center;font:700 22px Georgia;margin:0;color:color-mix(in srgb,var(--accent) 48%,white)}
.ranks button{font-weight:800;letter-spacing:1px}
.ranks small{color:inherit;letter-spacing:0;opacity:.9;margin-left:3px}
.empty{text-align:center;margin:12% auto;font:20px Georgia}
.empty button{padding:0 15px;font:14px system-ui}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 7px}
.tile{padding:0;overflow:hidden;position:relative;min-width:0;border-color:var(--accent);box-shadow:0 4px 10px #030511aa}
.tile img,.seal{display:block;width:100%;aspect-ratio:2/3;object-fit:cover}
.tile small{position:absolute;top:0;left:0;background:#080d1dea;padding:3px 6px;border-radius:0 0 9px;color:#ffe2a0;font:bold 10px Georgia;letter-spacing:1px}
.tile b{display:block;position:absolute;inset:auto 0 0;padding:23px 0 7px;background:linear-gradient(transparent,#060918f5 66%);font:700 clamp(12px,3.5vw,16px) Georgia;color:#fff5da}
.seal{display:grid;place-items:center;font:italic 36px Georgia;color:#ffebbd;background:radial-gradient(circle,#161b31 24%,var(--accent) 25%,#182039 26%,color-mix(in srgb,var(--accent) 36%,#081329) 43%,#101728 65%)}
.viewer .switch{width:auto;padding:0 12px;font-size:14px;margin-left:auto}
.skills{overflow:auto;text-align:left;padding:4px 8px 16px;line-height:1.45}
.skills header{display:flex;align-items:center;gap:14px;margin-bottom:12px}
.skills img{width:65px;height:80px;object-fit:cover;object-position:50% 23%;border-radius:10px}
.skill{border-top:1px solid #ffffff22;padding:9px 0}
.skill small{color:color-mix(in srgb,var(--accent) 52%,white);font-weight:700}
.skills p{font-size:13px;color:#c2cadb}
.viewer .bar{color:color-mix(in srgb,var(--accent) 55%,white)}
.viewer[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:6px;text-align:center;background:#080e19;width:100%}
.canvas{min-height:0;touch-action:pan-y pinch-zoom;display:grid;place-items:center;grid-template:100% / 100%}
.canvas img{width:100%;height:100%;object-fit:contain}
.canvas .seal{width:140px;margin:0 auto 12px;border:1px solid #ad915c;border-radius:12px}
.pager{font-size:13px}.pager small{color:#9edccc}
</style>
