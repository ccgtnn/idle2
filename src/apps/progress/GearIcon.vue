<script setup lang="ts">
import {equipmentIcon} from './equipment-art'
import {gearSets,type GearSet} from '../../modules/heroes'
defineProps<{slot:number,tier?:number,set?:GearSet}>()
const shades=['#b4c4cf','#6ee9a2','#69c7ff','#ce8aff','#ffbf52','#f47875']
</script>
<template>
 <i class="gear-icon" aria-hidden="true" :data-tier="tier??0" :class="{material:slot===4}" :style="{'--tint':shades[tier??0]}">
  <span :class="{ingot:slot===4}" :style="equipmentIcon(slot,tier)"/>
  <template v-if="slot!==4">
   <u v-for="n in 4" :key="n" class="corner"/>
   <em v-if="(tier??0)>=2" class="jewel top"/>
   <em v-if="(tier??0)>=3" class="jewel bottom"/>
   <em v-if="set" class="set-mark" :style="{'--set-color':gearSets[set].color}" :title="gearSets[set].name">{{gearSets[set].mark}}</em>
  </template>
 </i>
</template>
<style scoped>
.gear-icon{
 --metal:#84939c;--edge:#e1e9e8;--shadow:#26323f;
 --rays:radial-gradient(transparent,transparent);
 display:block;position:relative;isolation:isolate;box-sizing:border-box;
 width:var(--size,44px);aspect-ratio:1;border:2px solid transparent;border-radius:9px;flex:none;
 color:var(--metal);
 background:
  radial-gradient(ellipse at 50% 55%,color-mix(in srgb,var(--tint) 28%,#253049),#0a1224 76%) padding-box,
  linear-gradient(141deg,var(--edge),var(--metal) 18%,var(--shadow) 42%,var(--metal) 64%,var(--shadow) 86%,var(--edge)) border-box;
 box-shadow:inset 0 0 0 1px #070b14,inset 0 0 9px #050a16,0 2px 5px #020713bd;
}
.gear-icon[data-tier="1"]{--metal:#b79350;--edge:#f4d6a0;--shadow:#48341c}
.gear-icon[data-tier="2"]{--metal:#8fb6d8;--edge:#e7f6ff;--shadow:#243c5d}
.gear-icon[data-tier="3"]{--metal:#b399dd;--edge:#f3dcff;--shadow:#382447}
.gear-icon[data-tier="4"]{--metal:#e6ad47;--edge:#fff2bc;--shadow:#664019}
.gear-icon[data-tier="5"]{--metal:#d9a452;--edge:#fff0bc;--shadow:#472329}
.gear-icon:is([data-tier="2"],[data-tier="3"],[data-tier="4"],[data-tier="5"]){
 box-shadow:inset 0 0 0 1px #070b14,inset 0 0 8px #050a16,0 0 7px color-mix(in srgb,var(--tint) 26%,transparent),0 2px 5px #020713b0
}
.gear-icon:is([data-tier="3"],[data-tier="4"],[data-tier="5"]){
 --rays:repeating-conic-gradient(from 11deg,transparent 0deg 20deg,color-mix(in srgb,var(--tint) 12%,transparent) 22deg 24deg,transparent 26deg 45deg)
}
.gear-icon:not(.material)::before{
 content:"";position:absolute;inset:2px;pointer-events:none;border:1px solid color-mix(in srgb,var(--metal) 49%,transparent);border-radius:5px;
 background:
  radial-gradient(circle,transparent 56%,color-mix(in srgb,var(--tint) 25%,transparent) 57% 58%,transparent 59% 65%,color-mix(in srgb,var(--metal) 19%,transparent) 66% 67%,transparent 68%),
  var(--rays);
 box-shadow:inset 0 0 5px #010713b0
}
.gear-icon[data-tier="0"]::before,.gear-icon[data-tier="1"]::before{background:none}
.gear-icon>span{
 --gear-common:url('./equipment/common-rare.webp');
 --gear-epic:url('./equipment/epic-mythic.webp');
 position:absolute;z-index:1;inset:0;background-repeat:no-repeat;filter:drop-shadow(1px 2px 2px #000a)}
.gear-icon>span.ingot{inset:7%;background-size:500% 500%}
.corner{
 position:absolute;z-index:2;top:0;left:0;width:27%;height:27%;pointer-events:none;
 border-top:2px solid var(--edge);border-left:2px solid var(--metal);border-radius:5px 0 65% 0;
 box-shadow:-.5px -.5px 0 var(--shadow),inset 1px 1px 0 var(--shadow);background:linear-gradient(135deg,var(--shadow) 2%,var(--metal) 17%,var(--shadow) 36%,transparent 38%);
}
.corner:nth-of-type(2){left:auto;right:0;transform:scaleX(-1)}
.corner:nth-of-type(3){top:auto;bottom:0;transform:scaleY(-1)}
.corner:nth-of-type(4){top:auto;bottom:0;left:auto;right:0;transform:scale(-1)}
.corner::before{
 content:"";position:absolute;top:8%;left:7%;width:68%;height:62%;border-top:1px solid var(--metal);border-left:1px solid var(--edge);border-radius:70% 10% 68% 10%;transform:rotate(-10deg);
 filter:drop-shadow(0 1px 0 var(--shadow))
}
.corner::after{
 content:"";position:absolute;top:9%;left:9%;width:25%;aspect-ratio:1;transform:rotate(45deg);background:linear-gradient(135deg,var(--edge),var(--tint) 45%,var(--shadow) 82%);box-shadow:0 0 0 1px var(--shadow);
}
.gear-icon[data-tier="0"] .corner{width:18%;height:18%;border-width:1px}
.gear-icon[data-tier="0"] .corner::before,.gear-icon[data-tier="0"] .corner::after{display:none}
.gear-icon[data-tier="1"] .corner{width:24%;height:24%}
.jewel{
 position:absolute;z-index:3;pointer-events:none;left:50%;width:12%;aspect-ratio:1;transform:translateX(-50%) rotate(45deg);
 border:1px solid var(--metal);background:linear-gradient(135deg,#fff6 0 28%,var(--tint) 35% 56%,var(--shadow) 65%);
 box-shadow:0 0 0 1px var(--shadow),0 0 5px var(--tint)
}
.jewel.top{top:-1px}
.jewel.bottom{bottom:-1px;width:9%}
.gear-icon[data-tier="4"] .jewel,.gear-icon[data-tier="5"] .jewel{border-color:var(--edge)}
.gear-icon[data-tier="5"]::before{border-color:#df795b99;box-shadow:inset 0 0 8px #f3422438}
.set-mark{position:absolute;z-index:4;left:0;bottom:0;min-width:13px;height:13px;padding:0 2px;box-sizing:border-box;display:grid;place-items:center;border-radius:4px;background:#0a182b;color:var(--set-color);border:1px solid var(--set-color);font:700 9px/1 system-ui;pointer-events:none;box-shadow:0 0 3px #000}
@media(prefers-reduced-motion:no-preference){
 .gear-icon:is([data-tier="4"],[data-tier="5"]) .jewel{
  animation:gemlight 3.6s ease-in-out infinite alternate
 }
 @keyframes gemlight{from{opacity:.76}to{opacity:1;box-shadow:0 0 0 1px var(--shadow),0 0 7px var(--tint)}}
}
</style>
