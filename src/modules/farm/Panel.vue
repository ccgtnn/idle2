<script setup lang="ts">
import {ref} from 'vue'
import {helpers,kinds,adopt,type Farm,type Site,refill,goods,products,buildings,recipes,upgrades,stat,duration,upgrade,buy,craft} from './index'
import Pause from './Pause.vue'
import Trade from './Trade.vue'
import Road from './Road.vue'
import './panels.css'
import Icon from './Icon.vue'
defineProps<{s:Farm,dock:boolean,muted:boolean,tab:Site|'pause'|'shop'|'win'|'road'}>()
const emit=defineEmits<{sound:[],close:[],restart:[campaign:boolean],road:[]}>()
const error=ref('')
function act(message:string){error.value=message;if(!message)emit('close')}
const labels={pause:'Ферма · V0.3.6',win:'Заказ выполнен!',shop:'Животные',road:'Развитие'}
</script>
<template>
<div class="shade" :class="{compact:tab in buildings||tab==='shop'}" @click.self="emit('close')">
<article :class="[tab,{dock:dock||tab==='shop'}]" role="dialog" aria-labelledby="panelTitle" aria-modal="true" @click.stop>
<header><h2 id="panelTitle">{{ tab in labels?labels[tab as keyof typeof labels]:buildings[tab as Site][0] }}</h2><button aria-label="Закрыть" @click="emit('close')">×</button></header>
<p v-if="tab in labels && tab!=='shop'"><Icon :n="14"/> {{s.money}} · Выручка {{s.revenue}} / 180</p>
<Pause v-if="tab==='pause'||tab==='win'" :won="tab==='win'" :campaign="s.campaign" :muted="muted"
 @close="emit('close')" @restart="emit('restart',$event)" @sound="emit('sound')" @road="emit('road')"/>
<Road v-else-if="tab==='road'" :s="s" @act="act"/>
<template v-else-if="tab==='shop'">
<div class="animals"><button @click="act(buy(s,false))"><Icon :n="4"/> Курица · 40</button>
<button @click="act(buy(s,true))"><Icon :n="16"/> Корова · 60</button>
<button v-for="k in kinds" :key="k" :disabled="!!s.pets[k]" @click="act(adopt(s,k))">
<Icon :n="helpers[k].frame+4"/>{{helpers[k].name}} · {{s.pets[k]?'дома':helpers[k].price}}
<span>{{helpers[k].task}}</span></button></div>
</template>
<template v-else>
<Trade v-if="tab==='cart'||tab==='store'" :s="s" :market="tab==='cart'" @act="act"/>
<button v-if="tab==='well'" :disabled="!!s.refill||s.water>=stat(s,'well')" @click="act(refill(s))">Набрать воду · 4 с</button>
<div v-if="tab==='oven'||tab==='mill'||tab==='dairy'" class="recipes"><button v-for="r in Object.values(recipes).filter(r=>r.site===tab)" :key="r.output" :disabled="!!s.jobs[tab]" @click="act(craft(s,r.output))">
<Icon :n="products[r.output][2]"/><div>{{products[r.output][0]}} · {{products[r.output][1]}} мон. · {{Math.ceil(duration(s,r)/10)}} с<br>
<span v-for="k in goods.filter(k=>r.cost[k])" :key="k"> {{products[k][0]}} {{s.stock[k]??0}}/{{r.cost[k]}} </span></div></button></div>
<button aria-label="Улучшить" class="upgrade" :disabled="s.levels[tab]===2" @click="act(upgrade(s,tab))">
<div>{{buildings[tab][4]}} · {{stat(s,tab)}}<template v-if="s.levels[tab]<2"> → {{buildings[tab][6+s.levels[tab]]}}</template></div>
<strong v-if="s.levels[tab]<2">↑ {{upgrades[s.levels[tab]]}} мон.</strong><strong v-else>Макс.</strong>
</button>
</template>
<p v-if="error" role="alert">{{error}}</p>
</article></div>
</template>
