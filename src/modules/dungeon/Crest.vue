<script setup lang="ts">
defineProps<{branch:number,cell:number,rank:number,badge?:boolean}>()
</script>
<template>
<span class="crestBox" :class="{lit:rank>0,full:rank===10,badge}" aria-hidden="true">
 <span class="glyph" :data-sheet="badge?6:branch" :style="{backgroundPosition:cell%3*50+'% '+Math.floor(cell/3)*100+'%'}"></span>
 <svg v-if="badge||rank===10" viewBox="0 0 100 100" fill="none">
  <path d="M17 5H83L95 17V83L83 95H17L5 83V17Z" stroke="#341f1d" stroke-width="5"/>
  <path d="M17 5H83L95 17V83L83 95H17L5 83V17Z" stroke="url(#oldGold)" stroke-width="2.6"/>
  <path d="M19 9H81L91 19V81L81 91H19L9 81V19Z" stroke="currentColor" stroke-width=".85" opacity=".65"/>
  <g v-for="i in 4" :key="i" :transform="'rotate('+90*i+' 50 50)'">
   <path d="M4 4Q16 8 31 1L21 8Q11 10 10 21L1 31Q8 16 4 4Z" fill="url(#oldGold)" stroke="#4d301d" stroke-width=".8"/>
   <path d="M7 31C1 20 14 13 15 20S8 24 11 20M31 7C20 1 13 14 20 15S24 8 20 11" stroke="#e7bd76" stroke-width="1.5"/>
   <path d="M4 4L13 7L7 13Z" fill="currentColor" stroke="#fee2a4"/>
   <path d="M38 5L46 4L50 0L54 4L62 5L54 6L50 10L46 6Z" fill="url(#oldGold)"/>
   <path d="M47 5L50 2L53 5L50 8Z" fill="currentColor"/>
  </g>
 </svg>
 <span v-if="!badge" class="tier">{{rank}}<span>/10</span></span>
</span>
</template>
<style scoped>
.glyph[data-sheet="6"]{background-image:url("../../../art/dungeon/tree/talents.webp?inline")}
.glyph[data-sheet="5"]{background-image:url('../../../art/dungeon/tree/luck.webp?inline')}
.glyph[data-sheet="4"]{background-image:url('../../../art/dungeon/tree/loot.webp?inline')}
.glyph[data-sheet="3"]{background-image:url('../../../art/dungeon/tree/guard.webp?inline')}
.glyph[data-sheet="2"]{background-image:url('../../../art/dungeon/tree/magic.webp?inline')}
.glyph[data-sheet="1"]{background-image:url('../../../art/dungeon/tree/tempo.webp?inline')}
.glyph[data-sheet="0"]{background-image:url('../../../art/dungeon/tree/power.webp?inline')}
.crestBox{display:block;position:relative;width:clamp(65px,10.8dvh,92px);max-width:96%;aspect-ratio:1;margin:auto;color:#999397;isolation:isolate}
.crestBox:before,.glyph{content:"";position:absolute;inset:6%;background:radial-gradient(color-mix(in srgb,var(--tint) 20%,#050616),#04030c 78%);border-radius:13%}
.crestBox:not(.badge,.full):before{inset:0;border-radius:6%;background:var(--atlas) 12.9289% 17.2996% / 492.3077% 327.3381% no-repeat}
.crestBox.lit:not(.badge,.full):before{background:var(--atlas) 50.0000% 17.2996% / 492.3077% 327.3381% no-repeat}
.glyph{background-size:300% 200%;background-repeat:no-repeat;mix-blend-mode:screen}
svg{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 2px 2px #02010e)}
.lit{color:var(--tint);filter:drop-shadow(0 0 5px color-mix(in srgb,var(--tint) 48%,transparent))}
.full{color:#fff5b7;filter:drop-shadow(0 0 6px #ffb52c)}
.tier{position:absolute;left:50%;bottom:-4px;transform:translateX(-50%);font:bold 12px system-ui;border:1px solid #b48c50;padding:0 6px;border-radius:6px;background:#110f1c;color:#ffe7b6;white-space:nowrap}
.tier span{color:#c3b8ac;font-size:10px}
.badge{width:64px;max-width:none}
@media(prefers-reduced-motion:no-preference){.lit .glyph{animation:spark .42s ease-out}@keyframes spark{from{filter:brightness(2.6);scale:.83}}}
</style>
