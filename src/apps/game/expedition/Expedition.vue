<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import clearing from '../../fellaria.webp'
import forest from '../forest.webp'
import { castIds } from '../../../core/cast'
import FormationEditor from './FormationEditor.vue'
import FightStats from './FightStats.vue'
import { ExpeditionFight } from './review'
import Recap from './Recap.vue'
import Player from '../../../modules/battle/Player.vue'
import type { Progress } from '../../progress/session'
import { arrange, encounters, formationKey, restore, teamOf, training, type Book, type Formation } from './formation'

import Briefing from './Briefing.vue'
import Passage from './Passage.vue'
import {chapterSize,firstActEnd,assaultStage,nextStage} from '../../progress/campaign'
import Chapter from './Chapter.vue'
import { challenge, point, rewardText } from './river'

const props = defineProps<{progress:Progress}>()
const emit = defineEmits<{close:[]; notifications:[]; crew:[name:'Героини'|'Алтарь']}>()
const panel = ref<HTMLDialogElement>()
const { current, warning } = props.progress
const book = computed<Book>(()=>current.value?.party?.book ?? {})
const owned = computed(()=>castIds.filter(id=>book.value[id]))
const storageError = ref(false)
const slots = ref<Formation>([null,null,null,null,null])
const initialSlot = ref(-1)
const filled = computed(()=>slots.value.filter(Boolean).length)
const encounter = ref(0)
const foe = computed(()=>encounters[encounter.value])
const speed = ref(2)
const manual = ref(false)
const error = ref('')
const fight = shallowRef<ExpeditionFight>()
const viewing = ref(false)
const report = ref(false)
const replay = ref(false)
const details = ref<HTMLElement>()

const screen = ref<'overview'|'map'|'editor'>('overview')
const mode = ref<'story'|'training'>('story')
const cleared = computed(()=>current.value?.campaignStage ?? 0)
const finished=computed(()=>cleared.value>=firstActEnd)
const pendingChoice=computed(()=>cleared.value===firstActEnd&&!current.value?.destination ||
  cleared.value===assaultStage&&!current.value?.assault)
const winningTeam=computed(()=>fight.value?.input.teams[0].flatMap(u=>u?[u.id]:[])??[])
const next = computed(()=>nextStage(current.value??{}))
const stage = ref(next.value)
watch(next,n=>{ if (!fight.value) stage.value=n })
const mission = computed(()=>mode.value==='story' ? point(stage.value,current.value) : undefined)
const saving = ref(false)
const paid = ref(false)
function show(view:typeof screen.value) {
  screen.value = view
  error.value = ''
  if (details.value) details.value.scrollTop = 0
}
function edit(index=-1) {
  report.value=false
  initialSlot.value=index
  show('editor')
}
function open(n?:number) {
  if (!n || mode.value!=='story' || stage.value!==n) fight.value = undefined
  mode.value = n ? 'story' : 'training'
  if (n) stage.value = n
  show('overview')
}
const map=ref<InstanceType<typeof Chapter>>()
async function showFinal(){
  open(cleared.value)
  show('map')
  await nextTick()
  await map.value?.showEnding()
}
function back() {
  if (saving.value) return
  if (report.value) {
    report.value = false
    if (mission.value && stage.value<=cleared.value) open(next.value)
    else show('overview')
  } else if (screen.value!=='overview') show('overview')
  else if (mode.value==='training') open(stage.value)
  else emit('close')
}
async function complete() {
  const battle = fight.value
  if (!mission.value || battle?.outcome!=='A' || replay.value || saving.value || stage.value<=cleared.value) return
  saving.value = true
  error.value = ''
  try { paid.value = !!(await props.progress.victory(stage.value,battle.input)) }
  catch (e) { error.value = 'Победа не сохранена. '+String(e) }
  finally { saving.value = false }
}

onMounted(()=>panel.value?.showModal())
watch(book,()=>{
  if (fight.value?.outcome==='playing') fight.value=undefined
})
watch(()=>owned.value.join(','), ids=>{
  if (!ids.length) return
  let saved:unknown
  try { saved = JSON.parse(localStorage.getItem(formationKey) ?? 'null') }
  catch { saved = null }
  const loaded = restore(book.value,saved)
  slots.value = loaded.some(Boolean) || (Array.isArray(saved) && saved.length===5 && saved.every(v=>v===null))
    ? loaded : arrange(book.value)
}, {immediate:true})

