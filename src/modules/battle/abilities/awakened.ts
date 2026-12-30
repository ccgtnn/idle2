import type { Ability } from './context'
import { peak, adjacent } from '../model'

export const awakened = {
  // Астрая
  ssr41({ b, a, en, put, hit, move, one, two, ult, relic }) {
    const x = peak(en, (x) => x.max),
      xs = adjacent(en, x).slice(0, 2)
    if(relic&&ult)b.note(a,relic.name)
    if (two) xs.forEach((y) => move(y, x.row ? 'back' : 'front'))
    else
      for (const y of one ? [x] : [x, ...xs]) {
        put(y, 'stun', one ? 10 : (relic?.value??15))
        hit(y, one ? 0.9 : 1.6)
        put(y, 'strip', 50, 0.2)
        if (ult) put(y, 'orbit', 30)
      }
  },
  // Вейра
  ssr42({ b, a, t, m, w, heal, shield, one, ult }, echo) {
    if (one) {
      m.record = t
      b.note(a, 'запись')
    } else {
      for (let i = 0; i < (ult ? 2 : 1); i++) {
        if (!echo(b, a, a.copies[i], ult ? 0.8 : 0.65)) {
          if (ult) heal(w, 0.9)
        } else shield(a, 0.1, 40)
      }
    }
  },
  // Элида
  ssr43({ a, team, w, put, shield, one, two }) {
    if (one) shield(w, (0.15 * a.max) / w.max, 60, 'buoy')
    else if (two) put(team.find((x) => x.has('#buoy' + a.slot)) ?? w, 'wind', 40)
    else
      put(
        a,
        'harbor',
        50,
        team.reduce((s, x) => s + x.max * 0.08, 0),
      )
  },
  // Роксана
  ssr44({ a, t, m, e, en, front, friends, put, shield, row, line, one, ult }) {
    if (ult) {
      if (a.has('burning')) {
        const p = 0.15 + 0.03 * Math.min(3, en.filter((x) => x.has('fire')).length)
        row(0).forEach((x) => shield(x, p))
        a.clear('burning')
      } else {
        let sum = 0
        for (const x of friends) for (let i = t - 40; i < t; i++) sum += x.mem['shield' + i] || 0
        front.forEach((x) => put(x, 'fire', 41, 0.35 + Math.min(0.25, sum / a.atk / 4)))
        put(a, 'burning', 60)
      }
      m.heat = 0
    } else {
      if (one) {
        line(e, 1.2)
        m.heat = (m.heat || 0) + 2
      } else if (m.heat) {
        m.heat--
        put(a, 'armor', 40, 0.35)
      }
      if (m.heat >= 3) {
        m.heat = 0
        put(a, 'burning', 60)
      }
    }
  },
  // Оникс
  ssr45({ b, a, m, team, w, put, heal, shield, one, two }) {
    if (one) put(w, 'feather', 70)
    else if (two) heal(team.find((x) => x.has('feather')) ?? w, 1.55)
    else {
      const dead = b.units
        .filter((x) => x.side === a.side && x.dead && !x.mem.revived)
        .sort((x, y) => x.mem.fall - y.mem.fall)[0]
      if (dead && !m.revive) {
        m.revive = 1
        dead.dead = false
        dead.mem.revived = 1
        dead.hp = 0.3 * dead.max
        dead.e = 0
        b.note(a, 'возвращает ' + dead.name)
      } else team.forEach((x) => shield(x, 0.12))
    }
  },
  // Иней
  ssr46({ b, a, e, en, put, hit, one, two, ult }) {
    for (const x of ult ? en : [e]) {
      if (ult) {
        hit(x, 1.55)
        const ice = x.effects.get('ice')
        if (ice && x.has('stun')) {
          for (const key of ['ice', 'stun', 'resist']) {
            const effect = x.effects.get(key)
            if (effect) effect.end += 10
          }
        } else put(x, 'slow', 40, 0.35)
        continue
      }
      if (two && x.has('ice')) hit(x, 2)
      else {
        if (two) hit(x, 0.9)
        const n = x.val('cold') + (one ? 2 : 1)
        if (n >= 3) {
          b.debuff(() => {
            put(x, 'stun', 20)
            if (x.src('stun') === a) put(x, 'ice', 20)
          })
          x.clear('cold')
        } else put(x, 'cold', 60, n)
      }
    }
  },
  // Кицуна
  ssr47({ a, t, m, team, r, e, put, hit, one, two }) {
    const keys = ['strip', 'slow', 'weak', 'blind']
    if (one) {
      for (const x of r) {
        const i = keys.findIndex((z) => x.has(z))
        if (i >= 0) {
          m.index = i
          m.size = x.val(keys[i])
          m.until = t + 60
          x.clear(keys[i])
          m['kind' + i] = 1
          put(a, 'armor', 900, 0.06 * keys.filter((_, j) => m['kind' + j]).length)
          break
        }
      }
    } else if (two) {
      if (m.until > t) {
        put(e, keys[m.index], 30, m.size)
        m.until = 0
      } else hit(e, 1.2)
    } else {
      let found = false
      team.forEach((x) =>
        keys.forEach((key, i) => {
          if (x.has(key)) {
            found = true
            put(x, ['armor', 'fast', 'power', 'aim'][i], 40, Math.min(0.3, x.val(key)))
            x.clear(key)
          }
        }),
      )
      if (!found) team.forEach((x) => put(x, 'invert', 40))
    }
  },
  // Тесса
  ssr48({ b, e, en, put, row, one, two }) {
    if (one) put(e, 'hot', 60)
    else if (two) row(0).forEach((x) => put(x, 'armor', 40, 0.3))
    else {
      const guards = row(0)
      b.debuff(() => {
        let sum = 0
        for (const x of en) {
          const old = x.armor
          put(x, 'melt', 60, 0.25)
          sum += Math.max(0, old - x.armor)
        }
        guards.forEach((x) => put(x, 'armor', 60, Math.min(0.5, sum / guards.length / x.def)))
      })
    }
  },
  // Луми
  ssr49({ en, put, hit, one, ult }) {
    if (one)
      en.slice(0, 2).forEach((x) => {
        hit(x, 0.75)
        put(x, 'charge', 70)
      })
    else
      (ult ? en : en.filter((x) => x.has('charge'))).forEach((x) => {
        if (ult) hit(x, 1.45)
        put(x, 'arc', 50, ult ? 0.15 : 0.35)
      })
  },
  // Хельга
  ssr50({ b, a, t, m, team, r, w, e, en, put, one, two }) {
    if (one) {
      put(w, 'sand', 70)
      m.hp = w.hp
    } else if (two) {
      const x = r.find((x) => x.has('sand'))
      if (x && m.hp > x.hp) {
        b.heal(a, x, 0.65 * (m.hp - x.hp))
        put(en.find((y) => y.slot === x.mem.who) ?? e, 'slow', 30, 0.3)
      }
    } else
      team.forEach((x) => b.heal(a, x, Math.max(0, Math.min(0.35 * x.max, (x.history[t - 40] ?? x.max) - x.hp))))
  },
} satisfies Record<string, Ability>
