<script setup lang="ts">
import {ref,computed} from 'vue'
import WatchPost from './WatchPost.vue'
import {Watch,type Recruit,type Mastery,spare,points,learn,available} from '../../../modules/defense'
const props=defineProps<{team:Recruit[],direct?:boolean,data:Mastery,trial?:boolean,warning:boolean}>()
const emit=defineEmits<{save:[],close:[],play:[mode:0|1,wave:number,hero?:Recruit]}>()
const selected=ref(0),wave=ref(0),mode=ref<0|1>(0)
const browsing=ref(false)
const sample=computed(()=>new Watch(props.team,props.data,mode.value,wave.value>0,wave.value||1))
const skills:[string,string,number,number,string][]=[
 ['Запас','Стартовое золото',200,10,''],['Обмен','Возврат при продаже',70,5,'%'],['Поставки','Золото за волну',0,2,''],
 ['Выучка','Бонус к урону R и SR',0,4,'%'],['Раскол','Урон по панцирникам и рогачам',100,5,'%'],['Охота','Урон по боссам',100,6,'%'],
 ['Заслон','Защита ворот',0,1,''],['Антидот','Темп атак под кислотой',70,8,'%'],['Обзор','Радиус действия',100,2,'%']]
const n=computed(()=>props.data.ranks[selected.value])
function value(rank:number){const s=skills[selected.value];return (s[2]+rank*s[3])+s[4]}
function invest(){if(learn(props.data,selected.value))emit('save')}
function reset(){props.data.ranks.fill(0);emit('save')}
</script>
<template>
<div class="veil center" @click.self="emit('close')"><div class="panel mastery">
<button class="close" @click="emit('close')">{{direct?'К карте':'×'}}</button>
<h2>Лесной дозор</h2><div class="two nav"><button :class="{lit:!browsing}" @click="browsing=false">Древо мастерства</button><button :class="{lit:browsing}" @click="browsing=true">Героини · {{team.length}}</button></div>
<WatchPost v-if="browsing" :key="wave" :run="sample" :pos="0" browse @choose="emit('play',mode,wave,$event)"/>
<template v-else>
<div class="two"><button v-for="(name,j) in ['Дозор','Натиск']" :key="name" :class="{lit:mode===j}" @click="mode=j===1?1:0">{{name}} · {{data.best[j]}}/30</button></div>
<p>{{mode?'Враги крепче и идут плотнее. +1 ✦ за волны 10, 20 и 30.':'+1 ✦ за каждую новую пару отбитых волн.'}}</p>
<b>Свободно {{spare(data)}} из {{points(data)}} ✦</b>
<div class="branches"><div v-for="(branch,j) in ['Казна','Атака','Защита']" :key="branch">{{branch}}
<button v-for="(_,i) in 3" :key="i" :class="{lit:selected===j*3+i,locked:!available(data,j*3+i)}" @click="selected=j*3+i">{{skills[j*3+i][0]}}<br>{{'◆'.repeat(data.ranks[j*3+i])}}{{'◇'.repeat(3-data.ranks[j*3+i])}}</button>
</div></div>
<div>{{skills[selected][1]}} · {{value(n)}} {{n<3?'→ '+value(n+1):''}}</div>
<div class="two"><button :disabled="!available(data,selected)||n===3||!spare(data)" @click="invest">{{!available(data,selected)?'Нужно 2 выше':n===3?'Максимум':'Улучшить · 1 ✦'}}</button><button @click="reset">Сброс бесплатно</button></div>
</template>
<p v-if="warning">Прогресс только на этот сеанс</p>
<small>10 · Бронелом　20 · Жнец　30 · Матка</small>
<select v-if="trial" v-model="wave" aria-label="Тестовая волна"><option :value="0">С начала · с прогрессом</option><option v-for="i in 30" :key="i" :value="i">Тест · волна {{i}} · без очков</option></select>
<button class="go" @click="emit('play',mode,wave)">{{wave?'Тест · 3000':'Начать дозор'}}</button>
</div></div>
</template>
<style scoped>
.veil.center{position:absolute;inset:0;z-index:12;display:grid;place-items:center;background:#071622aa}.panel.mastery{width:96%;overflow:auto;text-align:center;padding:3cqw;box-sizing:border-box;border-radius:3cqw;font-size:3.7cqw;border:1px solid}.panel .close{float:right;font-size:3.2cqw}
.panel.mastery{max-height:94%;background:linear-gradient(#182f30,#101923);border-color:#dfbc78}
h2{font:6cqw Georgia;color:#ffe3aa;margin:1cqw 0}
.two,.branches{display:grid;gap:1cqw;grid-template-columns:1fr 1fr;margin:1.5cqw 0}
.branches{grid-template-columns:repeat(3,1fr);color:#ffdc8d}
.branches div:nth-child(2){color:#ffad92}.branches div:last-child{color:#93e4c5}
.panel.mastery button:not(.close){width:100%;font-size:3.4cqw;padding:1cqw;background:#243741;color:inherit;border-color:#465e68}
.panel.mastery .nav button{font-weight:bold;min-height:11cqw}.panel.mastery button.lit{border-color:#ffdf9c;background:#335550}
.panel.mastery button.go{background:#ffda91;color:#372410;font-weight:bold}
.locked{opacity:.64}select{display:block;width:100%;margin:2cqw auto;padding:2cqw;background:#183231;color:white}
</style>