function update(next:Formation) {
  if (details.value) details.value.scrollTop = 0
  slots.value = next
  error.value = ''
  fight.value = undefined
  try {
    localStorage.setItem(formationKey,JSON.stringify(next))
    storageError.value = false
  } catch { storageError.value = true }
}
function start(again=false) {
  error.value = ''
  try {
    paid.value = false
    const input = again && fight.value ? structuredClone(fight.value.input)
      : mission.value ? challenge(stage.value,teamOf(book.value,slots.value,current.value?.forge?.items),manual.value,[],current.value)
      : training(book.value,slots.value,encounter.value,manual.value,crypto.getRandomValues(new Uint32Array(1))[0],current.value?.forge?.items)
    fight.value = new ExpeditionFight(input)
    if(mission.value){
      const names=mission.value.names
      for(const unit of fight.value.units)if(unit.side)unit.name=names[unit.slot]
    }
    replay.value = again
    report.value = false
    viewing.value = true
  } catch (e) { error.value = String(e) }
}
function leave() {
  viewing.value = false
  if (fight.value?.outcome !== 'playing') {
    report.value = true
    if (details.value) details.value.scrollTop = 0
  }
}
watch([encounter,manual],()=>{ fight.value=undefined })
</script>
<template>
  <dialog ref="panel" class="expedition" :style="{'--field':'url('+forest+')','--clearing':'url('+clearing+')'}" aria-label="Поход" @cancel.prevent="back()">
    <div class="head">
      <button aria-label="Назад" @click="back()">‹</button>
      <h1>{{report?'Вклад за бой':screen==='editor'?'Ваш отряд':screen==='map'?'Карта главы':mission?'Поход':'Тренировка'}}</h1>
      <template v-if="!report && owned.length && screen==='overview' && mission">
        <button class="link" @click="open()">Тренировка</button>
        <button class="map-link" @click="show('map')">Карта</button>
      </template>
      <button v-else-if="!report && screen!=='map'" class="link" @click="$emit('crew','Героини')">Коллекция</button>
    </div>
    <div ref="details" class="scroll">
      <template v-if="report && fight">
        <Passage v-if="mission && paid && stage%5===0" :stage="stage" :team="winningTeam" :progress="progress"/>
        <Recap :fight="fight" :owned="owned.length" :title="mission?.title ?? foe.name" @edit="edit"/>
        <p v-if="mission && paid && stage%chapterSize===0">Глава {{mission.chapter}} пройдена</p>
        <FightStats :fight="fight"/>
        <p v-if="!mission">Тренировка · без наград и расхода ресурсов</p>
        <p v-else-if="saving" role="status">Сохраняем победу…</p>
        <template v-else-if="paid">
          <p role="status">Получено · {{rewardText(stage)}}</p>
        </template>
        <p v-else-if="replay || stage<=cleared">Повтор · без награды</p>
      </template>
      <p v-else-if="!current">{{warning || 'Загружаем коллекцию…'}}</p>
      <div v-else-if="!owned.length" class="empty">
        <h2>Соберите отряд</h2>
        <p><template v-if="!current.starterClaimed">В уведомлениях вас ждёт стартовый подарок на два призыва по 10.</template><template v-else>Призовите первую героиню на Алтаре. Для первого боя достаточно одной.</template></p>
        <button v-if="!current.starterClaimed" class="gold" @click="$emit('notifications')">К уведомлениям</button>
        <button :class="{gold:current.starterClaimed}" @click="$emit('crew','Алтарь')">К алтарю</button>
      </div>
      <Chapter ref="map" :progress="progress" v-else-if="screen==='map'" :cleared="cleared" :selected="stage" @select="open" @practice="open()"/>
      <Briefing :items="current?.forge?.items" v-else-if="screen==='overview'" :slots="slots" :book="book" :mission="mission"
        :cleared="cleared" v-model:encounter="encounter" @edit="edit"/>
      <FormationEditor v-else :progress="progress" :owned="owned" :book="book" :slots="slots"
        :initial="initialSlot" :storage-error="storageError" @change="update"/>
    </div>
    <p v-if="error" role="alert">{{error}}</p>
    <div class="bottom" v-if="owned.length && screen!=='map'">
      <template v-if="report">
        <button v-if="mission && error && fight?.outcome==='A' && !replay" @click="complete">Сохранить победу</button>
        <button v-else :disabled="saving" @click="start(true)">Повтор</button>
        <button :disabled="saving" class="gold" @click="back">{{mission && stage<=cleared && next!==stage?(mission.local===chapterSize && stage+1===next?'К главе '+(mission.chapter+1):'Следующий этап'):'К подготовке'}}</button>
      </template>
      <button v-else-if="screen==='editor'" class="gold done" @click="back">Готово</button>
      <template v-else>
        <button v-if="mission && pendingChoice" class="done gold" @click="showFinal">{{cleared===firstActEnd?'Выбрать путь':'План штурма'}}</button>
        <div class="options">
          <button class="auto" role="switch" aria-label="Автоульты" :aria-checked="!manual" :disabled="fight?.outcome==='playing'" @click="manual=!manual">
            <i></i>Автоульты
          </button>
          <div class="pace" role="group" aria-label="Скорость боя">
            <button v-for="rate in finished?[1,2,4]:[1,2]" :key="rate" :aria-pressed="speed===rate" @click="speed=rate">×{{rate}}</button>
          </div>
        </div>
        <span class="timer">{{filled?'До 90 секунд':'Отряд пуст'}}</span>
        <button v-if="!filled" class="gold" @click="edit()">Собрать отряд</button>
        <button v-else-if="fight?.outcome==='playing'" class="gold" @click="viewing=true">Продолжить</button>
        <button v-else class="gold" :disabled="!filled" @click="start()">В бой</button>
      </template>
    </div>
  </dialog>
  <Player v-if="viewing && fight" :fight="fight" :cleared="finished" :replay="replay" v-model:speed="speed" @close="leave" @complete="complete"/>
