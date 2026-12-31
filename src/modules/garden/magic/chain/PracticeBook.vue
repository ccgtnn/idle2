<script setup lang="ts">
import {ref,computed} from 'vue'
import {art} from '../assets'
import {resources} from '../catalog'
import {secret,eye,hive,sail} from '../secrets'
import {rareId,wingNames} from '../rare'
import {surgePlan} from '../surge'
import {lessons,practiceGarden} from './practice'
import {hint,evaluate} from './puzzles'
import {linked,stepFor,type Step} from './rules'
import {storeRecord} from './records'
import ChainShell from './ChainShell.vue'
const props=defineProps<{records:(Step[]|null)[]}>()
const emit=defineEmits<{close:[],solved:[k:number,moves:Step[]]}>()
const shell=ref<InstanceType<typeof ChainShell>>()
const k=ref(Math.max(0,props.records.indexOf(null)))
const lesson=computed(()=>lessons[k.value])
const source=computed(()=>practiceGarden(k.value))
const steps=ref<Step[]>([]),item=ref(0),advice=ref(''),checked=ref(false),offline=ref(false)
const plan=computed(()=>evaluate(k.value,source.value,steps.value)!)
const nextLesson=computed(()=>props.records.indexOf(null))
const choices=computed(()=>{
 const s=plan.value.result,last=steps.value.at(-1)
 return s.beds.flatMap((p,i)=>{
  const form=secret(p?.mutation)
  if(!p||!form)return []
  const order=steps.value.findIndex(t=>t.i===i)
  const effect=surgePlan(s,i,item.value)
  const label=order>=0?'Шаг '+(order+1):p.stored<2?'Нужна подкормка':
   form.id===sail?s.cages[0].catches.length===3?'Ловушка полна':wingNames[rareId(p.bloom)]:
   form.id===eye?'+'+p.charges*5+' · '+resources[item.value]:
   form.id===hive?effect?.apply?'Подкормит соседей':'Соседи сыты':
   s.job?'Варок · '+Math.min(3,s.queue.length+1):'Очередь пуста'
  return [{i,form,order,label,blocked:!effect?.apply||order>=0||steps.value.length===lesson.value.moves,
    bonus:!!last&&linked(s,last.i,i)}]
 })
})
function select(n:number){
 k.value=n
 item.value=0
 steps.value=[]
 checked.value=false
 advice.value=''
 offline.value=false
 shell.value?.scrollUp()
}
function add(i:number){
 const step=stepFor(plan.value.result,i,item.value)
 if(!step||steps.value.length>=lesson.value.moves)return
 steps.value.push(step)
 advice.value=''
}
function guide(){
 const help=hint(k.value,source.value,steps.value)
 if(!help)return
 const {step,undo}=help
 advice.value=undo?(undo===1?'Отмени последний шаг.':'Отмени последние '+undo+' шага.')+' Затем запроси подсказку.':
  step?'Следующий ход · '+secret(step.mutation)?.name+' №'+(step.i+1)+(step.mutation===eye?' · '+resources[step.item]:''):
  'Все цели выполнены. Проверь цепочку.'
}
function check(){
 checked.value=true
 if(plan.value.won){
  offline.value=!storeRecord(k.value,steps.value)
  emit('solved',k.value,steps.value.slice())
 }else guide()
 shell.value?.scrollUp()
}
function review(){
 const record=props.records[k.value]
 if(!record)return
 steps.value=record.slice()
 checked.value=true
 shell.value?.scrollUp()
}
</script>
<template>
 <ChainShell ref="shell" :s="source" :title="lesson.title" :steps="steps" :size="lesson.moves" @close="emit('close')">
  <div class="lessons">
   <button v-for="(l,j) in lessons" :key="l.key" :aria-label="'Задача '+(j+1)+' · '+l.title" :aria-pressed="j===k"
    :class="{completed:records[j]}" @click="select(j)">{{j+1}}<span v-if="records[j]">✓</span></button>
  </div>
  <section v-if="checked" class="result" role="status">
   <div aria-hidden="true">{{'✦'.repeat(plan.score)}}{{'✧'.repeat(lesson.moves-1-plan.score)}}</div>
   <b>Связи · {{plan.score}} из {{lesson.moves-1}}</b>
   <p>{{plan.won?nextLesson<0?'Решены все шесть задач!':'Все цели выполнены.':advice}}</p>
   <small v-if="offline">Решение доступно только до выхода из раздела. Запись в браузер недоступна.</small>
   <small v-else>Тренировка не меняет твой сад.</small>
  </section>
  <p v-else>{{lesson.brief}}</p>
  <div class="goals" aria-live="polite" v-if="!checked||plan.goals.length>1">
   <span v-for="g in (checked?plan.goals.slice(1):plan.goals)" :key="g.name" :class="{done:g.got>=g.need}">{{g.name}} {{g.got}}/{{g.need}}</span>
  </div>
  <template v-if="!checked">
   <label v-if="lesson.materials" class="selector">Ресурс для Ока
    <select v-model="item" @change="advice=''">
     <option v-for="(name,id) in resources" :key="id" :value="id">{{name}}</option>
    </select>
   </label>
   <div class="puzzle" :class="{compact:choices.length>4}">
    <button v-for="v in choices" :key="v.i" :aria-label="'Добавить '+v.form.name+' '+(v.i+1)"
     :class="{linked:v.bonus&&!v.blocked,used:v.order>=0}" :disabled="v.blocked" @click="add(v.i)">
     <img :src="art('mutation',v.form.id)" alt="">
     <span>{{v.order>=0?'✓ '+(v.order+1):'№'+(v.i+1)}}</span>
     <b>{{v.form.name}}</b><small>{{v.label}}</small>
    </button>
   </div>
   <small class="note">Золотая рамка отмечает связь. За неё оба соседа восстанавливаются на 15 с быстрее.</small>
   <button v-if="records[k]" class="secondary wide" @click="review">Моё решение</button>
  </template>
  <ol v-if="steps.length">
   <li v-for="(step,j) in steps" :key="step.i">
    <b>№{{step.i+1}} · {{secret(step.mutation)?.name}}</b>
    <small>{{step.text}}</small>
    <small v-if="checked">Повтор через {{60-plan.saved[j]}} с · Урожай через {{90-plan.saved[j]}} с</small>
   </li>
  </ol>
  <template #controls>
   <div v-if="checked">
    <button class="secondary" @click="select(k)">Ещё раз</button>
    <button v-if="!plan.won" class="primary" @click="checked=false">Исправить</button>
    <button v-else-if="nextLesson>=0" class="primary" @click="select(nextLesson)">Следующая</button>
    <button v-else class="primary" @click="emit('close')">К атласу</button>
   </div>
   <template v-else>
    <small v-if="advice" role="status" class="bonus">{{advice}}</small>
    <div>
     <button class="secondary" :disabled="!steps.length" aria-label="Отменить шаг" @click="steps.pop();advice=''">Назад</button>
     <button class="secondary" @click="guide">Подсказка</button>
     <button class="primary" :disabled="!steps.length" aria-label="Проверить цепочку" @click="check">Проверить</button>
    </div>
   </template>
  </template>
 </ChainShell>
