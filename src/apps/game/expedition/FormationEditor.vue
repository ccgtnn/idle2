<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Hero } from '../../../core/cast'
import { portrait } from '../../../core/gallery'
import { roster, starLabel, starColor } from '../../../modules/heroes'
import type { Progress } from '../../progress/session'
import { arrange, place, type Book, type Formation } from './formation'
import UpgradeSheet from './UpgradeSheet.vue'

const props = defineProps<{
  progress: Progress
  book: Book
  owned: Hero[]
  slots: Formation
  initial: number
  storageError: boolean
}>()
const emit = defineEmits<{change:[next:Formation]}>()
const query = ref('')
const selected = ref(props.initial)
const enhancing = ref(false)
const chosen = computed(()=>props.slots[selected.value])
const filled = computed(()=>props.slots.filter(Boolean).length)
const choices = computed(()=>{
  const term = query.value.trim().toLowerCase()
  if (!term) return props.owned
  return props.owned.filter(id=>
    [roster[id].name,roster[id].combatRole,roster[id].rarity].join(' ').toLowerCase().includes(term))
})
const row = (i:number)=>i<2?'Фронт':'Тыл'

function update(next:Formation) {
  selected.value = -1
  emit('change',next)
}
function select(i:number) {
  const prev = selected.value
  if (prev===i) selected.value = -1
  else if (prev<0) selected.value = i
  else if (props.slots[prev]) update(place(props.slots,i,props.slots[prev]))
  else if (props.slots[i]) update(place(props.slots,prev,props.slots[i]))
  else selected.value = i
}
function assign(id:Hero) {
  const from = props.slots.indexOf(id)
  if (selected.value>=0) update(place(props.slots,selected.value,id))
  else if (from>=0) selected.value = from
  else if (filled.value<5) update(place(props.slots,props.slots.indexOf(null),id))
}
</script>
<template>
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
  <UpgradeSheet v-if="enhancing && chosen" :hero="chosen" :progress="progress" @close="enhancing=false"/>
</template>
<style scoped>
.tools,.places,.roster button{display:flex;align-items:center;gap:8px}
button,input{color:#ffe8b7;border:1px solid #897252;background:#142f3c;border-radius:12px;min-height:44px;cursor:pointer;touch-action:manipulation}
.field{background:linear-gradient(#071b2af5,#08232891 46%,#091e2b),var(--field) center 44%/cover}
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
.gold{background:linear-gradient(#ffdfa0,#dfae68);border-color:#ffeeae;color:#182431;font-weight:bold}
button:disabled{opacity:.53;cursor:default}
@media(max-height:650px){
  .field{padding-block:4px}
  .legend{margin-top:3px}
  .places{margin-block:1px}
  .slot{min-height:72px;padding:2px 0}
  .slot img,.vacant{width:42px}
  .help{padding:4px 0}
  .slot b{font-size:13px}
}
</style>
