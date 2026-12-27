<script setup lang="ts">
import {ref,computed} from 'vue'
import WatchPost from './WatchPost.vue'
import {Watch,type Recruit,type Mastery,spare,points,learn,available} from '../../../modules/defense'
const props=defineProps<{team:Recruit[],direct?:boolean,classic?:boolean,stage?:number,data:Mastery,trial?:boolean,warning:boolean,notice?:string}>()
const emit=defineEmits<{save:[],close:[],classic:[],play:[mode:0|1,wave:number,hero?:Recruit]}>()
const selected=ref(0),wave=ref(0),mode=ref<0|1>(0)
const browsing=ref(false)
const sample=computed(()=>new Watch(props.team,props.data,mode.value,wave.value>0,wave.value||1,props.stage??1))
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
<div class="veil center" @click.self="emit('close')">
 <section class="panel mastery" role="dialog" aria-modal="true" aria-label="Лесной дозор">
  <header class="mastery-head">
   <div><h2>Лесной дозор</h2><small v-if="stage">Этап {{stage}} · 30 волн</small></div>
   <button class="close" :aria-label="direct?'К карте':'Закрыть'" @click="emit('close')">{{direct?'К карте':'×'}}</button>
  </header>
  <nav class="nav segmented">
   <button :aria-pressed="!browsing" @click="browsing=false">Древо мастерства</button>
   <button :aria-pressed="browsing" @click="browsing=true">Героини · {{team.length}}</button>
  </nav>
  <div class="mastery-body">
   <WatchPost v-if="browsing" :key="wave" :run="sample" :pos="0" browse @choose="emit('play',mode,wave,$event)"/>
   <template v-else>
    <div class="modes">
     <button v-for="(name,j) in ['Дозор','Натиск']" :key="name" :aria-pressed="mode===j" @click="mode=j===1?1:0">
      <span><strong>{{name}}</strong><small>{{data.best[j]}}/30</small></span>
      <div class="mode-track"><i :style="{width:data.best[j]/30*100+'%'}"/></div>
     </button>
    </div>
    <p class="mode-note">{{mode?'Враги крепче и идут плотнее. +1 ✦ за волны 10, 20 и 30.':'+1 ✦ за каждую новую пару отбитых волн.'}}</p>
    <div class="tree-head"><span>Очки мастерства</span><b>{{spare(data)}} / {{points(data)}} <i>✦</i></b></div>
    <div class="branches">
     <section v-for="(branch,j) in ['Казна','Атака','Защита']" :key="branch">
      <strong>{{branch}}</strong>
      <div v-for="(_,i) in 3" :key="i" class="node-wrap" :class="{connected:data.ranks[j*3+i]>=2}">
       <button class="node" :class="{locked:!available(data,j*3+i),learned:data.ranks[j*3+i]>0}" :aria-pressed="selected===j*3+i" @click="selected=j*3+i">
        <span>{{skills[j*3+i][0]}}</span>
        <div class="ranks" :aria-label="data.ranks[j*3+i]+' из 3'"><i v-for="rank in 3" :key="rank" :class="{filled:rank<=data.ranks[j*3+i]}"/></div>
       </button>
      </div>
     </section>
    </div>
    <div class="upgrade">
     <div class="upgrade-title">{{skills[selected][1]}}</div>
     <div class="upgrade-value"><b>{{value(n)}}</b><span v-if="n<3"> → <b>{{value(n+1)}}</b></span></div>
     <div class="upgrade-actions">
      <button class="primary" :disabled="!available(data,selected)||n===3||!spare(data)" @click="invest">{{!available(data,selected)?'Нужно 2 уровня выше':n===3?'Максимум':'Улучшить · 1 ✦'}}</button>
      <button @click="reset">Сбросить</button>
     </div>
    </div>
   </template>
   <p v-if="notice||warning" class="notice">{{notice||'Прогресс только на этот сеанс'}}</p>
  </div>
  <footer v-if="!browsing" class="mastery-foot">
   <small class="bosses">10 · Бронелом　20 · Жнец　30 · Матка</small>
   <select v-if="trial" v-model="wave" aria-label="Тестовая волна"><option :value="0">С начала · с прогрессом</option><option v-for="i in 30" :key="i" :value="i">Тест · волна {{i}} · без очков</option></select>
   <button class="go" @click="emit('play',mode,wave)">{{wave?'Тест · 3000':'Начать дозор'}}</button>
   <button v-if="classic" class="classic" @click="emit('classic')">Обычный бой · 15 волн</button>
  </footer>
 </section>