</template>
<style scoped>
.lessons,.goals,.selector{display:flex;align-items:center;gap:5px;margin:5px 0 8px}
.lessons button{position:relative;flex:1;background:#142a26;color:#e1d6c3;border:1px solid #a2b68855;border-radius:10px;min-height:34px;padding:2px;font-size:14px}
.lessons .completed{color:#b1edb4}
.lessons span{position:absolute;font-size:10px;right:4px;top:1px}
.lessons button[aria-pressed=true]{color:#21382b;background:#f5d590}
.goals{flex-wrap:wrap;gap:4px}
.goals span{padding:4px 7px;background:#182423;color:#ffdfa1;border-radius:9px;font-size:12px}
.goals .done{background:#31513d;color:#bdffcc}
.selector{justify-content:space-between;font-size:13px}
.selector select{width:54%;min-height:34px;border:1px solid #ccb686;background:#1b312d;color:#ffe4a9;padding:6px;border-radius:9px}
.puzzle{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.puzzle button{position:relative;background:radial-gradient(ellipse at center top,#426343,#102b27);border:1px solid #759c79a3;border-radius:14px;padding:3px 0 6px}
.puzzle img{width:62%;height:clamp(48px,10dvh,86px);object-fit:contain;display:block;margin:auto}
.puzzle.compact img{height:clamp(36px,6.2dvh,55px)}
.puzzle span{font:12px system-ui;position:absolute;top:5px;right:5px;background:#0f2926dd;color:#fbe6b7;border-radius:8px;padding:1px 4px}
.puzzle b{display:block;font:15px Georgia,serif;color:#ffe1a5}
.puzzle button small{font-size:11px;line-height:1.2}
.puzzle .linked{border-color:#ffd987;box-shadow:inset 0 0 10px #e9c87542}
.puzzle button.used:disabled{background:#332b3e;opacity:1}
.puzzle .used span{background:#ffdd93;color:#1d342a}
.result{text-align:center;border-radius:12px;padding:12px;background:#182d26}
.result>div{color:#ffda88;font-size:25px;letter-spacing:6px}
.result b{font:20px Georgia,serif;color:#ffda88}
.note{margin:7px 0}
@media(max-width:365px){.puzzle b{font-size:14px}.lessons span{right:2px}}
@media(max-height:720px){
 .lessons{margin:2px 0 5px}
 .lessons button{min-height:30px}
 .goals,.selector{margin:4px 0}
 .goals span{font-size:11px;padding:3px 6px}
 .puzzle.compact{gap:5px}
 .puzzle.compact button{display:grid;grid-template-columns:31% 1fr;align-items:center;min-height:52px;padding:3px 2px}
 .puzzle.compact img{grid-row:1/3;width:100%;height:38px}
 .puzzle.compact b{align-self:end;line-height:1.05;font-size:13px}
 .puzzle.compact button small{align-self:start;line-height:1.1;margin-top:3px}
 .puzzle.compact span{left:2px;right:auto;top:auto;bottom:1px;font-size:10px;line-height:1.1}
}
</style>
