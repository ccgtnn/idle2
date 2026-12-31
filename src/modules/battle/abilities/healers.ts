import type { Ability } from './context'
import { weak, peak } from '../model'

export const healers = {
  // Мэйлин
  ssr21({ b, a, m, r, w, heal, one, two, relic }) {
    if (one) heal(w, 1.3)
    else if (two) {
      if(relic&&(m.pot||0)<3*a.atk)b.note(a,relic.name)
      m.pot = Math.min(3 * a.atk, (m.pot || 0) + (relic?.value??0.9) * a.atk)
    }
    else {
      const count = r.filter((x) => x.fraction < 1).length
      r.forEach((x) => heal(x, 0.65 + (x.fraction < 1 ? (m.pot || 0) / a.atk / count : 0)))
      m.pot = 0
    }
  },
  // Нерис
  ssr22({ team, r, w, put, heal, shield, move, one, two }) {
    if (one) {
      const x = r.find((u) => !u.row) ?? w
      move(x)
      put(x, 'moved', 50)
    } else if (two) heal(r.find((x) => x.has('moved')) ?? w, 1.5)
    else
      team.forEach((x) => {
        if (x.shields) heal(x, 1)
        shield(x, 0.12)
      })
  },
  // Флора
  ssr23({ b, team, r, w, put, heal, one, two }) {
    if (one) put(w, 'plant', 101, 0.35)
    else if (two) {
      const x = r.find((x) => x.has('plant'))
      if (x) x.effects.get('plant')!.end += 40
    } else
      team.forEach((x) => {
        if (x.has('plant')) {
          heal(x, 1.8)
          b.clean(x)
          x.clear('plant')
        }
      })
  },
  // Сана
  ssr24({ b, t, team, r, w, put, heal, one, two }) {
    if (one) put(w, 'hotHeal', 51, 0.35)
    else if (two) {
      const v = r
        .flatMap((x) => [x.effects.get('plant'), x.effects.get('hotHeal')])
        .filter((x) => !!x)
        .sort((x, y) => x.end - y.end)[0]
      if (v) v.end += 30
    } else
      team.forEach((x) => {
        heal(x, 0.75)
        for (const key of ['hotHeal', 'plant']) {
          const v = x.effects.get(key)
          if (v) {
            const ticks = Math.min(30, v.end - t - 1)
            const period = key === 'plant' && !x.has('bloom') ? 20 : 10
            const n = Math.floor((v.end - 1) / period) - Math.floor((v.end - 1 - ticks) / period)
            b.heal(v.from, x, n * v.v * v.from.atk, false)
            v.end -= ticks
          }
        }
      })
  },
  // Беата
  ssr25({ a, t, team, w, put, heal, shield, one, two }) {
    if (one) {
      shield(w, 0.18, 60, 'honey')
      put(w, 'honeyReady', 60)
    } else if (two) team.filter((x) => x.has('#honey' + a.slot)).forEach((x) => heal(x, 0.45))
    else
      team.forEach((x) => {
        if (x.has('#honey' + a.slot)) heal(x, 1.8)
        else if (t - x.mem.broken <= 60) put(x, 'armor', 50, 0.4)
        x.clear('#honey' + a.slot)
      })
  },
  // Тайра
  ssr26({ a, other, r, w, put, shield, one, two }) {
    if (one) {
      if (other.length) put(weak(other)[0], 'guard', 50, 0.3)
    } else if (two) {
      const x = r.find((x) => x.has('stun')) ?? w
      x.clear('stun')
      shield(x, 0.12, 40)
    } else {
      other.forEach((x) => put(x, 'guard', 50, 0.25))
      put(a, 'regen', 51)
    }
  },
  // Ива
  ssr27({ b, team, r, w, put, heal, one, two }) {
    if (one) put(w, 'ward', 60)
    else if (two) {
      const x = r.find((x) => [...x.effects.values()].some((y) => y.bad)) ?? w
      b.clean(x)
      heal(x, 1.35)
    } else
      team.forEach((x) => {
        b.clean(x, 2)
        put(x, 'immune', 30)
      })
  },
  // Кора
  ssr28({ r, w, e, hit, heal, move, one, two }) {
    if (two) {
      move(e)
      hit(e, 1.05)
    } else {
      const pool = r.filter((x) => x.fraction < 1)
      if (!pool.length) pool.push(w)
      for (let i = 0; i < (one ? 2 : 5); i++)
        heal(pool[i % pool.length], (one ? 0.95 : 0.9) * (1 + 0.2 * i) * (i && pool.length === 1 ? 0.5 : 1))
    }
  },
  // Люцетта
  ssr29({ m, other, put, heal, one, two }) {
    if (other.length) {
      if (one) peak(other, (x) => -x.e).energy(15)
      else if (two)
        heal(
          peak(other, (x) => x.e),
          1.15,
        )
      else {
        other.forEach((x) => {
          x.energy((40 + 10 * (m.light || 0)) / other.length)
          put(x, 'gain', 50, 0.2)
        })
        m.light = 0
      }
    }
  },
  // Рената
  ssr30({ b, a, team, r, w, heal, losses, one, two }) {
    if (one) {
      w.clear('bleed')
      heal(w, 1.05)
    } else if (two)
      heal(
        peak(team, (x) => losses(x, 40)),
        1.4,
      )
    else r.slice(0, 3).forEach((x) => b.heal(a, x, Math.min(0.3 * x.max, 0.55 * losses(x, 50))))
  },
} satisfies Record<string, Ability>
