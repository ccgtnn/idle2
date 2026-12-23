<script setup lang="ts">
import {computed,ref} from 'vue'
import {start,act,read,scenario,cases,type Story} from './index'
import {lines,listener,people,type Line} from './personality'
import {stages,labels,type Stage} from './progress'
import {promise,type Move} from './memory'
import {reply} from './dialogue'
import * as art from './art'
const online=['https:','http:'].includes(location.protocol)
const book=ref<Record<Line,Story>>({cel:start('cel'),tiger:start('tiger'),pair:start('pair')})
const line=ref<Line>('cel'),mode=ref<'Сцена'|'Память'|'Развитие'>('Сцена')
const tabs=['Сцена','Память','Развитие'] as const
const s=computed(()=>book.value[line.value]),v=computed(()=>read(s.value))
const person=computed(()=>people[listener(line.value)])
const selected=ref<Stage>('Влюблённость')
const captions=['Вечер на террасе','На следующий день','После заката','Поздний вечер','Через день','Конец встречи']
const status={none:'Без обещания',pending:'Дано обещание',broken:'Обещание нарушено',kept:'Обещание сдержано'}
function change(key:Line){
 line.value=key
 selected.value=s.value.base
}
function apply(key:keyof typeof cases){
 book.value[line.value]=scenario(line.value,selected.value,key)
 mode.value='Сцена'
}
function choose(move:Move){book.value[line.value]=act(s.value,move)}
const journal=computed(()=>{
 let prev=start(line.value,s.value.base)
 return s.value.memory.map(move=>{
  const before=read(prev)
  prev=act(prev,move)
  const after=read(prev)
  const diff=after.scores.map((x,i)=>x-before.scores[i])
  return {answer:reply(line.value,move),text:after.text,changes:diff.map((d,i)=>d?labels[i]+' '+(d>0?'+':'')+d:'').filter(Boolean).join(' · ')}
 }).reverse()
})
</script>
<template>
<main class="bonds">
<header><a v-if="online" href="./index.html" aria-label="Назад">‹</a>
<select aria-label="Линия отношений" :value="line" @change="change(($event.target as HTMLSelectElement).value as Line)">
<option v-for="(title,k) in lines" :key="k" :value="k">{{title}}</option>
</select><small>♥ {{v.stage}}</small></header>
<template v-if="mode==='Сцена'">
<section :style="{backgroundImage:'url('+art.terrace+')'}" :class="{veil:line!=='cel'}">
<div v-if="line!=='cel'" class="portraits"><img v-if="line==='pair'" :src="art.cel" alt="Селестия"><img :src="art.tiger" alt="Райна"></div>
<div class="mood">{{v.mood}}</div>
<div class="meters"><span v-for="(name,i) in labels" :key="name">{{name}} <b>{{v.scores[i]}}</b></span></div>
</section>
<article aria-live="polite"><div class="row"><strong>{{v.who}}</strong><small>{{captions[s.memory.length]}}</small></div>
<p>{{v.text}}</p></article>
<div class="answers">
<small v-if="line==='pair'&&v.choices.length">Выбор Райны</small>
<button v-for="m in v.choices" :key="m" @click="choose(m)">{{reply(line,m)}}</button>
<button v-if="!v.choices.length" @click="mode='Память'">Вспомнить встречу</button>
</div>
</template>
<div v-else class="sheet">
<h2>{{mode==='Память'?'Огни над рекой':'Лаборатория'}}</h2>
<p>{{person.name}} · {{person.values}}</p>
<template v-if="mode==='Память'">
<strong>{{status[promise(s.memory)]}}</strong>
<p v-if="!journal.length">Здесь появятся твои решения и ответы героини.</p>
<article v-for="(entry,i) in journal" :key="i">
<b>{{entry.answer}}</b><p>{{entry.text}}</p><small>{{entry.changes||'Без изменения показателей'}}</small>
</article>
<button @click="apply('С начала')">Начать эту историю заново</button>
</template>
<template v-else>
<p>Выбери исходную стадию для этой пары. Остальные истории сохранятся до выхода.</p>
<div class="stages"><button v-for="stage in stages" :key="stage" :aria-pressed="stage===selected" @click="selected=stage">{{stage}}</button></div>
<article><div class="row" v-for="(name,i) in labels" :key="name">{{name}}<b>{{read(start(line,selected)).scores[i]}}</b></div></article>
<p>Сравни реакции. Запуск заменит текущую встречу.</p>
<div v-for="(_,key) in cases" :key="key" class="case">
<button @click="apply(key)">{{key}} ↗</button>
<p>{{read(scenario(line,selected,key)).text}}</p>
</div>
</template>
</div>
<nav><button v-for="t in tabs" :key="t" :aria-pressed="mode===t" @click="mode=t;selected=s.base">{{t}}</button></nav>
</main>
</template>
<style scoped>
.bonds{height:100dvh;min-height:495px;display:flex;flex-direction:column;padding:0;background:linear-gradient(#162432,#142d39 67%,#081b27);color:#ffedcb}
header{padding:0 11px;height:50px;flex:none;border-bottom:1px solid #bd9861}
header a{font-size:26px;padding:0 4px}
select{max-width:58%;height:44px;color:#ffe3ad;background:#132636;border:none;font:17px Georgia}
header small{color:#ffb7c3;font-size:13px}
small{letter-spacing:0;color:#dfc698}
section{flex:1;min-height:130px;background-size:cover;background-position:50% 19%;position:relative;isolation:isolate}
section:before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#0d122944,transparent 50%),linear-gradient(transparent 66%,#102935);z-index:-1}
.veil:before{backdrop-filter:blur(15px);background:#08182499}
.portraits{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:4%;padding:18px 0 0 10%}
.portraits img{width:min(34%,136px);max-height:85%;object-fit:cover;aspect-ratio:1;border-radius:50%;border:3px double #efcc8b;box-shadow:0 0 20px #ffcc7744}
.mood,.meters span{background:#0a1e2edb;color:#ffedcb;font-size:12px;padding:5px 8px;border-radius:16px;border:1px solid #e3c58699}
.mood{position:absolute;right:9px;top:10px;color:#ffc4d4}
.meters{position:absolute;display:grid;justify-items:start;gap:5px;left:9px;top:10px}
.meters b{color:#86ecd3}
article{margin:0 12px;position:relative;border:1px solid #bc985c;background:linear-gradient(130deg,#122333,#153a40);padding:12px 14px;border-radius:12px;flex:none}
.row{display:flex;align-items:center;justify-content:space-between;gap:4px}
strong{font:19px Georgia;letter-spacing:0;color:#ffdc94}
p{margin:8px 0 0;line-height:1.4;font-size:15px;color:#f6f0de}
.answers{display:grid;gap:6px;padding:9px 12px;min-height:111px;align-content:center;text-align:center}
button{border-color:#a48858;color:#fbe5b8;background:linear-gradient(#1c4250,#112937);font-size:14px}
nav{padding:0 8px max(6px,env(safe-area-inset-bottom));margin:0;border-top:1px solid #ba9b64}
nav button{border:0;border-radius:0;background:none}
button[aria-pressed=true]{background:linear-gradient(#132d39,#206564);color:#fff;box-shadow:inset 0 -2px #83dbce}
.sheet{flex:1;overflow:auto;padding:12px 16px}
.sheet article{margin:12px 0}
.sheet p{font-size:14px;margin:8px 0 12px}
.sheet .row{padding:4px}
.sheet small{color:#9ee4d6}
.stages{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.case{border-top:1px solid #8da6a655;padding:10px 0}
.case button{width:100%}
@media(max-height:630px){header{height:44px}.meters span,.mood{font-size:10px;padding:3px 6px}.answers{padding:6px 10px;min-height:103px}article{padding:9px 12px}p{font-size:14px}.portraits{padding-left:20%}}
</style>
