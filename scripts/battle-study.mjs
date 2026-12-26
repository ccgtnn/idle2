// Run from project root with Node 24. Bundle only the pure entry point.
import { build } from 'esbuild'
const { outputFiles } = await build({
  entryPoints: ['src/modules/battle/index.ts'],
  bundle: true,
  write: false,
  format: 'esm',
})
const { Fight, setup, simulate, example, presets, catalog } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const count = Number(process.argv[2] || 20)
function run(ids, enemy, lv, seed) {
  const input = setup(0, enemy)
  input.teams[0] = example(ids)
  input.seed = seed
  for (const p of input.teams[1]) Object.assign(p, { level: lv, stars: lv > 35 ? 2 : 1 })
  return simulate(input)
}
const maps = [
  [8, 31],
  [9, 37],
  [10, 32],
  [11, 28],
  [12, 35],
]
for (const [i, ids] of [
  ...presets.slice(0, 8),
  [3, 25, 10, 40, 27],
  [47, 17, 0, 28, 22],
  [4, 2, 44, 16, 34],
  [4, 2, 49, 16, 34],
].entries()) {
  console.log(
    i,
    ...maps.map(([enemy, lv]) => {
      let w = 0,
        d = 0,
        damage = 0
      for (let s = 0; s < count; s++) {
        const r = run(ids, enemy, lv, s + 42)
        w += +(r.winner === 'A')
        d += +(r.winner === 'draw')
        damage += r.stats[2].damage
      }
      return w + '/' + d + '/' + Math.round(damage / count)
    }),
  )
}
let seed = 333
const pick = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 0) % 50
const scores = []
for (let i = 0; i < 70; i++) {
  seed = 333
  let wins = 0,
    base = 0,
    casts = 0,
    draws = 0
  for (let j = 0; j < count; j++) {
    let allies = []
    while (allies.length < 5) {
      let id = pick()
      if (!allies.includes(id)) allies.push(id)
    }
    const [enemy, lv] = maps[j % 5],
      idx = allies.includes(i) ? allies.indexOf(i) : j % 5
    base += +(run(allies, enemy, lv, 421 + j).winner === 'A')
    allies[idx] = i
    const r = run(allies, enemy, lv, 421 + j)
    wins += +(r.winner === 'A')
    draws += +(r.winner === 'draw')
    casts += +(r.stats[idx].ults > 0)
  }
  scores.push({ name: catalog[i][0], wins, base, draws, casts })
}
console.log(JSON.stringify(scores.sort((x, y) => y.wins - x.wins)))
// Paired controls, suppress one status only in this experiment.
for (let [a, b, change] of [
  [4, 11, 'wound'],
  [0, 11, 'orbit'],
  [0, 8, 'orbit'],
])
  for (let off of [false, true]) {
    let win = 0,
      d = 0,
      t = 0
    for (let i = 0; i < count; i++) {
      let p = setup(a, b)
      p.seed += i
      p.teams[1].forEach((u) => (u.level = b === 11 ? 28 : 31))
      if (change === 'orbit') p.teams[0][3].id = 40
      let f = new Fight(p)
      const put = f.put.bind(f)
      if (off)
        f.put = (a, u, k, ...args) => {
          if (k !== change) put(a, u, k, ...args)
        }
      while (f.outcome === 'playing') f.step()
      d += f.units[2].stats.damage
      win += +(f.outcome === 'A')
      t += f.t
    }
    console.log(change, b, off, win, d / count, t / 10 / count)
  }
