<script setup lang="ts">
import Player from './Player.vue'
import {battleRelic,relicLevel} from '../../core/relics'
import type {PickSlot} from './model'
import Beast from './Beast.vue'
import { album } from '../../core/gallery'
import { ref, computed, shallowRef, onUnmounted, watch, triggerRef } from 'vue'
import {
  Fight,
  setup,
  labels,
  catalog,
  presetTeam,
  cap,
  maxStar,
  series,
  version,
  validate,
  type Input,
  type Team,
} from './index'
const form = ref(setup()),
  tab = ref(0),
  speed = ref(2),
  cleared = ref(false),
  viewing = ref(false),
  replaying = ref(false),
  count = ref(50),
  busy = ref(false),
  error = ref(''),
  done = ref(0),
  journal = ref('')
const fight = shallowRef<Fight>(),
  batch = shallowRef<ReturnType<typeof series>>()
const team = computed(() => form.value.teams[tab.value])
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v))
onUnmounted(() => {
  busy.value = false
})
watch(
  form,
  () => {
    viewing.value = false
    fight.value = undefined
    batch.value = undefined
    error.value = ''
    done.value = 0
  },
  { deep: true, flush: 'sync' },
)
function choose(i: number, id: number) {
  const old = team.value[i],
    s = Math.min(old?.stars || 1, id >= 0 ? maxStar(id) : 1)
  team.value[i] = id < 0 ? null : { id, level: Math.min(old?.level || 35, cap(s)), stars: s }
}
function checkRelic(p:PickSlot,level=p.level){
 if(level<relicLevel)delete p.relic
}
function toggleRelic(p:PickSlot){
 if(p.relic)delete p.relic
 else if(p.level>=relicLevel&&battleRelic(p.id))p.relic=1
}
function swap(i: number) {
  const j = (i + 1) % 5
  ;[team.value[i], team.value[j]] = [team.value[j] ?? null, team.value[i] ?? null]
}
function leave() {
  viewing.value = false
  triggerRef(fight)
}
function completed() {
  triggerRef(fight)
  journal.value = JSON.stringify(fight.value!.input)
}
watch(cleared, ok => { if (!ok && speed.value === 4) speed.value = 2 })
function begin(skip = false, replay = false) {
  error.value = ''
  batch.value = undefined
  try {
    const input = replay ? JSON.parse(journal.value) : clone(form.value)
    const b = new Fight(input, true)
    fight.value = b
    replaying.value = replay
    viewing.value = !skip
    if (skip) {
      while (b.outcome === 'playing') b.step()
      completed()
    }
  } catch (e) {
    error.value = String(e)
  }
}
async function mass() {
  fight.value = undefined
  error.value = ''
  done.value = 0
  batch.value = undefined
  try {
    const f = clone(form.value)
    validate(f)
    if (!Number.isInteger(count.value) || count.value < 1 || count.value > 10000) throw Error('От 1 до 10 000')
    busy.value = true
    for (let i = 0; i < count.value && busy.value; i += 5) {
      const chunk = series({ ...f, seed: (f.seed + i) >>> 0 }, Math.min(5, count.value - i))
      const sum = batch.value
      if (!sum) batch.value = chunk
      else {
        sum.n += chunk.n
        sum.wins += chunk.wins
        sum.draws += chunk.draws
        sum.duration += chunk.duration
        sum.totals.forEach((u, j) => {
          for (const k of [
            'damage',
            'healing',
            'absorb',
            'control',
            'alive',
            'casts',
            'firstUlt',
            'ults',
            'survived',
          ] as const)
            u[k] += chunk.totals[j][k]
        })
        triggerRef(batch)
      }
      done.value += chunk.n
      await new Promise((r) => setTimeout(r, 0))
    }
  } catch (e) {
    error.value = String(e)
  } finally {
    busy.value = false
  }
}
const stats = computed(
  () =>
    batch.value?.totals ??
    fight.value?.units.map((u) => ({
      ...u.stats,
      side: u.side,
      id: u.id,
      slot: u.slot,
      casts: +!!u.stats.ults,
      survived: +!u.dead,
    })) ??
    [],
)
const avg = (v: number, scale = 1) => Math.round((v * scale) / (batch.value?.n || 1))
const title = [
  'Вне поля',
  ...catalog.map(
    ([name, role, rank], i) => name + ' · ' + rank + ' · ' + role + (i < 40 ? '' : i < 50 ? ' ✦' : ''),
  ),
]
function preset(v: string) {
  if (v !== '') form.value.teams[tab.value] = presetTeam(+v)
}
function fill() {
  const first = team.value.find((x) => x)
  if (first)
    for (const x of team.value)
      if (x) {
        x.stars = Math.min(first.stars, maxStar(x.id))
        x.level = Math.min(first.level, cap(x.stars))
        checkRelic(x)
      }
}
const outcome = { A: 'Победа А', B: 'Победа Б', draw: 'Ничья', playing: 'Бой идёт' }
</script>
<template>
  <main>
    <header><small>ФЕЛЛАРИЯ / 06</small><a href="./index.html">← Лаборатория</a></header>
    <h1>
      Сражения <small>06.5.1 · правила {{ version }}</small>
    </h1>
    <label class="act"><input type="checkbox" v-model="cleared" /> Тест · Акт I пройден (×4)</label>
    <p>Лимит 90 с · С 60-й по 80-ю секунду урон растёт до ×3, лечение падает до нуля.</p>
    <fieldset :disabled="busy">
      <nav>
        <button v-for="(v, i) in ['А · Отряд', 'Б · Противник']" :class="{ on: tab === i }" @click="tab = i">
          {{ v }}
        </button>
      </nav>
      <select
        aria-label="Состав"
        @change="
          preset(($event.target as HTMLSelectElement).value)
          ;($event.target as HTMLSelectElement).value = ''
        "
      >
        <option value="">Выбрать готовый состав…</option>
        <option v-for="(v, i) in labels" :value="i">{{ v }}</option>
      </select>
      <div class="setup">
        <small>№</small><small>БОЕЦ</small><small>УР.</small><small>ЗВЁЗДЫ</small><small>⇅</small>
      </div>
      <div class="setup" v-for="(_, i) in 5" :key="i" :class="{ rear: i === 2 }">
        <div class="chip">
          <template v-for="unit in [team[i]]">
            <img v-if="unit && unit.id<70" :src="album[unit.id].src" alt="" />
            <Beast v-else-if="unit" :id="unit.id"/>
          </template>
          <b>{{ i + 1 }}</b>
        </div><select
          :aria-label="'Боец ' + (i + 1)"
          :value="team[i]?.id ?? -1"
          @change="choose(i, +($event.target as HTMLSelectElement).value)"
        >
          <option v-for="(name, j) in title" :value="j - 1">{{ name }}</option>
        </select>
        <template v-for="p in [team[i]]"
          ><template v-if="p">
            <input
              :aria-label="'Уровень ' + (i + 1)"
              type="number"
              min="1"
              :max="cap(p.stars)"
              v-model.number="p.level"
              @input="checkRelic(p,+($event.target as HTMLInputElement).value)"
            />
            <select
              :aria-label="'Звёзды ' + (i + 1)"
              v-model.number="p.stars"
              @change="p.level = Math.min(p.level, cap(p.stars));checkRelic(p)"
            >
              <option v-for="n in maxStar(p.id)" :value="n">
                {{ n <= 5 ? n + '★' : n <= 10 ? 'К' + (n - 5) : '✦' + (n - 10) }}
              </option>
            </select> </template
          ><template v-else><span /><span /></template
        ></template>
        <button :aria-label="'Сдвинуть ' + (i + 1)" @click="swap(i)">↓</button>
      </div>
      <div v-for="(p,i) in team" :key="'relic-'+i" class="relic-test">
        <button v-if="p&&battleRelic(p.id)" :disabled="p.level<relicLevel" :aria-pressed="p.relic===1" :class="{on:p.relic===1}" @click="toggleRelic(p)">
         {{p.relic===1?'✓':'◇'}} {{battleRelic(p.id)?.name}} · {{p.level<relicLevel?'ур. '+relicLevel:p.relic===1?'надет':'надеть'}}
         <small>{{battleRelic(p.id)?.effect}}</small>
        </button>
      </div>
      <p>1–2 фронт · 3–5 тыл · К красные · ✦ особые</p>
      <button class="copy" @click="fill">Рост первой → всему отряду</button>
      <div class="line">
        <label>Seed <input type="number" v-model.number="form.seed" /></label
        ><button :class="{ on: form.manual }" @click="form.manual = !form.manual">
          {{ form.manual ? 'Ручные А' : 'Авто ульты' }}
        </button>
      </div>
      <nav>
        <button class="go" @click="begin()">В бой</button><button @click="begin(true)">Сразу итог</button
        ><button @click="speed = speed === 1 ? 2 : speed === 2 && cleared ? 4 : 1">×{{ speed }}</button>
      </nav>
    </fieldset>
    <p v-if="error" role="alert">{{ error }}</p>
    <section v-if="fight">
      <Player v-if="viewing" :fight="fight" :cleared="cleared" :replay="replaying"
        v-model:speed="speed" @complete="completed" @close="leave" />
      <div class="line">
        <strong>{{ outcome[fight.outcome] }} · {{ (fight.t / 10).toFixed(1) }} с</strong>
        <button v-if="fight.outcome === 'playing'" @click="viewing = true">Вернуться в бой</button>
        <button v-else @click="begin(false, true)">Повтор</button>
      </div>
      <details>
        <summary>События · {{ fight.log.length }}</summary>
        <pre>{{ fight.log.join('\n') }}</pre>
      </details>
    </section>
    <section>
      <h3>Серия без анимации</h3>
      <p>Следующие seed подряд. Ручной режим оставит отряд А без ульт.</p>
      <div class="line">
        <input aria-label="Число боёв" type="number" :disabled="busy" v-model.number="count" /><button
          v-if="busy"
          @click="busy = false"
        >
          Стоп · {{ done }}</button
        ><button v-else @click="mass">Запустить серию</button>
      </div>
      <p v-if="batch" aria-live="polite">
        Боёв {{ batch.n }} · А {{ batch.wins }} · Б {{ batch.n - batch.wins - batch.draws }} · ничьих
        {{ batch.draws }}<br />Победы А {{ ((100 * batch.wins) / batch.n).toFixed(1) }}% ·
        {{ (batch.duration / batch.n / 10).toFixed(1) }} с
      </p>
    </section>
    <section v-if="stats.length">
      <h3>Вклад за бой</h3>
      <p>
        Урон / лечение / поглощение. Ниже — контроль, первая ульта при её применении, время в бою и доля выживаний.
      </p>
      <article v-for="u in stats">
        <div class="line">
          <b>{{ u.side ? 'Б' : 'А' }}{{ u.slot + 1 }} {{ catalog[u.id][0] }}</b> {{ avg(u.damage) }} /
          {{ avg(u.healing) }} / {{ avg(u.absorb) }}
        </div>
        <p>
          {{ avg(u.control) / 10 }} с · {{ u.casts ? (u.firstUlt / u.casts / 10).toFixed(1) + ' с' : '—' }} ·
          {{ avg(u.alive) / 10 }} с · {{ avg(u.survived, 100) }}%
        </p>
      </article>
    </section>
    <details>
      <summary>Запись боя · JSON</summary>
      <textarea v-model="journal" aria-label="Запись" /><button
        :disabled="busy || !journal"
        @click="begin(false, true)"
      >
        Повторить запись
      </button>
    </details>
  </main>