</template>
<style scoped>
.expedition{width:min(100%,490px);height:100dvh;max-height:100dvh;max-width:100%;border:0;padding:0;color:#fff4da;background:#091e2b;font:14px/1.35 system-ui;container-type:inline-size}
.expedition[open]{display:flex;flex-direction:column}
.expedition::backdrop{background:#061420ed}
.head{display:flex;align-items:center;gap:8px}
.head{padding:max(7px,env(safe-area-inset-top)) 14px 7px;border-bottom:1px solid #916c40;background:linear-gradient(125deg,#193840,#091927)}
h1{flex:1;font:24px Georgia;margin:0}
button{color:#ffe8b7;border:1px solid #897252;background:#142f3c;border-radius:12px;min-height:44px;cursor:pointer;touch-action:manipulation}
.head button:first-child{border-radius:50%;font:30px Georgia;width:44px;padding:0}
.link{background:none;border:0}
.scroll{flex:1;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding-bottom:12px}
.scroll:has(.brief){padding-bottom:0}
.empty{background:linear-gradient(#071b2afa,#08232866 46%,#091e2b),var(--clearing) center 44%/cover}
p{margin:12px;color:#c4ded9;text-align:center}
i{font-style:normal}
.bottom{display:grid;grid-template-columns:1fr 1.45fr;gap:6px 10px;border-top:1px solid #ad8d59;padding:7px 12px max(10px,env(safe-area-inset-bottom));background:#0a1929}
h1{white-space:nowrap}
.map-link{padding:0 13px;background:#163836}
.done,.options{grid-column:1/-1}
.options,.auto,.pace{display:flex;align-items:center}
.options{justify-content:space-between;border-bottom:1px solid #34505c;padding-bottom:4px}
.auto{background:none;border:0;gap:9px;padding:0;color:#f5ecd7}
.auto i{width:36px;height:21px;border-radius:14px;background:#506477;padding:3px;box-sizing:border-box}
.auto i:after{content:'';display:block;width:15px;height:15px;border-radius:50%;background:white}
.auto[aria-checked=true] i{background:#2a907a}
.auto[aria-checked=true] i:after{margin-left:auto}
.pace{gap:4px}
.pace button{width:46px;background:transparent;border-color:transparent;color:#b5c8ce}
.pace button[aria-pressed=true]{color:#ffdc9f;border-color:#ac8852;background:#203944}
.timer{align-self:center;text-align:center;font-size:13px;color:#ccdfdf}
.bottom .gold{font-weight:700;font-size:16px}
@media(max-height:650px){.bottom{gap:4px 8px;padding-top:2px}.options{padding-bottom:2px}}
.gold{background:linear-gradient(#ffdfa0,#dfae68);border-color:#ffeeae;color:#182431;font-weight:bold}
button:disabled{opacity:.53;cursor:default}
.empty{text-align:center;min-height:100%;padding:25dvh 10px 28px;text-shadow:0 2px 4px #000}
.empty p{background:#061f2ad9;padding:16px;border-radius:14px;color:#fff4da}
.empty button{width:68%;margin-bottom:10px}
@media(max-height:650px){.head{padding-block:3px}}
</style>
