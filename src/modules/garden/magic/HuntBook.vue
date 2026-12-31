<script setup lang="ts">
import {computed,ref} from 'vue'
import {art,wingArt} from './assets'
import {legends} from './legends'
import {secret} from './secrets'
import {recipes,grades} from './lab'
import {conditions,claimWing,step} from './hunt'
import {trail} from './trails'
import TrailBoard from './TrailBoard.vue'
import type {Grove} from './state'
import type {Action} from './useGrove'
const p=defineProps<{s:Grove,act:Action,k:number}>()
const emit=defineEmits<{select:[k:number],back:[],brew:[id:number],secrets:[]}>()
const x=computed(()=>legends[p.k])
const plant=computed(()=>secret(x.value.host)!)
const h=computed(()=>p.s.hunts[p.k])
const t=computed(()=>trail(p.k,h.value.wins))
const price=computed(()=>conditions(p.s,p.k))
const won=ref(false)
function claim(){
 if(p.act(()=>claimWing(p.s,p.k),x.value.name+' в лаборатории.'))won.value=true
}
</script>
<template>
 <section class="hunt" :style="{'--tone':plant.tint}">
  <div class="hunt-header"><button class="secondary" @click="emit('back')">‹ Ловушки</button><b>Звёздная охота</b></div>
  <div class="pick-wing">
   <button v-for="(v,j) in legends" :key="v.id" :aria-label="v.name" :aria-pressed="k===j" @click="won=false;emit('select',j)">
    <img :src="wingArt(v.id)" alt=""><span v-if="s.caught[v.id]">✓</span>
   </button>
  </div>
  <h2>{{x.name}}</h2>
  <div v-if="won" class="prize">
   <img :src="wingArt(x.id)" alt="">
   <b>Поймано · {{h.wins}}</b><small>Новый маршрут уже открыт.</small>
   <button class="wide secondary" @click="won=false">Следующий маршрут</button>
  </div>
  <template v-else>
   <div class="progress"><span>{{price.host<0||price.slot<0?'Тренировка':'Охота'}} · путь {{h.wins+1}}</span><span>Цветы {{Math.min(h.path.length,t.length-2)}} / {{t.length-2}}</span></div>
   <TrailBoard :key="k" :t="t" :path="h.path" :wing="x.id" :name="x.name" @move="j=>act(()=>step(s,k,j),'')"/>
   <button v-if="price.ready" class="primary wide" @click="claim">Поймать · {{recipes[x.bait].name}} ×1</button>
   <p class="gloss" v-if="price.solved&&!price.ready">{{price.full?'Запас заполнен.':'Путь сохранён. Для поимки выполни условия ниже.'}}</p>
   <div class="payment">
    <button @click="emit('secrets')"><img :src="art('mutation',x.host)" alt=""><span>{{plant.name}}<small :class="{missing:price.host<0}">{{price.host<0?'Нужно в саду ›':'✓ В саду'}}</small></span></button>
    <button @click="emit('brew',x.bait)"><img :src="art('bottle',x.bait)" alt=""><span>{{recipes[x.bait].name}}<small :class="{missing:price.slot<0}">{{price.slot<0?'К рецепту ›':'✓ '+grades[price.slot%5].name}}</small></span></button>
   </div>
   <small>Маршрут сохраняется. Только при поимке тратится один флакон низшей доступной ступени. Растение остаётся в саду.</small>
  </template>
  <h3>В лаборатории · {{s.wings[x.id]}}</h3>
  <small>Одна бабочка даст два флакона выбранного настоя без других ингредиентов.</small>
  <button v-for="n in x.recipes" :key="n" class="line-item" @click="emit('brew',n)"><img :src="art('bottle',n)" alt=""><span>{{recipes[n].name}}</span>›</button>
 </section>
</template>
<style scoped>
.hunt-header,.progress,.payment,.payment button{display:flex;align-items:center;gap:7px;justify-content:space-between}
.hunt-header b{font:19px Georgia,serif}
.pick-wing{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:10px 0}
.pick-wing button{position:relative;padding:2px;border:1px solid #bfdfbd44;background:#122a27;border-radius:12px}
.pick-wing button[aria-pressed=true]{background:radial-gradient(ellipse,#756441,#173431);border-color:var(--tone)}
.pick-wing img{width:100%;height:clamp(48px,14vw,69px);object-fit:contain;display:block}
.pick-wing span{position:absolute;bottom:0;right:2px;color:#ffe1a0;background:#113528;border-radius:50%;width:18px}
.hunt h2{color:var(--tone);font-size:22px}
.progress{font-size:13px;color:#c8ddce;margin:6px auto 10px;max-width:340px}
.payment{margin-top:9px;align-items:stretch}
.payment button{background:#11292199;flex:1;min-width:0;font-size:12px;border-radius:10px;color:#ffdfa9;padding:6px 4px;text-align:left;justify-content:flex-start;overflow-wrap:anywhere}
.payment img{width:28%;max-height:44px;object-fit:contain}
.payment small{font-size:11px}
.hunt .line-item{padding:5px 0}
.prize{text-align:center;background:radial-gradient(closest-side,#576149,transparent);margin-top:10px}
.prize img{width:55%;max-height:180px;object-fit:contain}
</style>