</template>
<style scoped>
.relic-test:empty{display:none}.relic-test button{width:100%;min-height:44px;text-align:left;margin:4px 0;color:#f1d8a1}.relic-test small{display:block;font-weight:400;font-size:11px;line-height:1.4}
main {
  max-width: 540px;
  background: radial-gradient(ellipse at top left, #164842, transparent 46%), #0b2029;
}
header a,
p {
  color: #aaceaf;
  font-size: 13px;
  letter-spacing: 0;
}
h1 {
  font: 32px Georgia;
  margin: 15px 0;
}
h3 {
  margin: 4px 0;
  color: #f4daab;
}
fieldset {
  padding: 0;
  border: 0;
  min-width: 0;
}
select,
textarea {
  background: #112e36;
  color: inherit;
  min-height: 44px;
  border: 1px solid #406069;
  border-radius: 8px;
  width: 100%;
  padding: 4px;
  font: inherit;
}
nav,
fieldset > select,
.line {
  margin: 8px 0;
}
nav button {
  flex: 1;
  padding: 5px;
}
.setup {
  display: grid;
  align-items: center;
  grid-template-columns: 36px minmax(0, 1fr) 51px 54px 36px;
  gap: 4px;
  margin: 5px 0;
}
.chip{height:36px;border-radius:50%;position:relative;border:1px solid #c79b62}
.chip img,.chip svg{height:100%;width:100%;object-fit:cover;object-position:50% 8%;border-radius:50%}
.chip b{position:absolute;bottom:-2px;left:-3px;background:#11252d;color:#ffe4b9;border-radius:8px;font-size:10px;padding:0 4px}
.setup > * {
  min-width: 0;
  letter-spacing: 0;
}
input {
  width: 106px;
}
.setup input {
  width: 100%;
  padding: 3px;
}
.rear {
  border-top: 1px dashed #688581;
  padding-top: 7px;
}
.copy {
  background: none;
  color: #96dfd1;
  width: 100%;
}
.go {
  background: #e4bd7c;
  color: #17262d;
  font-weight: bold;
}
section,
details {
  border-top: 1px solid #45616a;
  margin-top: 13px;
  padding-top: 14px;
}
.act { display:flex; align-items:center; gap:6px; font-size:13px; color:#e6c68b }
.act input { width:18px; min-height:24px; accent-color:#dbac6a }
article {
  padding: 5px 10px;
  margin: 5px 0;
  background: #14303b;
  border-radius: 10px;
  font-size: 14px;
}
p {
  margin: 6px 0;
}
pre {
  white-space: pre-wrap;
  max-height: 240px;
  overflow: auto;
}
summary {
  cursor: pointer;
  padding: 8px 0;
}
[role='alert'] {
  color: #ff9d86;
}
</style>
