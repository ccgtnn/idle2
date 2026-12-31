<script setup lang="ts">
import {computed} from 'vue'
import {type Garden,canHarvest,count,at} from './index'
import {label,tier,tierColors,tiers,ornaments,harvestCoins,expansionPrice} from './catalog'
import FlowerArt from './FlowerArt.vue'
const p=defineProps<{s:Garden,selected:number|null,moving:number|null}>()
const emit=defineEmits<{water:[],harvest:[],collect:[],expand:[],move:[],remove:[],cross:[],plant:[],decor:[],cancel:[]}>()
const f=computed(()=>p.selected===null?null:at(p.s,p.selected))
const movingItem=computed(()=>p.moving===null?null:at(p.s,p.moving))
const ready=computed(()=>p.s.cells.filter(x=>canHarvest(x,p.s.clock)).length)
</script>
<template>
 <h2>{{moving!==null?(movingItem?.kind==='decor'?'Перестановка':'Пересадка'):f?.kind==='flower'?'Цветок':f?.kind==='decor'?'Украшение':'Твой сад'}}</h2>
 <template v-if="moving!==null"><p class="hint">{{movingItem?.kind==='decor'?'Выбери подходящую площадку аллеи.':'Выбери свободную клумбу. Растение сохранит стадию роста.'}}</p><button class="wide secondary" @click="emit('cancel')">Отменить перемещение</button></template>
 <template v-else-if="f?.kind==='flower'">
  <div class="specimen"><FlowerArt :id="f.cultivar" :growth="f.readyAt<=s.clock?1:.55"/><div><b>{{label(f.cultivar)}}</b><small :style="{color:tierColors[tier(f.cultivar)]}">{{tiers[tier(f.cultivar)]}}</small><small>{{f.readyAt<=s.clock?'Цветёт':'До цветения · '+Math.ceil((f.readyAt-s.clock)/1000)+' с'}}</small></div></div>
  <button v-if="f.readyAt>s.clock" class="primary wide" :disabled="f.watered" @click="emit('water')">{{f.watered?'Полито':'Полить · −6 с'}}</button>
  <button v-else class="primary wide" :disabled="!canHarvest(f,s.clock)" @click="emit('harvest')">{{canHarvest(f,s.clock)?'Собрать семена · +'+harvestCoins(f.cultivar)+' ◈':'Семена · '+Math.ceil((f.collectAt-s.clock)/1000)+' с'}}</button>
  <button v-if="f.readyAt<=s.clock" class="secondary wide" @click="emit('cross')">Открыть селекцию</button>
  <div class="two"><button class="secondary" @click="emit('move')">Пересадить</button><button class="secondary" @click="emit('remove')">Убрать в семена</button></div>
 </template>
 <template v-else-if="f?.kind==='decor'">
  <div class="specimen"><span class="decor-art" :class="'decor-'+f.decor"></span><b>{{ornaments[f.decor].name}}</b></div>
  <div class="two"><button class="secondary" @click="emit('move')">Переставить</button><button class="secondary" @click="emit('remove')">В запас</button></div>
 </template>
 <template v-else>
  <p class="hint">Цветы созревают сами. Собирай семена и выращивай новые сорта.</p>
  <div class="garden-stats"><div><small>Цветут</small><b>{{s.cells.filter(x=>x?.kind==='flower'&&x.readyAt<=s.clock).length}}</b></div><div><small>Открыто</small><b>{{count(s)}} / 40</b></div><div><small>Свободно</small><b>{{s.capacity-s.cells.filter(Boolean).length}}</b></div></div>
  <button class="primary wide" :disabled="!ready" @click="emit('collect')">Собрать все семена · {{ready}}</button>
  <div class="two"><button class="secondary" @click="emit('plant')">Посадка</button><button class="secondary" @click="emit('decor')">Украшения</button></div>
  <button v-if="s.capacity<16" class="expansion wide" :disabled="s.coins<expansionPrice(s.capacity)" @click="emit('expand')">Расширить сад · +4 места <b>{{expansionPrice(s.capacity)}} ◈</b></button>
  <p v-else class="subtle">Вся поляна открыта.</p>
 </template>
</template>
