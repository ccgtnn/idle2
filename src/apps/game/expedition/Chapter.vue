<script setup lang="ts">
import { computed, ref } from 'vue'
import { catalog } from '../../../modules/battle'
import { ending, point, rewardText, route } from './river'

const props = defineProps<{cleared:number}>()
defineEmits<{select:[stage:number],practice:[]}>()
const last = route.length
const next = computed(()=>Math.min(last,props.cleared+1))
const n = ref(next.value)
const stage = computed(()=>point(n.value))
const column = (i:number)=>Math.floor((i-1)/5)%2 ? 5-(i-1)%5 : (i-1)%5+1
</script>
<template>
  <section class="chapter">
    <div class="land">
      <div class="top">
        <div>Акт I · Феллария<h2>Суд над рекой</h2></div>
        <button @click="$emit('practice')">Тренировка</button>
      </div>
      <div class="track" aria-label="Этапы главы">
        <svg viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">
          <path d="M10 10H90V30H10V50H90V70H10" fill="none" stroke="#f5cd85" stroke-width=".8" stroke-dasharray="1.4 1.4"/>
        </svg>
        <button v-for="i in last" :key="i" :style="{gridColumn:column(i),gridRow:Math.ceil(i/5)}"
          :class="{won:i<=cleared,elite:i%5===0,boss:i===last}" :disabled="i>next"
          :aria-label="'Этап '+i" :aria-pressed="n===i" @click="n=i">
          <span><b>{{i}}</b></span>
        </button>
      </div>
      <div class="top"><span>Глава 1 · {{cleared}} из {{last}}</span><span>◇ Элита　◆ Босс</span></div>
    </div>
    <article>
      <div class="top"><span>{{stage.kind}} 1–{{n}}</span><span>{{n<=cleared?'Пройдено':'До 90 секунд'}}</span></div>
      <h2>{{stage.title}}</h2>
      <p>{{stage.story}}</p>
      <p v-if="n===last && cleared===last">{{ending}}</p>
      <div class="foes">Ур. {{stage.level}} · {{stage.enemies.map(e=>catalog[e.id][0]).join(' · ')}}</div>
      <div v-if="n%5===0">Здоровье первого врага +{{n===last?60:20}}%</div>
      <div class="prize">{{n<=cleared?'Повторный бой без награды':rewardText(n)}}</div>
      <button class="go" @click="$emit('select',n)">{{n<=cleared?'Сыграть снова':'К отряду'}}</button>
      <button v-if="n!==next" class="resume" @click="n=next">{{cleared===last?'К финалу':'Вернуться к этапу '+next}}</button>
      <p v-else-if="cleared===last">Глава пройдена. Продолжение в разработке.</p>
    </article>
  </section>
</template>
<style scoped>
.land{padding:14px 18px 10px;background:linear-gradient(#041928ee, #102e3452 40%,#091e2b),var(--field) center/cover}
.top{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;color:#ffdd9f;text-shadow:0 2px 3px #001421}
h2{font:23px Georgia;margin:3px 0;color:#fff0cc}
button{border:1px solid #b39056;border-radius:12px;background:#0b2434dc;font:inherit;color:#ffe5ac;min-height:44px;padding:0 12px;cursor:pointer}
.track{position:relative;display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(4,clamp(46px,7dvh,62px));margin:10px auto}
svg{position:absolute;width:100%;height:100%;pointer-events:none}
.track button{position:relative;display:grid;place-items:center;padding:0;border:none;background:none;font-size:15px}
.track span{display:grid;place-items:center;width:33px;height:33px;border:1px solid #a69b85;border-radius:50%;background:#0a2434;box-shadow:0 2px 7px #000b}
.track .elite span{transform:rotate(45deg);border-color:#edc481;border-radius:7px}
.elite b{transform:rotate(-45deg)}
.track .boss span{background:#7b3c32;color:#ffe1b0}
.track .won span{background:#206458;color:#ceffe4;border-color:#89d9b1}
.track button:disabled{color:#a7b6bd;cursor:default}
.track [aria-pressed=true] span,.go{background:linear-gradient(#ffe1a2,#dfaa5d);color:#332314;font-weight:bold;border:1px solid #ffe7b3;box-shadow:0 0 0 3px #3b3024,0 0 14px #ffcc76a1}
article{margin:0 18px;border-top:1px solid #92774b;padding-top:12px;font-size:13px;color:#cee5de}
p{font:16px/1.4 Georgia;margin:8px 0 12px;color:#faecd4}
.foes{border-top:1px solid #34505c;padding-top:10px}
.prize{margin:6px 0 12px;color:#ffda98;font-weight:600}
.go,.resume{width:100%;font-size:15px}
.resume{margin-top:10px}
</style>
