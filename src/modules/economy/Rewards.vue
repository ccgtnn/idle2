<script setup lang="ts">
import {computed,ref,shallowRef} from 'vue'
import {localFile} from '../../core/local-file'
import {payout,readLog,settle,type Fact,type Kind,type Log} from './rewards'
const props=defineProps<{chapter:number}>()
const names={task:'Дело',sleep:'Сон',strength:'Силовая',pushups:'Отжимания',squats:'Приседания',abs:'Пресс'}
const exercises=['pushups','squats','abs'] as const
const storage=localFile('idle2.lab.economy.v1')
const log=shallowRef<Log>([])
const message=ref('Выберите событие для проверки')
let volatile=false
try{log.value=readLog(storage.read())}
catch{volatile=true}
const total=computed(()=>log.value.reduce((n,r)=>n+r.amount,0))
const day=ref(Number(log.value.at(-1)?.id.split('-')[1]??1))
const exercise=ref<typeof exercises[number]>('pushups')
const id=(kind:Kind)=>'demo-'+day.value+'-'+(kind==='task'?log.value.length+1:kind)
const done=computed(()=>log.value.reduce((n,r)=>r.id===id(exercise.value)?r.units:n,0))
function apply(fact:Fact){
 const result=settle(log.value,fact,props.chapter)
 if(!result.amount){message.value='Уже выдано · +0';return}
 if(!volatile){
  try{
   if(!storage.write(JSON.stringify(result.log))){
    message.value='Журнал изменён. Обновите страницу.';return
   }
  }catch{message.value='Ошибка записи. Награда не выдана.';return}
 }
 log.value=result.log
 message.value=names[fact.kind]+' · +'+result.amount+' ед. дерева'
}
function add(kind:Kind,units=1){apply({kind,id:id(kind),units})}
function nextDay(){day.value++;message.value='Новый тестовый день'}
</script>
<template>
<section>
 <div class="ledger">
  <small>ВЫДАНО ДРЕВЕСИНЫ · ОПЫТ</small>
  <strong data-paid>{{total.toLocaleString('ru-RU')}}</strong>
  <div role="status">{{message}}</div>
 </div>
 <div class="line"><b>День {{day}}</b><button @click="nextDay">Следующий день →</button></div>
 <p>Выполнить новое дело · важность</p>
 <nav><button v-for="w in [1,2,3]" :key="w" @click="add('task',w)">{{w}} · +{{payout('task',w,chapter)}}</button></nav>
 <nav><button @click="add('sleep')">Сон</button><button @click="add('strength')">Силовая</button></nav>
 <div class="training">
  <select aria-label="Упражнение" v-model="exercise"><option v-for="k in exercises" :key="k" :value="k">{{names[k]}}</option></select>
  <b>{{done}}</b><button v-for="n in [1,10]" :key="n" @click="add(exercise,done+n)">+{{n}}</button>
 </div>
 <h2>Квитанции</h2>
 <p v-if="!log.length">Здесь появятся выплаты за каждое событие.</p>
 <div v-for="(r,i) in log.slice().reverse()" :key="r.id+'-'+r.kind+'-'+r.units" class="receipt">
  <div><b>{{names[r.kind]}} {{r.kind==='task'?'×'+r.units:r.kind==='strength'||r.kind==='sleep'?'':r.from+' → '+r.units}}</b>
   <div>№{{log.length-i}} · День {{r.id.split('-')[1]}} · Глава {{r.chapter}}</div></div>
  <strong>+{{r.amount}}</strong>
  <button @click="apply(r)">Повтор</button>
 </div>
 <p>Тестовые события Pip-Boy. Награда сразу за новый результат. Повтор не даёт награды. {{volatile?'Журнал только на этот сеанс.':'Журнал хранится в этом браузере.'}}</p>
</section>
</template>
<style scoped>
.ledger{border:1px solid #527972;border-radius:14px;padding:14px 16px;background:radial-gradient(circle at 95% 10%,#387566,transparent 70%),#102a32}
.ledger strong{display:block;font:36px Georgia;color:#ffda95;margin:4px 0}
.ledger div{color:#a6ecda;font-size:14px}
p{margin:8px 0}
section nav:first-of-type button{color:#ffda95}
.training,.receipt{display:flex;gap:6px;align-items:center}
.training button{min-width:44px}
select{background:#102f37;color:inherit;border:1px solid #396165;padding:5px;font:14px system-ui;border-radius:9px;height:44px;min-width:0;flex:1}
.receipt{padding:8px 0;border-top:1px solid #34505a;font-size:14px}
.receipt>div{flex:1}
.receipt div div{font-size:12px;color:#a6d2cb}
.receipt button{font-size:13px}
h2{margin:15px 0 9px;font-size:22px}
</style>
