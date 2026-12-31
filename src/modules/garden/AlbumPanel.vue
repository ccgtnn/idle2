<script setup lang="ts">
import {species,tiers,variants,label,tierColors,tier} from './catalog'
import {count,type Garden} from './index'
import FlowerArt from './FlowerArt.vue'
defineProps<{s:Garden}>()
</script>
<template>
 <h2>Гербарий</h2><p class="hint">{{count(s)}} из {{variants.length}} сортов расцвели. Открой новые с помощью селекции.</p>
 <div class="album-progress"><i :style="{width:count(s)/variants.length*100+'%'}"></i></div>
 <section v-for="(kind,k) in species" :key="kind.name" class="album-group">
  <h3>{{kind.name}} <small>{{s.discovered.slice(k*5,k*5+5).filter(Boolean).length}} / 5</small></h3>
  <div class="album-row"><div v-for="(_,r) in tiers" :key="r" class="album-cell" :class="{unknown:!s.discovered[k*5+r]}" :title="label(k*5+r)" :aria-label="label(k*5+r)+(s.discovered[k*5+r]?', открыт':', не открыт')" :style="{'--rarity':tierColors[tier(k*5+r)]}"><FlowerArt v-if="s.discovered[k*5+r]" :id="k*5+r"/><span v-else>?</span><small>{{r+1}}</small></div></div>
 </section>
</template>
