<script setup lang="ts">
import {computed,ref} from 'vue'
import {companions,type Companion} from './companions'
import {balance,maxHp} from './tree'
import {day} from '../../core/time'
import {price,portals,healStep,type Profile} from './progress'
import {biomes,foes} from './floors'
import HealthBar from './HealthBar.vue'
const props=defineProps<{game:boolean,ready:boolean,profile:Profile,hero:Companion,now:number,warning:string}>()
defineEmits<{tree:[],close:[],back:[],go:[floor:number,fee:number],resume:[],supply:[]}>()
const floor=ref(1)
const fee=computed(()=>price(props.profile,floor.value))
const until=computed(()=>{
 const ms=props.profile.stamp+(maxHp(props.profile.build)-props.profile.hp)*healStep-props.now
 const m=Math.max(0,Math.ceil(ms/60000))
 return Math.floor(m/60)+' ч '+m%60+' мин'
})
</script>
<template>
<div class="gate">
 <small>ФЕЛЛАРИЯ · ПОДЗЕМЕЛЬЕ</small>
 <h1>{{profile.run?'Спуск приостановлен':'Карта глубин'}}</h1>
 <div class="summary"><span>Рекорд<b>{{profile.best}} / {{foes.length}}</b></span><span>Забеги<b>{{profile.starts}}</b></span><span>Победы<b>{{profile.wins}}</b></span></div>
 <button class="treeOpen" :disabled="!!profile.run" @click="$emit('tree')">✦ Древо глубин · {{balance(profile)}} опыта<span v-if="profile.run"> · после спуска</span></button>
 <div class="map" tabindex="0" aria-label="Зоны подземелья">
  <div v-for="(name,k) in biomes" :key="k" class="zone">
   <strong>{{name}}</strong>
   <div class="nodes"><span v-for="j in 10" :key="j" :class="{paid:profile.daily?.date===day(now)&&profile.daily.paid.includes(10*k+j-1),reached:profile.best>=10*k+j,here:10*k+j===(profile.run?profile.run.fight.round+1:floor)}">{{10*k+j}}</span></div>
  </div>
 </div>
 <div class="pack">
  <div>1 ♦ за победу, ещё 1 ♦ за каждую оправу взрывом или на дне. Раз в день за этаж.</div>
  <div class="line"><strong>{{companions[profile.run?.fight.hero??hero].name}}</strong><span>♦ {{profile.crystals}} кристаллов</span></div>
  <div v-if="(profile.run?.fight.hero??hero)==='solo'">Базовый урон меча · 4 · Без ульты</div>
  <HealthBar :max="maxHp(profile.build)" :hp="profile.hp" :motion="false"/>
  <div v-if="!profile.run&&profile.hp<maxHp(profile.build)">{{profile.hp}} / {{maxHp(profile.build)}} HP · До полного здоровья · {{until}}</div>
  <div>{{game?'В инвентаре':'В хранилище'}} · {{profile.gold}} золота · {{profile.ore}} руды</div>
 </div>
 <template v-if="profile.run">
  <p>Этаж {{profile.run.fight.round+1}} · {{profile.run.fight.gold}} золота · {{profile.run.fight.ore}} руды в сумке</p>
  <button class="go" :disabled="!ready" @click="$emit('resume')">Продолжить без оплаты</button>
 </template>
 <template v-else>
  <strong>Стартовый этаж</strong>
  <div class="portals"><button v-for="n in [1,...portals]" :key="n" :aria-pressed="floor===n" :disabled="n>1&&(n>profile.best||!profile.inventory[n])" @click="floor=n">{{n}} этаж<small>{{n===1?'Вход':n>profile.best?'Закрыт':'Портал ×'+profile.inventory[n]}}</small></button></div>
  <p>{{floor>1?'Только 1 портал. Вход и кристаллы сохраняются. Пропущенные этажи без наград и усилений.':'Первый вход бесплатный. Обновление в 04:00 Екб. Порталы открываются при достижении этажа.'}}</p>
  <button class="go" :disabled="!ready||!profile.hp||fee>profile.crystals" @click="$emit('go',floor,fee)">{{!profile.hp?'Нужно восстановить здоровье':fee>profile.crystals?'Не хватает кристаллов':floor>1?'Войти · 1 портал':'Войти · '+(fee?fee+' кристаллов':'бесплатно')}}</button>
  <button @click="$emit('back')">Выбор спутницы</button>
  <slot/>
 </template>
 <template v-if="game">
  <p>Пройди 2-й, 6-й или 10-й этаж и перейди дальше. В конце спуска получишь портал на следующий этаж. Каждый портал выдаётся раз в день.</p>
  <button @click="$emit('close')">В окрестности</button>
 </template>
 <p v-if="warning" class="warn">{{warning}}</p>
