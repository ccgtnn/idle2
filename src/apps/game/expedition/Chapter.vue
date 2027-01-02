<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { Progress } from '../../progress/session'
import { chapters,actName } from './story'
import {seaChapter} from './sea'
import Passage from './Passage.vue'
import { point, rewardText } from './river'
import { chapterSize, chaptersPerAct, firstActEnd, lastCampaignStage, nextStage } from '../../progress/campaign'

const props = defineProps<{cleared:number,selected:number,progress:Progress}>()
const last=lastCampaignStage
const journey=computed(()=>props.progress.current.value)
const next=computed(()=>nextStage(journey.value??{}))
const n = ref(props.selected)
const journal=ref<HTMLDialogElement>()
const teams=ref<Record<number,number[]>>()
const message=ref('')
let request=0
async function read(){
  const id=++request
  teams.value=undefined
  message.value='Загрузка…'
  journal.value?.showModal()
  if(journal.value)journal.value.scrollTop=0
  try {
    const result=await props.progress.campaignTeams(stage.value.chapter)
    if(id===request)teams.value=result
  }catch{
    if(id===request)message.value='Не удалось загрузить журнал. Откройте его снова.'
  }
}
async function showEnding(){
  await read()
  await nextTick()
  if(journal.value)journal.value.scrollTop=journal.value.scrollHeight
}
defineExpose({showEnding})
const stage = computed(()=>point(n.value,journey.value))
const second=computed(()=>n.value>firstActEnd)
const visible=computed(()=>Array.from({length:chaptersPerAct},(_,i)=>{
  const number=i+1+(second.value?chaptersPerAct:0)
  const name=second.value?seaChapter(number,journey.value?.destination).name:chapters[i].name
  return {number,name,locked:(number-1)*chapterSize>=next.value}
}))
const emit=defineEmits<{select:[stage:number],practice:[]}>()
function continueJourney(){
  journal.value?.close()
  emit('select',next.value)
}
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
    <div class="land" :class="{sea:second}">
      <div class="top">
        <div>{{second?'Акт II':'Акт I'}} · {{actName(n)}}<h2>{{stage.chapterName}}</h2></div>
        <button @click="$emit('practice')">Тренировка</button>
      </div>
      <div v-if="journey?.destination" class="acts" role="group" aria-label="Акты">
        <button :aria-pressed="!second" @click="n=firstActEnd">Акт I</button>
        <button :aria-pressed="second" @click="n=next">Акт II · {{journey.destination==='coast'?'Побережье':'Горы'}}</button>
      </div>
      <div class="chapters" role="group" aria-label="Главы">
        <button v-for="chapter in visible" :key="chapter.number" :disabled="chapter.locked"
          :aria-label="'Глава '+chapter.number+(chapter.locked?' · закрыта':'')" :title="chapter.locked?'':chapter.name"
          :aria-pressed="stage.chapter===chapter.number" @click="chooseChapter(chapter.number-1)">
          {{chapter.number}}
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
        <button :disabled="completed<5" @click="read">Журнал</button>
      </div>
    </div>
    <article>
      <div class="top"><span>{{stage.kind}} {{stage.chapter}}–{{stage.local}}</span><span>{{n<=cleared?'Пройдено':'До 90 секунд'}}</span></div>
      <h2>{{stage.title}}</h2>
      <div class="foes">Ур. {{stage.level}} · {{stage.names.join(' · ')}}</div>
      <div v-if="stage.bonus">Здоровье первого врага +{{stage.bonus}}%</div>
      <div class="prize">{{n<=cleared?'Повторный бой без награды':rewardText(n)}}</div>
      <button class="go" @click="$emit('select',n)">Выбрать этап</button>
      <button v-if="n!==next" class="resume" @click="n=next">{{cleared===last?'К финалу':'К текущему этапу'}}</button>
      <p v-else-if="cleared===last">Море над облаками · Акт II завершён</p>
    </article>
    <dialog class="journal" ref="journal" aria-label="Журнал главы">
      <div class="top">
        <div>Глава {{stage.chapter}} · {{completed}}/{{chapterSize}}<h2>{{stage.chapterName}}</h2></div>
        <button aria-label="Закрыть журнал" @click="journal?.close()">×</button>
      </div>
      <p v-if="!teams">{{message}}</p>
      <template v-else>
        <Passage v-for="i in Math.floor(completed/5)" :key="offset+i*5" :stage="offset+i*5"
          :team="teams[offset+i*5]??[]" :progress="progress"/>
        <button v-if="offset+completed===cleared && next>cleared" class="go" @click="continueJourney">
          {{cleared===firstActEnd?'Начать акт II':'К текущему этапу'}}
        </button>
      </template>
    </dialog>
  </section>
</template>
<style scoped>
.land.sea{background:radial-gradient(ellipse at 90% 48%,#e99b673d,transparent 53%),linear-gradient(#0b2739,#124a60 48%,#091e2b)}
.land{padding:14px 18px 10px;background:linear-gradient(#041928ee, #102e3452 40%,#091e2b),var(--field) center/cover}
.top{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;color:#ffdd9f;text-shadow:0 2px 3px #001421}
h2{font:23px Georgia;margin:3px 0;color:#fff0cc}
button{border:1px solid #b39056;border-radius:12px;background:#0b2434dc;font:inherit;color:#ffe5ac;min-height:44px;padding:0 12px;cursor:pointer}
.chapters{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin-top:8px}
.acts{display:flex;gap:6px;margin-top:8px}
.acts button{flex:auto;padding:4px;font-size:13px}
.journal .go{display:block;margin:12px;width:calc(100% - 24px)}
.acts [aria-pressed=true],.chapters [aria-pressed=true]{border-color:#edc27a;background:#224644;color:#ffe5ab}
.chapters :disabled{opacity:.75;cursor:default}
button:disabled{opacity:.65;cursor:default}
dialog{width:min(94%,450px);max-height:90dvh;padding:0;background:#0d2432;color:#ffdf9d;border:1px solid #9e8054;border-radius:16px;overscroll-behavior:contain}
dialog::backdrop{background:#03101eca}
.journal .top{padding:12px 16px;background:linear-gradient(120deg,#1b4245,#10283a);position:sticky;top:0;border-bottom:1px solid #8f7755}
.journal .top button{font-size:23px;width:44px}
.journal>p{padding:12px}
.chapters button{padding:0}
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
