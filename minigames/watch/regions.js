const nf = [
    ['Тёмная опушка', 'Найти следы роя'],
    ['Заражённый ручей', 'Перерезать поток скверны'],
    ['Разлом скверны', 'Удержать разлом'],
    ['Старый тракт', 'Освободить дорогу'],
    ['Пепельные поля', 'Пробиться через пепел'],
    ['Подгнивающие болота', 'Очистить болота'],
    ['Гнездовье роя', 'Разрушить гнездовье'],
    ['Сердце скверны', 'Закрыть источник'],
  ],
  Ee = 12,
  _f = nf.length * Ee,
  dl = 'watch-art:05b14e05eb17a9e42a39.webp',
  Xl = 'watch-art:c41f3202cb80f597734b.webp',
  pl = 'watch-art:e138be481ed172475904.webp',
  Cl = 'watch-art:a9478a5a470b9873f185.webp',
  yl = 'watch-art:1edb644ff75b463b4795.webp',
  Ll = 'watch-art:c75f1608263f11a58a19.webp',
  ml = 'watch-art:b4ac352021cd67cd9921.webp',
  Ul = 'watch-art:cf9d6245b7da6b36d7b4.webp',
  xl = [
    {
      image: dl,
      points: [
        [220, 736],
        [156, 674],
        [302, 628],
        [239, 553],
        [133, 503],
        [257, 448],
        [281, 389],
        [145, 336],
        [269, 278],
        [222, 220],
        [161, 175],
        [268, 105],
      ],
    },
    {
      image: Xl,
      points: [
        [229, 744],
        [349, 698],
        [309, 632],
        [143, 636],
        [81, 570],
        [198, 544],
        [316, 496],
        [374, 425],
        [337, 337],
        [191, 264],
        [72, 208],
        [243, 151],
      ],
    },
    {
      image: pl,
      points: [
        [248, 735],
        [364, 675],
        [267, 629],
        [110, 623],
        [102, 559],
        [214, 535],
        [343, 481],
        [337, 395],
        [305, 311],
        [155, 256],
        [79, 191],
        [249, 150],
      ],
    },
    {
      image: Cl,
      points: [
        [56, 748],
        [186, 685],
        [292, 638],
        [299, 567],
        [214, 519],
        [98, 463],
        [142, 404],
        [242, 363],
        [307, 308],
        [235, 272],
        [168, 219],
        [237, 168],
      ],
    },
    {
      image: yl,
      points: [
        [50, 747],
        [165, 696],
        [285, 639],
        [302, 568],
        [99, 466],
        [116, 405],
        [197, 385],
        [282, 354],
        [301, 301],
        [218, 270],
        [166, 222],
        [138, 166],
      ],
    },
    {
      image: Ll,
      points: [
        [368, 729],
        [229, 658],
        [106, 620],
        [78, 536],
        [175, 462],
        [272, 410],
        [374, 384],
        [328, 335],
        [206, 342],
        [90, 263],
        [158, 209],
        [245, 160],
      ],
    },
    {
      image: ml,
      points: [
        [244, 751],
        [214, 685],
        [94, 650],
        [115, 574],
        [216, 525],
        [335, 473],
        [383, 414],
        [323, 350],
        [247, 294],
        [131, 266],
        [181, 213],
        [265, 166],
      ],
    },
    {
      image: Ul,
      points: [
        [47, 757],
        [133, 708],
        [213, 655],
        [306, 600],
        [382, 541],
        [343, 469],
        [276, 422],
        [177, 455],
        [66, 446],
        [76, 359],
        [166, 311],
        [251, 270],
      ],
    },
  ],
  Rl = 'watch-art:f320e5941a136138f495.webp',
  hl = 'watch-art:f32d16a06a911ba48ee8.webp',
  Tl = 'watch-art:c29bac9615b2d647dd4f.webp',
  ql = { class: 'banner', 'aria-hidden': 'true' },
  Sl = ['src'],
  jl = { key: 0, class: 'crystal' },
  Wl = Tf({
    __name: 'TrailMark',
    props: { boss: { type: Boolean }, current: { type: Boolean }, done: { type: Boolean } },
    setup(A) {
      return (e, f) => (
        C(),
        y('span', ql, [
          B('img', { src: A.done ? q(Rl) : A.current ? q(hl) : q(Tl), alt: '', draggable: 'false' }, null, 8, Sl),
          A.boss ? (C(), y('i', jl)) : iA('v-if', !0),
        ])
      )
    },
  }),
  qf = (A, e) => {
    const f = A.__vccOpts || A
    for (const [r, t] of e) f[r] = t
    return f
  },
  El = qf(Wl, [['__scopeId', 'data-v-06c0ee69']]),
  Do = (A) => A.map(([e, f]) => ({ x: e, y: f })),
  RA = Do([
    [320, 692],
    [533, 680],
    [750, 640],
    [390, 1040],
    [590, 1030],
    [806, 1010],
    [433, 1440],
    [686, 1370],
    [340, 1650],
    [850, 1720],
  ])
