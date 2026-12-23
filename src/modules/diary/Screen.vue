<script setup lang="ts">
import {computed,ref} from 'vue'
import {day,clock} from '../../core/time'
import {initial,instant,sample} from './lab'
import Scout from './Scout.vue'
import {kinds,save,stages,summary,type Diary,type Entry} from './index'

const names={sleep:'Сон',training:'Тренировки',task:'Дела'}
const paths={
 sleep:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12M15 4h5l-5 6h5',
 training:'M2 10v4m3-8v12m3-10v8m0-4h8m0-4v8m3-10v12m3-8v4',
 task:'M20 12v8H4V4h11M9 10l4 4 9-10'
}
const tabs=['Сегодня','История','Развитие']
const tab=ref(0), rows=ref<Diary>([]), preview=ref(0)
const result=computed(()=>summary(rows.value,day(initial)))
const demo=computed(()=>summary(sample(preview.value),day(initial)))
const duration=(m:number)=>m? (m>=60?Math.floor(m/60)+' ч ':'')+(m%60?m%60+' мин':''):'—'
const kind=ref<Entry['kind']>(), editing=ref<number>(), error=ref('')
const title=ref(''),done=ref(true),minutes=ref(30)
const from=ref('00:30'),to=ref('08:30'),yesterday=ref(false)
function open(key:Entry['kind'],r?:Entry){
 kind.value=key;editing.value=r?.id;error.value=''
 title.value=r&&r.kind!=='sleep'?r.title:''
 done.value=r?.kind==='task'?r.done:true
 minutes.value=r?.kind==='training'?r.minutes:30
 from.value=r?.kind==='sleep'?clock(r.start):'00:30'
 to.value=r?.kind==='sleep'?clock(r.end):'08:30'
 yesterday.value=r?.kind==='sleep'&&r.start<instant(initial,'00:00',false)
}
function submit(){
 try{
  const key=kind.value!
  rows.value=save(rows.value,initial,key==='sleep'
   ?{kind:key,start:instant(initial,from.value,yesterday.value),end:instant(initial,to.value,false)}
   :key==='training'?{kind:key,title:title.value,minutes:minutes.value}
   :{kind:key,title:title.value,done:done.value},editing.value)
  kind.value=undefined
  tab.value=0
 }catch(e){error.value=(e as Error).message}
}
</script>

<template>
<main>
 <header><b>ФЕЛЛАРИЯ / 01</b><span>● Лаборатория</span></header>
 <nav v-if="!kind" class="tabs"><button v-for="(label,n) in tabs" :key="label" :aria-pressed="tab===n" @click="tab=n">{{label}}</button></nav>
 <nav v-else class="tabs"><button @click="kind=undefined">‹ Назад</button><h1>{{names[kind]}}</h1></nav>
 <div class="panel">
 <form v-if="kind" @submit.prevent="submit">
  <template v-if="kind==='sleep'">
   <label>Отбой<input type="time" required v-model="from"></label>
   <label><input type="checkbox" v-model="yesterday"> Накануне, 22 декабря</label>
   <label>Подъём сегодня<input type="time" required v-model="to"></label>
   <p>Сон учитывается в день подъёма. Смена суток в 04:00 Екб.</p>
  </template>
  <template v-else>
   <label>Название<input required maxlength="60" v-model="title" :placeholder="kind==='task'?'Прочитать главу':'Зарядка'"></label>
   <label v-if="kind==='training'">Минуты<input type="number" inputmode="numeric" min="1" max="1440" required v-model.number="minutes"></label>
   <label v-else><input type="checkbox" v-model="done"> Выполнено</label>
  </template>
  <p role="alert">{{error}}</p>
  <button class="gold">Сохранить</button><button type="button" @click="kind=undefined">Отмена</button>
 </form>
 <template v-else-if="tab===0">
  <div class="scan">
   <div>Дата<b>23 дек</b></div><Scout/><div>Екб<b>{{clock(initial)}}</b></div>
  </div>
  <h2>Дневник <span>Добавить</span></h2>
  <button v-for="k in kinds" :key="k" class="tile" @click="open(k)">
   <svg viewBox="0 0 24 24"><path :d="paths[k]"/></svg>{{names[k]}}
   <b>{{k==='task'?result.task+' / '+result.total:duration(result[k])}}</b><em>＋</em>
  </button>
  <p>Исправить запись можно в истории.</p>
 </template>
 <template v-else-if="tab===1">
  <h2>История</h2>
  <p v-if="!rows.length">Пока нет записей. Добавьте первую в разделе «Сегодня».</p>
  <button v-for="r in [...rows].reverse()" :key="r.id" @click="open(r.kind,r)">
   {{r.kind==='sleep'?'Сон · '+clock(r.start)+' – '+clock(r.end):r.title+' · '+(r.kind==='training'?duration(r.minutes):r.done?'Выполнено':'В плане')}}
   <span>{{r.date.slice(8)}} декабря · Изменить</span>
  </button>
 </template>
 <template v-else>
  <h2>Развитие</h2>
  <p>Пример дня. Ваши записи сохранятся при просмотре.</p>
  <nav><button v-for="(s,n) in stages" :key="s" :class="{on:preview===n}" @click="preview=n">{{n}} / 3</button></nav>
  <strong>{{stages[preview]}}</strong>
  <p v-for="k in kinds" :key="k" class="line">{{names[k]}}<b>{{k==='task'?demo.task:duration(demo[k])}}</b></p>
 </template>
 </div>
 <footer>
  <div class="line">Прогресс дня <div class="meter"><i v-for="n in 3" :key="n" :class="{lit:n<=result.stage}"></i></div><b>{{result.stage}} / 3</b></div>
  <aside>Тестовые данные · сброс при выходе</aside>
 </footer>
</main>
</template>
<style scoped src="./terminal.css"></style>
