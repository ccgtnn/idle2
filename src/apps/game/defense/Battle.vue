<script setup lang="ts">
import {ref,computed,onMounted,onUnmounted} from 'vue'
import {type Hero,pads,skills,bugs,waves,start,step,place,sell,launch,upgrade,free,power,range,price} from '../../../modules/defense'
import {art} from './art'
const props=defineProps<{team:Hero[],atlas?:string,save?:()=>Promise<void>}>()
const emit=defineEmits<{close:[]}>()
const b=ref(start(props.team)),selected=ref(-1),pause=ref(false),speed=ref(1),numbers=ref(true)
const swarm=ref<string[]>([]),stone=ref(''),sprites=ref<string[]>([]),status=ref('')
const unit=computed(()=>b.value.units[selected.value])
const preview=computed(()=>[...new Set(waves[b.value.wave-(b.value.phase==='fight'?1:0)]||[])])
const sizes=[74,68,101,120,90,105]
const colors=['#76ffff','#f2fcff','#ffd77c','#ff8c34','#cbab86','#65ffe4']
const xy=(p:{x:number,y:number})=>({left:p.x/11.52+'%',top:p.y/20.48+'%'})
const shot=(s:typeof b.value.shots[number])=>{
 const f=1-s.ticks/s.total
 return {...xy({x:s.from.x+(s.to.x-s.from.x)*f,y:s.from.y+(s.to.y-s.from.y)*f-([3,4].includes(s.k)?146*Math.sin(f*Math.PI):0)}),color:colors[s.k]}
}
function choose(id:string){place(b.value,selected.value,id);selected.value=-1}
function reset(){b.value=start(props.team);pause.value=false;selected.value=-1;status.value=''}
function hide(){if(document.hidden&&b.value.phase==='fight')pause.value=true}
let timer:number
async function save(){
 if(!props.save)return
 status.value='Сохранение…'
 try{await props.save();status.value='Территория освобождена'}catch{status.value='Повторить сохранение'}
}
onMounted(async()=>{
 document.addEventListener('visibilitychange',hide)
 timer=window.setInterval(()=>{
  if(pause.value||selected.value>=0||b.value.phase!=='fight')return
  for(let i=0;i<speed.value;i++)step(b.value)
  if(String(b.value.phase)==='won')void save()
 },50)
 try{
  const [a,c,d]=await art(props.atlas)
  swarm.value=a;stone.value=c[0];sprites.value=d
 }catch{status.value='Ошибка загрузки графики'}
})
onUnmounted(()=>{clearInterval(timer);document.removeEventListener('visibilitychange',hide)})
</script>
<template>
<div class="td-shell">
<div class="field">
 <div class="hud barTD">
  <span>❤️ {{b.lives}}</span><b>🪙 {{b.gold}}</b><span>Волна {{b.wave}}/{{waves.length}}</span>
  <button @click="speed=speed%3+1">×{{speed}}</button><button aria-label="Пауза" @click="pause=true">II</button>
 </div>
 <div v-if="unit" class="ring" :style="{...xy(pads[selected]),width:range(unit)/5.76+'%'}"/>
 <button v-for="(p,i) in pads" :key="i" class="pad" :aria-label="'Позиция '+(i+1)" :style="xy(p)" @click="selected=i">
  <img v-if="stone" :src="stone" class="base" alt="">
  <template v-if="b.units[i]">
   <img v-if="atlas||b.units[i]!.hero.image" class="hero" :class="{portrait:!atlas,air:atlas&&[1,4].includes(b.units[i]!.hero.skill)}" :src="atlas?sprites[b.units[i]!.hero.skill]:b.units[i]!.hero.image" alt="">
   <strong v-else>{{b.units[i]!.hero.name}}</strong>
   <small :class="{acid:b.units[i]!.acid}">{{b.units[i]!.level}} ★</small>
  </template>
  <span v-else>+</span>
 </button>
 <div v-for="e in b.enemies" :key="e.id" class="bug" :style="{...xy(e),width:sizes[e.k]/11.52+'%'}">
  <img :src="swarm[e.k]" :style="{transform:'rotate('+(e.angle-.53)+'rad)',filter:e.slow?'drop-shadow(0 0 4px cyan)':e.stop?'sepia(1)':''}" alt="">
  <i v-if="e.hp<e.max" :style="{width:e.hp/e.max*100+'%'}"/>
 </div>
 <i v-for="s in b.shots" class="shot" :style="shot(s)">{{['➤','✦','⚙','●','●','✧'][s.k]}}</i>
 <i v-for="f in b.fx" class="hit" :style="{...xy(f),color:colors[f.k],opacity:f.ticks/10,marginTop:(f.ticks-10)*.46+'%'}">{{numbers?'−'+f.value:'✦'}}</i>
 <div v-if="!b.wave&&!b.units.some(Boolean)" class="hint">{{team.length?'Нажми + и поставь защитницу':'Сначала призови героиню на Алтаре'}}</div>
 <div class="foot barTD">
  <span>{{b.phase==='ready'?'Далее':'В пути'}}</span>
  <img v-for="k in preview" :alt="bugs[k]" :src="swarm[k]">
  <button :disabled="!stone||!b.units.some(Boolean)||b.phase!=='ready'" @click="launch(b)">{{b.phase==='fight'?b.spawn+' / '+waves[b.wave-1].length:'В бой ▶'}}</button>
 </div>
 <div v-if="selected>=0" class="veil" :class="{upper:pads[selected].y>1080}" @click.self="selected=-1">
  <div class="panel">
   <button class="close" @click="selected=-1">×</button>
   <template v-if="unit">
    <b>{{unit.hero.name}} · {{unit.level}}/{{unit.hero.stars}} ★</b>
    <p>{{skills[unit.hero.skill].name}} · Урон {{power(unit)}} · Радиус {{range(unit)}}</p>
    <button @click="unit.priority=(unit.priority+1)%4">Цель · {{['Первая','Сильная','Быстрая','Слабая'][unit.priority]}}</button>
    <button v-if="unit.level<unit.hero.stars" :disabled="price(unit)>b.gold" @click="upgrade(b,selected)">Улучшить · {{price(unit)}} 🪙</button>
    <p v-else>Достигнут предел звёздности</p>
    <button @click="sell(b,selected);selected=-1">Продать · +{{Math.floor(unit.spent*.75)}} 🪙</button>
   </template>
   <template v-else>
    <b>Позиция {{selected+1}} · {{b.gold}} 🪙</b>
    <p v-if="!team.length">Призови героиню на Алтаре</p>
    <button class="pick" v-for="h in team" :disabled="!free(b,h)||skills[h.skill].cost>b.gold" @click="choose(h.id)">
     <img v-if="atlas||h.image" :src="atlas?sprites[h.skill]:h.image" alt="">
     <span>{{h.name}} · {{h.stars}}★ ×{{free(b,h)}}<br>{{skills[h.skill].name}}</span>
     <b>{{skills[h.skill].cost}} 🪙</b>
    </button>
   </template>
  </div>
 </div>
 <div v-else-if="pause||['lost','won'].includes(b.phase)||status.startsWith('Ошибка')" class="veil center">
  <div class="panel">
   <h2>{{b.phase==='won'?'Поляна свободна':b.phase==='lost'?'Рой прорвался':'Лесная поляна'}}</h2>
   <p v-if="status">{{status}}</p>
   <button v-if="status.startsWith('Повторить')" @click="save">Сохранить</button>
   <template v-if="pause"><button @click="pause=false">Продолжить</button><button @click="numbers=!numbers">Числа урона · {{numbers?'да':'нет'}}</button></template>
   <button @click="reset">Начать заново</button>
   <button v-if="!atlas" @click="emit('close')">В окрестности</button>
  </div>
 </div>
</div>
</div>
</template>
<style scoped src="./battle.css"></style>
