<script setup lang="ts">
import {computed} from 'vue'
import {equipped,statNames,stats,start,type Id,type Progress} from '../../modules/heroes'
import type {Game} from './settle'
const props=defineProps<{game:Game,hero:Id,next?:Progress}>()
const gear=computed(()=>equipped(props.game.forge?.items,props.hero))
const current=computed(()=>stats(props.hero,props.game.party?.book[props.hero]??start(),gear.value))
const future=computed(()=>props.next&&stats(props.hero,props.next,gear.value))
const marks=[
 ['#ff8689','M12 21L3 12A6 6 0 0 1 12 4A6 6 0 0 1 21 12Z'],
 ['#ffcb7c','M10 17L7 14L18 3L22 2L21 6ZM4 12L12 20L10 22L7 19L4 22L2 20L5 17L2 14Z'],
 ['#79c8ff','M12 2L21 5V12Q19 19 12 22Q5 19 3 12V5ZM12 5V19Q17 16 18 12V7Z'],
 ['#95ecd3','M14 1L4 14H10L8 23L21 9H14L17 1Z']
]
</script>
<template>
 <dl class="parameters">
  <div v-for="(n,i) in current" :key="i">
   <dt><svg viewBox="0 0 24 24" aria-hidden="true" fill-rule="evenodd"><path :fill="marks[i][0]" :d="marks[i][1]"/></svg>{{statNames[i]}} <small v-if="gear?.[i]" title="Бонус экипировки">+{{gear[i]/10}}%</small></dt>
   <dd>{{n.toLocaleString('ru')}} <em v-if="future&&future[i]!==n">→ {{future[i].toLocaleString('ru')}}</em></dd>
  </div>
 </dl>
</template>
<style scoped>
.parameters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;margin:10px 0;padding:1px;background:#51688c69;border-radius:10px;overflow:hidden;text-align:center}
.parameters div{background:#0b1a30ed;padding:6px 2px}
dt{font-size:13px;color:#c0d0e4}
dd{margin:0;color:#fff6da;font-weight:700}
em,small{font-style:normal;color:#91ebc8}
small{font-weight:600;font-size:12px}
@media(max-width:360px){dt,small{font-size:11px;letter-spacing:normal}}
dt svg{display:none}
.hero-profile .parameters{position:relative;border:1px solid #a28859;box-shadow:inset 0 0 0 2px #05142a,0 2px 10px #0409187d;background:radial-gradient(ellipse,#bd9b61,#9f83514a 60%,transparent 80%)}
.hero-profile .parameters>div{background:linear-gradient(145deg,#172946,#0c172a 85%)}
.hero-profile .parameters>div:first-child{position:relative}
.hero-profile .parameters>div:first-child::after{content:"";position:absolute;z-index:1;left:100%;top:100%;transform:translate(-50%,-50%) rotate(45deg);width:6px;height:6px;background:var(--accent);border:2px solid #101d32;box-shadow:0 0 0 1px #bd9b61,0 0 9px var(--halo)}
.hero-profile dt,.hero-profile small{letter-spacing:normal}
.hero-profile dt svg{display:inline-block;vertical-align:-2px;width:14px;height:14px;margin-right:4px}
@media(max-width:400px){.hero-profile dt{font-size:12px}.hero-profile small{font-size:11px}}
@media(max-width:360px){.hero-profile dt{font-size:11px}.hero-profile .parameters div:last-child dt:has(small) svg{display:none}.hero-profile dt svg{width:11px;height:11px;margin-right:3px;vertical-align:-1px}}
</style>
