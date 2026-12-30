import type { Ability } from './context'
import { peak } from '../model'

export const sleepers = {
  // Дрёма
  ssr31({ b, a, shield, sleep, ult, relic }) {
    if (ult) sleep(40, true)
    else {
      sleep(30)
      if(relic)b.note(a,relic.name)
      shield(a, relic?.value??0.2, 30)
    }
  },
  // Плюма
  ssr32({ a, team, near, put, one, ult }) {
    if (ult) team.forEach((x) => put(x, 'bounce', 40))
    else put(one ? a : near, 'wind', one ? 40 : 30)
  },
  // Грета
  ssr33({ a, w, put, shield, row, one, two }) {
    if (one) shield(a, 0.17)
    else if (two) put(w, 'cover', 50, 0.22)
    else {
      const hurt = (i: number) => row(i).reduce((s, x) => s + 1 - x.fraction, 0)
      row(hurt(1) > hurt(0) ? 1 : w.row === 1 && !row(0).length ? 1 : 0).forEach((x) => shield(x, 0.14, 60))
    }
  },
  // Мокка
  ssr34({ a, t, near, e, en, put, hit, area, one, two }) {
    if (one) put(a, 'hide', 30)
    else if (two) hit(en.find((x) => x.slot === near.mem.who) ?? e, 1.55)
    else {
      const xs = en.filter((x) => t - x.mem['hit' + a.row] <= 50)
      area(xs.length ? xs : [e], 1.6)
    }
  },
  // Соль
  ssr35({ b, e, en, front, put, hit, move, one, two }) {
    if (one) front.forEach((x) => put(x, 'slow', 40, 0.25))
    else if (two) {
      move(e)
      hit(e, 1)
    } else
      en.forEach((x) => {
        b.afterPlans(() => x.clear('front', 'back'))
        put(x, 'puddle', 51, 0.25)
        put(x, 'slow', 50, 0.2)
      })
  },
  // Джуна
  ssr36({ e, en, put, hit, move, find, one, two }) {
    if (one) put(e, 'knot', 80, Math.min(2, e.val('knot') + 1))
    else if (two) move(find('knot'))
    else
      en.forEach((x) => {
        hit(x, 1.05 + 1.3 * x.val('knot') * (x.mem.tight ? 1.5 : 1))
        x.clear('knot')
        x.mem.tight = 0
      })
  },
  // Петра
  ssr37({ a, team, en, put, shield, one, two }) {
    if (one) en.slice(0, 2).forEach((x) => put(x, 'taunt', 20))
    else if (two) shield(a, 0.22)
    else
      team.forEach((x) => {
        shield(x, 0.12)
        put(x, 'reflect', 50)
      })
  },
  // Фиби
  ssr38({ en, team, a, t, m, w, high, put, one, two, ult }) {
    if (one) {
      const key = ['fast', 'armor', 'power'].find((z) => high.has(z))
      if (key) {
        m.stolen = high.val(key)
        m.key = ['fast', 'armor', 'power'].indexOf(key)
        put(a, key, high.effects.get(key)!.end - t, m.stolen)
        high.clear(key)
      } else put(a, 'dodge', 40, 0.35)
    } else if (two && m.stolen) {
      put(w, ['fast', 'armor', 'power'][m.key], 40, m.stolen)
      m.stolen = 0
    } else if (ult)
      for (const x of [...en, ...team])
        for (const key of ['power', 'armor', 'fast']) {
          const v = x.effects.get(key)
          if (v) v.end += x.side === a.side ? 20 : -30
        }
  },
  // Лота
  ssr39({ a, m, e, en, put, hit, move, one, two }) {
    if (one) {
      const x = en.find((x) => x.has('back')) ?? e
      put(x, 'root', x.has('back') ? 30 : 20)
      m.catch = x.slot
      put(a, 'cover', x.has('back') ? 30 : 20, 0.25)
    } else if (two) put(en.find((x) => x.slot === m.catch) ?? e, 'taunt', 30)
    else
      en.slice(0, 3).forEach((x) => {
        move(x, 'front')
        hit(x, 1.45)
        put(x, 'barrier', 40)
      })
  },
  // Нума
  ssr40({ team, other, near, put, shield, one, two }) {
    if (one && other.length)
      put(
        peak(other, (x) => x.atk),
        'partner',
        60,
      )
    else if (two) shield(team.find((x) => x.has('partner')) ?? near, 0.18)
    else other.forEach((x) => put(x, 'partner', 60))
  },
} satisfies Record<string, Ability>
