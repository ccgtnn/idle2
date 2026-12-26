// node scripts/battle-balance.mjs 1200 672 | node scripts/battle-report.mjs
import { createInterface } from 'node:readline'
const groups = new Map()
function record(k, w, t) {
  if (!groups.has(k)) groups.set(k, { wins: 0, draws: 0, total: 0, duration: 0 })
  const x = groups.get(k)
  x.total++
  x.wins += +(w === 1)
  x.draws += +(w === 0)
  x.duration += t
}
let baseline
for await (const line of createInterface({ input: process.stdin })) {
  const [tag, seed, a, b, results, level] = JSON.parse(line)
  if (tag === 'baseline') baseline = { seed, a, results }
  results.forEach(([w, t], i) => {
    record(tag, w, t)
    if (tag === 'arena') {
      record('side A', i ? -w : w, t)
      record('lv' + level, w, t)
      for (const id of a) record('hero ' + id, w, t)
      for (const id of b) record('hero ' + id, -w, t)
    }
    if (tag === 'preset') {
      record('team ' + a, w, t)
      record('team ' + b, -w, t)
    }
    if (tag === 'pve') {
      record('enemy ' + b, w, t)
      record(a + ' vs ' + b, w, t)
    }
    if (tag === 'swap') {
      if (baseline?.seed !== seed) throw Error('Expected paired baseline')
      const id = a.find((x) => x >= 50),
        role = id % 5 >= 3 ? 'R' : 'SR'
      record(role + ' before', ...baseline.results[i])
      record(role + ' after', w, t)
    }
  })
}
console.log('group | wins | draws | n | score % | seconds')
for (const [k, x] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
  console.log(
    k,
    x.wins,
    x.draws,
    x.total,
    (((x.wins + x.draws / 2) * 100) / x.total).toFixed(1),
    (x.duration / 10 / x.total).toFixed(1),
  )
}
