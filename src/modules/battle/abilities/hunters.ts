import type { Ability } from './context'
import { weak, peak } from '../model'

export const hunters = {
  // Веста
  ssr01({ b, a, t, m, far, put, hit, delay, find, line, one, two, relic }) {
    const x = find('mark')
    if (one) put(far, 'mark', 80)
    else if (two) {
      hit(x, 1.4)
      delay(x)
    } else {
      if(relic&&t-Math.max(m.last||0,m.aim||0)>=20)b.note(a,relic.name)
      line(x, 1.5 + (relic?.value??0.35) * Math.min(4, Math.floor((t - Math.max(m.last || 0, m.aim || 0)) / 20)))
      m.aim = t
    }
  },
  // Райна
  tiger({ b, a, m, e, high, put, hit, one, two }) {
    if (one) {
      put(high, 'taunt', 50)
      b.put(high, a, 'duel', 50, 1, false)
    } else if (two) put(a, 'parry', 30)
    else {
      hit(e, 1)
      hit(e, 1)
      hit(e, 1 + 0.6 * (m.parry || 0))
      m.parry = 0
    }
  },
  // Кайя
  ssr03({ a, w, far, en, back, put, hit, shield, area, move, one, two }) {
    if (one) {
      if (move(a)) {
        hit(en.find((x) => x.role === 'стрелок') ?? far, 1.3)
        put(a, 'dive', 50, 0.6)
      }
    } else if (two) {
      if (w.fraction < 0.3) put(w, 'air', 10)
      else shield(w, 0.08)
    } else {
      area(back, 1.8)
      back.forEach((x) => move(x))
    }
  },
  // Рута
  ssr04({ a, e, en, front, put, hit, area, move, one, two }) {
    if (one) {
      hit(e, 1.1)
      if (!move(e)) put(e, 'strip', 40, 0.15)
      else if (en[1]) put(en[1], 'stun', 10)
    } else if (two) put(a, 'armor', 40, 0.35)
    else {
      front.forEach((x) => move(x))
      area(
        en.filter((x) => x.row === 1 || front.includes(x)),
        1.7,
      )
    }
  },
  // Никса
  ssr05({ b, a, charged, mage, put, hit, move, one, two }) {
    if (one) {
      if (move(a)) hit(mage, 1.3)
    } else if (two) {
      b.steal(a, mage)
    } else {
      hit(charged, 2.8)
      put(charged, 'lock', 30)
    }
  },
  // Фрея
  ssr06({ b, team, e, put, find, one, two }) {
    if (one) {
      put(e, 'packMark', 60)
      e.clear('pack')
    } else if (two)
      put(
        peak(team, (x) => -x.rate),
        'fast',
        50,
        0.35,
      )
    else team.forEach((x) => b.strike(x, find('packMark'), 0.8, false))
  },
  // Юна
  ssr07({ b, m, team, r, e, put, hit, one, two }) {
    if (one) {
      if (!e.has('antidote')) put(e, 'poison', 41, Math.min(0.75, e.val('poison') + 0.25))
    } else if (two) {
      const x = r.find((x) => x.has('poison'))
      if (x) b.detox(x)
    } else {
      hit(e, 1.6 + 0.45 * (m.dose || 0))
      m.dose = 0
      team.forEach((x) => put(x, 'antidote', 50))
    }
  },
  // Брида
  ssr08({ w, e, front, put, hit, area, move, one, two }) {
    if (one) put(w, 'trap', 60)
    else if (two) {
      move(e, 'front')
      hit(e, 1.2)
      put(e, 'root', 20)
    } else {
      area(front, 1.4)
      front.forEach((x) => put(x, 'root', 30))
    }
  },
  // Эстель
  ssr09({ a, e, put, hit, move, one, two }) {
    if (one) put(e, 'disarm', 20)
    else if (two) {
      if (move(a, a.row ? 'front' : 'back')) {
        hit(e, 1.3)
        put(a, 'pierce', 100, Math.min(0.3, a.val('pierce') + 0.1))
      }
    } else {
      hit(e, 1.55, 0.25)
      hit(e, 1.55, 0.25)
    }
  },
  // Сафира
  ssr10({ b, t, en, put, hit, one, two }) {
    const x = weak(en)[0]
    if (one) put(x, 'bleed', 61, 0.25)
    else if (two) put(x, 'wound', 50, 0.5)
    else {
      hit(x, 2.3 + 0.25 * Math.floor(((x.effects.get('bleed')?.end ?? t) - t) / 10))
      x.clear('bleed')
      b.hits.push(() => {
        if (!x.hp) {
          const next = weak(en.filter((y) => y.hp > 0))[0]
          if (next) put(next, 'bleed', 61, 0.25)
        }
      })
    }
  },
} satisfies Record<string, Ability>
