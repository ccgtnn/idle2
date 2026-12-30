<script setup lang="ts">
import {stat} from './tree'
import {evasion} from './strikes'
import {secured} from './progress'
import {owned, value} from './perks'
import {companions, type Companion} from './companions'
import {biomes} from './floors'
import {seriesTime, decay} from './series'
import {guide as instructions} from './depths'
import {capacity, foes, type Battle} from "./battle"
import {computed, ref} from 'vue'
import {ruleFor} from './combatText'
import type {Profile} from './profile'
const props=defineProps<{fight:Battle,mode:string,journey:boolean,projected:number,profile:Profile,warning:string,busy:boolean,sandbox?:boolean,chosen:Companion}>()
const route=defineModel<number>('route',{required:true})
const motion=defineModel<boolean>('motion',{required:true})
defineEmits<{resume:[],depart:[],leave:[],pick:[],launch:[round:number],practice:[size:number]}>()
const abandon=ref(false)
const floor=computed(()=>foes[props.fight.round])
const hero=computed(()=>companions[props.mode==='fight'?props.fight.hero:props.chosen])
const limit=computed(()=>capacity(props.fight))
const taken=computed(()=>owned(props.fight.perks))
const rule=computed(()=>ruleFor(props.fight))
const safeLoot=computed(()=>secured(props.fight))

</script>
<template>
 <aside v-if="abandon"><div>
 <h2>Завершить забег?</h2>
 <template v-if="journey">
 <p>{{sandbox?'В хранилище':'В инвентарь'}} · <strong v-if="fight.depths">{{projected}} ♦ · </strong>{{safeLoot.gold}} золота · {{safeLoot.ore}} руды</p>
 <p>Потеряете · {{fight.gold-safeLoot.gold}} золота · {{fight.ore-safeLoot.ore}} руды</p>
 </template>
 <p>Усиления сбросятся. Продолжить этот забег будет нельзя.</p>
 <button @click="$emit('resume')" >Вернуться в бой</button>
 <button @click="$emit('leave')" >Завершить забег</button>
 </div></aside>
 <aside v-else @click.self="$emit('resume')" ><div>
 <h2>{{mode==='fight'?'Пауза':'Подземелье · V1.4.9'}}</h2>
 <template v-if="mode==='fight'">
 <strong>{{hero.name}} · {{journey?'Обычный спуск':fight.lab?'Испытание усилений':'Тренировка'}}</strong>
 <p v-if="journey&&fight.depths"><strong>Кристаллы за спуск · {{projected}} ♦</strong> · В кошельке {{profile.crystals}} ♦</p>
 <p v-if="journey">При гибели и выходе сохраняется добыча пройденных этажей за вычетом покупок.</p>
 <p v-if="journey">{{warning||'Забег сохранён. Можно закрыть игру.'}}</p>
 <p v-if="fight.depths">{{instructions[fight.hero]}}</p>
 <p v-if="fight.build">Уклонение цели · {{evasion(fight)}}% за меч. Хотя бы один меч попадает. Магия попадает всегда.</p>
 <p v-if="fight.depths">♦ После руды — награда за этаж, в скобках — сумма за спуск. За победу 1 ♦, ещё 1 ♦ за взрыв по золотой оправе или доставку вниз. Обычный ряд передаёт оправу новой фишке. {{journey?'Раз в день за этаж при завершении спуска.':'Тренировка без выплат.'}}</p>
 <p v-if="!taken.length">{{fight.lab?'Выбор перед каждым этажом':'Первое усиление после 5-го этажа'}}</p>
 <div v-for="p in taken" :key="p.id" class="taken"><strong>{{p.title}} · {{['','I','II','III'][fight.perks[p.id]!]}}</strong><br>{{p.condition}} · {{value(fight.perks,p.id)}} {{p.unit}}</div>
 <p v-if="rule">{{rule.name}} · {{rule.tip}}</p>
 <p>Этаж {{fight.round+1}} · {{floor.name}}. {{fight.hero==='solo'&&fight.round===6?hero.detail:floor.tip}} {{fight.hero==='solo'?'Здоровье сохраняется':'Здоровье и заряд сохраняются'}}, щит сбрасывается.</p></template>
 <template v-else-if="sandbox"><p>Тренировка · без оплаты и рекордов</p>
 <p>В тренировке действует текущая сборка Древа глубин.</p>
 <button class="route" @click="route=route%999+1">Маршрут №{{route}} · сменить ↻</button>
 <template v-for="(name,k) in biomes" :key="name">
 <h3>{{name}}</h3>
 <div class="select"><button v-for="j in 10" :key="j" :disabled="busy" @click="$emit('launch',10*k+j-1)">{{10*k+j}}</button></div>
 </template></template>
 <p>Серия усиливает мечи, золото и руду до ×{{Number((3+stat(fight.build,'cap')).toFixed(2))}}. Через {{seriesTime(fight)/1000}} с без хода теряешь одну ступень, затем ещё по одной каждые {{String(decay(fight)/1000).replace('.',',')}} с. Во время успешного хода отсчёт стоит.</p>
 <p>До бонусов и уклонения три меча наносят {{hero.sword*3}} урона, три щита дают 6 брони, три сердца лечат на 3 HP. Базовый предел брони — 30. Враг атакует по таймеру. Во время каскада отсчёт стоит.</p>
 <p v-if="fight.hero==='solo'">{{hero.passive}} {{hero.detail}}</p>
 <p v-else>{{hero.name}} · {{hero.passive}} {{hero.power}} с 7-го этажа за каждые 9 зарядов. Текущий предел запаса ульт · {{limit}}. Лишний заряд сгорает. Одно нажатие расходует одну ульту. {{hero.detail}}</p>
 <p>Через 5 секунд без хода подсветится пара. Кнопка «?» покажет её сразу. Фишка в камне участвует в рядах, но двигать её нельзя. Четвёрка создаёт луч, пятёрка очищает цвет, угол даёт взрыв, буква Т — крест.</p>
 <label><input type="checkbox" v-model="motion"> Анимации и вспышки</label>
 <template v-if="sandbox&&mode!=='fight'"><p>Начать тренировку на поле</p>
 <nav><button v-for="n in [5,6,7,8]" :key="n" @click="$emit('practice',n)">{{n}}×{{n}}</button></nav></template>
 <button @click="$emit('resume')" >Продолжить</button>
 <button v-if="!sandbox&&journey" :disabled="busy" @click="$emit('depart')" >Сохранить и выйти</button>
 <button v-if="mode==='fight'" :disabled="busy" @click="abandon=true">Прервать забег</button>
 <button v-if="mode==='training'" :disabled="busy" @click="$emit('pick')" >Выбор героини</button>
 </div></aside>
</template>
