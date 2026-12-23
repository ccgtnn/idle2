<script setup lang="ts">
import {computed,ref} from 'vue'
import {day,clock} from '../../core/time'
import {initial,instant,sample} from './lab'
import {frame} from './art'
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
<main :style="{backgroundImage:'url('+frame+')'}">
<button class="back" aria-label="Назад" @click="kind ? kind=undefined : tab=0"></button>
<section>
 <header><b>ЛАБОРАТОРИЯ</b>23 дек · {{clock(initial)}}</header>
 <h1>{{kind?names[kind]:'Персональный терминал'}}</h1>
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
  <h2>Сегодня</h2>
  <button v-for="k in kinds" :key="k" class="tile" @click="open(k)">
   <svg viewBox="0 0 24 24"><path :d="paths[k]"/></svg>{{names[k]}}
   <b>{{k==='task'?result.task+' / '+result.total:duration(result[k])}}</b>＋
  </button>
  <div class="line">Прогресс дня <b>{{result.stage}} / 3</b></div>
  <div class="meter"><i v-for="n in 3" :key="n" :class="{lit:n<=result.stage}"></i></div>
  <p>По одной отметке за раздел. Исправить запись можно в истории.</p>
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
 <nav v-if="!kind"><button v-for="(label,n) in tabs" :key="label" :class="{on:tab===n}" @click="tab=n">{{label}}</button></nav>
 <aside>Тестовые данные · сброс при выходе</aside>
</section>
</main>
</template>

<style scoped>
main{position:relative;width:min(100%,54dvh);height:100dvh;background-size:100% 121.5%;background-position:top center;padding:0}
.back{position:absolute;left:9%;top:9%;width:13%;height:6%;background:transparent;border:0}
section{position:absolute;inset:17.4% 11.8% 2% 11.8%;display:flex;flex-direction:column;padding:5% 3.4% 3%;border-radius:5% / 3%;background:radial-gradient(ellipse at top,#25494c,transparent 65%),repeating-linear-gradient(#09232b 0 2px,#0c2831 2px 4px);box-shadow:inset 0 0 0 3px #376968,inset 0 0 18px #000;color:#c1eee7}
header,aside,span{font-size:11px;color:#99c8c5}
h1,h2,aside{text-align:center}
h1{font:600 clamp(15px,4.7vw,21px) system-ui;color:#ffe7ae;border-bottom:1px solid #427477;padding-bottom:10px;margin:9px 0}
h2{font:600 16px system-ui;margin:4px 0 10px}
.panel{flex:1;overflow:auto;min-height:0}
button{width:100%;margin-bottom:7px;background:linear-gradient(155deg,#224951,#102e37);border-color:#4a8584;overflow-wrap:anywhere}
.tile{display:flex;align-items:center;gap:6px;min-height:clamp(44px,8dvh,68px);font-size:14px}
.tile b{margin-left:auto;font-size:13px}
svg{width:22px;fill:none;stroke:#8af1e4;stroke-linecap:round;stroke-width:2}
.meter{display:flex;gap:4px;margin:8px 0}
i{flex:1;height:10px;border:1px solid #508687;border-radius:3px}
.lit,.on{background:#89e3d4;color:#103637;box-shadow:0 0 7px #86efdf44}
nav{margin:9px 0 2px;gap:4px;font-size:13px}
p{font-size:13px}
span,label{display:block;margin:6px 0}
input{display:block;width:100%;margin-top:4px}
input[type=checkbox]{display:inline;width:20px;min-height:20px;vertical-align:middle;accent-color:#8de6d5}
.gold{background:#e7c583;color:#142a30;font-weight:bold}
[role=alert]{color:#ffbd97}
@media(max-height:640px){main{width:100%}section{padding-top:10px}h1{margin:4px 0}p{margin:6px 0}}
</style>
