<script setup lang="ts">
import {guide} from './depths'
import {companions,modes,type Companion} from './companions'
defineProps<{guests:Companion[],options:Companion[],selected:Companion}>()
defineEmits<{choose:[id:Companion],enter:[],test:[],lab:[],train:[],menu:[]}>()
</script>
<template>
<div class="picker" :class="selected">
 <div class="eyebrow">ФЕЛЛАРИЯ · ПОДЗЕМЕЛЬЕ</div>
 <h1>С кем спуститься?</h1>
 <button v-if="guests.length" class="switch" @click="$emit('choose',modes.includes(selected)?guests[0]:'tiger')">{{modes.includes(selected)?'Испытать новых SSR →':'← Основные героини'}}</button>
 <div v-else class="subtitle">Выбор действует весь спуск</div>
 <div class="choices">
  <button v-for="id in options" :key="id" :class="['card',id]" :aria-pressed="id===selected" @click="$emit('choose',id)">
   <span v-if="id!=='solo'" class="rarity">SSR</span>
   <span class="cardname">{{companions[id].name}}<small>{{companions[id].faction}}</small></span>
  </button>
 </div>
 <div class="traits" :key="selected">
  <strong>{{selected==='solo'?'Базовый бой':'Пассивный эффект'}}</strong>
  <div>{{companions[selected].passive}}</div><div v-if="modes.includes(selected)">{{guide[selected]}}</div>
  <strong>✦ {{companions[selected].power}} · с 7-го этажа</strong>
  <div>{{companions[selected].detail}}</div>
 </div>
 <button class="enter" @click="$emit('enter')">{{modes.includes(selected)?'Карта глубин · вход':'Тренировка · с первого этажа'}}</button>
 <slot/>
</div>
</template>
<style>
.solo{--accent:#f7cb80;--glow:#c8862c;--hero:url('../../../art/dungeon/mine.webp?inline');--pos:center 28%}
.solo-note{font-size:13px;color:#f7cb80;margin:8px auto}
.picker .card.solo .cardname{font-size:clamp(14px,4.3vw,20px)}

.tiger{--accent:#ff9a78;--glow:#df4933;--hero:url('../../../art/ssr/huntresses/raina.webp?inline');--pos:50% 20%}
.cel{--accent:#92dfff;--glow:#377fff;--hero:url('../../../art/ssr/researchers/celestia.webp?inline');--pos:50% 20%}
.picker .switch{font:600 13px system-ui;background:#21243e;color:#f9d68c;align-self:center;min-height:29px;padding:3px 16px;border-radius:20px;border:1px solid #967b56}
.picker{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;gap:clamp(5px,1.15dvh,12px);padding:3dvh 4% 1.6dvh;background:linear-gradient(#05082280,#080e24 65%);text-align:center;overflow:auto}
.picker .eyebrow{color:#f6ce83;font-size:10px;font-weight:700;letter-spacing:3px;text-shadow:0 1px 4px black}
.picker h1{font-size:clamp(22px,3.5dvh,32px);text-shadow:0 2px 4px #020513;margin:0}
.subtitle{font-size:13px;color:#eee9fe;text-shadow:0 2px 3px black}
.choices{display:flex;gap:10px;flex:1;min-height:120px;max-height:39dvh}
.choices .card{position:relative;flex:1;overflow:hidden;background:linear-gradient(transparent 55%,#060b22ee 92%),var(--hero) var(--pos)/cover;box-shadow:0 0 12px #030410;border:1px solid #6e7590;padding:0;filter:saturate(.68) brightness(.78);transition:filter .22s}
.card[aria-pressed=true]{filter:none;border:2px solid var(--accent);box-shadow:0 0 18px color-mix(in srgb,var(--glow) 55%,transparent)}
.rarity{position:absolute;top:7px;left:7px;border-radius:5px;background:#180e25cf;letter-spacing:1px;font:bold 12px Georgia;color:#ffdb81;padding:3px 5px}
.card[aria-pressed=true]:after{content:'✓';position:absolute;right:6px;top:6px;background:var(--accent);color:#141026;width:22px;line-height:22px;border-radius:50%}
.cardname{position:absolute;inset:auto 0 9px;font:bold 21px Georgia;color:#fff5df}
.cardname small{display:block;color:var(--accent);font:11px system-ui;letter-spacing:0;margin-top:3px}
.card.iskra small,.card.cel small{font-size:min(2.5vw,1.4dvh,10px);letter-spacing:-.25px}
.traits{padding:12px 14px;border:1px solid #414566;border-radius:13px;background:#101732e8;text-align:left;font-size:14px;line-height:1.35;color:#e8ecff}
.traits strong{color:var(--accent);display:block;font-size:13px;margin-bottom:3px}
.traits div+strong{margin-top:10px}
.picker .enter{font-size:17px;color:#271538;background:linear-gradient(#fff0b3,#e5ab55);border-color:#ffeab1;box-shadow:0 2px 14px #f4b95922}
.picker .test{border-color:var(--accent);color:var(--accent)}
.minor{display:flex;justify-content:space-around}
.minor button{border:0;background:none;box-shadow:none;color:#cdd6ee;font-size:13px}
@media(max-height:700px){.picker{padding-block:6px;gap:4px}.traits{padding:7px 10px;font-size:12px}.traits div+strong{margin-top:6px}.cardname{font-size:18px}.subtitle{font-size:11px}}
</style>
