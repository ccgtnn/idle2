<script setup lang="ts">
import {computed,ref,watch,nextTick} from 'vue'
import {clock} from '../../core/time'
import {instant} from './instant'
import type {Session} from './journal'
import type {Component} from 'vue'
import Signal from './Signal.vue'
import DayTasks from './DayTasks.vue'
import TimeField from './TimeField.vue'
import {terminalAudio} from './sound'
import Calendar from './Calendar.vue'
import {noon,previousDate} from '../../core/calendar'
import {label,sleepTime} from './calendar'
import type {Training} from './training'
import Workout from './Training.vue'
import ReloadDiary from './ReloadDiary.vue'
import History from './History.vue'
import {poorSleepBelow} from './status'
import Scout from './Scout.vue'
import {levels,type Importance,kinds,save,summary,type Diary,type Entry} from './index'

const names={sleep:'Сон',training:'Тренировки',task:'Дела'}
const paths={
 sleep:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12M15 4h5l-5 6h5',
 training:'M2 10v4m3-8v12m3-10v8m0-4h8m0-4v8m3-10v12m3-8v4',
 task:'M20 12v8H4V4h11M9 10l4 4 9-10'
}
const props=defineProps<{today:string,now:()=>number,session:Session,
 extra?:{title:string,panel:Component},home?:()=>void,backup?:Component}>()
const selected=ref(props.today),calendarOpen=ref(false)
const tabs=computed(()=>[selected.value===props.today?'Сегодня':'День','История',...(props.extra?[props.extra.title]:[])])
const store=props.session
const tab=ref(0), rows=ref<Diary>(store.rows)
const original=ref(store.original)
const draft=ref(false)
const status=ref(store.notice??(store.future?'Новая версия дневника · скачайте исходный файл в истории':store.blocked?'Только сеанс · хранилище недоступно':
 original.value!==null?'Только сеанс · восстановите копию в истории':'Автосохранение на устройстве'))
let sequence=0,lastId=store.lastId??0
const restoring=ref(false)
const canReload=ref(false),backupKey=ref(0)
async function reload(){
 if(!store.reload||restoring.value)return
 restoring.value=true
 try{
  const saved=await store.reload()
  rows.value=saved.rows
  lastId=saved.lastId
  draft.value=canReload.value=false
  backupKey.value++
  status.value='Актуальные записи загружены'
 }catch(e){status.value=(e as Error).message}
 finally{restoring.value=false}
}
function commit(next:Diary,restore=false){
 canReload.value=false
 const request=++sequence
 if(!restore){
  rows.value=next
  lastId=Math.max(lastId,next.at(-1)?.id??0)
 }
 function finish(problem:string){
  if(request!==sequence)return problem
  canReload.value=!!problem
  status.value=problem||'Сохранено на устройстве'
  if(restore){
   restoring.value=false
   if(problem)return problem
   rows.value=next
   lastId=Math.max(lastId,next.at(-1)?.id??0)
   original.value=null
  }
  draft.value=!!problem
  return problem
 }
 const result=store.persist(next,restore)
 if(typeof result==='string')return finish(result)
 restoring.value=restore
 status.value='Сохранение…'
 return result.then(finish)
}
function restore(next:Diary){return commit(next,true)}
const anchor=computed(()=>noon(selected.value))
const marked=computed(()=>new Set(rows.value.map(r=>r.date)))
const result=computed(()=>summary(rows.value,selected.value))
const tasks=computed(()=>rows.value.filter((r):r is Extract<Entry,{kind:'task'}>=>
 r.kind==='task'&&r.date===selected.value).reverse())
