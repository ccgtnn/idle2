<script setup lang="ts">
import {computed,ref} from 'vue'
import type {Grove} from '../state'
import type {Action} from '../useGrove'
import {dose,blendName} from '../experiments/catalog'
import {moves,replay} from '../trial/battle'
import DoseEffect from '../experiments/DoseEffect.vue'
import TrialScene from '../trial/TrialScene.vue'
import MoveChoices from '../trial/MoveChoices.vue'
import {hint,measure,submit} from './rules'
import {studies} from './catalog'
const p=defineProps<{s:Grove,act:Action,k:number,slot:number}>()
const emit=defineEmits<{back:[]}>()
const task=studies[p.k],sample=dose(p.slot)!
const actions=ref<number[]>([])
const run=computed(()=>replay(task.foe,sample,actions.value))
const status=computed(()=>measure(p.k,run.value.b,run.value.log))
const advice=ref('')
function play(i:number){
 advice.value=''
 if(i===-1)actions.value.pop()
 else if(run.value.b.result==='fight')actions.value.push(i)
}
function help(){
 const pick=hint(p.k,p.slot,actions.value)
 advice.value=pick?moves[pick.move].name+' · Цель достижима на ходу '+pick.turn+'.':'Из этой позиции цель недостижима. Отмени ход.'
}
function claim(){
 if(p.act(()=>submit(p.s,p.k,{slot:p.slot,actions:actions.value}),'Отчёт принят. Награда получена.','Проверь запас смеси и место для награды.'))emit('back')
}
</script>
<template>
 <div class="study-fight">
  <div class="goal"><b>{{task.name}} · {{status.text}}</b>{{task.goal}}.</div>
  <small>{{blendName(sample)}} · <DoseEffect :sample="sample"/></small>
  <TrialScene :plants="null" :battle="run.b" :max="run.s.hp" :foe="task.foe" :last="run.log.at(-1)"/>
  <template v-if="run.b.result==='fight'">
   <MoveChoices :plants="null" :b="run.b" :stats="run.s" :foe="task.foe" @play="play"/>
   <button class="secondary wide" @click="help">Подсказка по заданию</button>
   <small role="status" v-if="advice">{{advice}}</small>
  </template>
  <button v-else-if="status.done" class="primary wide" @click="claim">Сдать 1 флакон и забрать награду</button>
  <p v-else class="hint">{{run.b.result==='won'?'Победа без выполнения цели.':'Цель не достигнута.'}} Флакон сохранён.</p>
  <div class="tools">
   <button class="secondary" :disabled="!actions.length" @click="play(-1)">Отменить ход</button>
   <button class="secondary" @click="actions=[];advice=''">Сначала</button>
   <button class="secondary" @click="emit('back')">К заданию</button>
  </div>
  <small>При выходе бой сбросится. Смесь расходуется только при сдаче.</small>
 </div>
</template>
<style scoped>
.goal{font-size:14px;line-height:1.4;padding:8px 11px;background:#18352a;border-radius:11px;border:1px solid #b9945659}
.tools{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:8px}
.tools button{font-size:12px;padding:7px 3px}
.wide{margin-top:7px;white-space:normal}
</style>
