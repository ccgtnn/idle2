<script setup lang="ts">
import {type Farm,buildings,sites,upgrade,upgrades} from './index'
import Icon from './Icon.vue'
defineProps<{s:Farm}>()
const emit=defineEmits<{act:[message:string]}>()
</script>
<template>
<details><summary>Все этапы и правила</summary><p>V0.1 · Полив, куры, хищники и торговля.<br>V0.2 · Переработка, доставка и улучшения.<br>V0.3.1 · Сытость, отдых, побег от хищников и пробная миссия.<br>V0.3.2 · Ловушки, клетки и продажа хищников.<br>V0.3.3 · Кошка подбирает яйца, молоко и пшеницу по очереди. Собака задерживает хищника до конца отсчёта. Успей поймать его, иначе он уйдёт без добычи.<br>V0.3.4 · Полив, рост растений, сбор, работа зданий и поездка на рынок.<br>V0.3.5 · Дождь позволяет поливать бесплатно. Солнце ускоряет новые посевы пшеницы, ветер — новый помол. Ярмарка удваивает цену яиц при отправке. Касание золотого яйца даёт 15 монет вне выручки.<br>V0.3.6 · Автопауза, управление и оптимизация.</p></details>
<div v-for="b in sites" :key="b" class="line"><Icon :n="buildings[b][1]"/><div>{{buildings[b][0]}} · {{s.levels[b]+1}}<br>{{buildings[b][4]}} {{buildings[b].slice(5).join(' → ')}}</div>
<button :disabled="s.levels[b]===2" @click="emit('act',upgrade(s,b))">{{upgrades[s.levels[b]]??'★'}}</button></div>
<p>В планах · V0.4 сохранения, кампания и контракты.</p>
</template>
