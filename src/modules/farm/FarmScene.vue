<script setup lang="ts">
import {computed} from 'vue'
import {currentSeason,type Farm,type Site} from './index'
import type {GraphicsMode} from './graphics-mode'
import Glade from './Glade.vue'
import Weather from './Weather.vue'
import Buildings from './Buildings.vue'
import WorldCanvas from './WorldCanvas.vue'
import Crops from './Crops.vue'
import Animals from './Animals.vue'
import FieldObjects from './FieldObjects.vue'
const p=defineProps<{s:Farm,session:number,paused:boolean,graphics:GraphicsMode,canvas:boolean}>()
const seconds=computed(()=>p.s.season.active?Math.ceil((p.s.season.until-p.s.tick)/10):0)
const emit=defineEmits<{ready:[value:boolean],bonus:[],open:[site:Site,repeat:boolean],pickup:[id?:number],feedback:[text:string,hz?:number]}>()
</script>
<template>
<Glade :css-effects="graphics==='css'" :weather="s.season.active" :season="currentSeason(s).key"/>
<Weather :season="currentSeason(s).key" :paused="paused" :graphics="graphics" :sky="s.season" :seconds="seconds" @claim="emit('bonus')" />
<slot/>
<Buildings :s="s" :canvas="canvas" @open="(b,repeat)=>emit('open',b,repeat)" />
<WorldCanvas v-if="graphics==='canvas'" :s="s" :paused="paused" @ready="emit('ready',$event)" />
<Crops v-if="!canvas" :s="s"/>
<div v-if="!canvas" class="flock"><Animals :s="s" :tick="s.tick"/></div>
<FieldObjects :canvas="canvas" :s="s" :session="session" @pickup="emit('pickup',$event)" @feedback="(text,hz)=>emit('feedback',text,hz)" />
</template>