</div>
</template>
<style scoped>
.veil.center{position:absolute;inset:0;z-index:12;display:grid;place-items:center;background:#07141dc7;padding:2cqw}
.panel.mastery{width:100%;max-height:96%;margin:0;overflow:hidden;display:flex;flex-direction:column;text-align:left;padding:4cqw;box-sizing:border-box;border-radius:3cqw;font:500 3.6cqw/1.3 system-ui;background:linear-gradient(151deg,#213d4a,#111f31 70%);border:1px solid #c7a66c;box-shadow:0 8px 30px #030b15a0,inset 0 0 0 2px #cab27c20;gap:2.5cqw;min-height:0}
.mastery-head{display:flex;align-items:center;justify-content:space-between;gap:2cqw;flex-shrink:0}
h2{font:600 6cqw/1.15 Georgia;color:#ffe4ad;margin:0}
.mastery-head small{display:block;color:#b1c8cf;font-size:3.3cqw;margin-top:.9cqw}
.mastery-head button.close{position:static;float:none;width:auto;min-width:10cqw;font-size:3.5cqw;margin:0;padding:2cqw;min-height:11cqw}
.mastery button{width:100%;min-height:10.8cqw;font:600 3.5cqw/1.2 system-ui;padding:1.3cqw 1cqw;background:linear-gradient(#2d4958,#1a3141);color:#e5e9e1;border:1px solid #6d858c;border-radius:1.8cqw;cursor:pointer;touch-action:manipulation}
.mastery button:disabled{opacity:.5}
.segmented{display:grid;grid-template-columns:1fr 1fr;gap:.6cqw;padding:.8cqw;background:#0e1a29;border:1px solid #51677870;border-radius:2.3cqw;flex-shrink:0}
.mastery .segmented button{margin:0;min-height:10.5cqw;border-color:transparent;background:transparent;color:#9cb2bd;box-shadow:none}
.mastery .segmented button[aria-pressed=true]{background:#315859;color:#f7e3af;border-color:#a9bba568}
.mastery-body{overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;min-height:0;padding:.2cqw .3cqw;flex:1}
.modes{display:grid;grid-template-columns:1fr 1fr;gap:1.5cqw}
.mastery .modes button{padding:2.1cqw;background:#102735;border:1px solid #526875;text-align:left;min-height:13cqw;margin:0}
.mastery .modes button[aria-pressed=true]{background:#284e50;border-color:#d8b776;box-shadow:inset 0 0 0 1px #e6d29628}
.modes button>span{display:flex;align-items:center;justify-content:space-between;gap:1cqw}
.modes strong{font:600 4.5cqw Georgia;color:#ffe6b4}
.modes small{font-size:3.1cqw;color:#bbd3ca}
.mode-track{margin-top:2cqw;height:1.3cqw;background:#091c29;border-radius:2cqw;overflow:hidden}
.mode-track i{display:block;height:100%;background:linear-gradient(90deg,#55a697,#e0bd77)}
.mode-note{font:400 3.15cqw/1.35 system-ui;color:#b6cbd2;margin:1.8cqw 0 3cqw;min-height:8.5cqw}
.tree-head{display:flex;justify-content:space-between;align-items:center;padding:1.5cqw 0;border-top:1px solid #bdab714a;color:#b6cbd2;font-size:3.35cqw}
.tree-head b{color:#fae1a5;font:600 4.4cqw Georgia}.tree-head i{color:#f2c36c;font-style:normal}
.branches{display:grid;gap:1.6cqw;grid-template-columns:repeat(3,minmax(0,1fr));margin:.5cqw 0 2.5cqw;text-align:center}
.branches section{min-width:0;--branch:#e8c472;color:var(--branch)}.branches section:nth-child(2){--branch:#eea593}.branches section:last-child{--branch:#a5daca}
.branches section>strong{font:600 4cqw Georgia;display:block;margin-bottom:1.5cqw}
.node-wrap{position:relative;padding-bottom:2.4cqw}.node-wrap:last-child{padding-bottom:0}
.node-wrap:not(:last-child):after{content:'';position:absolute;top:auto;bottom:0;left:50%;width:1px;height:2.4cqw;background:#58717d}
.node-wrap.connected:after{background:var(--branch);width:2px}
.mastery .node{background:linear-gradient(#263f4a,#142a37);border:1px solid #576b74;color:#d2dfe1;margin:0;min-height:12.5cqw;padding:1.6cqw 1cqw;font-size:3.5cqw;box-shadow:none;display:grid;gap:1.5cqw;align-content:center}
.mastery .node.learned{border-color:var(--branch);color:#f1efe2}
.mastery .node[aria-pressed=true]{border-color:var(--branch);box-shadow:0 0 0 1px var(--branch);background:linear-gradient(#3b5360,#203845)}
.mastery .node.locked{color:#91a6b0;background:#142634}
.ranks{display:flex;justify-content:center;gap:1.5cqw}.ranks i{width:2.2cqw;height:2.2cqw;transform:rotate(45deg);border:1px solid #8aa0a6;border-radius:.35cqw}
.ranks i.filled{background:var(--branch);border-color:var(--branch)}
.upgrade{border:1px solid #b59b635a;background:#0f2332;border-radius:2.2cqw;padding:2.4cqw}
.upgrade-title{color:#c4d2d2;font-size:3.3cqw}
.upgrade-value{font:600 5cqw/1.2 Georgia;color:#f1dca9;margin:1cqw 0 2cqw}.upgrade-value span{color:#a4d6bb}
.upgrade-actions{display:grid;grid-template-columns:1.8fr 1fr;gap:1.4cqw}
.mastery .upgrade-actions button{min-height:10.5cqw;font-size:3.3cqw;margin:0}
.mastery .primary,.mastery button.go{background:linear-gradient(#f3dfad,#c7a15e);border-color:#ffe8b0;color:#302717;font-weight:700;text-shadow:none;box-shadow:inset 0 1px 1px #fff5d38a}
.mastery-foot{display:grid;gap:1.4cqw;flex-shrink:0;padding-top:1.6cqw;border-top:1px solid #b29c6344}
.mastery-foot .bosses{font:400 2.9cqw/1.3 system-ui;text-align:center;color:#b7c7cb}
.mastery-foot button{margin:0}.mastery-foot button.go{min-height:12cqw;font-size:4cqw}
.mastery-foot button.classic{min-height:9.5cqw;font-size:3.1cqw;background:#152938;border-color:#526879;color:#b6cbd2}
select{display:block;width:100%;padding:2cqw;background:#142d3a;color:#f0dfb6;border:1px solid #7b929d;border-radius:1.5cqw;font-size:3.4cqw}
.notice{color:#ffd6a0;font-size:3.3cqw;margin:1.5cqw 0}
</style>
