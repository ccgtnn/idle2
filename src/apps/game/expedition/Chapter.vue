<script setup lang="ts">
import { computed, ref } from 'vue'
import { catalog } from '../../../modules/battle'
import { chapters, point, rewardText, route } from './river'
import { chapterSize } from '../../progress/campaign'

const props = defineProps<{cleared:number,selected:number}>()
defineEmits<{select:[stage:number],practice:[]}>()
const last = route.length
const next = computed(()=>Math.min(last,props.cleared+1))
const n = ref(props.selected)
const journal=ref<HTMLDialogElement>()
function read(){
  journal.value?.showModal()
  if(journal.value)journal.value.scrollTop=0
}
const stage = computed(()=>point(n.value))
const offset=computed(()=>n.value-stage.value.local)
const completed=computed(()=>Math.max(0,Math.min(chapterSize,props.cleared-offset.value)))
function chooseChapter(index:number) {
  if(index===stage.value.chapter-1 || index*chapterSize>=next.value)return
  n.value=Math.min(next.value,(index+1)*chapterSize)
}
const column = (i:number)=>Math.floor((i-1)/5)%2 ? 5-(i-1)%5 : (i-1)%5+1
</script>
<template>
  <section class="chapter">
    <div class="land">
      <div class="top">
        <div>Акт I · Феллария<h2>{{stage.chapterName}}</h2></div>
        <button @click="$emit('practice')">Тренировка</button>
      </div>
      <div class="chapters" role="group" aria-label="Главы">
        <button v-for="(chapter,index) in chapters" :key="chapter.name" :disabled="index*chapterSize>=next"
          :aria-pressed="stage.chapter===index+1" @click="chooseChapter(index)">
          Глава {{index+1}}<span v-if="index*chapterSize>=next"> · закрыта</span>
        </button>
      </div>
      <div class="track" aria-label="Этапы главы">
        <svg viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">
          <path d="M10 10H90V30H10V50H90V70H10" fill="none" stroke="#f5cd85" stroke-width=".8" stroke-dasharray="1.4 1.4"/>
        </svg>
        <button v-for="i in chapterSize" :key="i" :style="{gridColumn:column(i),gridRow:Math.ceil(i/5)}"
          :class="{won:i<=completed,elite:i%5===0,boss:i===chapterSize}" :disabled="offset+i>next"
          :aria-label="'Этап '+i" :aria-pressed="stage.local===i" @click="n=offset+i">
          <span><b>{{i}}</b></span>
        </button>
      </div>
      <div class="top">
        <span>Пройдено {{completed}}/{{chapterSize}}</span><span>◇ Элита　◆ Босс</span>
        <button :disabled="!completed" @click="read">Журнал</button>
      </div>
    </div>
    <article>
      <div class="top"><span>{{stage.kind}} {{stage.chapter}}–{{stage.local}}</span><span>{{n<=cleared?'Пройдено':'До 90 секунд'}}</span></div>
      <h2>{{stage.title}}</h2>
      <p>{{stage.story}}</p>
      <p v-if="stage.ending && n<=cleared">{{stage.ending}}</p>
      <div class="foes">Ур. {{stage.level}} · {{stage.enemies.map(e=>catalog[e.id][0]).join(' · ')}}</div>
      <div v-if="stage.bonus">Здоровье первого врага +{{stage.bonus}}%</div>
      <div class="prize">{{n<=cleared?'Повторный бой без награды':rewardText(n)}}</div>
      <button class="go" @click="$emit('select',n)">Выбрать этап</button>
      <button v-if="n!==next" class="resume" @click="n=next">{{cleared===last?'К финалу':'К текущему этапу'}}</button>
      <p v-else-if="cleared===last">Глава пройдена. Продолжение в разработке.</p>
    </article>
    <dialog class="journal" ref="journal" aria-label="Журнал главы">
      <div class="top">
        <div>Глава {{stage.chapter}} · {{completed}}/{{chapterSize}}<h2>{{stage.chapterName}}</h2></div>
        <button aria-label="Закрыть журнал" @click="journal?.close()">×</button>
      </div>
      <div v-for="i in completed" :key="offset+i" class="passage">
        <h3>{{i}} · {{route[offset+i-1][0]}}</h3>
        <p>{{route[offset+i-1][2]}}</p>
        <p v-if="i===chapterSize">{{chapters[stage.chapter-1].ending}}</p>
      </div>
    </dialog>
  </section>
</template>
<style scoped>
.land{padding:14px 18px 10px;background:linear-gradient(#041928ee, #102e3452 40%,#091e2b),var(--field) center/cover}
.top{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;color:#ffdd9f;text-shadow:0 2px 3px #001421}
h2{font:23px Georgia;margin:3px 0;color:#fff0cc}
button{border:1px solid #b39056;border-radius:12px;background:#0b2434dc;font:inherit;color:#ffe5ac;min-height:44px;padding:0 12px;cursor:pointer}
.chapters{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.chapters [aria-pressed=true]{border-color:#edc27a;background:#224644;color:#ffe5ab}
.chapters :disabled{opacity:.75;cursor:default}
button:disabled{opacity:.65;cursor:default}
dialog{width:min(94%,450px);max-height:90dvh;padding:0;background:#0d2432;color:#ffdf9d;border:1px solid #9e8054;border-radius:16px;overscroll-behavior:contain}
dialog::backdrop{background:#03101eca}
.journal .top{padding:12px 16px;background:linear-gradient(120deg,#1b4245,#10283a);position:sticky;top:0;border-bottom:1px solid #8f7755}
.journal button{font-size:23px;width:44px}
.passage{margin:0 16px;padding:13px 0 4px;border-bottom:1px solid #365051}
h3{margin:0;font:18px Georgia}
.track{position:relative;display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(4,clamp(46px,7dvh,62px));margin:10px auto}
svg{position:absolute;width:100%;height:100%;pointer-events:none}
.track button{position:relative;display:grid;place-items:center;padding:0;border:none;background:none;font-size:15px}
.track span{display:grid;place-items:center;width:33px;height:33px;border:1px solid #a69b85;border-radius:50%;background:#0a2434;box-shadow:0 2px 7px #000b}
.track .elite span{transform:rotate(45deg);border-color:#edc481;border-radius:7px}
.elite b{transform:rotate(-45deg)}
.track .boss span{background:#7b3c32;color:#ffe1b0}
.track .won span{background:#206458;color:#ceffe4;border-color:#89d9b1}
.track button:disabled{color:#a7b6bd;cursor:default}
.track [aria-pressed=true] span,.go{background:linear-gradient(#ffe1a2,#dfaa5d);color:#332314;font-weight:bold;border:1px solid #ffe7b3;box-shadow:0 0 0 3px #3b3024,0 0 14px #ffcc76a1}
article{margin:0 18px;border-top:1px solid #92774b;padding-top:12px;font-size:13px;color:#cee5de}
p{font:16px/1.4 Georgia;margin:8px 0 12px;color:#faecd4}
.foes{border-top:1px solid #34505c;padding-top:10px}
.prize{margin:6px 0 12px;color:#ffda98;font-weight:600}
.go,.resume{width:100%;font-size:15px}
.resume{margin-top:10px}
</style>