let Cf = Do([
    [240, 260],
    [330, 395],
    [470, 460],
    [780, 460],
    [890, 520],
    [945, 617],
    [939, 704],
    [868, 782],
    [750, 836],
    [395, 835],
    [265, 885],
    [190, 975],
    [181, 1065],
    [250, 1150],
    [376, 1200],
    [510, 1200],
    [756, 1178],
    [880, 1215],
    [950, 1300],
    [970, 1390],
    [919, 1470],
    [821, 1520],
    [658, 1584],
    [588, 1660],
    [575, 1770],
    [575, 1890],
  ]),
  Oi = Cf.map((A) => A.x + ',' + A.y).join(' '),
  kt = (A, e) => Math.hypot(A.x - e.x, A.y - e.y),
  Sr = Cf.slice(1).map((A, e) => kt(A, Cf[e])),
  ee = Sr.reduce((A, e) => A + e)
function LA(A) {
  for (let e = 0; e < Sr.length; e++) {
    const f = Sr[e],
      r = Cf[e],
      t = Cf[e + 1]
    if (A <= f)
      return {
        x: r.x + ((t.x - r.x) * A) / f,
        y: r.y + ((t.y - r.y) * A) / f,
        angle: Math.atan2(t.y - r.y, t.x - r.x),
      }
    A -= f
  }
  return { ...Cf.at(-1), angle: Math.PI / 2 }
}
const VA = [
    { name: 'Бронебойный болт', cost: 85, range: 414, power: 44, delay: 20 },
    { name: 'Быстрые иглы', cost: 55, range: 307, power: 12, delay: 7 },
    { name: 'Капкан · остановка', cost: 70, range: 325, power: 35, delay: 27 },
    { name: 'Бомба · взрыв', cost: 105, range: 330, power: 42, delay: 32 },
    { name: 'Камень · дальний удар', cost: 135, range: 490, power: 87, delay: 42 },
    { name: 'Печать · замедление', cost: 80, range: 325, power: 19, delay: 23 },
  ],
  ao = 6,
  Nl = ['Рабочий', 'Бегун', 'Панцирник', 'Рогач', 'Кислотник', 'Резак', 'Матка роя'],
  Bo = [85, 52, 165, 460, 125, 310, 2400],
  Uf = [5, 9, 3.9, 3.3, 5, 6.8, 3.2],
  bo = [5, 4, 9, 18, 8, 15, 75],
  Mi = [
    '000000',
    '00010010',
    '110001100',
    '200001001',
    '0200011200',
    '10111020110',
    '22000110002',
    '0003000111',
    '12102120121',
    '30022000013',
    '400100240110',
    '22400100311',
    '144011122003',
    '305110240015',
    '221160001152',
  ],
  jr = Mi.map((A, e) => Array.from(A.repeat(e < 4 || e === Mi.length - 1 ? 1 : 2), Number))
function Vt(A, e = 1) {
  if (!Number.isInteger(e) || e < 1 || e > _f) throw Error('Неизвестный этап')
  const f = 1 + (e - 1) * 0.003 + (e % Ee === 0 ? 0.06 : 0)
  return {
    team: A,
    strength: f,
    units: RA.map(() => null),
    gold: 200,
    lives: 20,
    wave: 0,
    tick: 0,
    spawn: 0,
    phase: 'ready',
    enemies: [],
    shots: [],
    fx: [],
  }
}
const of = (A, e) => e.copies - A.units.filter((f) => f?.hero.id === e.id).length,
  yf = (A) => Math.round(VA[A.hero.skill].cost * A.level * 0.8),
  Wr = (A) => Math.round(VA[A.hero.skill].power * (1 + 0.86 * (A.level - 1))),
  ae = (A) => A.watchRadius ?? VA[A.hero.skill].range + 12 * (A.level - 1)