const panel=ref<HTMLElement>()
const workoutKey=ref(0)
function changeTraining(data:Training){
 try{commit(save(rows.value,anchor.value,data,undefined,lastId))}
 catch(e){
  status.value=(e as Error).message
  workoutKey.value++ // Revert native controls when no row could be created.
 }
}
function toggleTask(t:Extract<Entry,{kind:'task'}>){
 commit(save(rows.value,anchor.value,{kind:'task',title:t.title,importance:t.importance,done:!t.done},t.id))
}
function choose(date:string){
 selected.value=date
 calendarOpen.value=false
 tab.value=0
}
watch(()=>props.today,(next,old)=>{
 // A workout saves each digit. Never split one edit across two calendar dates.
 if(selected.value!==old||kind.value||calendarOpen.value)return
 if(panel.value?.querySelector('input[inputmode="numeric"]:focus'))return
 selected.value=next
})
const duration=(m:number)=>m? (m>=60?Math.floor(m/60)+' ч ':'')+(m%60?m%60+' мин':''):'—'
const kind=ref<Entry['kind']>(), editing=ref<number>(), error=ref('')
const title=ref(''),done=ref(false),importance=ref<Importance>(1)
const from=ref('00:30'),to=ref('08:30')
const audible=ref(true),transition=ref(0)
const sound=terminalAudio()
function feedback(event:MouseEvent){
 const target=event.target as HTMLElement
 if(target.closest('.sound'))return
 const button=target.closest('button')
 if(!button&&!target.matches('input[type=checkbox]'))return
 const switching=!!button?.matches('.tabs [aria-pressed=false]')
 if(switching)transition.value++
 if(audible.value)sound(switching)
}
function toggleAudio(){
 audible.value=!audible.value
 if(audible.value)sound(false)
}
const yesterday=computed(()=>from.value>to.value)
function open(key:Entry['kind'],r?:Entry){
 if(r)selected.value=r.date
 if(key==='sleep')r??=result.value.night
 kind.value=key;editing.value=r?.id;error.value=''
 title.value=r?.kind==='task'?r.title:''
 done.value=r?.kind==='task'?r.done:false
 importance.value=r?.kind==='task'?r.importance:1
 from.value=r?.kind==='sleep'?clock(r.start):'00:30'
 to.value=r?.kind==='sleep'?clock(r.end):'08:30'
}
function submit(){
 try{
  const key=kind.value
  if(!key)return
  if(key==='training')return
  if(key==='sleep'){
   if(!from.value||!to.value)throw Error('Укажите время отбоя и подъёма')
   if(from.value===to.value)throw Error('Отбой и подъём не могут совпадать')
   const start=instant(anchor.value,from.value,yesterday.value)
   const end=instant(anchor.value,to.value,false)
   const now=props.now()
   if(end>now)throw Error('Подъём ещё не наступил')
   commit(save(rows.value,now,{kind:key,start,end},editing.value,lastId))
  }else{
   commit(save(rows.value,anchor.value,{kind:key,title:title.value,done:done.value,importance:importance.value},editing.value,lastId))
  }
  kind.value=undefined
  tab.value=0
  if(key==='task'){
   const id=editing.value??rows.value.at(-1)?.id
   nextTick(()=>panel.value?.querySelector('[data-task="'+id+'"]')?.scrollIntoView({block:'nearest'}))
  }
 }catch(e){error.value=(e as Error).message}
}
</script>

