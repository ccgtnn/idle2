<script setup lang="ts">
import {computed} from 'vue'
import {pinnedReady,encounters,honeyReady,reservedHerdSlots,type Farm} from './index'
import {sec} from './layout'
import Icon from './Icon.vue'
import {hold} from './hold'
const p=defineProps<{s:Farm,tab:string|null,paused:boolean,wheat:boolean,allowApiary:boolean}>()
const emit=defineEmits<{tab:[name:'shop'|'road'|'encounter'|'apiary'|null],wheat:[],market:[repeat:boolean]}>()
const encounter=computed(()=>p.s.encounter.active),press=hold()
</script>
<template>
<button v-if="encounter&&!tab&&!paused" class="encounter-entry" aria-label="Событие фермы" @click="emit('tab','encounter')">
 <Icon :n="encounters[encounter.kind].icon"/><span>{{encounters[encounter.kind].title}}</span><b>{{sec(encounter.end-s.tick)}}</b>
</button>
<footer :class="{'with-apiary':allowApiary}" :inert="!!tab||paused">
<button :class="{selected:wheat}" :aria-pressed="wheat" @click="emit('wheat')"><Icon :n="wheat?22:65"/>{{wheat?'Пшеница':'Полив'}}</button>
<button @click="emit('tab','shop')"><Icon :n="66"/>Животные<b>{{s.animals.length}}{{reservedHerdSlots(s)?'+1':''}} / 7<template v-if="s.breeding?.job&&s.tick>=s.breeding.job.readyAt"> · ✓</template></b></button>
<button aria-label="Развитие фермы" @click="emit('tab','road')"><Icon :n="67"/>Развитие</button>
<button data-hold="market" @contextmenu.prevent @pointerdown="press.begin" @pointerup="press.end" @pointercancel="press.cancel" @click="emit('market',press.take($event))"><Icon :n="68"/>Рынок<b v-if="s.trip">{{sec(s.trip)}}</b><b v-else-if="pinnedReady(s)">✓ Заказ</b></button>
<button v-if="allowApiary" aria-label="Пасека" @click="emit('tab','apiary')"><Icon :n="104"/>Пасека<b v-if="s.apiary?.job">{{honeyReady(s)?'✓ Сбор':sec(s.apiary.job.readyAt-s.tick)}}</b></button>
</footer>
<button v-if="tab&&!paused&&(s.enemy||s.cage)" class="dangerLink" @click="emit('tab',null)">
 <template v-if="s.enemy">{{s.enemy.kind==='fox'?'Лиса':'Медведь'}} · {{sec(s.enemy.end-s.tick)}} · На поляну →</template>
 <template v-else-if="s.cage">Клетка · {{sec(s.cage.end-s.tick)}} · На поляну →</template>
</button>
<button v-if="encounter&&tab&&tab!=='encounter'&&!paused&&!s.enemy&&!s.cage" class="dangerLink encounter-jump" aria-label="Событие фермы" @click="emit('tab','encounter')">
 {{encounters[encounter.kind].title}} · {{sec(encounter.end-s.tick)}}
</button>
</template>