</div>
</template>
<style scoped>
.gate{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;gap:clamp(6px,1.4dvh,14px);overflow:auto;padding:3dvh 4%;text-align:center;background:linear-gradient(#05082566,#080e24 57%);font-size:13px;text-shadow:0 1px 4px #000}
.gate>*{flex-shrink:0}
h1{font-size:27px}
.summary,.line,.portals,.nodes{display:flex;justify-content:space-between;align-items:center}
.summary{background:#080f26d9;border-radius:14px;padding:9px;color:#ddd9ef;font-size:12px}
.summary span{flex:1}
.summary b{font-size:19px}
.treeOpen{color:#8af1dd;border-color:#4bafaa;background:#132c3d;font-size:15px}.mastery{display:grid;gap:4px;padding:9px 12px;color:#d4ddff;font-size:12px;border-radius:14px;background:#17213e}
.mastery progress{width:100%;height:8px;accent-color:#73ded4}
.zone:nth-child(n+4){background-image:linear-gradient(115deg,#10152e,#213f54);border-color:#728db0}
.zone:nth-child(2n+4){background-image:linear-gradient(125deg,#311b38,#151329);border-color:#aa759b}
.map{max-height:31dvh;overflow-y:auto;display:grid;gap:7px;flex:0 0 auto}
.zone{border:1px solid #ac915a;border-radius:14px;padding:7px;background:linear-gradient(#05091944,#070b20cc),url('../../../art/dungeon/mine.webp?inline') center 30%/cover;display:flex;flex-direction:column;justify-content:space-between;gap:6px;font:bold 16px Georgia}
.zone+ .zone{border-color:#548e92;background-image:linear-gradient(#05091944,#070b20cc),url('../../../art/dungeon/caves.webp?inline')}
.zone:nth-child(3){border-color:#b886d7;background-image:linear-gradient(#230f36a6,#120a24e8),repeating-conic-gradient(from 12deg at 80% 30%,#d2bbff 0deg 1deg,#57356b 1deg 19deg)}
.nodes span{width:9%;max-width:34px;aspect-ratio:1;display:grid;place-items:center;border-radius:50%;background:#090f22e6;border:1px solid #666981;font:12px system-ui;color:#c5c8df}
.nodes .reached{color:#80ffe2;border-color:#50c7b5}
.nodes .paid{box-shadow:inset 0 -3px #ffd17d}
.nodes .here{background:#ffcf76;color:#24142a;font-weight:800;box-shadow:0 0 13px #ffb144;text-shadow:none}
.pack{display:grid;gap:6px;padding:10px 12px;border-radius:12px;background:#141933;color:#dad7ee;font-size:12px}
.line{color:#ffe29a;font-size:15px}
.line span{color:#ceb6ff;font-size:13px}
.portals{gap:5px}
.portals button{flex:1;padding:5px 0;font-size:13px}
.portals small{display:block;letter-spacing:0;color:#ccc1f4}
button[aria-pressed=true]{background:#423062;border-color:#d2a3ff;box-shadow:0 0 12px #a271f05e}
button:disabled{opacity:.48}
.go{background:linear-gradient(#ffedb5,#dfa353);color:#221832;font-size:16px}
p,summary{margin:0;font-size:12px;color:#c5c4df}
.warn{color:#ffac91}
</style>