<template>
<Signal/>
<main :inert="restoring" @click.capture="feedback" :class="{tuning:transition>0}">
 <div v-if="tab===0&&!kind" class="beam" aria-hidden="true"></div>
 <div v-if="transition" :key="transition" class="static" @animationend.self="transition=0" aria-hidden="true"></div>
 <header><button v-if="home" class="home" @click="home">‹ Поляна</button><b v-else>Pip-Boy</b>
  <button class="sound" :aria-pressed="audible" aria-label="Звук" @click="toggleAudio">
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3Z"/>
    <path v-if="audible" d="M15 8q4 4 0 8m3-11q7 7 0 14"/><path v-else d="m15 9 6 6m0-6-6 6"/></svg>
  </button>
  <span>● {{tab===2?'Обзор':'Дневник'}}</span></header>
 <nav v-if="!kind" class="tabs"><button v-for="(label,n) in tabs" :key="label" :aria-pressed="tab===n" @click="tab=n">{{label}}</button></nav>
 <nav v-else class="tabs"><button @click="kind=undefined">‹ Назад</button><h1>{{names[kind]}}</h1></nav>
 <div class="panel" ref="panel">
 <form v-if="kind" @submit.prevent="submit">
  <template v-if="kind==='sleep'">
   <TimeField caption="Отбой" :date="label(yesterday?previousDate(selected):selected)" v-model="from"/>
   <TimeField caption="Подъём" :date="label(selected)" v-model="to"/>
   <p>Если время отбоя позже подъёма, отбой относится к предыдущему дню. Цель 23:00–09:00, минимум 7 ч. Ниже {{poorSleepBelow}} баллов — плохой сон.</p>
  </template>
  <template v-else>
   <label>Название · {{label(selected)}}<input required maxlength="60" v-model="title" @keydown.enter.prevent="submit" :placeholder="kind==='task'?'Прочитать главу':'Зарядка'"></label>
   <p>Важность дела</p>
   <nav aria-label="Важность"><button v-for="n in levels" :key="n" type="button" :class="{on:importance===n}" :aria-pressed="importance===n" @click="importance=n">{{n}}</button></nav>
   <label><input type="checkbox" v-model="done"> Выполнено</label>
  </template>
  <p role="alert">{{error}}</p>
  <button type="button" class="gold" @click="submit">Сохранить</button><button type="button" @click="kind=undefined">Отмена</button>
 </form>
 <template v-else-if="tab===0">
  <div class="scan" :class="{compact:tasks.length>1}">
   <div class="date">
    <button class="pick" aria-haspopup="dialog" :aria-label="'Выбрать дату · '+selected" @click="calendarOpen=true">Дата ▾<b>{{label(selected,true)}}</b></button>
    <button v-if="selected!==today" class="today" @click="choose(today)">Сегодня</button>
   </div>
   <Scout :state="result.character"/>
   <div>Сон<b class="sleep-time">{{sleepTime(result.sleep)}}</b></div>
  </div>
  <Calendar v-if="calendarOpen" :today="today" :selected="selected" :marked="marked" @close="calendarOpen=false" @choose="choose"/>
  <h2>Дневник <span>Вес дел · {{result.rewardWeight}}</span></h2>
  <template v-for="k in kinds" :key="k">
  <Workout v-if="k==='training'" :value="result.training" :key="workoutKey" @change="changeTraining"/>
  <button v-else class="tile"  @click="open(k)">
   <svg viewBox="0 0 24 24"><path :d="paths[k]"/></svg><div>{{names[k]}}<span class="times" v-if="k==='sleep'&&result.night">{{clock(result.night.start)}} – {{clock(result.night.end)}}</span></div>
   <b><output>{{k==='task'?result.task+' / '+result.total:duration(result[k])}}</output><span v-if="k==='sleep'&&result.score!==null" class="score">{{result.score.toFixed(1).replace('.',',')}} / 10</span></b><em>{{k==='sleep'&&result.night?'✎':'＋'}}</em>
  </button>
  </template>
  <DayTasks :tasks="tasks" @edit="open('task',$event)" @toggle="toggleTask"/>
 </template>
 <template v-else-if="tab===1">
 <ReloadDiary v-if="canReload&&store.reload" :draft="draft" @reload="reload"/>
 <component :key="backupKey" :is="backup" v-if="backup" :now="now" :rows="rows" :today="today" :draft="draft" :restore="restore" :original="original" :blocked="store.blocked" :future="store.future"/>
 <History :rows="rows" @choose="choose" @edit="open($event.kind,$event)"/>
 </template>
 <template v-else>
  <component :is="extra?.panel"/>
 </template>
 </div>
 <footer>
  <div class="line">Прогресс дня <div class="meter"><i v-for="n in 3" :key="n" :class="{lit:n<=result.stage}"></i></div><b>{{result.stage}} / 3</b></div>
  <aside role="status"><strong v-if="draft">Черновик не сохранён · </strong><span>{{status}}</span></aside>
 </footer>
</main>
</template>
<style scoped src="./terminal.css"></style>
<style scoped src="./display.css"></style>
