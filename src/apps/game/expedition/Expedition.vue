<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import clearing from '../../fellaria.webp'
import forest from '../forest.webp'
import { castIds, type Hero } from '../../../core/cast'
import { portrait } from '../../../core/gallery'
import { roster, starLabel, starColor } from '../../../modules/heroes'
import { ExpeditionFight } from './review'
import Recap from './Recap.vue'
import Player from '../../../modules/battle/Player.vue'
import type { Progress } from '../../progress/session'
import { arrange, encounters, formationKey, place, restore, teamOf, training, type Book, type Formation } from './formation'

import UpgradeSheet from './UpgradeSheet.vue'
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
const query = ref('')
const choices = computed(()=>owned.value.filter(id=>
  [roster[id].name,roster[id].combatRole,roster[id].rarity].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())))
const storageError = ref(false)
const slots = ref<Formation>([null,null,null,null,null])
const selected = ref(-1)
const filled = computed(()=>slots.value.filter(Boolean).length)
const enhancing = ref(false)
const chosen = computed(()=>slots.value[selected.value])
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
  selected.value=index
  query.value=''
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
  selected.value = -1
}, {immediate:true})

function update(next:Formation) {
  if (details.value) details.value.scrollTop = 0
  slots.value = next
  selected.value = -1
  error.value = ''
  fight.value = undefined
  try {
    localStorage.setItem(formationKey,JSON.stringify(next))
    storageError.value = false
  } catch { storageError.value = true }
}
function select(i:number) {
  const prev = selected.value
  if (prev===i) selected.value = -1
  else if (prev<0) selected.value = i
  else if (slots.value[prev]) update(place(slots.value,i,slots.value[prev]))
  else if (slots.value[i]) update(place(slots.value,prev,slots.value[i]))
  else selected.value = i
}
function assign(id:Hero) {
  const from = slots.value.indexOf(id)
  if (selected.value>=0) update(place(slots.value,selected.value,id))
  else if (from>=0) selected.value = from
  else if (filled.value<5) update(place(slots.value,slots.value.indexOf(null),id))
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
const total = (x:number)=>Math.round(x).toLocaleString('ru')
const row = (i:number)=>i<2?'Фронт':'Тыл'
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
        <div v-for="side in [0,1]" :key="side" class="results">
          <h3>{{side?'Противник':'Ваш отряд'}}</h3>
          <div class="columns"><span>Боец</span><span>Урон</span><span>Лечение</span><span>Щиты</span></div>
          <div class="columns" v-for="u in fight.units.filter(x=>x.side===side)" :key="u.slot">
            <b>{{u.name}}</b><span>{{total(u.stats.damage)}}</span><span>{{total(u.stats.healing)}}</span><span>{{total(u.stats.absorb)}}</span>
          </div>
        </div>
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
      <template v-else>
        <div class="field">
          <div v-for="line in [[0,1],[2,3,4]]" :key="line[0]" class="rank">
            <div class="legend">{{row(line[0])}}</div>
            <div class="places">
              <button v-for="i in line" :key="i" class="slot" :aria-pressed="selected===i"
                :aria-label="row(i)+' '+(i+1)+' · '+(slots[i]?roster[slots[i]!].name:'Свободно')" @click="select(i)">
                <template v-for="id in [slots[i]]">
                  <template v-if="id && book[id]">
                    <img :src="portrait(id)" alt="">
                    <b>{{roster[id].name}}</b>
                    <span>Ур. {{book[id]!.level}} · <i :style="{color:starColor(book[id]!.stars)}">{{starLabel(book[id]!.stars)}}</i></span>
                  </template>
                  <template v-else><span class="vacant">＋</span><b>Место {{i+1}}</b></template>
                </template>
              </button>
            </div>
          </div>
        </div>
        <div class="tools">
          <b>{{chosen?'': 'Отряд · '}}{{filled}}/5</b>
          <button v-if="chosen" class="gold" @click="enhancing=true">Усилить</button>
          <button v-if="chosen" @click="update(place(slots,selected,null))">Убрать</button>
          <button v-else-if="selected>=0" @click="selected=-1">Отмена</button>
          <button @click="update(arrange(book))">Автосбор</button>
        </div>
        <p class="help">{{chosen?'Можно усилить бойца или выбрать замену внизу.':selected>=0?'Выберите другое место или героиню внизу.':'Выберите место, чтобы усилить или заменить бойца.'}}</p>
        <input v-if="owned.length>5" type="search" v-model="query" placeholder="Имя, класс или редкость" aria-label="Поиск героинь">
        <div class="roster">
          <button v-for="id in choices" :key="id" :aria-pressed="slots.includes(id)" @click="assign(id)"
            :disabled="selected<0 && filled===5 && !slots.includes(id)">
            <img :src="portrait(id)" alt="">
            <span><b>{{roster[id].name}}</b> · {{roster[id].rarity}}<br>{{roster[id].combatRole}} · Ур. {{book[id]!.level}} · <i :style="{color:starColor(book[id]!.stars)}">{{starLabel(book[id]!.stars)}}</i></span>
            <em>{{slots.includes(id)?row(slots.indexOf(id))+' '+(slots.indexOf(id)+1):'＋'}}</em>
          </button>
        </div>
        <p v-if="!choices.length">Нет совпадений</p>
        <p v-if="storageError">Не удалось сохранить расстановку на устройстве.</p>
      </template>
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
    <UpgradeSheet v-if="enhancing && chosen" :hero="chosen" :progress="progress" @close="enhancing=false"/>
  </dialog>
  <Player v-if="viewing && fight" :fight="fight" :cleared="finished" :replay="replay" v-model:speed="speed" @close="leave" @complete="complete"/>
</template>
<style scoped>
.expedition{width:min(100%,490px);height:100dvh;max-height:100dvh;max-width:100%;border:0;padding:0;color:#fff4da;background:#091e2b;font:14px/1.35 system-ui;container-type:inline-size}
.expedition[open]{display:flex;flex-direction:column}
.expedition::backdrop{background:#061420ed}
.head,.tools,.places,.roster button{display:flex;align-items:center;gap:8px}
.head{padding:max(7px,env(safe-area-inset-top)) 14px 7px;border-bottom:1px solid #916c40;background:linear-gradient(125deg,#193840,#091927)}
h1{flex:1;font:24px Georgia;margin:0}
button,input{color:#ffe8b7;border:1px solid #897252;background:#142f3c;border-radius:12px;min-height:44px;cursor:pointer;touch-action:manipulation}
.head button:first-child{border-radius:50%;font:30px Georgia;width:44px;padding:0}
.link{background:none;border:0}
.scroll{flex:1;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding-bottom:12px}
.scroll:has(.brief){padding-bottom:0}
.field,.empty{background:linear-gradient(#071b2afa,#08232866 46%,#091e2b),var(--clearing) center 44%/cover}
.field{background-image:linear-gradient(#071b2af5,#08232891 46%,#091e2b),var(--field)}
.field{padding:10px 12px 6px}
.legend{display:flex;gap:10px;align-items:center;justify-content:center;color:#ffdd9d;font-size:10px;letter-spacing:3px;text-transform:uppercase;text-shadow:0 1px 2px #04131c}
.legend:before,.legend:after{content:"";height:1px;width:22%;background:#dfbd778c}
.places{justify-content:center;gap:2%;margin:4px 0}
.slot{display:flex;flex-direction:column;align-items:center;justify-content:center;width:32%;font-size:12px;padding:4px 0;gap:2px;border-color:transparent;background:transparent;min-height:92px;text-shadow:0 2px 4px #000}
.slot img,.vacant{width:clamp(52px,15cqw,74px);aspect-ratio:1;object-fit:cover;object-position:50% 3%;border-radius:50%;box-shadow:0 0 0 2px #e7b976,0 0 0 4px #3f3124,0 4px 9px #0009;margin-bottom:3px}
.vacant{display:grid;place-items:center;color:#dfcd99;font:22px Georgia;background:#0a253894;border:1px dashed #f8d598;box-shadow:0 0 0 3px #102634aa}
.slot b{font:600 14px Georgia;color:#fff5da}
.slot span:not(.vacant){font-size:11px;color:#d4f8e6}
.slot[aria-pressed=true]{border-color:#fbe2ac;background:#2d675b92;box-shadow:inset 0 0 14px #cdd78d35}
.tools,.roster,input,.help{margin:0 12px}
.tools b{flex:1;font:17px Georgia}
.tools button{font-size:13px;min-height:44px;padding:5px 7px}
p{margin:12px;color:#c4ded9;text-align:center}
.help{padding:8px 0;font-size:12px}
input{width:calc(100% - 24px);margin-bottom:8px}
.roster{display:grid;gap:5px}
.roster button{background:#0e2937;text-align:left;color:#b6d0d7;font-size:12px;gap:11px;padding:6px 10px;border-color:#224452}
.roster button[aria-pressed=true]{border-color:#528f7f;background:linear-gradient(105deg,#174842,#0f2938)}
.roster img{width:43px;height:43px;object-fit:cover;object-position:50% 7%;border-radius:50%}
.roster em{margin-left:auto;color:#ffe1a6;white-space:nowrap;font-style:normal}
.roster b{color:#fff0ce;font-size:14px}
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
.results{margin:16px 12px}
.results h3{font:18px Georgia;margin:0 0 10px;color:#ffda98}
.columns{display:grid;grid-template-columns:1.4fr repeat(3,1fr);padding:7px 0;border-bottom:1px solid #28424b;font-size:clamp(11px,3.5cqw,14px);text-align:right;gap:3px;overflow-wrap:anywhere}
.columns :first-child{text-align:left}
.columns:first-of-type{font-size:12px;color:#abccc8}
@media(max-height:650px){
  .field{padding-block:4px}
  .head{padding-block:3px}
  .legend{margin-top:3px}
  .places{margin-block:1px}
  .slot{min-height:72px;padding:2px 0}
  .slot img,.vacant{width:42px}
  .help{padding:4px 0}
  .slot b{font-size:13px}
}
</style>
