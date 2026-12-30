<script setup lang="ts">
import {foes} from './floors'
import {value,type Ranks,type Perk} from './perks'
defineProps<{reroll:boolean,extra:boolean,enhanced:boolean,second:boolean,cards:Perk[],ranks:Ranks,floor:number,hero:string,motion:boolean}>()
defineEmits<{reroll:[],take:[id:string]}>()
const colors=['#ff947e','#75caff','#6cf2c7','#ffd278','#d7a4ff','#75eaf6']
</script>
<template>
<aside class="draft" :class="{animate:motion,deep:floor>10}"><div>
 <small>{{hero}} · ЭТАЖ {{floor}} / {{foes.length}}</small>
 <h2>{{second?'Ещё одно усиление':extra?'Выбери два усиления':'Выбери усиление'}}</h2>
 <button v-if="reroll" class="reroll" @click="$emit('reroll')">↻ Перебросить варианты</button>
 <p>{{enhanced?"Двойной уровень · до III":"Действует до конца спуска"}}</p>
 <button v-for="(p,i) in cards" :key="p.id" :class="p.rarity" :style="{'--tone':p.rarity==='legend'?'#ffce68':p.rarity?'#cfa4ff':colors[p.kind],'--delay':i*65+'ms'}" @click="$emit('take',p.id)">
  <span class="gem" :style="{backgroundPosition:['0%','50%','100%'][p.kind%3]+' '+(p.kind<3?'0%':'100%')}"></span>
  <span class="perktext"><small v-if="p.rarity">{{p.rarity==='legend'?'✦ ЛЕГЕНДАРНОЕ':'✧ РЕДКОЕ'}}</small><strong>{{p.title}}</strong><span>{{p.condition}}</span>
  <span class="stat"><template v-if="ranks[p.id]">{{value(ranks,p.id)}} → </template>{{p.values[Math.min(2,(ranks[p.id]??0)+Number(enhanced))]}} {{p.unit}}</span></span>
  <span class="tier">{{['I','II','III'][Math.min(2,(ranks[p.id]??0)+Number(enhanced))]}}</span>
 </button>
 <p v-if="cards.some(p=>ranks[p.id])">Стрелка показывает эффект до и после улучшения</p>
</div></aside>
</template>
<style scoped>
.reroll{min-height:38px;padding:8px;justify-content:center;background:#232947;color:#ffde91;border:1px solid #aa986d}.draft{background:linear-gradient(#060b20bb,#050719ef),url('../../../art/dungeon/mine.webp?inline') center/cover;z-index:6;text-align:center;padding:10px}
.draft>div{border:0;background:none;padding:8px 4px;width:100%;max-height:96dvh}
.draft.deep{background-image:linear-gradient(#060b20aa,#050719ef),url('../../../art/dungeon/caves.webp?inline')}
.rare,.legend{overflow:hidden;box-shadow:inset 0 0 18px color-mix(in srgb,var(--tone) 14%,transparent),0 0 13px color-mix(in srgb,var(--tone) 28%,transparent)}
.perktext small{font:700 10px system-ui;color:var(--tone);letter-spacing:1.6px}
@media(prefers-reduced-motion:no-preference){
.animate .legend:after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(110deg,transparent 36%,#fff7d52e,transparent 64%);animation:shine 3.5s infinite}
@keyframes shine{0%{transform:translateX(-100%)}55%,100%{transform:translateX(100%)}}
}
h2{font-size:clamp(22px,3.6dvh,30px);margin-top:8px}
p{color:#c8cfe2;font-size:13px;margin:6px 0 15px}
button{display:flex;position:relative;align-items:center;gap:10px;width:100%;text-align:left;background:linear-gradient(112deg,color-mix(in srgb,var(--tone) 24%,#080d24),#111831 60%);border:1px solid var(--tone);padding:14px 10px;min-height:clamp(98px,15dvh,140px);border-radius:16px;margin:10px 0;box-shadow:inset 0 0 0 3px #0e1227,0 6px 20px #02051680}
.animate button{animation:appear .26s var(--delay) backwards}
@keyframes appear{from{opacity:0;transform:translateY(16px)}}
.gem{flex:0 0 17%;aspect-ratio:1;background:url('../../../art/dungeon/tokens.webp?inline') 0 0/300% 200%;mix-blend-mode:screen;border-radius:50%;box-shadow:0 0 15px color-mix(in srgb,var(--tone) 36%,transparent)}
.perktext{display:grid;gap:4px;line-height:1.3;font-size:13px;color:#d4d9ef;font-weight:400}
strong{font:bold 17px Georgia;color:#fff0d0;padding-right:23px}
.stat,.tier{color:var(--tone);font-weight:700}
.tier{position:absolute;right:10px;top:10px;font:bold 16px Georgia}
@media(max-height:650px){button{padding:10px 7px}.perktext{font-size:12px}strong{font-size:15px}}
</style>