function Ct(A, e, f) {
  const r = A.team.find((i) => i.id === f)
  if (!r || !RA[e] || A.units[e] || of(A, r) < 1 || A.gold < VA[r.skill].cost) return
  const t = VA[r.skill].cost
  ;((A.gold -= t), (A.units[e] = { hero: r, level: 1, spent: t, delay: 0, priority: 0, acid: 0 }))
}
function Il(A, e) {
  const f = A.units[e]
  !f || f.level >= f.hero.stars || yf(f) > A.gold || ((A.gold -= yf(f)), (f.spent += yf(f)), f.level++)
}
function Kl(A, e) {
  const f = A.units[e]
  f && ((A.gold += Math.floor(f.spent * 0.75)), (A.units[e] = null))
}
function kl(A) {
  A.phase === 'ready' && ((A.fx = []), (A.phase = 'fight'), A.wave++, (A.spawn = 0), (A.tick = 0))
}
function Ho(A, e, f, r) {
  return {
    ...LA(f),
    k: A,
    d: f,
    max: r,
    hp: r,
    id: e,
    stop: 0,
    slow: 0,
    brood: A === ao ? { rage: !1, clock: 0, children: 0 } : void 0,
  }
}
function Zi(A) {
  const e = A.brood
  return e
    ? e.rage
      ? e.clock >= 82
        ? 'Рывок!'
        : e.clock >= 48
          ? 'Готовит рывок'
          : 'Ярость'
      : e.clock >= 78
        ? 'Призыв роя'
        : 'Матка роя'
    : ''
}
function Vl(A, e) {
  const f = e.brood
  if (
    (!f.rage && e.hp <= e.max / 2 && ((f.rage = !0), (f.clock = 0), (e.stop = 0), (e.slow = 0)),
    f.clock++,
    !f.rage && f.clock === 110)
  ) {
    for (let i = 0; i < 3; i++)
      A.enemies.push(Ho(i === 1 ? 1 : 0, 1e3 + ++f.children, Math.max(0, e.d - 72 * i), 180))
    f.clock = 0
  }
  const t = f.rage && f.clock >= 82 ? 13 : f.rage && f.clock >= 48 ? 0 : f.rage ? 4.6 : Uf[e.k]
  ;((e.d += t * (e.slow > 0 ? 0.8 : 1)), f.rage && f.clock === 98 && (f.clock = 0))
}
function zl(A, e) {
  const f = e.k,
    r = [0, 0, 70, 124, 84, 110][f]
  for (const t of A.enemies) {
    if (t.hp <= 0 || (t.id !== e.target && (!r || kt(t, e.to) > r))) continue
    const i = Math.round(e.power * (t.k === 2 && f !== 0 ? 0.65 : 1))
    ;((t.hp -= i),
      f === 5 && (t.slow = t.brood ? 18 : 38),
      f === 2 && (t.stop = t.brood ? 4 : 12),
      t.hp <= 0 && (A.gold += bo[t.k]),
      A.fx.push({ x: t.x, y: t.y, ticks: 10, k: f, value: i, id: t.id, kill: t.hp <= 0 }))
  }
}
function Jl(A) {
  if (A.phase !== 'fight') return
  const e = jr[A.wave - 1]
  if (A.spawn < e.length && A.tick % Math.max(10, 21 - A.wave) === 0) {
    const f = e[A.spawn++],
      r = Math.round(Bo[f] * A.strength * (1 + 0.17 * (A.wave - 1)))
    A.enemies.push(Ho(f, A.spawn, 0, r))
  }
  ;(A.tick++, (A.fx = A.fx.filter((f) => --f.ticks > 0)))
  for (const f of [...A.enemies])
    if (
      (f.stop > 0
        ? f.stop--
        : f.brood
          ? Vl(A, f)
          : (f.d += Uf[f.k] * (f.slow > 0 ? 0.58 : 1) * (f.k === 5 && f.hp < f.max / 2 ? 1.3 : 1)),
      f.slow > 0 && f.slow--,
      Object.assign(f, LA(f.d)),
      f.d >= ee && (A.lives = Math.max(0, A.lives - (f.brood ? 20 : f.k === 3 ? 4 : 1))),
      f.k === 4 && A.tick % 60 === 0)
    ) {
      const r = A.units.findIndex((t, i) => t && kt(f, RA[i]) < 300)
      r >= 0 && (A.units[r].acid = 50)
    }
  if (((A.enemies = A.enemies.filter((f) => f.d < ee)), !A.lives)) {
    A.phase = 'lost'
    return
  }
  ;((A.shots = A.shots.filter((f) => {
    const r = A.enemies.find((t) => t.id === f.target && t.hp > 0)
    return (r && (f.to = { x: r.x, y: r.y }), --f.ticks > 0 ? !0 : (zl(A, f), !1))
  })),
    (A.enemies = A.enemies.filter((f) => f.hp > 0)),
    A.units.forEach((f, r) => {
      if (!f) return
      if ((f.acid > 0 && f.acid--, f.delay > 0)) {
        f.delay--
        return
      }
      const t = f.hero.skill,
        i = RA[r],
        o = (v) => [v.d, v.hp, Uf[v.k], -v.hp, v.brood ? ee + 1 : v.d][f.priority],
        n = A.enemies.filter((v) => kt(v, i) <= ae(f)).sort((v, g) => o(g) - o(v))[0]
      if (!n) return
      const s = [4, 3, 2, 8, 10, 3][t]
      ;((f.delay = Math.ceil(VA[t].delay * (f.acid ? 1.3 : 1)) - 1),
        A.shots.push({
          from: { x: i.x, y: i.y - 81 },
          to: { x: n.x, y: n.y },
          k: t,
          target: n.id,
          total: s,
          ticks: s,
          power: Wr(f),
        }))
    }),
    !A.enemies.length &&
      A.spawn === e.length &&
      ((A.phase = A.wave === jr.length ? 'won' : 'ready'), (A.gold += 18), (A.shots = [])))
}
