<script setup lang="ts">
import {computed,ref} from 'vue'
import {ids,roster,type Id,type Progress,start,stats,cap,action,advance,duplicate,stages,maxStars,starLabel,starColor} from './index'
import * as original from './art'
import {portrait} from '../../core/gallery'
const art=original
const online=['https:','http:'].includes(location.protocol)
const id=ref<Id>('cel'),book=ref<Partial<Record<Id,Progress>>>({cel:start()})
const shards=ref(0),preview=ref(false),stars=ref(1),step=ref(0)
const hero=computed(()=>roster[id.value]),owned=computed(()=>book.value[id.value])
const page=ref(0)
const path=computed(()=>stages(id.value,stars.value,page.value))
const view=computed(()=>preview.value?path.value[step.value]:owned.value??start())
const values=computed(()=>stats(id.value,view.value))
const labels=['Здоровье','Атака','Защита','Скорость']
const colors={SSR:'#ffd276',SR:'#e6aaff',R:'#8ed8ff'}
function select(key:Id){
 preview.value=false
 page.value=0
 stars.value=1
 step.value=0
 id.value=key
}
function reset(){
 book.value={cel:start()}
 shards.value=0
 select('cel')
}
function copy(){
 if(!owned.value){book.value[id.value]=start();return}
 const result=duplicate(id.value,owned.value)
 book.value[id.value]=result.hero
 shards.value+=result.shards
}
function choose(n:number){
 const p=view.value
 page.value=n>10?Math.floor((p.level-1)/300):0
 stars.value=n
 const index=path.value.findIndex(s=>s.level===p.level&&s.breaks.includes(p.level)===p.breaks.includes(p.level))
 step.value=index<0?path.value.length-1:index
}
const reference=ref<Progress>(start())
const previous=computed(()=>stats(id.value,reference.value))
const fmt=(v:number)=>v.toLocaleString('ru-RU',{maximumFractionDigits:3})
const delta=(v:number,i:number)=>Math.round((v-previous.value[i])*1000)/1000
function explore(){
 if(preview.value)return
 reference.value=view.value
 choose(owned.value?.stars??1)
 preview.value=true
}
function train(){
 if(owned.value)book.value[id.value]=advance(id.value,owned.value)
}
</script>
<template>
<main class="heroes" :style="{'--rarity':colors[hero.rarity]}">
<header><a v-if="online" href="./index.html" aria-label="Назад">‹</a><strong>Героини</strong><small>Лаборатория</small><button @click="reset">↻ Сбросить</button></header>
<section :class="{portrait:id!=='cel'}" :style="{backgroundImage:'url('+art.scene+')'}">
<img v-if="id!=='cel'" :src="portrait(id)" alt="">
<div class="identity"><b>{{hero.rarity}}</b><h1>{{hero.name}}</h1>{{hero.kind}} · {{hero.role}}</div>
</section>
<div class="panel">
<nav><button :class="{on:!preview}" @click="preview=false">Коллекция</button><button :class="{on:preview}" @click="explore">Развитие</button></nav>
<div v-if="!preview" class="cards">
<button v-for="k in ids" :key="k" :aria-label="roster[k].name" :aria-pressed="k===id" @click="select(k)">
<img loading="lazy" :src="portrait(k)" alt=""><span>{{roster[k].name}}</span><small>{{book[k]?starLabel(book[k]!.stars):'Не открыта'}}</small>
</button>
</div>
<div v-else class="inspect">
<div class="steps"><button v-for="n in maxStars(id)" :key="n" :aria-pressed="stars===n" @click="choose(n)"><span :style="{color:starColor(n)}">{{starLabel(n)}}</span></button></div>
<div v-if="stars>10" class="actions"><button :disabled="!page" @click="page--;step=0">← 300</button><span>{{page*300+1}}–{{page*300+300}}</span><button @click="page++;step=0">300 →</button></div>
<div class="slider"><button aria-label="Назад на шаг" :disabled="!step" @click="step--">−</button>
<input type="range" aria-label="Стадия" min="0" :max="path.length-1" v-model.number="step">
<button aria-label="Вперёд на шаг" :disabled="step===path.length-1" @click="step++">+</button></div>
</div>
<div class="level"><strong>Ур. {{view.level}} / {{cap(view)===Infinity?'∞':cap(view)}}</strong><span :style="{color:starColor(view.stars)}">{{starLabel(view.stars)}}</span></div>
<div v-if="!preview" class="stats"><div v-for="(label,i) in labels" :key="label">{{label}} <b>{{values[i].toLocaleString('ru-RU')}}</b></div></div>
<template v-if="preview">
<table>
<thead><tr><th>Уровень</th><th>{{starLabel(reference.stars)}} · {{reference.level}}</th><th>{{starLabel(view.stars)}} · {{view.level}}</th><th>Разница</th></tr></thead>
<tbody><tr v-for="(v,i) in values" :key="i"><th>{{labels[i]}}</th><td>{{fmt(previous[i])}}</td><td>{{fmt(v)}}</td>
<td :class="{up:delta(v,i)>0,down:delta(v,i)<0}">{{delta(v,i)>0?'+':''}}{{fmt(delta(v,i))}}</td></tr></tbody>
</table>
<p>{{view.breaks.includes(view.level)?'Прорыв выполнен':action(view)==='break'?'Перед прорывом':action(view)==='limit'?'Предел стадии':'Просмотр без изменений'}} · {{step+1}} из {{path.length}}</p>
<div class="actions"><button @click="step=0">К началу</button><button @click="reference=view">Закрепить</button><button class="gold" @click="step=path.length-1">{{stars>10?'К концу':'До предела'}}</button></div>
</template>
<template v-else>
<p>{{owned?'Тестовые копии · Осколки '+shards:'Первая тестовая копия откроет героиню'}}</p>
<div class="actions"><button @click="copy">{{!owned?'Получить копию':owned.stars===maxStars(id)?'Копия → осколок':'+ Копия → ★'}}</button>
<button v-if="owned" class="gold" :disabled="action(view)==='limit'" @click="train">{{action(view)==='break'?'Прорыв':action(view)==='limit'?(view.stars===maxStars(id)?'Максимум':'Нужна звезда'):'Повысить уровень'}}</button></div>
</template>
</div>
</main>
</template>
<style scoped>
.heroes{padding:0;display:flex;flex-direction:column;background:linear-gradient(#102736,#071a26);color:#ffedc8}
header{padding:0 12px;height:48px;border-bottom:1px solid #be995a}
header strong{font:21px Georgia;letter-spacing:0}
header a{font-size:28px;padding:0 3px}
header button{background:none;border:none;font-size:12px;padding:0;color:#ffdba1}
small{letter-spacing:0}
section{position:relative;flex:1;min-height:165px;background-size:cover;background-position:center 40%;isolation:isolate}
section:before{content:'';position:absolute;inset:0;background:linear-gradient(0deg,#09202d 0%,transparent 32%),linear-gradient(90deg,#071c2aca,transparent 43%);z-index:-1}
.portrait:before{backdrop-filter:blur(10px);background:#051c2ba1}
.portrait img{object-fit:cover;object-position:top;aspect-ratio:1;position:absolute;right:10%;top:50%;transform:translateY(-50%);height:min(80%,175px);border-radius:50%;border:3px double var(--rarity);box-shadow:0 0 24px #88e6ca66}
.identity{position:absolute;bottom:12%;left:4%;text-shadow:0 2px 4px #000,0 0 5px #000;font-size:13px}
.identity b{font:italic bold 26px Georgia;color:var(--rarity)}
h1{margin:3px 0;color:#ffe7ab;font-size:clamp(23px,7vw,32px)}
.panel{border-top:3px double #b4955b;padding:0 14px max(14px,env(safe-area-inset-bottom));background:linear-gradient(#102736,#173e45)}
nav{gap:0;margin-bottom:10px}
nav button{background:none;border:0;border-radius:0;color:#c9c4ac;border-bottom:1px solid #556562}
nav .on{background:linear-gradient(transparent,#287273);color:white;border-color:#73f8da}
.cards,.steps,.slider,.actions{display:flex;gap:8px}
.cards,.inspect{height:118px}
.cards{overflow-x:auto}.cards button{flex:1 0 88px;padding:4px;display:grid;justify-items:center;gap:2px;font-size:13px}
.cards img{height:66px;width:66px;object-fit:cover;object-position:top;border-radius:6px}
.cards small{font-size:11px}
button[aria-pressed=true]{border-color:var(--rarity);background:#295054;box-shadow:inset 0 0 10px #fbd8893b}
.steps{flex-wrap:wrap}.steps button{flex:1 0 16%;font-size:12px;color:var(--rarity)}
.slider{margin-top:14px}
.slider button{width:46px;font-size:18px}
input{flex:1;accent-color:#78e0d3}
.level,.stats div{display:flex;justify-content:space-between;align-items:center}
.level{margin:12px 0 8px}
.level span{color:var(--rarity);letter-spacing:3px;font-size:19px}
i{opacity:.5;font-style:normal}
.stats{display:grid;grid-template-columns:1fr 1fr;background:#081e2b99;border-radius:9px;padding:13px 10px;gap:10px 18px;color:#a8ccc8;font-size:13px}
.stats b{color:#fff}
p{text-align:center;margin:10px 0;font-size:12px}
.actions button{flex:1;font-size:14px;padding:6px 2px;border-color:#bfa36a}
.actions .gold{flex:1.28;background:linear-gradient(#ffe5a5,#cc9037);color:#422710;font-weight:bold}
button:disabled{opacity:.55}
@media(max-height:640px){.panel{padding:0 9px 8px}.cards,.inspect{height:100px}.cards img{height:49px}.level,p{margin:5px 0}.stats{padding:8px;gap:6px 10px}nav{margin-bottom:6px}section{min-height:142px}}
table{width:100%;font-size:13px;text-align:right;font-variant-numeric:tabular-nums;border-spacing:0;background:#081e2b99;border-radius:9px;padding:4px}
th,td{padding:2px 4px;font-weight:400}
th:first-child{text-align:left;color:#a8ccc8}
thead th{color:#ffdc97;border-bottom:1px solid #38616a}
.up{color:#75edb3}.down{color:#ffad99}
@media(max-width:350px){table,.actions button{font-size:12px}th,td{padding:1px 2px}}
</style>
