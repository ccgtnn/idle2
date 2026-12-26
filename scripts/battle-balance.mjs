// Run from project root with Node 24. Bundle only the pure entry point.
import { build } from 'esbuild'
const { outputFiles } = await build({
  entryPoints: ['src/modules/battle/index.ts'],
  bundle: true,
  write: false,
  format: 'esm',
})
const { setup, simulate, presets, catalog, maxStar, cap } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const [first = 0, count = 25] = process.argv.slice(2).map(Number)
const teams = presets.slice(0, 8)
const stages = [
  [35, 1],
  [150, 5],
  [300, 10],
  [600, 18],
]
function pair(a, b, seed, level, stars, enemyLevel = level, tag = 'arena') {
  const make = (ids, lv) =>
    ids.map((id) => {
      const rank = Math.min(maxStar(id), stars)
      return { id, level: Math.min(lv, cap(rank)), stars: rank }
    })
  const x = make(a, level),
    y = make(b, enemyLevel)
  const results = [
    [x, y],
    [y, x],
  ].map((teams, i) => {
    const r = simulate({ ...setup(), teams, seed })
    return [r.winner === 'draw' ? 0 : r.winner === (i ? 'B' : 'A') ? 1 : -1, r.ticks]
  })
  console.log(JSON.stringify([tag, seed, a, b, results, level, stars, enemyLevel]))
}
for (let i = first; i < first + count; i++) {
  let seed = Math.imul(i + 31, 2654435761) >>> 0
  const rand = (n) => Math.floor(((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n)
  const pool = Array.from({ length: 50 }, (_, i) => i)
  for (let n = pool.length; n > 1; n--) {
    const k = rand(n)
    ;[pool[n - 1], pool[k]] = [pool[k], pool[n - 1]]
  }
  const [lv, s] = stages[i % 4]
  for (let j = 0; j < 50; j += 10) pair(pool.slice(j, j + 5), pool.slice(j + 5, j + 10), seed, lv, s)
  const p = i % 8
  pair(teams[6], [70, 71, 72], seed, 35, 1, 35, 'intro')
  pair(teams[p], teams[(p + 1 + (Math.floor(i / 8) % 7)) % 8], seed, 35, 1, 35, 'preset')
  for (let j = 0; j < 5; j++) pair(teams[p], presets[8 + j], seed, 35, 1, [31, 35, 32, 28, 35][j], 'pve')
  // Substitute one lower rarity in the same slot and role, leaving the opposing five untouched.
  const low = 50 + (i % 20)
  const index = pool.findIndex((x) => catalog[x][1] === catalog[low][1])
  const party = pool.slice(0, 5)
  if (index >= 5) party[rand(5)] = pool[index]
  const opponent = pool.filter((x) => !party.includes(x)).slice(0, 5)
  const slot = party.findIndex((x) => catalog[x][1] === catalog[low][1])
  pair(party, opponent, seed, 35, 1, 35, 'baseline')
  party[slot] = low
  pair(party, opponent, seed, 35, 1, 35, 'swap')
}
