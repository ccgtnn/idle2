// Run from project root with Node 24. Bundle only the pure entry point.
import { build } from 'esbuild'
const { outputFiles } = await build({
  entryPoints: ['src/modules/battle/index.ts'],
  bundle: true,
  write: false,
  format: 'esm',
})
const { setup, simulate, labels, example, presets } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
// Unpaired outcomes on the original seeds, plus exact replay with exchanged streams.
const samples = Number(process.argv[2] ?? 100)
if (!Number.isSafeInteger(samples) || samples < 1 || samples > 10000) throw Error('1–10000 seeds')
function series(label, make, count = samples, mirror = false, first = 4000) {
  const results = { A: 0, B: 0, draw: 0 }
  for (let i = 1; i <= count; i++) {
    const seed = Math.imul(i + first, 2654435761) >>> 0
    const input = { ...make(), seed }
    const a = simulate(input)
    results[a.winner]++
    if (mirror) {
      const b = simulate({ ...input, teams: input.teams.slice().reverse(), seed: (seed ^ 0x80000000) >>> 0 })
      if (a.ticks !== b.ticks || a.winner !== { A: 'B', B: 'A', draw: 'draw' }[b.winner] ||
          a.stats.some((x) => {
            const y = b.stats.find((v) => x.slot === v.slot && x.side !== v.side)
            return !y || Object.keys(x).some((k) => k !== 'side' && Math.abs(x[k] - y[k]) > 1e-6)
          })) throw Error(label + ' / seed ' + seed)
    }
  }
  console.log(label, results)
}
for (let i = 0; i < 8; i++)
  series(labels[i], () => setup(i, i), i === 5 ? 5 * samples : samples, true)
series('Налёт / независимая серия', () => setup(5, 5), 20 * samples, false, 12000)
for (const i of [13, 14, 15, 16, 17, 18, 8]) {
  series('Разные редкости / ' + labels[i], () => {
    const f = setup(6, i)
    if (i === 8) f.teams[1] = example(presets[8], 31)
    return f
  })
}
// Same four allies, same levels, position and opponent. Only the mage changes.
for (const j of [8, 10, 12]) {
  for (const mage of [12, 10, 14]) {
    series('Маг ' + mage + ' / ' + labels[j], () => {
      const f = setup(5, j)
      f.teams[0][2].id = mage
      f.teams[1] = example(presets[j], j === 8 ? 31 : j === 10 ? 32 : 35)
      return f
    })
  }
}
