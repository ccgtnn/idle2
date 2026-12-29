<script setup lang="ts">
import {buildings,type Site} from './catalog'
import Icon from './Icon.vue'
import {tierPosition,facadeAnchor,type AnchorSite} from './facade-art'
defineProps<{site:Site,level:number,working?:boolean,fast?:boolean}>()
function anchor(site:AnchorSite,level:number,offset=0){
 const {x,y}=facadeAnchor(site,level,offset)
 return {left:x*100+'%',top:y*100+'%'}
}
</script>
<template>
<div class="facade" :class="'tier'+level">
 <Icon v-if="!level" :n="buildings[site][1]"/>
 <i v-else class="tierArt" :style="{backgroundPosition:tierPosition(site,level)}"/>
 <div v-if="site==='mill'" class="rotor" :style="anchor('mill',level)">
  <Icon :n="62" :class="{turning:working,fast}"/>
 </div>
 <template v-if="working">
  <div v-if="site==='oven'" class="fire" :style="anchor('oven',level,2)"/>
  <div v-if="site==='oven'||site==='dairy'" class="steam" :style="anchor(site,level)"><span/><span/><span/></div>
  <div v-if="site==='well'" class="spring" :style="anchor('well',level)"><span/><span/><span/></div>
 </template>
</div>
</template>
<style>
.facade{position:absolute;width:calc(var(--art-width,100%) * var(--tier-scale,1));aspect-ratio:1;bottom:4%;left:50%;translate:-50% 0;pointer-events:none}
.facade:before{content:'';position:absolute;inset:84% 6% -1%;background:radial-gradient(ellipse,#292b1966,#292b1930 43%,transparent 70%)}
.facade>i{position:relative;width:100%;display:block}
i.tierArt{background:url(../../../art/farm/tiers.webp) no-repeat;background-size:300% 400%}
/* Resize the actual raster box instead of scaling its animated parent. Chromium
   otherwise blurs the facade whenever a child starts animating. */
.facade.tier0{--tier-scale:.94}
.facade.tier2{--tier-scale:1.04}
:is(.well,.store,.cart) .facade{bottom:5%;--art-width:min(100%,14.1cqh)}
.store .facade{--art-width:min(105%,16cqh);bottom:3%}
.oven .facade{--art-width:106%;left:52%;bottom:5%}
.mill .facade{bottom:0}
.dairy .facade{--art-width:102%;left:51%}
.facade .rotor{position:absolute;width:89%;translate:-50% -52%;pointer-events:none}
.facade.tier0 .rotor{width:79%}
.facade .rotor i{display:block;width:100%;transform-origin:50% 52%}
.facade .rotor .turning{animation:mill-turn 2.3s linear infinite}
.facade .rotor .fast{animation-duration:1.2s}
/* Previews have the same artwork and shaft, and enough room for all four blades. */
.model .facade{--art-width:93%;bottom:0}
.model.site-mill .facade{--art-width:89%}
</style>
