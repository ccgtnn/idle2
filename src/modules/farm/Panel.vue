<script setup lang="ts">
import {ref} from 'vue'
import {helpers,kinds,adopt,type Farm,type Site,type Basket,type Item,goods,products,buildings,recipes,upgrades,sites,stat,count,slots,space,unitPrice,quote,duration,upgrade,buy,ship,craft} from './index'
import Icon from './Icon.vue'
const p=defineProps<{s:Farm,dock:boolean,muted:boolean,tab:Site|'pause'|'shop'|'win'|'road'}>()
const emit=defineEmits<{sound:[],close:[],restart:[campaign:boolean],road:[]}>()
const error=ref(''),load=ref<Basket>({})
function act(message:string){error.value=message;if(!message)emit('close')}
function adjust(k:Item,d:number){load.value[k]=(load.value[k]??0)+d}
const labels={pause:'Ферма · V0.3.5',win:'Заказ выполнен!',shop:'Животные',road:'Развитие'}
</script>
<template>
<div class="shade" :class="{compact:tab in buildings||tab==='shop'}" @click.self="emit('close')">
<article :class="[tab,{dock:dock||tab==='shop'}]" role="dialog" aria-modal="true" @click.stop>
<header><h2>{{ tab in labels?labels[tab as keyof typeof labels]:buildings[tab as Site][0] }}</h2><button aria-label="Закрыть" @click="emit('close')">×</button></header>
<p v-if="tab in labels && tab!=='shop'"><Icon :n="14"/> {{s.money}} · Выручка {{s.revenue}} / 180</p>
<template v-if="tab==='pause'||tab==='win'">
<button :aria-pressed="!muted" @click="emit('sound')">Звук · {{muted?'выключен':'включён'}}</button>
<p>Трава над животным означает голод. Одно кормление даёт два яйца с интервалом 6 с или две бутылки молока с интервалом 10 с. Зелёная полоска показывает сытость.</p>
<p>Касание поляны выращивает траву. Переключи посев на пшеницу для мельницы. Собирай товары за 22 с. Нажми на лису дважды, на медведя четыре раза до кражи. Ловушка с приманкой за 8 монет поймает следующего зверя сама. Забери клетку за 18 с и продай её через повозку.</p>
<p>На рынке выбери груз. Монеты придут через 9 с. Улучшения доступны в зданиях и в разделе «Развитие».</p>
<button @click="emit('close')">{{tab==='win'?'Играть дальше':'Продолжить'}}</button>
<button @click="emit('road')">Развитие</button><button @click="emit('restart',false)">Заново · свободная игра</button>
<p>В свободной игре голод останавливает производство. В пробной миссии животное погибает через 45 с голода. Собери 180 монет выручки, чтобы вернуться в свободный режим.</p>
<button @click="emit('restart',true)">Проба кампании · начать заново</button>
</template>
<template v-else-if="tab==='road'">
<p>V0.1 · Полив, куры, хищники и торговля.<br>V0.2 · Переработка, доставка и улучшения.<br>V0.3.1 · Сытость, отдых, побег от хищников и пробная миссия.<br>V0.3.2 · Ловушки, клетки и продажа хищников.<br>V0.3.3 · Кошка подбирает яйца, молоко и пшеницу по очереди. Собака задерживает хищника до конца отсчёта. Успей поймать его, иначе он уйдёт без добычи.<br>V0.3.4 · Полив, рост растений, сбор, работа зданий и поездка на рынок.<br>V0.3.5 · Дождь позволяет поливать бесплатно. Солнце ускоряет новые посевы пшеницы, ветер — новый помол. Ярмарка удваивает цену яиц при отправке. Касание золотого яйца даёт 15 монет вне выручки.</p>
<div v-for="b in sites" :key="b" class="line"><Icon :n="buildings[b][1]"/><div>{{buildings[b][0]}} · {{s.levels[b]+1}}<br>{{buildings[b][4]}} {{buildings[b].slice(5).join(' → ')}}</div>
<button :disabled="s.levels[b]===2" @click="act(upgrade(s,b))">{{upgrades[s.levels[b]]??'★'}}</button></div>
<p>В планах · V0.4 сохранения, кампания и контракты.</p>
</template>
<template v-else-if="tab==='shop'">
<div class="animals"><button @click="act(buy(s,false))"><Icon :n="4"/> Курица · 40</button>
<button @click="act(buy(s,true))"><Icon :n="16"/> Корова · 60</button>
<button v-for="k in kinds" :key="k" :disabled="!!s.pets[k]" @click="act(adopt(s,k))">
<Icon :n="helpers[k].frame+4"/>{{helpers[k].name}} · {{s.pets[k]?'дома':helpers[k].price}}
<span>{{helpers[k].task}}</span></button></div>
</template>
<template v-else>
<template v-if="tab==='cart'||tab==='store'">
<p v-if="s.trip">В пути · {{s.payment}} монет, {{Math.ceil(s.trip/10)}} с</p>
<p v-if="!count(s.stock)">Склад пуст. Подбери продукцию на поляне.</p>
<div class="stock"><div v-for="k in goods.filter(k=>s.stock[k])" :key="k" class="line">
<Icon :n="products[k][2]"/><div>{{products[k][0]}} × {{s.stock[k]}}<br>{{unitPrice(s.season,k)}} мон.<span v-if="space(k)>1"> · {{space(k)}} места</span></div>
<template v-if="tab==='cart'">
<button :disabled="!load[k]" @click="adjust(k,-1)">−</button>{{load[k]??0}}
<button :disabled="load[k]===s.stock[k]||slots(load)+space(k)>stat(s,'cart')" @click="adjust(k,1)">+</button>
</template></div></div>
<button v-if="tab==='cart'" class="send" :disabled="!!s.trip||!count(load)" @click="act(ship(s,load))">Отправить {{slots(load)}} / {{stat(s,'cart')}} · {{quote(s.season,load)}} мон.</button>
</template>
<button v-if="tab==='well'" :disabled="!!s.refill||s.water>=stat(s,'well')" @click="s.refill=40;emit('close')">Набрать воду · 4 с</button>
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
