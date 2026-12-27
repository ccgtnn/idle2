<script setup lang="ts">
import Mastery from './Mastery.vue'
import WatchPost from './WatchPost.vue'
import {collection} from './collection'
import {Watch,watchWaves,record,readMastery,type Recruit} from '../../../modules/defense'
import {markRaw,triggerRef,shallowRef,toRaw,ref,computed,onMounted,onUnmounted} from 'vue'
import {type Hero,queenAction,queenKind,onRoad,roadLine,pads,skills,bugs,waves as classicWaves,start,step,place,sell,launch,upgrade,free,power,range,price} from '../../../modules/defense'
import {loadRanger,rangerMotion} from './ranger'
import {windupMotion} from './bomber'
import {loadStrip} from './strip'
import {fairyMotion} from './fairy'
import {effects} from './effects'
import trapArt from './defense-trapper.webp'
import ruins from './ruins.webp'
import Stars from './Stars.vue'
import {art} from './art'
import {swarmLayer} from './swarm'
const props=defineProps<{direct?:boolean,stage?:number,team:Hero[],mage?:string,artillery?:string,bomber?:string,fairy?:string,ranger?:string,atlas?:string,trial?:boolean,save?:()=>Promise<void>}>()
const emit=defineEmits<{close:[]}>()
const b=ref(start(props.team,props.stage)),selected=ref(-1),pause=ref(false),speed=ref(1),numbers=ref(true)
const run=shallowRef<Watch>()
const waves=computed(()=>run.value?watchWaves:classicWaves)
const roster=computed(()=>collection(props.team,!!props.trial))
const preferred=ref<Recruit>()
const planning=ref(props.stage===1),warning=ref(false)
const key='idle2.forest30.v1.'+(props.trial?'preview':'game')
const mastery=ref(readMastery())
try{mastery.value=readMastery(JSON.parse(localStorage.getItem(key)??'null'))}catch{warning.value=true}
function persist(){
 try{localStorage.setItem(key,JSON.stringify(mastery.value));warning.value=false}catch{warning.value=true}
}
function begin(mode:0|1,wave:number,hero?:Recruit){
 reset()
 preferred.value=hero
 run.value=new Watch(roster.value,mastery.value,mode,wave>0,wave||1)
 b.value=markRaw(run.value.view)
 planning.value=false
}
function changed(){triggerRef(b);animator?.place(selected.value)}
function finishPost(){if(b.value.units[selected.value])preferred.value=undefined;changed();selected.value=-1}
function previewPick(h?:Recruit){candidate.value=h}
const ready=ref(false),sprites=ref<string[]>([]),status=ref('')
const archer=ref('')
const wings=ref(''),beat=ref(0),flight=fairyMotion()
const bombs=ref(''),thrower=windupMotion(3)
const artilleryStrip=ref(''),catapult=windupMotion(4)
const artilleryUnits=computed(()=>{
 const state=b.value
 if(!artilleryStrip.value)return []
 const active=state.phase==='fight'&&state.tick>0
 return state.units.map((u,i)=>{
  if(!u||u.hero.skill!==4)return
  const pose=active?catapult.poses.get(u):undefined
  return {side:pose?.side??1,frame:pose?.frame||Number((beat.value+3*i)%14>=9)}
 })
})
const magic=ref(''),caster=windupMotion(5)
const mages=computed(()=>{
 const state=b.value
 if(!magic.value)return []
 const active=state.phase==='fight'&&state.tick>0
 return state.units.map((u,i)=>{
  if(!u||u.hero.skill!==5)return
  const pose=active?caster.poses.get(u):undefined
  return {side:pose?.side??1,frame:pose?.frame||Number((beat.value+3*i)%16>=11)}
 })
})
const fuse=['','','76% 26%','19% 28%','18% 22%','80% 42%']
const bombers=computed(()=>{
 const state=b.value
 if(!bombs.value)return []
 const active=state.phase==='fight'&&state.tick>0
 return state.units.map((u,i)=>{
  if(!u||u.hero.skill!==3)return
  const pose=active?thrower.poses.get(u):undefined
  return {side:pose?.side??1,frame:pose?.frame||Number((beat.value+i)%14>9)}
 })
})
const flyers=computed(()=>{
 const state=b.value
 if(!wings.value)return []
 const active=state.phase==='fight'&&state.tick>0
 return state.units.map((u,i)=>{
  if(!u||u.hero.skill!==1)return
  const pose=active?flight.poses.get(u):undefined
  return {side:pose?.side??1,frame:pose?.frame||[0,1,0,2][(beat.value+i)%4]}
 })
})
const trapper=windupMotion(2)
const trappers=computed(()=>{
 const state=b.value
 const active=state.phase==='fight'&&state.tick>0
 return state.units.map((u,i)=>{
  if(!u||u.hero.skill!==2)return
  const pose=active?trapper.poses.get(u):undefined
  return {side:pose?.side??1,frame:pose?.frame||Number((beat.value+i*3)%17>=12)}
 })
})
const motion=rangerMotion()
const poses=computed(()=>{
 const state=b.value
 const active=state.phase==='fight'&&state.tick>0
 return state.units.map((u,i)=>{
  if(!u||u.hero.skill!==0)return
  const pose=active?motion.poses.get(u):undefined
  return {side:pose?.side??1,frame:pose?.frame||Number((beat.value+3*i)%17>=12)}
 })
})
const unit=computed(()=>b.value.units[selected.value])
const preview=computed(()=>{
 const order=waves.value[run.value?run.value.world.wave-1:b.value.wave]??[]
 return [...new Set(order)].map(k=>({k,count:order.filter(n=>n===k).length}))
})
const candidate=ref<Hero>()
const radius=computed(()=>run.value?(unit.value?range(unit.value):candidate.value?run.value.range((candidate.value as Recruit).i):0):unit.value?range(unit.value):candidate.value?skills[candidate.value.skill].range:0)
function inspect(i:number){
 selected.value=i
 if(run.value){candidate.value=undefined;return}
 candidate.value=props.team.find(h=>free(b.value,h)>0&&skills[h.skill].cost<=b.value.gold)
   ?? props.team.find(h=>free(b.value,h)>0) ?? props.team[0]
}
const icons=ref<string[]>([])
const queen=computed(()=>b.value.enemies.find(e=>e.brood))
const campaignAreas=['Тёмная опушка','Заражённый ручей','Разлом скверны','Старый тракт','Гнездовье роя']
const waveBriefs=['Первые рабочие жуки проверяют оборону.','Бегуны ускоряют поток на поворотах.','Панцирники требуют точного распределения урона.','Рогачи опасны при прорыве к воротам.','Кислотники временно ослабляют башни.','Резаки набирают скорость после ранения.','Матка роя открывает новое гнездовье.']
const campaignArea=computed(()=>campaignAreas[Math.min(4,Math.floor(b.value.wave/3))])
const waveBrief=computed(()=>waveBriefs[Math.min(waveBriefs.length-1,b.value.wave)])
const finalReady=computed(()=>b.value.wave===waves.value.length-1&&b.value.phase==='ready')
const trialAvailable=computed(()=>!run.value&&props.trial&&!b.value.wave&&!b.value.units.some(Boolean)&&selected.value<0)
function trial(){
 if(!props.trial||b.value.wave||b.value.units.some(Boolean))return
 b.value.wave=waves.value.length-1
 b.value.gold=2400
}
function demo(){
 if(!trialAvailable.value||!ready.value)return
 place(b.value,0,props.team[0].id)
 place(b.value,1,props.team[1].id)
 place(b.value,2,props.team[1].id)
 nextWave()
}
const canvas=ref<HTMLCanvasElement>()
let animator:ReturnType<typeof effects>|undefined
let swarm:ReturnType<typeof swarmLayer>|undefined
const xy=(p:{x:number,y:number})=>({left:p.x/11.52+'%',top:p.y/20.48+'%'})
const entrance=xy(onRoad(0))
function choose(id:string){
 const i=selected.value
 place(b.value,i,id)
 if(b.value.units[i])animator?.place(i)
 selected.value=-1
}
function improve(){
 const i=selected.value
 upgrade(b.value,i)
 animator?.place(i)
}
const funded=ref(false)
function fund(){
 const u=unit.value
 if(!props.trial||funded.value||!u||u.hero.skill!==0||u.hero.stars!==18)return
 let total=0
 for(let level=u.level;level<u.hero.stars;level++)total+=price({...u,level})
 b.value.gold+=total
 funded.value=true
}
const breakMs=10000
const remaining=ref(0)
function nextWave(){
 if(!ready.value||!b.value.units.some(Boolean)||b.value.phase!=='ready')return
 remaining.value=0
 if(run.value){run.value.launch();triggerRef(b)}else launch(b.value)
}
// Sample real frame intervals, independent of the selected combat speed.
let sampleMs=0,frames=0,peak=0,fps=0,sampledPeak=0
function reset(){preferred.value=undefined;run.value=undefined;sampleMs=frames=peak=fps=sampledPeak=0;remaining.value=0;funded.value=false;carry=0;animator?.reset();swarm?.reset();b.value=start(props.team,props.stage);pause.value=false;selected.value=-1;status.value=''}
function hide(){if(document.hidden&&(b.value.phase==='fight'||remaining.value>0))pause.value=true}
let timer=0,last=0,carry=0
async function save(){
 if(!props.save)return
 status.value='Сохранение…'
 try{await props.save();status.value='Территория освобождена'}catch{status.value='Повторить сохранение'}
}
onMounted(async()=>{
 document.addEventListener('visibilitychange',hide)
 animator=effects(canvas.value!,s=>trapper.origin(s)??caster.origin(s)??catapult.origin(s)??thrower.origin(s)??flight.origin(s)??motion.origin(s),i=>mages.value[i])
 let elapsed=0
 function frame(now:number){
  timer=requestAnimationFrame(frame)
  const realMs=last?now-last:0
  const dt=Math.min(80,realMs)
  last=now
  if(planning.value||pause.value||selected.value>=0||document.hidden)return
  if(ready.value){
   elapsed+=dt
   beat.value=Math.floor(elapsed/130)
  }
  if(remaining.value>0&&b.value.units.some(Boolean)){
   remaining.value=Math.max(0,remaining.value-realMs)
   if(!remaining.value)nextWave()
  }
  const fight=b.value.phase==='fight'
  if(fight){
   if(props.trial&&realMs>0){
    sampleMs+=realMs
    frames++
    peak=Math.max(peak,b.value.enemies.length)
    if(sampleMs>=1000){
     fps=Math.round(1000*frames/sampleMs)
     sampledPeak=peak
     sampleMs=frames=peak=0
    }
   }
   carry+=dt*speed.value
   while(carry>=50&&b.value.phase==='fight'){
    carry-=50
    const before=toRaw(b.value).enemies
    swarm?.beforeStep(before)
    if(run.value){
     run.value.step()
     triggerRef(b)
     if(b.value.phase!=='fight'&&record(mastery.value,run.value))persist()
    }else step(b.value)
    swarm?.afterStep(before,toRaw(b.value).fx)
    trapper.update(b.value)
    if(archer.value)motion.update(b.value)
    if(wings.value)flight.update(b.value)
    if(artilleryStrip.value)catapult.update(b.value)
    if(magic.value)caster.update(b.value)
    if(bombs.value)thrower.update(b.value)
    animator?.tick(b.value)
   }
   if(String(b.value.phase)==='ready')remaining.value=breakMs
   if(String(b.value.phase)==='won'&&!run.value?.test)void save()
  }
  if(b.value.phase!=='fight')carry=0
  animator?.draw(dt*(fight?speed.value:1),b.value,carry/50,numbers.value,swarm?.draw,run.value?.world)
 }
 timer=requestAnimationFrame(frame)
 try{
  const [[a,d],sheet,fly,bomb,mageStrip,artStrip]=await Promise.all([art(props.atlas),props.ranger?loadRanger(props.ranger).catch(()=>''):'',props.fairy?loadStrip(props.fairy).catch(()=>''):'',props.bomber?loadStrip(props.bomber,218).catch(()=>''):'',props.mage?loadStrip(props.mage,235).catch(()=>''):'',props.artillery?loadStrip(props.artillery,235).catch(()=>''):''])
  artilleryStrip.value=artStrip
  magic.value=mageStrip
  bombs.value=bomb
  wings.value=fly
  archer.value=sheet
  swarm=swarmLayer(a);icons.value=swarm.icons;ready.value=true;sprites.value=d
 }catch{status.value='Ошибка загрузки графики'}
})
onUnmounted(()=>{cancelAnimationFrame(timer);document.removeEventListener('visibilitychange',hide)})
</script>
<template>
<div class="td-shell">
<div class="field" :class="{frozen:pause||selected>=0}">
 <div class="sun" aria-hidden="true"></div>
 <div class="canopy" aria-hidden="true">
  <i v-for="n in 8" :key="n" :style="{left:(n*37%97)+'%',animationDelay:-n*3.7+'s',animationDuration:(13+n%5*3)+'s'}"/>
 </div>
 <div class="hud barTD">
  <div class="trim" aria-hidden="true"><i v-for="n in 4" :key="n"/><b/></div>
  <div class="resources">
   <span :key="'life'+b.lives" :aria-label="'Здоровье '+b.lives"><i class="heart"/>{{b.lives}}{{run?.world.shield?'+'+run.world.shield:''}}</span>
   <span :key="'gold'+b.gold" :aria-label="'Золото '+b.gold"><i class="coin"/>{{b.gold}}</span>
   <div class="wave">Волна {{run?.world.wave??b.wave}}/{{waves.length}}<div><i :style="{width:100*(b.phase==='fight'?b.wave-1+b.spawn/waves[b.wave-1].length:b.wave)/waves.length+'%'}"/></div></div>
  </div>
  <button @click="speed=speed%3+1">×{{speed}}</button><button aria-label="Пауза" @click="pause=true"><i class="pauseIcon"/></button>
 </div>
 <div v-if="b.phase==='fight'&&b.wave<waves.length&&b.tick<38" class="salute" :key="b.wave">Волна {{b.wave}}</div>
 <div v-if="finalReady&&selected<0" class="royal alertTD">
  <b>Матка роя · последняя волна</b>
  <span>Призывает жуков, затем делает рывки. Прорыв матки — поражение.</span>
 </div>
 <div v-if="queen&&selected<0" class="royal meter" :class="{red:queen.brood?.rage}">
  <div class="trim" aria-hidden="true"><i v-for="n in 4" :key="n"/><b/></div>
  <div><b>{{queen.elite===3?'Бронелом':queen.elite===5?'Жнец':'Матка роя'}} · {{queen.brood?.rage?'II':'I'}}</b> {{Math.ceil(100*queen.hp/queen.max)}}%</div>
  <div class="track"><div :style="{width:100*queen.hp/queen.max+'%'}"/></div>
  <div>{{queen.elite===3?(queen.shield?'Щит · '+Math.ceil(queen.shield):'Без щита'):queen.elite===5?(queen.brood?.rage?'Рывок!':'Разгон'):queenAction(queen)==='Матка роя'?'Собирает рой':queenAction(queen)}}</div>
 </div>
 <template v-if="selected>=0&&radius">
  <div class="ring" :style="{...xy(pads[selected]),width:radius/5.76+'%'}"/>
  <svg class="coverage" viewBox="0 0 1152 2048" :style="{clipPath:'circle('+radius/Math.hypot(11.52,20.48)*Math.SQRT2+'% at '+pads[selected].x/11.52+'% '+pads[selected].y/20.48+'%)'}">
   <polyline :points="roadLine" stroke="#005e53" stroke-width="26" opacity=".45"/>
   <polyline :points="roadLine" stroke="#95fff2" stroke-width="10" stroke-dasharray="19 26"/>
  </svg>
 </template>
 <button v-for="(p,i) in pads" :key="i" class="pad" :aria-label="'Позиция '+(i+1)" :style="xy(p)" @click="inspect(i)">
  <img class="plinth" :class="{base:ready}" :src="ruins" alt="">
  <template v-if="b.units[i]">
   <div v-if="trappers[i]" class="hero trapper" :style="{scale:trappers[i]!.side+' 1'}">
    <img :src="trapArt" alt="Ловчая" :data-frame="trappers[i]!.frame" :style="{transform:'translateX(-'+trappers[i]!.frame*12.5+'%)'}">
   </div>
   <div v-else-if="mages[i]" class="hero mage" :style="{scale:mages[i]!.side+' 1'}">
    <img :src="magic" alt="Чародейка" :data-frame="mages[i]!.frame" :style="{transform:'translateX(-'+mages[i]!.frame*12.5+'%)'}">
   </div>
   <div v-else-if="artilleryUnits[i]" class="hero artillery" :style="{scale:artilleryUnits[i]!.side+' 1'}">
    <img :src="artilleryStrip" alt="Артиллеристка" :data-frame="artilleryUnits[i]!.frame" :style="{transform:'translateX(-'+artilleryUnits[i]!.frame*12.5+'%)'}">
   </div>
   <div v-else-if="bombers[i]" class="hero bomber" :style="{scale:bombers[i]!.side+' 1'}">
    <img :src="bombs" alt="Подрывница" :data-frame="bombers[i]!.frame" :style="{transform:'translateX(-'+bombers[i]!.frame*12.5+'%)'}">
    <i v-if="fuse[bombers[i]!.frame]" :style="{left:fuse[bombers[i]!.frame].split(' ')[0],top:fuse[bombers[i]!.frame].split(' ')[1]}"/>
   </div>
   <div v-else-if="flyers[i]" class="hero fairy" :style="{scale:flyers[i]!.side+' 1'}">
    <img :src="wings" alt="Перехватчица" :data-frame="flyers[i]!.frame" :style="{transform:'translateX(-'+flyers[i]!.frame*12.5+'%)'}">
   </div>
   <div v-else-if="archer&&b.units[i]!.hero.skill===0" class="hero ranger" :style="{scale:(poses[i]?.side??1)+' 1'}">
    <img :src="archer" alt="Арбалетчица" :data-frame="poses[i]?.frame??0" :style="{transform:'translateX(-'+(poses[i]?.frame??0)*12.5+'%)'}">
   </div>
   <img v-else-if="(!run&&atlas)||b.units[i]!.hero.image" class="hero" :class="{firing:b.shots.some(s=>s.from.x===p.x&&s.from.y===p.y-81&&s.ticks>=s.total-1),portrait:!!run||!atlas,air:!run&&atlas&&[1,4].includes(b.units[i]!.hero.skill)}" :src="!run&&atlas?sprites[b.units[i]!.hero.skill]:b.units[i]!.hero.image" alt="">
   <strong v-else>{{b.units[i]!.hero.name}}</strong>
   <Stars :key="b.units[i]!.level" :level="b.units[i]!.level" :acid="b.units[i]!.acid"/>
  </template>
  <template v-else-if="selected===i&&candidate">
   <img v-if="(!run&&atlas)||candidate.image" class="hero ghost" :class="{portrait:!!run||!atlas}" :src="!run&&atlas?sprites[candidate.skill]:candidate.image" alt="">
   <strong v-else>{{candidate.name}}</strong>
  </template>
 </button>
 <canvas ref="canvas" aria-hidden="true"/>
 <div v-if="selected<0&&!b.wave&&!b.units.some(Boolean)&&!run" class="hint">{{team.length?'Выбери место для защитницы':'Сначала призови героиню на Алтаре'}}</div>
 <div v-if="run&&!run.canStart()&&selected<0" class="hint">{{preferred?preferred.name+' · нажми на пост':b.units.some(Boolean)?'Нужна атакующая героиня':'Нажми на пост и выбери героиню'}}</div>
 <button v-if="stage===1&&!run&&selected<0&&!b.wave&&!b.units.some(Boolean)&&!pause" class="trial enterWatch" :disabled="!ready" @click="planning=true">Лесной дозор · 30 волн</button>
 <Mastery v-if="planning" :direct="direct&&!run" :team="roster" :trial="props.trial" :data="mastery" :warning="warning" @save="persist" @play="begin" @close="direct&&!run?emit('close'):planning=false" />
 <button v-if="trialAvailable" :disabled="!ready" class="trial demo" @click="demo">Быстрый бой</button>
 <button v-if="trialAvailable" class="trial" @click="trial">Проба босса · волна 15</button>
  <div v-if="remaining" class="countdown" role="timer" :class="{urgent:remaining<=3000}"
   :style="{...entrance,'--remaining':remaining/breakMs*100+'%'}" :aria-label="'До волны '+(b.wave+1)+' · '+Math.ceil(remaining/1000)+' с'">{{Math.ceil(remaining/1000)}}</div>
 <div v-if="!queen" class="foot barTD">
  <div class="trim" aria-hidden="true"><i v-for="n in 4" :key="n"/><b/></div>
  <div class="location-badge"  :title="campaignArea" :aria-label="campaignArea"></div>
  <div class="incoming">
   <span v-for="{k,count} in preview" :key="k"><img :alt="bugs[k]" :class="{crowned:k===queenKind}" :src="icons[k]"><b>×{{count}}</b></span>
  </div>
  <button class="go" :disabled="!ready||!b.units.some(Boolean)||(run&&!run.canStart())||b.phase!=='ready'" @click="nextWave">{{b.phase==='fight'?b.spawn+' / '+waves[b.wave-1].length:remaining?'Сейчас':'В бой'}}</button>
 </div>
 <div v-if="selected>=0" class="veil" :class="{upper:pads[selected].y>1080}" @click.self="selected=-1">
  <div class="panel" :class="{watchPost:run}">
   <button class="close" aria-label="Закрыть" @click="selected=-1">×</button>
   <WatchPost v-if="run" :run="run" :pos="selected" :preferred="preferred?.i" @preview="previewPick" @change="changed" @close="finishPost"/>
   <template v-else-if="unit">
    <div class="summary">
     <img v-if="atlas||unit.hero.image" :src="atlas?sprites[unit.hero.skill]:unit.hero.image" alt="">
     <div><b>{{unit.hero.name}}</b><br>{{skills[unit.hero.skill].name}}</div>
    </div>
    <div class="stats">
     <span>Уровень<b>{{unit.level}} / {{unit.hero.stars}} ★</b></span>
     <span>Урон<b>{{power(unit)}} <em v-if="unit.level<unit.hero.stars">→ {{power({...unit,level:unit.level+1})}}</em></b></span>
     <span>Радиус<b>{{range(unit)}} <em v-if="unit.level<unit.hero.stars">→ {{range({...unit,level:unit.level+1})}}</em></b></span>
    </div>
    <button class="aim" @click="unit.priority=(unit.priority+1)%5">◎ Цель · {{['Первая','Сильная','Быстрая','Слабая','Матка'][unit.priority]}} ↻</button>
    <button v-if="props.trial&&!funded&&unit.hero.skill===0&&unit.level<18&&unit.hero.stars===18" class="fund" @click="fund">Золото до ×8</button>
    <div class="trade">
     <button @click="sell(b,selected);selected=-1">Продать · +{{Math.floor(unit.spent*.75)}} <i class="coin"/></button>
     <button class="go" v-if="unit.level<unit.hero.stars" :disabled="price(unit)>b.gold" @click="improve()">Улучшить · {{price(unit)}} <i class="coin"/></button>
     <span v-else>Предел звёзд</span>
    </div>
   </template>
   <template v-else>
    <p v-if="!candidate">Призови героиню на Алтаре</p>
    <template v-else>
     <div class="label">{{candidate.name}} · {{candidate.stars}}★ · {{b.gold}} <i class="coin"/></div>
     <div class="choices">
      <button class="pick" v-for="h in team" :key="h.id" :aria-label="h.name" :aria-pressed="candidate.id===h.id" @click="candidate=h">
       <img v-if="atlas||h.image" :src="atlas?sprites[h.skill]:h.image" alt="">
       <span v-else>{{h.name.slice(0,3)}}</span>
       <small>×{{free(b,h)}}</small>
       <b :class="{poor:skills[h.skill].cost>b.gold}">{{skills[h.skill].cost}}</b>
      </button>
     </div>
     <div class="order">
      <div>{{skills[candidate.skill].name}}<br><small>Урон {{skills[candidate.skill].power}} · Радиус {{radius}}</small></div>
      <button class="buy" :disabled="!free(b,candidate)||skills[candidate.skill].cost>b.gold" @click="choose(candidate.id)">{{!free(b,candidate)?'Все заняты':skills[candidate.skill].cost>b.gold?'Не хватает '+(skills[candidate.skill].cost-b.gold):'Поставить · '+skills[candidate.skill].cost}} <i class="coin"/></button>
     </div>
    </template>
   </template>
  </div>
 </div>
 <div v-else-if="pause||['lost','won'].includes(b.phase)||status.startsWith('Ошибка')" class="veil center">
  <div class="panel endpanel" :class="{victory:b.phase==='won'}">
   <div class="crest" aria-hidden="true">{{b.phase==='won'?'♛':b.phase==='lost'?'✕':'Ⅱ'}}</div>
   <h2>{{b.phase==='won'?'Поляна свободна':b.phase==='lost'?'Рой прорвался':'Лесная поляна'}}</h2>
   <p v-if="b.phase==='won'">Матка повержена. Дорога в поселение снова открыта.</p>
   <div v-if="!run&&b.phase==='won'&&atlas" class="parade"><img v-for="(h,n) in team.filter(h=>free(b,h)<h.copies)" :key="h.id" :src="sprites[h.skill]" :style="{animationDelay:(.3+n*.14)+'s'}" :alt="h.name"></div>
   <div class="result">Волна {{b.wave}} / {{waves.length}}  ·  Здоровье {{b.lives}} / 20</div>
   <small v-if="pause&&props.trial&&fps">За последнюю секунду · {{fps}} FPS · до {{sampledPeak}} жуков</small>
   <p v-if="run">{{run.test?'Тест · без сохранения':(run.mode?'Натиск':'Дозор')+' · рекорд '+mastery.best[run.mode]+'/30'}} {{warning?'· только на сеанс':''}}</p>
   <button v-if="run" :disabled="status==='Сохранение…'" @click="planning=true">Древо и новый бой</button>
   <button v-if="run" @click="begin(run.mode,run.test?run.world.wave:0)" :disabled="status==='Сохранение…'">Повторить дозор</button>
   <p v-if="status">{{status}}</p>
   <button v-if="status.startsWith('Повторить')" @click="save">Сохранить</button>
   <template v-if="pause"><button class="go" @click="pause=false">Продолжить</button><button @click="numbers=!numbers">Числа урона · {{numbers?'да':'нет'}}</button></template>
   <button :disabled="status==='Сохранение…'" @click="reset">{{run?'К обычному бою':'Начать заново'}}</button>
   <button v-if="stage" :disabled="status==='Сохранение…'" @click="emit('close')">К карте</button>
  </div>
 </div>
</div>
</div>
</template>
<style scoped>
.field .trial.enterWatch{top:16%;bottom:auto;background:#194e49;color:#ffdf94}
.field .panel.watchPost{max-height:72%}
</style>
<style scoped src="./battle.css"></style>
<style scoped src="./jewel.css"></style>
