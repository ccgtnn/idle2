<script setup lang="ts">
import {ref} from 'vue'
defineProps<{muted:boolean,won:boolean,campaign:boolean}>()
const emit=defineEmits<{sound:[],close:[],restart:[campaign:boolean],road:[]}>()
const pending=ref<boolean|null>(null)
</script>
<template>
<template v-if="pending===null">
 <button class="continue" @click="emit('close')">{{won?'Играть дальше':'Продолжить'}}</button>
 <div class="pauseTools">
  <button :aria-pressed="!muted" @click="emit('sound')">Звук · {{muted?'выключен':'включён'}}</button>
  <button @click="emit('road')">Развитие</button>
 </div>
 <details>
  <summary>Как играть</summary>
  <p>Коснись поляны для полива. Значок травы над животным означает голод. Одна порция даёт два яйца с интервалом 6 с или две бутылки молока с интервалом 10 с.</p>
  <p>Нажми «Полив», чтобы переключиться на пшеницу, и ещё раз, чтобы вернуться к траве. Цель — 180 монет выручки. Коснись продукта или проведи пальцем сразу по нескольким. На сбор есть 22 с. На рынке выбери груз. Кнопка «Макс.» подберёт самый дорогой груз. Выручка поступит через 9 с. Зелёная отметка у здания означает, что можно начать производство. В рецепте показана разница с продажей ингредиентов.</p>
  <p>Два касания ловят лису, четыре — медведя. Ловушка за 8 монет поймает следующего зверя. Забери клетку за 18 с.</p>
 </details>
 <p class="modeNote">{{campaign?'Проба кампании · 45 с голода смертельны.':'Свободная игра · голод безопасен.'}} Партия длится до закрытия страницы.</p>
 <button @click="pending=false">Заново · свободная игра</button>
 <button @click="pending=true">Проба кампании · начать заново</button>
</template>
<template v-else>
 <h3>{{pending?'Проба кампании':'Свободная игра'}}</h3>
 <p v-if="pending">Через 45 с голода животные погибают. Заработай 180 монет выручки, чтобы перейти в свободный режим.</p>
 <p>Текущий прогресс будет потерян.</p>
 <button @click="pending=null">Отмена</button>
 <button class="reset" @click="emit('restart',pending)">Начать новую партию</button>
</template>
</template>
