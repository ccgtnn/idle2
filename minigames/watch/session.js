class vt {
  constructor(e, f, r = 0, t = !1, i = 1, o = 1, n) {
    if (
      ((this.team = e),
      (this.mode = r),
      (this.test = t),
      (this.stage = o),
      !Fl(o) || !Number.isInteger(i) || i < 1 || i > 30 || (!t && i !== 1))
    )
      throw Error('Недоступная волна')
    ;((this.world =
      n ??
      Ml(
        e.map((s) => s.i),
        t,
        i,
        At(f).ranks,
        r,
        o,
      )),
      (this.world.trail = n ? (n.trail ?? 0) : trailFor(o)),
      initBook(this.world),
      (this.world.team = e.map((s) => s.i)),
      (this.view = Vt(e, o)),
      this.sync())
  }
  checkpoint() {
    if (this.test) throw Error('Тестовый бой не сохраняется')
    return wo({ version: 1, stage: this.stage, mode: this.mode, world: this.world })
  }
  static resume(e, f, r) {
    const { version: t, stage: i, mode: o, world: n } = Qo(e)
    if (
      t !== 1 ||
      i !== r ||
      n?.stage !== r ||
      (n.trail != null && ![0, 1, 2].includes(n.trail)) ||
      (n.retired != null &&
        (!Array.isArray(n.retired) || n.retired.some((id) => !Number.isInteger(id) || !gA[id]))) ||
      n.test !== !1 ||
      n.level !== o ||
      (o !== 0 && o !== 1) ||
      !Xo(n, 30) ||
      n.wave < 1 ||
      !Number.isSafeInteger(n.t) ||
      n.t < 0 ||
      !Number.isSafeInteger(n.clock) ||
      n.clock < 0 ||
      !Array.isArray(n.skill) ||
      n.skill.length !== 9 ||
      n.skill.some((v) => !Number.isInteger(v) || v < 0 || v > 3) ||
      !Array.isArray(n.traps) ||
      !Array.isArray(n.lines) ||
      !Array.isArray(n.zones)
    )
      throw Error('Некорректный снимок дозора')
    const s = new Map()
    for (const v of n.units) {
      if (v === null) continue
      const g = f.find((c) => c.i === v.i)
      if (
        !g ||
        !validQuarry(v, n.wave) ||
        (v.order != null && (!Number.isInteger(v.order) || v.order < 0 || v.order > 4)) ||
        !Array.isArray(v.l) ||
        v.l.length !== 2 ||
        v.l.some((c) => !Number.isInteger(c) || c < 0 || c > 5) ||
        Math.min(...v.l) > 2
      )
        throw Error('Изменилась коллекция или ветки')
      const l = (s.get(v.i) ?? 0) + 1
      if (l > Math.min(g.copies, Nr(g.i))) throw Error('Изменилась коллекция')
      s.set(v.i, l)
    }
    return new vt(f, At(), o, !1, 1, r, n)
  }
  free(e) {
    return this.world.retired?.includes(e.i) || this.world.units.some((f) => f?.i === e.i) ? 0 : 1
  }
  canStart() {
    return this.world.units.some((e) => e && !ke(e.i))
  }
  place(e, f, spot = this.pendingSite) {
    loadTrail(this.world.trail)
    if (spot && siteReason(this.world.units, spot)) return false
    const r = this.team.find((t) => t.i === f)
    return !r || this.free(r) < 1 || !Zl(this.world, e, f, spot)
      ? !1
      : ((this.pendingSite = undefined), this.sync(), !0)
  }
  cost(e, f) {
    return po(e, f) ? Er(e, f) : 0
  }
  nearestAlly(e, f = 0) {
    const r = this.world.units[e]
    if (!r) return -1
    const t = le(this.world, r),
      i = Math.min(
        t.length,
        r.i === 54 || r.i === 56
          ? t.length
          : r.i === 37
            ? r.l[0] >= 5
              ? 10
              : r.l[0] >= 3
                ? 3
                : 2
            : r.i === 46
              ? [0, 1, 2, 3, 3, 10][r.l[1]]
              : 1,
      )
    return i ? this.world.units.indexOf(t[f % i]) : -1
  }
  honeyAim(e) {
    const f = this.world.units[e]
    return f && (f.i === 16 || f.i === 6) ? $l(this.world, f) : void 0
  }
  bridaAim(e) {
    const f = this.world.units[e]
    return f && (f.i === 52 || f.i === 57) ? A8(this.world, f) : void 0
  }
  range(e, f) {
    return Math.round(cA(f ?? { i: e, l: [0, 0], skill: this.world.skill }))
  }
  improve(e, f) {
    return (f !== 0 && f !== 1) || !Gl(this.world, e, f) ? !1 : (this.sync(), !0)
  }
  refund(e) {
    return Math.floor(e.paid * [0.7, 0.75, 0.8, 0.85][this.world.skill[1]])
  }
  sell(e) {
    const u = this.world.units[e]
    if (!u) return
    this.world.statsTD.rows[u.i] ??= newEntry(u.i)
    ;(this.world.retired ??= []).push(u.i)
    _l(this.world, e)
    this.sync()
  }
  launch() {
    loadTrail(this.world.trail)
    const e = e8(this.world)
    return (this.sync(), e)
  }
  step() {
    loadTrail(this.world.trail)
    ;(y8(this.world), this.sync(!0))
  }
  sync(e = !1) {
    const f = this.world,
      r = this.view
    ;((r.gold = f.gold),
      (r.lives = f.lives),
      (r.phase = f.phase),
      (r.spawn = f.spawn),
      (r.tick = f.t),
      (r.wave = f.wave - +(f.phase === 'ready')),
      (r.enemies = f.enemies),
      (r.fx = f.fx),
      e && (r.shots = r.shots.filter((t) => --t.ticks > 0)))
    for (const [t, i] of f.units.entries()) {
      if (!i) {
        r.units[t] = null
        continue
      }
      const o = this.team.find((g) => g.i === i.i),
        n = (r.units[t] ??= { hero: o, level: 1, spent: 0, delay: 0, acid: 0, priority: 0 })
      if (
        ((n.x = i.x),
        (n.y = i.y),
        (n.level = 1 + i.l[0] + i.l[1]),
        (n.spent = i.paid),
        (n.delay = Math.ceil(i.wait)),
        (n.acid = i.acid),
        (n.watchRadius = cA(i)),
        !e || o.skill < 0)
      )
        continue
      const s = { x: i.x, y: i.y - 81 },
        v = f.lines.find((g) => !g.age && g.x === s.x && g.y === s.y + 31 && g.tx !== void 0)
      if (i.i === 4) {
        if (i.last === f.t && iceAim.has(i)) {
          const hit = iceAim.get(i)
          r.shots.push({ k: 2, from: s, to: { x: hit.x, y: hit.y }, target: 0, ticks: 6, total: 6, power: 0 })
        }
        continue
      }
      if (v || i.last === f.t) {
        const g = v ? { x: v.tx, y: v.ty } : (f.traps.at(-1) ?? f.enemies[0])
        g && r.shots.push({ k: o.skill, from: s, to: { x: g.x, y: g.y }, target: 0, ticks: 6, total: 6, power: 0 })
      }
    }
  }
}
const R8 = ['data-revision'],
  h8 = { key: 0 },
  T8 = { class: 'wallet' },
  q8 = ['data-rarity'],
  S8 = ['src'],
  j8 = { class: 'metrics' },
  W8 = { class: 'paths' },
  E8 = { class: 'path-ranks' },
  N8 = ['disabled', 'onClick'],
  I8 = { class: 'filters' },
  K8 = { class: 'rarity-tabs' },
  k8 = ['aria-pressed', 'onClick'],
  V8 = ['aria-pressed'],
  z8 = ['aria-pressed'],
  J8 = ['aria-label', 'data-rarity', 'aria-pressed', 'onClick'],
  F8 = { class: 'portrait-frame' },
  Y8 = ['src'],
  O8 = { key: 1 },
  M8 = { class: 'hero-name' },
  Z8 = { key: 0, class: 'roster-caption' },
  G8 = ['data-rarity'],
  _8 = { class: 'selection-title' },
  $8 = { class: 'detail-line' },
  Ag = ['disabled'],
  eg = ['disabled'],
  fg = { key: 2, class: 'empty' },
  tg = { key: 2 },
  rg = Tf({
    __name: 'WatchPost',
    props: { run: {}, pos: {}, browse: { type: Boolean }, preferred: {}, target: {} },
    emits: ['choose', 'close', 'change', 'preview', 'adjust', 'survey'],
    setup(A, { emit: e }) {
      const f = A,
        r = e
      function t() {
        return f.run.team.find((j) => j.i === f.preferred)?.name ?? ''
      }
      const i = lA(t()),
        o = lA('Все'),
        n = lA(!1),
        s = lA(),
        v = lA(),
        g = f.run,
        l = g.world.units[f.pos],
        c = lA(0),
        P = CA(() => g.view.gold),
        D = (j) => j.toLowerCase().trim().replaceAll('ё', 'е'),
        H = CA(() => {
          const j = D(i.value)
          return g.team
            .filter((Q) => {
              const L = gA[Q.i],
                J = o.value
              return (J !== 'Все' && !(J === 'Поддержка' ? ke(Q.i) : L.key.startsWith(J + '-'))) ||
                (n.value && (!g.free(Q) || L.cost > P.value))
                ? !1
                : !j || D([Q.name, L.key, L.role, L.base, ...L.paths.flat()].join(' ')).includes(j)
            })
            .sort((Q, L) => +(D(L.name) === j) - +(D(Q.name) === j) || gA[Q.i].cost - gA[L.i].cost || Q.i - L.i)
        })
      ;(Ff(
        H,
        (j) => {
          ;((s.value = j.find((Q) => Q.i === s.value?.i) ?? j[0]),
            fi(() => {
              v.value && (v.value.scrollLeft = 0)
            }))
        },
        { immediate: !0 },
      ),
        Ff(s, (j) => r('preview', j), { immediate: !0 }))
      const u = CA(() => gA[l?.i ?? s.value?.i ?? -1]),
        W = CA(() => g.team.find((j) => j.i === l?.i)),
        U = (j) => gA[j].key.split('-')[0]
      const sightNote = CA(() =>
        !f.browse && s.value && g.pendingSite
          ? draftReach(g.world, s.value.i, f.target || g.pendingSite, g.range(s.value.i))
          : { label: s.value ? 'Свободно · ' + g.free(s.value) : '' },
      )
      function I() {
        s.value && g.place(f.pos, s.value.i) && r('close')
      }
      function K(j) {
        g.improve(f.pos, j) && (c.value++, r('change'))
      }
      return (j, Q) => (
        C(),
        y(
          'div',
          { class: 'shop30', 'data-revision': c.value },
          [
            B(
              'header',
              { class: xA(['shop-head', { browsing: A.browse }]) },
              [
                A.browse
                  ? iA('v-if', !0)
                  : (C(),
                    y('div', h8, [
                      B('h3', null, m(q(l) ? 'Защитница' : 'Выбрать героиню'), 1),
                      B('small', null, 'В отряде · ' + m(q(g).world.units.filter(Boolean).length) + ' / 10', 1),
                    ])),
                B('div', T8, [
                  Q[5] || (Q[5] = B('i', { class: 'gold-coin', 'aria-hidden': 'true' }, null, -1)),
                  B('strong', null, m(q(g).view.gold), 1),
                ]),
              ],
              2,
            ),
            q(l)
              ? (C(),
                y(
                  vA,
                  { key: 0 },
                  [
                    B(
                      'div',
                      { class: 'hero-summary', 'data-rarity': U(q(l).i) },
                      [
                        W.value?.image
                          ? (C(),
                            y('img', { key: 0, src: faceArt[W.value.i] ?? W.value.image, alt: '' }, null, 8, S8))
                          : iA('v-if', !0),
                        B('div', null, [
                          B('small', null, m(U(q(l).i)) + ' · ' + m(u.value.role), 1),
                          B('h3', null, m(u.value.n), 1),
                          B('p', null, m(u.value.base), 1),
                        ]),
                      ],
                      8,
                      q8,
                    ),
                    B('div', j8, [
                      B('div', null, [
                        Q[6] || (Q[6] = B('small', null, 'Радиус', -1)),
                        B('b', null, m(q(g).range(q(l).i, q(l))), 1),
                      ]),
                      B('div', null, [
                        Q[7] || (Q[7] = B('small', null, 'Нанесено урона', -1)),
                        B('b', null, m(Math.floor(q(l).damage)), 1),
                      ]),
                      B('button', { class: 'watchOpen', onClick: () => r('survey', {}) }, 'Обзор поля'),
                    ]),
                    canAim(l)
                      ? B('div', { class: 'orders', role: 'group', 'aria-label': 'Приоритет цели' }, [
                          B(
                            'small',
                            { class: l.quarry?.[q(g).world.wave] != null ? 'missionHint' : '' },
                            l.quarry?.[q(g).world.wave] != null
                              ? 'Цель волны · ' +
                                  bugName(l.quarry[q(g).world.wave], q(g).world.wave) +
                                  ' · запасной приоритет'
                              : 'Приоритет цели',
                            3,
                          ),
                          ...orders.map((name, id) =>
                            B(
                              'button',
                              {
                                class: 'order',
                                'aria-pressed': (l.order || 0) === id,
                                onClick: () => {
                                  l.order = id
                                  c.value++
                                  r('change')
                                },
                              },
                              name,
                              16,
                            ),
                          ),
                        ])
                      : iA('v-if', !0),
                    (C(),
                    pf(
                      PathBook,
                      {
                        key: 'book',
                        unit: l,
                        money: q(g).view.gold,
                        rev: c.value,
                        buy: K,
                        map: (plan) => r('survey', plan),
                      },
                      null,
                      8,
                      ['money', 'rev'],
                    )),
                    B(
                      'button',
                      { class: 'sell', onClick: Q[0] || (Q[0] = (L) => r('survey', { trade: true })) },
                      'Продать · ' + m(q(g).refund(q(l))) + ' ◈',
                      1,
                    ),
                  ],
                  64,
                ))
              : (C(),
                y(
                  vA,
                  { key: 1 },
                  [
                    Sn(
                      B(
                        'input',
                        {
                          type: 'search',
                          'onUpdate:modelValue': Q[1] || (Q[1] = (L) => (i.value = L)),
                          placeholder: 'Имя, роль или навык',
                          'aria-label': 'Поиск героини',
                        },
                        null,
                        512,
                      ),
                      [[cl, i.value]],
                    ),
                    B('div', I8, [
                      B('div', K8, [
                        (C(),
                        y(
                          vA,
                          null,
                          jA(['Все', 'R', 'SR', 'SSR'], (L) =>
                            B(
                              'button',
                              { key: L, 'aria-pressed': o.value === L, onClick: (J) => (o.value = L) },
                              m(L),
                              9,
                              k8,
                            ),
                          ),
                          64,
                        )),
                      ]),
                      B(
                        'button',
                        {
                          'aria-pressed': o.value === 'Поддержка',
                          onClick:
                            Q[2] || (Q[2] = (L) => (o.value = o.value === 'Поддержка' ? 'Все' : 'Поддержка')),
                        },
                        'Поддержка',
                        8,
                        V8,
                      ),
                      B(
                        'button',
                        {
                          'aria-pressed': n.value,
                          'aria-label': 'Хватает золота',
                          onClick: Q[3] || (Q[3] = (L) => (n.value = !n.value)),
                        },
                        'Доступные',
                        8,
                        z8,
                      ),
                    ]),
                    B(
                      'div',
                      {
                        ref_key: 'scroller',
                        ref: v,
                        class: xA(['cards', { single: H.value.length <= 4, peek: H.value.length > 8 }]),
                        tabindex: '0',
                        'aria-label': 'Героини, горизонтальная прокрутка',
                      },
                      [
                        (C(!0),
                        y(
                          vA,
                          null,
                          jA(
                            H.value,
                            (L) => (
                              C(),
                              y(
                                'button',
                                {
                                  key: L.i,
                                  'aria-label': L.name + ' · ' + U(L.i),
                                  'data-rarity': U(L.i),
                                  'aria-pressed': s.value?.i === L.i,
                                  onClick: (J) => (s.value = L),
                                },
                                [
                                  B('div', F8, [
                                    L.image
                                      ? (C(),
                                        y(
                                          'img',
                                          {
                                            key: 0,
                                            src: faceArt[L.i] ?? L.image,
                                            alt: '',
                                            loading: 'lazy',
                                            decoding: 'async',
                                            draggable: 'false',
                                          },
                                          null,
                                          8,
                                          Y8,
                                        ))
                                      : (C(), y('span', O8, m(L.name.slice(0, 2)), 1)),
                                    B('small', null, m(U(L.i)), 1),
                                  ]),
                                  B('span', M8, m(L.name), 1),
                                  B(
                                    'b',
                                    { class: xA({ unavailable: !q(g).free(L) || q(gA)[L.i].cost > P.value }) },
                                    m(q(g).free(L) ? q(gA)[L.i].cost + ' ◈' : 'Лимит'),
                                    3,
                                  ),
                                ],
                                8,
                                J8,
                              )
                            ),
                          ),
                          128,
                        )),
                      ],
                      2,
                    ),
                    H.value.length > 8
                      ? (C(),
                        y('div', Z8, [
                          B('span', null, m(H.value.length) + ' героинь', 1),
                          Q[8] || (Q[8] = B('span', null, 'Листайте ↔', -1)),
                        ]))
                      : iA('v-if', !0),
                    s.value
                      ? (C(),
                        y(
                          vA,
                          { key: 1 },
                          [
                            B(
                              'div',
                              { class: 'selection', 'data-rarity': U(s.value.i) },
                              [
                                B('div', _8, [
                                  B('h3', null, m(u.value.n), 1),
                                  B('small', null, m(U(s.value.i)) + ' · ' + m(u.value.role), 1),
                                ]),
                                B('p', null, m(u.value.base), 1),
                                B('div', $8, [
                                  B('span', null, [
                                    SA(bondGlobal(s.value) ? '' : 'Радиус ', 1),
                                    B(
                                      'b',
                                      null,
                                      bondGlobal(s.value)
                                        ? 'Всё поле'
                                        : m(Math.round(sightNote.value.radius ?? q(g).range(u.value.i))),
                                      1,
                                    ),
                                  ]),
                                  B(
                                    'span',
                                    { class: sightNote.value.warn ? 'sightWarn' : 'sightNote' },
                                    m(sightNote.value.label),
                                    3,
                                  ),
                                ]),
                                (C(), pf(GainDetail, { data: sightNote.value }, null, 8, ['data'])),
                              ],
                              8,
                              G8,
                            ),
                            A.browse
                              ? (C(),
                                y(
                                  'button',
                                  {
                                    key: 0,
                                    class: 'confirm',
                                    disabled: P.value < u.value.cost,
                                    onClick: Q[4] || (Q[4] = (L) => r('choose', s.value)),
                                  },
                                  m(
                                    P.value < u.value.cost
                                      ? 'Не хватает ' + (u.value.cost - P.value) + ' ◈'
                                      : 'Выбрать пост · ' + u.value.n + ' →',
                                  ),
                                  9,
                                  Ag,
                                ))
                              : (C(),
                                y('div', { class: 'aimOptions', key: 1 }, [
                                  B(
                                    'button',
                                    {
                                      class: 'aimChoose',
                                      disabled: !q(g).free(s.value),
                                      onClick: () => r('adjust', I),
                                    },
                                    'Уточнить место',
                                    8,
                                    ['disabled', 'onClick'],
                                  ),
                                  (C(),
                                  y(
                                    'button',
                                    {
                                      key: 1,
                                      class: 'confirm',
                                      disabled: !q(g).free(s.value) || P.value < u.value.cost,
                                      onClick: I,
                                    },
                                    m(
                                      q(g).free(s.value)
                                        ? P.value < u.value.cost
                                          ? 'Не хватает ' + (u.value.cost - P.value)
                                          : 'Поставить · ' + u.value.cost
                                        : 'Лимит',
                                    ) + ' ◈',
                                    9,
                                    eg,
                                  )),
                                ])),
                          ],
                          64,
                        ))
                      : (C(), y('p', fg, 'Нет подходящих героинь')),
                  ],
                  64,
                )),
            !l && u.value
              ? (C(),
                y('details', tg, [
                  Q[11] || (Q[11] = B('summary', null, 'Ветки усиления · 5 + 2', -1)),
                  (C(!0),
                  y(
                    vA,
                    null,
                    jA(
                      u.value.paths,
                      (L) => (
                        C(),
                        y('section', { key: L[0] }, [
                          B('b', null, m(L[0]), 1),
                          B('ol', null, [
                            (C(!0),
                            y(
                              vA,
                              null,
                              jA(L.slice(1), (J) => (C(), y('li', { key: J }, m(J), 1))),
                              128,
                            )),
                          ]),
                        ])
                      ),
                    ),
                    128,
                  )),
                ]))
              : iA('v-if', !0),
          ],
          8,
          R8,
        )
      )
    },
  }),
  Ro = qf(rg, [['__scopeId', 'data-v-2e91818b']]),
  ig = { class: 'panel mastery', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Лесной дозор' },
  ng = { class: 'mastery-head' },
  og = { key: 0 },
  sg = ['aria-label'],
  vg = { class: 'nav segmented' },
  lg = ['aria-pressed'],
  gg = ['aria-pressed'],
  cg = { class: 'mastery-body' },
  Pg = { class: 'modes' },
  Dg = ['aria-pressed', 'onClick'],
  ag = { class: 'mode-track' },
  Bg = { class: 'mode-note' },
  bg = { class: 'tree-head' },
  Hg = { class: 'branches' },
  ug = ['aria-pressed', 'onClick'],
  wg = ['aria-label'],
  Qg = { class: 'upgrade' },
  dg = { class: 'upgrade-title' },
  Xg = { class: 'upgrade-value' },
  pg = { key: 0 },
  Cg = { class: 'upgrade-actions' },
  yg = ['disabled'],
  Lg = { key: 2, class: 'notice' },
  mg = { key: 0, class: 'mastery-foot' },
  Ug = ['value'],
  xg = Tf({
    __name: 'Mastery',
    props: {
      team: {},
      direct: { type: Boolean },
      classic: { type: Boolean },
      stage: {},
      data: {},
      trial: { type: Boolean },
      warning: { type: Boolean },
      notice: {},
    },
    emits: ['save', 'close', 'classic', 'play'],
    setup(A, { emit: e }) {
      const f = A,
        r = e,
        t = lA(0),
        i = lA(0),
        o = lA(0),
        n = lA(!1),
        s = CA(() => new vt(f.team, f.data, o.value, i.value > 0, i.value || 1, f.stage ?? 1)),
        v = [
          ['Запас', 'Стартовое золото', 200, 10, ''],
          ['Обмен', 'Возврат при продаже', 70, 5, '%'],
          ['Поставки', 'Золото за волну', 0, 2, ''],
          ['Выучка', 'Бонус к урону R и SR', 0, 4, '%'],
          ['Раскол', 'Урон по панцирникам и рогачам', 100, 5, '%'],
          ['Охота', 'Урон по боссам', 100, 6, '%'],
          ['Заслон', 'Защита ворот', 0, 1, ''],
          ['Антидот', 'Темп атак под кислотой', 70, 8, '%'],
          ['Обзор', 'Радиус действия', 100, 2, '%'],
        ],
        g = CA(() => f.data.ranks[t.value])
      function l(D) {
        const H = v[t.value]
        return H[2] + D * H[3] + H[4]
      }
      function c() {
        U8(f.data, t.value) && r('save')
      }
      function P() {
        ;(f.data.ranks.fill(0), r('save'))
      }
      return (D, H) => (
        C(),
        y('div', { class: 'veil center', onClick: H[7] || (H[7] = oi((u) => r('close'), ['self'])) }, [
          B('section', ig, [
            B('header', ng, [
              B('div', null, [
                H[8] || (H[8] = B('h2', null, 'Лесной дозор', -1)),
                A.stage ? (C(), y('small', og, 'Этап ' + m(A.stage) + ' · 30 волн', 1)) : iA('v-if', !0),
              ]),
              B(
                'button',
                {
                  class: 'close',
                  'aria-label': A.direct ? 'К карте' : 'Закрыть',
                  onClick: H[0] || (H[0] = (u) => r('close')),
                },
                m(A.direct ? 'К карте' : '×'),
                9,
                sg,
              ),
            ]),
            B('nav', vg, [
              B(
                'button',
                { 'aria-pressed': !n.value, onClick: H[1] || (H[1] = (u) => (n.value = !1)) },
                'Древо мастерства',
                8,
                lg,
              ),
              B(
                'button',
                { 'aria-pressed': n.value, onClick: H[2] || (H[2] = (u) => (n.value = !0)) },
                'Героини · ' + m(A.team.length),
                9,
                gg,
              ),
            ]),
            B('div', cg, [
              n.value
                ? (C(),
                  pf(
                    Ro,
                    {
                      key: i.value,
                      run: s.value,
                      pos: 0,
                      browse: '',
                      onChoose: H[3] || (H[3] = (u) => r('play', o.value, i.value, u)),
                    },
                    null,
                    8,
                    ['run'],
                  ))
                : (C(),
                  y(
                    vA,
                    { key: 1 },
                    [
                      B('div', Pg, [
                        (C(),
                        y(
                          vA,
                          null,
                          jA(['Дозор', 'Натиск'], (u, W) =>
                            B(
                              'button',
                              {
                                key: u,
                                'aria-pressed': o.value === W,
                                onClick: (U) => (o.value = W === 1 ? 1 : 0),
                              },
                              [
                                B('span', null, [
                                  B('strong', null, m(u), 1),
                                  B('small', null, m(A.data.best[W]) + '/30', 1),
                                ]),
                                B('div', ag, [
                                  B('i', { style: pA({ width: (A.data.best[W] / 30) * 100 + '%' }) }, null, 4),
                                ]),
                              ],
                              8,
                              Dg,
                            ),
                          ),
                          64,
                        )),
                      ]),
                      B(
                        'p',
                        Bg,
                        m(
                          o.value
                            ? 'Враги крепче и идут плотнее. +1 ✦ за волны 10, 20 и 30.'
                            : '+1 ✦ за каждую новую пару отбитых волн.',
                        ),
                        1,
                      ),
                      B('div', bg, [
                        H[10] || (H[10] = B('span', null, 'Очки мастерства', -1)),
                        B('b', null, [
                          SA(m(q(zt)(A.data)) + ' / ' + m(q(xo)(A.data)) + ' ', 1),
                          H[9] || (H[9] = B('i', null, '✦', -1)),
                        ]),
                      ]),
                      B('div', Hg, [
                        (C(),
                        y(
                          vA,
                          null,
                          jA(['Казна', 'Атака', 'Защита'], (u, W) =>
                            B('section', { key: u }, [
                              B('strong', null, m(u), 1),
                              (C(),
                              y(
                                vA,
                                null,
                                jA(3, (U, I) =>
                                  B(
                                    'div',
                                    {
                                      key: I,
                                      class: xA(['node-wrap', { connected: A.data.ranks[W * 3 + I] >= 2 }]),
                                    },
                                    [
                                      B(
                                        'button',
                                        {
                                          class: xA([
                                            'node',
                                            {
                                              locked: !q($f)(A.data, W * 3 + I),
                                              learned: A.data.ranks[W * 3 + I] > 0,
                                            },
                                          ]),
                                          'aria-pressed': t.value === W * 3 + I,
                                          onClick: (K) => (t.value = W * 3 + I),
                                        },
                                        [
                                          B('span', null, m(v[W * 3 + I][0]), 1),
                                          B(
                                            'div',
                                            { class: 'ranks', 'aria-label': A.data.ranks[W * 3 + I] + ' из 3' },
                                            [
                                              (C(),
                                              y(
                                                vA,
                                                null,
                                                jA(3, (K) =>
                                                  B(
                                                    'i',
                                                    {
                                                      key: K,
                                                      class: xA({ filled: K <= A.data.ranks[W * 3 + I] }),
                                                    },
                                                    null,
                                                    2,
                                                  ),
                                                ),
                                                64,
                                              )),
                                            ],
                                            8,
                                            wg,
                                          ),
                                        ],
                                        10,
                                        ug,
                                      ),
                                    ],
                                    2,
                                  ),
                                ),
                                64,
                              )),
                            ]),
                          ),
                          64,
                        )),
                      ]),
                      B('div', Qg, [
                        B('div', dg, m(v[t.value][1]), 1),
                        B('div', Xg, [
                          B('b', null, m(l(g.value)), 1),
                          g.value < 3
                            ? (C(),
                              y('span', pg, [
                                H[11] || (H[11] = SA(' → ', -1)),
                                B('b', null, m(l(g.value + 1)), 1),
                              ]))
                            : iA('v-if', !0),
                        ]),
                        B('div', Cg, [
                          B(
                            'button',
                            {
                              class: 'primary',
                              disabled: !q($f)(A.data, t.value) || g.value === 3 || !q(zt)(A.data),
                              onClick: c,
                            },
                            m(
                              q($f)(A.data, t.value)
                                ? g.value === 3
                                  ? 'Максимум'
                                  : 'Улучшить · 1 ✦'
                                : 'Нужно 2 уровня выше',
                            ),
                            9,
                            yg,
                          ),
                          B('button', { onClick: P }, 'Сбросить'),
                        ]),
                      ]),
                    ],
                    64,
                  )),
              A.notice || A.warning
                ? (C(), y('p', Lg, m(A.notice || 'Прогресс только на этот сеанс'), 1))
                : iA('v-if', !0),
            ]),
            n.value
              ? iA('v-if', !0)
              : (C(),
                y('footer', mg, [
                  H[13] || (H[13] = B('small', { class: 'bosses' }, '10 · Бронелом　20 · Жнец　30 · Матка', -1)),
                  A.trial
                    ? Sn(
                        (C(),
                        y(
                          'select',
                          {
                            key: 0,
                            'onUpdate:modelValue': H[4] || (H[4] = (u) => (i.value = u)),
                            'aria-label': 'Тестовая волна',
                          },
                          [
                            H[12] || (H[12] = B('option', { value: 0 }, 'С начала · с прогрессом', -1)),
                            (C(),
                            y(
                              vA,
                              null,
                              jA(30, (u) =>
                                B('option', { key: u, value: u }, 'Тест · волна ' + m(u) + ' · без очков', 9, Ug),
                              ),
                              64,
                            )),
                          ],
                          512,
                        )),
                        [[Pl, i.value]],
                      )
                    : iA('v-if', !0),
                  B(
                    'button',
                    { class: 'go', onClick: H[5] || (H[5] = (u) => r('play', o.value, i.value)) },
                    m(i.value ? 'Тест · 3000' : 'Начать дозор'),
                    1,
                  ),
                ])),
          ]),
        ])
      )
    },
  }),
  Rg = qf(xg, [['__scopeId', 'data-v-a884a44b']]),
  hg = 'watch-art:8a1745e6ebed23c94377.webp',
  Tg = 'watch-art:3ef22de1fbff8d202c80.webp',
  qg = 'watch-art:96c01fdcea3e550cda33.webp',
  Sg = 'watch-art:7018dc0ab31c1f6806c4.webp',
  jg = 'watch-art:af4d505a2f32b5d8a510.webp',
  Wg = 'watch-art:d7844c3305f367b39ca8.webp',
  Eg = 'watch-art:4c8a124baafd39d149c2.webp',
  Ng = 'watch-art:1399f14c375a770314fb.webp',
  Ig = 'watch-art:f8be16ead56af08a4495.webp',
  Kg = 'watch-art:f9671799ec3590530497.webp',
  kg = 'watch-art:8dedc758fcde29c69c84.webp',
  Vg = 'watch-art:dcc8e41a87100f4f8ef5.webp',
  zg = 'watch-art:ac708dfc3f72058c5c1e.webp',
  Jg = 'watch-art:4ceb1f0714d177ed1902.webp',
  Fg = 'watch-art:37d60e285fe631f57e12.webp',
  Yg = 'watch-art:a7d3146058913f502f4c.webp',
  Og = 'watch-art:08a2616384b95304891e.webp',
  Mg = 'watch-art:96d830e3d2eaac1c7d4d.webp',
  Zg = 'watch-art:4b8b1633be3c02d2b248.webp',
  Gg = 'watch-art:2fe785ef103664b843da.webp',
  _g = 'Пробуждённые',
  $g = 'SSR',
  Ac = 1365,
  ec = 2048,
  fc = [
    {
      number: 41,
      name: 'Астрая',
      file: 'astraya.webp',
      source: '1000052162(1).webp',
      sha256: '7a2cf300bea1e41a32bbbb27827d0a036143fd39207265976c6cc08177b5a104',
    },
    {
      number: 42,
      name: 'Вейра',
      file: 'veyra.webp',
      source: '1000052164.webp',
      sha256: '79b147e3af314abd53b554b290d57036be1e4ea27931e330e1e2f829a11cacbc',
    },
    {
      number: 43,
      name: 'Элида',
      file: 'elida.webp',
      source: '1000052165(1).webp',
      sha256: '7829d26e9643703a50125303ebce58df250abffc6e640733486a1133e1916fc8',
    },
    {
      number: 44,
      name: 'Роксана',
      file: 'roksana.webp',
      source: '1000052166(1).webp',
      sha256: '4a8e472e82b62defcc24df192f5eaf843cce628724241824c90f0aafa90ebbdd',
    },
    {
      number: 45,
      name: 'Оникс',
      file: 'oniks.webp',
      source: '1000052170(1).webp',
      sha256: '77f7d4c2ff8ef63af0b827a5a59bb8d8663a8730c1e6b6d17a25222f8d4f79b4',
    },
    {
      number: 46,
      name: 'Иней',
      file: 'iney.webp',
      source: '1000052171.webp',
      sha256: 'fb20fb266f52aa0ede3813cd53349b2769c68a6e6912135b3f3cc66ffc299a16',
    },
    {
      number: 47,
      name: 'Кицуна',
      file: 'kitsuna.webp',
      source: '1000052177(1).webp',
      sha256: '167862adca857df86dd283e6ea037ab06c685131e3a463b07e8498be00ca4b44',
    },
    {
      number: 48,
      name: 'Тесса',
      file: 'tessa.webp',
      source: '1000052174(1).webp',
      sha256: '0220250da2e39560b3171818073594afaf58c86e830ebcd81942a910ab61ac7e',
    },
    {
      number: 49,
      name: 'Луми',
      file: 'lumi.webp',
      source: '1000052175(1).webp',
      sha256: '374eafa0b48389fbda5cbfe51db5b9e040e428317116a915044978d69f6abba8',
    },
    {
      number: 50,
      name: 'Хельга',
      file: 'helga.webp',
      source: '1000052176(1).webp',
      sha256: '08ee1047785354ba92a426db7d47f5aaaa88afbf975a427a40e059d75e60fc9c',
    },
  ],
  tc = { faction: _g, rarity: $g, width: Ac, height: ec, images: fc },
  rc = 'Целительницы',
  ic = 'SSR',
  nc = 1024,
  oc = 1536,
  sc = [
    {
      number: 21,
      name: 'Мэйлин',
      file: 'meilin.webp',
      source: '1000051959.webp',
      sha256: 'cb708881458862131a617fd6ef07855365bb492fe7c05319fcd339e9f1a64ae6',
    },
    {
      number: 22,
      name: 'Нерис',
      file: 'neris.webp',
      source: '1000051962.webp',
      sha256: '22c7cb4ccc09e49a3b818336455dc4d49937461a19b045d75e03f14761014be5',
    },
    {
      number: 23,
      name: 'Флора',
      file: 'flora.webp',
      source: '1000051963.webp',
      sha256: '3a7d8ee37e57f1d557e092a5a1d6827fbc260e3b68381f42db6c058f53178c41',
    },
    {
      number: 24,
      name: 'Сана',
      file: 'sana.webp',
      source: '1000051964.webp',
      sha256: 'cac406a6b0a413d2e3d066334e068c35f6f4fd856cc3a1bd4412469d1f21f0f4',
    },
    {
      number: 25,
      name: 'Беата',
      file: 'beata.webp',
      source: '1000051966.webp',
      sha256: '08e5a33333edddc11b3424a4cd34f4a79f1491e27e7941abe2c5dbeb9f59f591',
    },
    {
      number: 26,
      name: 'Тайра',
      file: 'taira.webp',
      source: '1000051967.webp',
      sha256: '0acf302ce79b8b2a71dd6b3829b66861bf677523afd09cf93e6652da97c2bb7a',
    },
    {
      number: 27,
      name: 'Ива',
      file: 'iva.webp',
      source: '1000051968.webp',
      sha256: '2fba1829529e93168d53c612e1ddf98fc20e1c2b71a863936ee651cc0122815b',
    },
    {
      number: 28,
      name: 'Кора',
      file: 'kora.webp',
      source: '1000051969.webp',
      sha256: '6eef6754e29adc5850077bab995109efc4466db19ac46d2b9c4412b45f7dc14f',
    },
    {
      number: 29,
      name: 'Люцетта',
      file: 'lucetta.webp',
      source: '1000051970.webp',
      sha256: '9f49a970f49a2b11b6bbf21e0380ab0b92e883bf53138a9478b21e037f01aea1',
    },
    {
      number: 30,
      name: 'Рената',
      file: 'renata.webp',
      source: '1000051972.webp',
      sha256: '70949afab6e9a147bdda7473f44ad8daf18114dc79317ccfb3e48c0baeacc802',
    },
  ],
  vc = { faction: rc, rarity: ic, width: nc, height: oc, images: sc },
  lc = 'Охотницы',
  gc = 'SSR',
  cc = 1024,
  Pc = 1536,
  Dc = [
    {
      number: 1,
      name: 'Веста',
      file: 'vesta.webp',
      source: '1000051934.webp',
      sha256: 'b09ca564c9193cd55f659d7aeb5f56a601c789d242c908a9e2356ad5ce678392',
    },
    {
      number: 2,
      name: 'Райна',
      file: 'raina.webp',
      source: '1000051935.webp',
      sha256: '7ec478b8fdeeaeb1f5378733300325e30c5706858f3e44345abc3fa139580b18',
      gameId: 'tiger',
    },
    {
      number: 3,
      name: 'Кайя',
      file: 'kaya.webp',
      source: '1000051937.webp',
      sha256: 'b1908091ca0b7d2911aa4efd9f774f6ce40cb91e8625caf301bdca7e1573a89e',
    },
    {
      number: 4,
      name: 'Рута',
      file: 'ruta.webp',
      source: '1000051940.webp',
      sha256: 'e3be4f79fd54a359411defff76aefbf69c941e4b85f4050c7f1e522e1926f7d9',
    },
    {
      number: 5,
      name: 'Никса',
      file: 'niksa.webp',
      source: '1000051939.webp',
      sha256: 'a2f6341fdd81bd811aa9deeda0c46dda8c8c2a021a707f8ca4c2023dd4179170',
    },
    {
      number: 6,
      name: 'Фрея',
      file: 'freya.webp',
      source: '1000051941.webp',
      sha256: '6e2a1a91772a590058f9386df16d3997f0daa042a5d64e2ece9a3e484110fc71',
    },
    {
      number: 7,
      name: 'Юна',
      file: 'yuna.webp',
      source: '1000051943.webp',
      sha256: '0f4fed5c6eaaacfb4c78a4f632308442c73d393e9893267490fdf85a59c14556',
    },
    {
      number: 8,
      name: 'Брида',
      file: 'brida.webp',
      source: '1000051944.webp',
      sha256: 'f03c9e3b340c0888c633131bff0b7c0fe9e0517497deef7d2649501a943180e9',
    },
    {
      number: 9,
      name: 'Эстель',
      file: 'estel.webp',
      source: '1000051945.webp',
      sha256: '7dca6fde2e455651bac99e94ba7a272cdc146535c027cf435240e0b6b19cd4d4',
    },
    {
      number: 10,
      name: 'Сафира',
      file: 'safira.webp',
      source: '1000051946.webp',
      sha256: 'f6941351cb61b023c0f045a07d595c1db5e2ff040c067e7a210f0b25a100dec7',
    },
  ],
  ac = { faction: lc, rarity: gc, width: cc, height: Pc, images: Dc },
  Bc = 'Ленивые',
  bc = 'SSR',
  Hc = 1365,
  uc = 2048,
  wc = [
    {
      number: 31,
      name: 'Дрёма',
      file: 'drema.webp',
      source: '1000052147(1).webp',
      sha256: '7d58fffaa0c2d9c29c9c404770cec7c0d427f52d65221b270b6dfb43aaf9ebd7',
    },
    {
      number: 32,
      name: 'Плюма',
      file: 'plyuma.webp',
      source: '1000052150(1).webp',
      sha256: '40f0588f5f1579ef01e9c46359996b60405026acc1512d6a961dc94c0242b44b',
    },
    {
      number: 33,
      name: 'Грета',
      file: 'greta.webp',
      source: '1000052154(1).webp',
      sha256: '1ec550433bba1b09f3723ba0a055c42ed0df4d17c382a3f8f46248f925e6223a',
    },
    {
      number: 34,
      name: 'Мокка',
      file: 'mokka.webp',
      source: '1000052155(1).webp',
      sha256: '6a5404bd108ef834a631219a3948b914ae40af3e199097f6474923e7c49e1267',
    },
    {
      number: 35,
      name: 'Соль',
      file: 'sol.webp',
      source: '1000052156(1).webp',
      sha256: '9dd22655db4d483068e4796300209a0b7991a2b7804b84e210b965e4da80cf84',
    },
    {
      number: 36,
      name: 'Джуна',
      file: 'dzhuna.webp',
      source: '1000052157(1).webp',
      sha256: '1beec028d3915a7040e888dd4f1df3800d4d8175ba02477725689159de284518',
    },
    {
      number: 37,
      name: 'Петра',
      file: 'petra.webp',
      source: '1000052158(1).webp',
      sha256: 'a26a06fb7b0ed01a117195e7dfcc0d5002043ad777c3372548a1d16282681fa9',
    },
    {
      number: 38,
      name: 'Фиби',
      file: 'fibi.webp',
      source: '1000052159(1).webp',
      sha256: '7faca87f564a22f251773f62ead2c75bcab940ebd3a8db9b56b9d6c4d18ff161',
    },
    {
      number: 39,
      name: 'Лота',
      file: 'lota.webp',
      source: '1000052160(1).webp',
      sha256: 'dcfe7433ae31839e509ee0cb08b606cff1e53bb7a639d3a64f21857f6400fb7d',
    },
    {
      number: 40,
      name: 'Нума',
      file: 'numa.webp',
      source: '1000052161(1).webp',
      sha256: 'f60b440a86908a5819116056160e62bc95cc33284a915b770fa27bc34bc586c8',
    },
  ],
  Qc = { faction: Bc, rarity: bc, width: Hc, height: uc, images: wc },
  dc = 'Исследовательницы',
  Xc = 'SSR',
  pc = 1024,
  Cc = 1536,
  yc = [
    {
      number: 11,
      name: 'Селестия',
      file: 'celestia.webp',
      source: '1000051947.webp',
      sha256: 'b545938b4cc73c9b59e917fa292bd24e4c20926c8bbf5e1a6da633e9e11fa854',
      gameId: 'cel',
    },
    {
      number: 12,
      name: 'Тильда',
      file: 'tilda.webp',
      source: '1000051948.webp',
      sha256: 'aabec7be47a108bcb771d1ba227fbd0e4a73ccb72325e640085ee73739acb30a',
    },
    {
      number: 13,
      name: 'Марен',
      file: 'maren.webp',
      source: '1000051949.webp',
      sha256: '19b2fb828e6db9bf53fe4d8e52f2a823e949c3e772817c92041fc5935acad8f6',
    },
    {
      number: 14,
      name: 'Одетта',
      file: 'odetta.webp',
      source: '1000051950.webp',
      sha256: '76cc5d2cbdd9b61f20fb7e4bf25f8fc95b9ed6d31088fdb1b48af5593eae6ee7',
    },
    {
      number: 15,
      name: 'Искра',
      file: 'iskra.webp',
      source: '1000051951.webp',
      sha256: 'fefa469419d37968eac466af0f6ca6d37aa7a5d2846069d9489ee4cbdd8b1f11',
    },
    {
      number: 16,
      name: 'Виола',
      file: 'viola.webp',
      source: '1000051953.webp',
      sha256: 'bf2886c4f429c373cbea8b50f11453fa5f749c70e0a179eb1bb1514281c8cf35',
    },
    {
      number: 17,
      name: 'Нелла',
      file: 'nella.webp',
      source: '1000051954.webp',
      sha256: '3368657d134599d2b8a4c6cb0e8decefc45db3881894aebd94bd7ec761114cb6',
    },
    {
      number: 18,
      name: 'Дара',
      file: 'dara.webp',
      source: '1000051955.webp',
      sha256: '13fa93c0b2d8ff675838908df957465066a8b70f65b7a3778ae3f5a6e0a3dc75',
    },
    {
      number: 19,
      name: 'Лиора',
      file: 'liora.webp',
      source: '1000051956.webp',
      sha256: 'b3fec2a4dc88f076ec4611f2c50fbff329a0272ea0e1e177bffd1f5774d625b5',
    },
    {
      number: 20,
      name: 'Зора',
      file: 'zora.webp',
      source: '1000051957.webp',
      sha256: 'b1300734fa727c84b80e414b345f9abc38019472b652e45696301416392cf445',
    },
  ],
  Lc = { faction: dc, rarity: Xc, width: pc, height: Cc, images: yc },
  mc = 'watch-art:7a2cf300bea1e41a32bb.webp',
  Uc = 'watch-art:7829d26e9643703a5012.webp',
  xc = 'watch-art:08ee1047785354ba92a4.webp',
  Rc = 'watch-art:fb20fb266f52aa0ede38.webp',
  hc = 'watch-art:167862adca857df86dd2.webp',
  Tc = 'watch-art:374eafa0b48389fbda5c.webp',
  qc = 'watch-art:77f7d4c2ff8ef63af0b8.webp',
  Sc = 'watch-art:4a8e472e82b62defcc24.webp',
  jc = 'watch-art:0220250da2e39560b317.webp',
  Wc = 'watch-art:79b147e3af314abd53b5.webp',
  Ec = 'watch-art:08e5a33333edddc11b34.webp',
  Nc = 'watch-art:3a7d8ee37e57f1d557e0.webp',
  Ic = 'watch-art:2fba1829529e93168d53.webp',
  Kc = 'watch-art:6eef6754e29adc585007.webp',
  kc = 'watch-art:9f49a970f49a2b11b6bb.webp',
  Vc = 'watch-art:cb708881458862131a61.webp',
  zc = 'watch-art:22c7cb4ccc09e49a3b81.webp',
  Jc = 'watch-art:70949afab6e9a147bdda.webp',
  Fc = 'watch-art:cac406a6b0a413d2e3d0.webp',
  Yc = 'watch-art:0acf302ce79b8b2a71dd.webp',
  Oc = 'watch-art:f03c9e3b340c0888c633.webp',
  Mc = 'watch-art:7dca6fde2e455651bac9.webp',
  Zc = 'watch-art:6e2a1a91772a590058f9.webp',
  Gc = 'watch-art:b1908091ca0b7d2911aa.webp',
  _c = 'watch-art:a2f6341fdd81bd811aa9.webp',
  $c = 'watch-art:7ec478b8fdeeaeb1f537.webp',
  AP = 'watch-art:e3be4f79fd54a359411d.webp',
  eP = 'watch-art:f6941351cb61b023c0f0.webp',
  fP = 'watch-art:b09ca564c9193cd55f65.webp',
  tP = 'watch-art:0f4fed5c6eaaacfb4c78.webp',
  rP = 'watch-art:7d58fffaa0c2d9c29c9c.webp',
  iP = 'watch-art:1beec028d3915a7040e8.webp',
  nP = 'watch-art:7faca87f564a22f25177.webp',
  oP = 'watch-art:1ec550433bba1b09f372.webp',
  sP = 'watch-art:dcfe7433ae31839e509e.webp',
  vP = 'watch-art:6a5404bd108ef834a631.webp',
  lP = 'watch-art:f60b440a86908a581911.webp',
  gP = 'watch-art:a26a06fb7b0ed01a1171.webp',
  cP = 'watch-art:40f0588f5f1579ef01e9.webp',
  PP = 'watch-art:9dd22655db4d483068e4.webp',
  DP = 'watch-art:b545938b4cc73c9b59e9.webp',
  aP = 'watch-art:13fa93c0b2d8ff675838.webp',
  BP = 'watch-art:fefa469419d37968eac4.webp',
  bP = 'watch-art:b3fec2a4dc88f076ec46.webp',
  HP = 'watch-art:19b2fb828e6db9bf53fe.webp',
  uP = 'watch-art:3368657d134599d2b8a4.webp',
  wP = 'watch-art:76cc5d2cbdd9b61f20fb.webp',
  QP = 'watch-art:aabec7be47a108bcb771.webp',
  dP = 'watch-art:bf2886c4f429c373cbea.webp',
  XP = 'watch-art:b1300734fa727c84b80e.webp',
  eA = ['Охотницы', 'Исследовательницы', 'Целительницы', 'Ленивые', 'Пробуждённые'],
  pP = Object.assign({
    '../../../art/ssr/awakened/manifest.json': tc,
    '../../../art/ssr/healers/manifest.json': vc,
    '../../../art/ssr/huntresses/manifest.json': ac,
    '../../../art/ssr/lazy/manifest.json': Qc,
    '../../../art/ssr/researchers/manifest.json': Lc,
  }),
  CP = Object.assign({
    '../../../art/ssr/awakened/astraya.webp': mc,
    '../../../art/ssr/awakened/elida.webp': Uc,
    '../../../art/ssr/awakened/helga.webp': xc,
    '../../../art/ssr/awakened/iney.webp': Rc,
    '../../../art/ssr/awakened/kitsuna.webp': hc,
    '../../../art/ssr/awakened/lumi.webp': Tc,
    '../../../art/ssr/awakened/oniks.webp': qc,
    '../../../art/ssr/awakened/roksana.webp': Sc,
    '../../../art/ssr/awakened/tessa.webp': jc,
    '../../../art/ssr/awakened/veyra.webp': Wc,
    '../../../art/ssr/healers/beata.webp': Ec,
    '../../../art/ssr/healers/flora.webp': Nc,
    '../../../art/ssr/healers/iva.webp': Ic,
    '../../../art/ssr/healers/kora.webp': Kc,
    '../../../art/ssr/healers/lucetta.webp': kc,
    '../../../art/ssr/healers/meilin.webp': Vc,
    '../../../art/ssr/healers/neris.webp': zc,
    '../../../art/ssr/healers/renata.webp': Jc,
    '../../../art/ssr/healers/sana.webp': Fc,
    '../../../art/ssr/healers/taira.webp': Yc,
    '../../../art/ssr/huntresses/brida.webp': Oc,
    '../../../art/ssr/huntresses/estel.webp': Mc,
    '../../../art/ssr/huntresses/freya.webp': Zc,
    '../../../art/ssr/huntresses/kaya.webp': Gc,
    '../../../art/ssr/huntresses/niksa.webp': _c,
    '../../../art/ssr/huntresses/raina.webp': $c,
    '../../../art/ssr/huntresses/ruta.webp': AP,
    '../../../art/ssr/huntresses/safira.webp': eP,
    '../../../art/ssr/huntresses/vesta.webp': fP,
    '../../../art/ssr/huntresses/yuna.webp': tP,
    '../../../art/ssr/lazy/drema.webp': rP,
    '../../../art/ssr/lazy/dzhuna.webp': iP,
    '../../../art/ssr/lazy/fibi.webp': nP,
    '../../../art/ssr/lazy/greta.webp': oP,
    '../../../art/ssr/lazy/lota.webp': sP,
    '../../../art/ssr/lazy/mokka.webp': vP,
    '../../../art/ssr/lazy/numa.webp': lP,
    '../../../art/ssr/lazy/petra.webp': gP,
    '../../../art/ssr/lazy/plyuma.webp': cP,
    '../../../art/ssr/lazy/sol.webp': PP,
    '../../../art/ssr/researchers/celestia.webp': DP,
    '../../../art/ssr/researchers/dara.webp': aP,
    '../../../art/ssr/researchers/iskra.webp': BP,
    '../../../art/ssr/researchers/liora.webp': bP,
    '../../../art/ssr/researchers/maren.webp': HP,
    '../../../art/ssr/researchers/nella.webp': uP,
    '../../../art/ssr/researchers/odetta.webp': wP,
    '../../../art/ssr/researchers/tilda.webp': QP,
    '../../../art/ssr/researchers/viola.webp': dP,
    '../../../art/ssr/researchers/zora.webp': XP,
  }),
  yP = [
    [1, 'Веста', 'нага', 'Снайпер', eA[0], 'SSR'],
    [2, 'Райна', 'тигрица', 'Воительница', eA[0], 'SSR'],
    [3, 'Кайя', 'фея', 'Перехватчица', eA[0], 'SSR'],
    [4, 'Рута', 'нага', 'Таран', eA[0], 'SSR'],
    [5, 'Никса', 'нага', 'Диверсантка', eA[0], 'SSR'],
    [6, 'Фрея', 'нага', 'Вожак', eA[0], 'SSR'],
    [7, 'Юна', 'нага', 'Истребительница яда', eA[0], 'SSR'],
    [8, 'Брида', 'нага', 'Ловчая', eA[0], 'SSR'],
    [9, 'Эстель', 'русалка', 'Дуэлянтка', eA[0], 'SSR'],
    [10, 'Сафира', 'нага', 'Добивание', eA[0], 'SSR'],
    [11, 'Селестия', 'нага', 'Маг', eA[1], 'SSR'],
    [12, 'Тильда', 'фея', 'Инженер', eA[1], 'SSR'],
    [13, 'Марен', 'русалка', 'Акустик', eA[1], 'SSR'],
    [14, 'Одетта', 'нага', 'Навигатор', eA[1], 'SSR'],
    [15, 'Искра', 'нага', 'Подрывница', eA[1], 'SSR'],
    [16, 'Виола', 'нага', 'Иллюзионистка', eA[1], 'SSR'],
    [17, 'Нелла', 'нага', 'Контролёр', eA[1], 'SSR'],
    [18, 'Дара', 'нага', 'Археолог', eA[1], 'SSR'],
    [19, 'Лиора', 'фея', 'Хронометрист', eA[1], 'SSR'],
    [20, 'Зора', 'нага', 'Аналитик', eA[1], 'SSR'],
    [21, 'Мэйлин', 'нага', 'Полевой врач', eA[2], 'SSR'],
    [22, 'Нерис', 'русалка', 'Спасательница', eA[2], 'SSR'],
    [23, 'Флора', 'фея', 'Садовница', eA[2], 'SSR'],
    [24, 'Сана', 'нага', 'Регенератор', eA[2], 'SSR'],
    [25, 'Беата', 'нага', 'Алхимик', eA[2], 'SSR'],
    [26, 'Тайра', 'нага', 'Хранительница', eA[2], 'SSR'],
    [27, 'Ива', 'нага', 'Оберег', eA[2], 'SSR'],
    [28, 'Кора', 'русалка', 'Парамедик', eA[2], 'SSR'],
    [29, 'Люцетта', 'нага', 'Донор энергии', eA[2], 'SSR'],
    [30, 'Рената', 'нага', 'Хирург', eA[2], 'SSR'],
    [31, 'Дрёма', 'нага', 'Контрудар', eA[3], 'SSR'],
    [32, 'Плюма', 'фея', 'Уклонение', eA[3], 'SSR'],
    [33, 'Грета', 'нага', 'Крепость', eA[3], 'SSR'],
    [34, 'Мокка', 'нага', 'Засада', eA[3], 'SSR'],
    [35, 'Соль', 'русалка', 'Замедление', eA[3], 'SSR'],
    [36, 'Джуна', 'нага', 'Отложенный урон', eA[3], 'SSR'],
    [37, 'Петра', 'нага', 'Отражение', eA[3], 'SSR'],
    [38, 'Фиби', 'фея', 'Воровка', eA[3], 'SSR'],
    [39, 'Лота', 'нага', 'Связывание', eA[3], 'SSR'],
    [40, 'Нума', 'нага', 'Пассивная поддержка', eA[3], 'SSR'],
    [41, 'Астрая', 'фея', 'Гравитация', eA[4], 'SSR'],
    [42, 'Вейра', 'нага', 'Эхо', eA[4], 'SSR'],
    [43, 'Элида', 'русалка', 'Управление приливом', eA[4], 'SSR'],
    [44, 'Роксана', 'драконица', 'Смена стойки', eA[4], 'SSR'],
    [45, 'Оникс', 'ворона', 'Возвращение', eA[4], 'SSR'],
    [46, 'Иней', 'снежная лисица', 'Заморозка', eA[4], 'SSR'],
    [47, 'Кицуна', 'рыжая лисица', 'Перенос эффектов', eA[4], 'SSR'],
    [48, 'Тесса', 'саламандра', 'Разлом брони', eA[4], 'SSR'],
    [49, 'Луми', 'медуза', 'Проводник молний', eA[4], 'SSR'],
    [50, 'Хельга', 'манул', 'Страж времени', eA[4], 'SSR'],
  ]
function LP(A) {
  const e = A.map(([f, r, t, i, o, n]) => ({
    key: n + ':' + f,
    number: f,
    name: r,
    kind: t,
    role: i,
    faction: o,
    rank: n,
  }))
  if (new Set(e.map((f) => f.key)).size !== e.length) throw Error('Повтор номера в альбоме')
  return e
}
const ho = LP(yP),
  zr = new Map()
for (const [A, e] of Object.entries(pP)) {
  const f = A.split('/').at(-3)?.toUpperCase()
  for (const r of e.images) {
    const t = f + ':' + r.number,
      i = ho.find((n) => n.key === t),
      o = CP[A.replace('manifest.json', r.file)]
    if (!o || zr.has(t) || !i || e.faction !== i.faction || i.name !== r.name)
      throw Error('Некорректная иллюстрация ' + t)
    zr.set(t, { src: o, id: r.gameId })
  }
}
const mP = ho.map((A) => ({ ...A, ...zr.get(A.key) })),
  UP = Object.assign({
    './portraits/R-01.webp': hg,
    './portraits/R-02.webp': Tg,
    './portraits/R-03.webp': qg,
    './portraits/R-04.webp': Sg,
    './portraits/R-05.webp': jg,
    './portraits/R-06.webp': Wg,
    './portraits/R-07.webp': Eg,
    './portraits/R-08.webp': Ng,
    './portraits/SR-01.webp': Ig,
    './portraits/SR-02.webp': Kg,
    './portraits/SR-03.webp': kg,
    './portraits/SR-04.webp': Vg,
    './portraits/SR-05.webp': zg,
    './portraits/SR-06.webp': Jg,
    './portraits/SR-07.webp': Fg,
    './portraits/SR-08.webp': Yg,
    './portraits/SR-09.webp': Og,
    './portraits/SR-10.webp': Mg,
    './portraits/SR-11.webp': Zg,
    './portraits/SR-12.webp': Gg,
  }),
  xP = { Мира: 0, Кайя: 1, Эйра: 2, Искра: 3, Веста: 4, Селестия: 5 }
function RP(A, e = !1) {
  return gA.flatMap((f) => {
    const r = mP.find((i) => i.key.replace(':', '-') === f.key.replace(/-0/, '-')),
      t = A.find((i) => (r?.id ? i.id === r.id : i.name === f.n))
    return !e && !t
      ? []
      : [
          {
            i: f.i,
            id: t?.id ?? f.key,
            name: f.n,
            stars: t?.stars ?? 1,
            copies: t?.copies ?? 2,
            skill: xP[f.n] ?? -1,
            image: t?.image ?? r?.src ?? UP['./portraits/' + f.key + '.webp'],
          },
        ]
  })
}
const hP = 'watch-art:0649b0b17808cd288d9c.webp',
  TP = 'watch-art:bbeb3581d1afb4e8bf4f.webp',
  qP = 'watch-art:c7d4b985d0825a64593f.webp',
  SP = 'watch-art:1db115555b0f4e7bdfaa.webp',
  jP = 'watch-art:f8ca66615981097e8933.webp',
  WP = 'watch-art:ad762a42b6cfba3e25d9.webp',
  EP = 'watch-art:83fcda939638ede7463d.webp',
  NP = 'watch-art:2153615e96d3f5d5ccd7.webp',
  IP = 'watch-art:d9d9f4fdb01853a2d5eb.webp',
  KP = 'watch-art:c06f342a4ac7cf9e2e4c.webp',
  kP = 'watch-art:7dc5bc3a83fb147d3a3f.webp',
  VP = 'watch-art:d83baff1ca33edd8ccb8.webp',
  zP = 'watch-art:6f34610468f0b6cc2427.webp',
  JP = 'watch-art:a0a3c3ad43f14f8ed878.webp',
  FP = 'watch-art:e2698da7104e8f48ab97.webp',
  YP = 'watch-art:9f2ee3d594440062538f.webp',
  OP = 'watch-art:7086450df6deb888eac3.webp',
  MP = 'watch-art:618cdaa972522af6740b.webp',
  ZP = 'watch-art:c0bd8695ddbf0078e440.webp',
  GP = 'watch-art:ae31149ca97e2a1d13c4.webp',
  _P = 'watch-art:519526b6ae6f2d916fd2.webp',
  $P = 'watch-art:a439d84a760a8ea001c5.webp',
  AD = 'watch-art:a6d9b8b09ab39781aa91.webp',
  eD = 'watch-art:d7cabb337d2f6f09fac1.webp',
  fD = 'watch-art:412a6463ecdec2ce3b1a.webp',
  tD = 'watch-art:650ac51af4d091c65d17.webp',
  rD = 'watch-art:4b73eb6c62994d9b615f.webp',
  iD = 'watch-art:f4c92549c25e4494e1f6.webp',
  nD = 'watch-art:13641443afd6f7744e54.webp',
  oD = 'watch-art:44d518eef17f083965c4.webp',
  sD = 'watch-art:d2eca5c578ed6edf109c.webp',
  vD = 'watch-art:c2ab13a68b988346ce97.webp',
  lD = 'watch-art:bef339003a5652da0201.webp',
  gD = 'watch-art:d95074984a19589e2e8c.webp',
  cD = 'watch-art:cd57a09af59f26a7948b.webp',
  PD = 'watch-art:c0c02a0ed4fdbedf27f4.webp',
  DD = 'watch-art:4e418aa62f27bf33cc7c.webp',
  aD = 'watch-art:93fa15cfaf80ae0211a2.webp',
  BD = 'watch-art:ae41530896b3100d4be7.webp',
  bD = 'watch-art:eaf48aaad6cbb63750a0.webp',
  HD = 'watch-art:cb648718fd566f8d6f17.webp',
  uD = 'watch-art:b1a7c6d9b2618f980116.webp',
  wD = 'watch-art:dc8edf408d2352cd1282.webp',
  QD = 'watch-art:467f0c5379d3564422ac.webp',
  dD = 'watch-art:238b940d3484b18f1f2e.webp',
  XD = 'watch-art:0fec0427cd14facf698c.webp',
  pD = 'watch-art:fbe1509aad247ed014d1.webp',
  CD = 'watch-art:2f8d503875e2c334a0b3.webp',
  yD = 'watch-art:747da4a9694cfa832505.webp',
  LD = 'watch-art:fc0f07ddaf4842685d44.webp',
  mD = 'watch-art:9ad5e3d2fafc77ad7150.webp',
  UD = 'watch-art:dc381621870659539b4a.webp',
  xD = 'watch-art:e3181caeb8013524a085.webp',
  RD = 'watch-art:400af2156fae9ead140f.webp',
  hD = 'watch-art:53b60edb760ea36405ee.webp',
  TD = 'watch-art:5e830794607f0ae971bf.webp',
  qD = 'watch-art:6369ed557cb5f43663a5.webp',
  SD = 'watch-art:777566caa83c5f73e48b.webp',
  jD = 'watch-art:09ce5506f6580948c939.webp',
  WD = 'watch-art:7a12f7bf9cfa611632db.webp',
  ED = 'watch-art:dbcd90e3cd5fa0de31a4.webp',
  ND = 'watch-art:d6cbbb0d7f1f997568d3.webp',
  ID = 'watch-art:0ff98e13b6274d8d1f9b.webp',
  KD = 'watch-art:ed7c76925e1cb05d0d73.webp',
  kD = Object.assign({
    './hero-sprites/R-02.webp': hP,
    './hero-sprites/R-03.webp': TP,
    './hero-sprites/R-04.webp': qP,
    './hero-sprites/R-05.webp': SP,
    './hero-sprites/R-06.webp': jP,
    './hero-sprites/R-07.webp': WP,
    './hero-sprites/R-08.webp': EP,
    './hero-sprites/SR-02.webp': NP,
    './hero-sprites/SR-03.webp': IP,
    './hero-sprites/SR-04.webp': KP,
    './hero-sprites/SR-05.webp': kP,
    './hero-sprites/SR-06.webp': VP,
    './hero-sprites/SR-07.webp': zP,
    './hero-sprites/SR-08.webp': JP,
    './hero-sprites/SR-09.webp': FP,
    './hero-sprites/SR-10.webp': YP,
    './hero-sprites/SR-11.webp': OP,
    './hero-sprites/SR-12.webp': MP,
    './hero-sprites/SSR-02.webp': 'watch-art:b06c16a1007ba745fe25.webp',
    './hero-sprites/SSR-04.webp': ZP,
    './hero-sprites/SSR-05.webp': GP,
    './hero-sprites/SSR-06.webp': _P,
    './hero-sprites/SSR-07.webp': $P,
    './hero-sprites/SSR-08.webp': AD,
    './hero-sprites/SSR-09.webp': eD,
    './hero-sprites/SSR-10.webp': fD,
    './hero-sprites/SSR-12.webp': tD,
    './hero-sprites/SSR-13.webp': rD,
    './hero-sprites/SSR-14.webp': iD,
    './hero-sprites/SSR-15.webp': nD,
    './hero-sprites/SSR-16.webp': oD,
    './hero-sprites/SSR-17.webp': sD,
    './hero-sprites/SSR-18.webp': vD,
    './hero-sprites/SSR-19.webp': lD,
    './hero-sprites/SSR-20.webp': gD,
    './hero-sprites/SSR-21.webp': cD,
    './hero-sprites/SSR-22.webp': PD,
    './hero-sprites/SSR-23.webp': DD,
    './hero-sprites/SSR-24.webp': aD,
    './hero-sprites/SSR-25.webp': BD,
    './hero-sprites/SSR-26.webp': bD,
    './hero-sprites/SSR-27.webp': HD,
    './hero-sprites/SSR-28.webp': uD,
    './hero-sprites/SSR-29.webp': wD,
    './hero-sprites/SSR-30.webp': QD,
    './hero-sprites/SSR-31.webp': dD,
    './hero-sprites/SSR-32.webp': XD,
    './hero-sprites/SSR-33.webp': pD,
    './hero-sprites/SSR-34.webp': CD,
    './hero-sprites/SSR-35.webp': yD,
    './hero-sprites/SSR-36.webp': LD,
    './hero-sprites/SSR-37.webp': mD,
    './hero-sprites/SSR-38.webp': UD,
    './hero-sprites/SSR-39.webp': xD,
    './hero-sprites/SSR-40.webp': RD,
    './hero-sprites/SSR-41.webp': hD,
    './hero-sprites/SSR-42.webp': TD,
    './hero-sprites/SSR-43.webp': qD,
    './hero-sprites/SSR-44.webp': SD,
    './hero-sprites/SSR-45.webp': jD,
    './hero-sprites/SSR-46.webp': WD,
    './hero-sprites/SSR-47.webp': ED,
    './hero-sprites/SSR-48.webp': ND,
    './hero-sprites/SSR-49.webp': ID,
    './hero-sprites/SSR-50.webp': KD,
  })
function VD(A) {
  const e = gA[A]?.key
  return e ? kD['./hero-sprites/' + e + '.webp'] : void 0
}
let zD = LA(ee).x
const terrainNames = ['Лесная тропа', 'Янтарный сад', 'Лунный грот']
const geometry = [
  { points: Cf, lawn: lawns, segments: Sr, length: ee, line: Oi },
  ...[
    {
      r: [
        [944, 203],
        [934, 272],
        [883, 341],
        [790, 390],
        [689, 412],
        [596, 411],
        [383, 386],
        [281, 402],
        [187, 442],
        [123, 501],
        [97, 575],
        [107, 646],
        [156, 716],
        [248, 766],
        [385, 807],
        [508, 820],
        [745, 814],
        [863, 835],
        [967, 882],
        [1031, 948],
        [1052, 1017],
        [1034, 1079],
        [980, 1142],
        [894, 1185],
        [748, 1220],
        [426, 1263],
        [305, 1303],
        [220, 1355],
        [178, 1417],
        [180, 1483],
        [225, 1542],
        [326, 1598],
        [449, 1643],
        [525, 1689],
        [561, 1743],
        [568, 1845],
      ],
      m: [
        [245, 192, 198],
        [246, 185, 206],
        [247, 179, 215],
        [248, 172, 224],
        [249, 166, 232],
        [250, 163, 241],
        [251, 161, 250],
        [252, 159, 258],
        [253, 156, 267],
        [254, 154, 276],
        [255, 151, 288],
        [256, 149, 309],
        [257, 147, 350],
        [258, 144, 352],
        [259, 142, 353],
        [260, 140, 355],
        [261, 139, 356],
        [262, 138, 358],
        [263, 136, 360],
        [264, 135, 361],
        [265, 134, 363],
        [266, 133, 364],
        [267, 132, 366],
        [268, 131, 367],
        [269, 130, 369],
        [270, 129, 370],
        [271, 128, 372],
        [272, 127, 373],
        [273, 126, 375],
        [274, 125, 376],
        [275, 124, 378],
        [276, 123, 380],
        [277, 123, 382],
        [278, 123, 384],
        [279, 122, 387],
        [280, 122, 390],
        [281, 122, 394],
        [282, 121, 399],
        [283, 121, 411],
        [284, 121, 425],
        [285, 120, 439],
        [286, 120, 454],
        [287, 120, 468],
        [288, 119, 467],
        [289, 119, 467],
        [290, 119, 467],
        [291, 118, 467],
        [292, 118, 466],
        [293, 118, 466],
        [294, 118, 466],
        [295, 118, 466],
        [296, 119, 466],
        [297, 119, 465],
        [298, 119, 465],
        [299, 119, 465],
        [300, 119, 465],
        [301, 119, 465],
        [302, 120, 464],
        [303, 120, 464],
        [304, 120, 464],
        [305, 120, 464],
        [306, 120, 464],
        [307, 120, 463],
        [308, 121, 463],
        [309, 122, 463],
        [310, 123, 463],
        [311, 123, 462],
        [312, 124, 462],
        [313, 125, 462],
        [314, 125, 462],
        [315, 126, 462],
        [316, 127, 461],
        [317, 127, 461],
        [318, 128, 461],
        [319, 129, 461],
        [320, 130, 461],
        [321, 130, 460],
        [322, 131, 459],
        [323, 132, 459],
        [324, 134, 458],
        [325, 136, 457],
        [326, 137, 457],
        [327, 139, 456],
        [328, 141, 455],
        [329, 143, 455],
        [330, 145, 454],
        [331, 147, 453],
        [332, 148, 453],
        [333, 150, 452],
        [334, 152, 451],
        [335, 154, 451],
        [336, 156, 450],
        [337, 158, 449],
        [338, 160, 449],
        [339, 163, 448],
        [340, 166, 447],
        [341, 170, 447],
        [342, 173, 446],
        [343, 176, 445],
        [344, 180, 445],
        [345, 183, 444],
        [346, 186, 443],
        [347, 190, 443],
        [348, 193, 442],
        [349, 196, 441],
        [350, 199, 441],
        [351, 203, 440],
        [352, 206, 439],
        [353, 209, 438],
        [354, 215, 438],
        [355, 225, 437],
        [356, 236, 360, 378, 436],
        [357, 246, 312, 390, 436],
        [358, 256, 265, 396, 435],
        [359, 401, 434],
        [360, 407, 434],
        [361, 412, 433],
        [362, 418, 432],
        [363, 424, 432],
        [364, 429, 431],
        [439, 126, 128],
        [440, 127, 131],
        [441, 128, 134],
        [442, 128, 138],
        [443, 129, 141],
        [444, 130, 144],
        [445, 131, 147],
        [446, 132, 151],
        [447, 133, 154],
        [448, 133, 157],
        [449, 134, 160],
        [450, 135, 164],
        [451, 135, 167],
        [452, 136, 171],
        [453, 136, 177],
        [454, 136, 187],
        [455, 136, 197],
        [456, 136, 207],
        [457, 136, 216],
        [458, 136, 226],
        [459, 136, 236, 314, 370],
        [460, 136, 248, 267, 376],
        [461, 136, 381],
        [462, 136, 387],
        [463, 135, 393],
        [464, 135, 398],
        [465, 135, 404],
        [466, 135, 407],
        [467, 134, 409],
        [468, 134, 411],
        [469, 134, 413],
        [470, 134, 416],
        [471, 133, 418],
        [472, 133, 420],
        [473, 133, 422],
        [474, 133, 424],
        [475, 132, 427],
        [476, 132, 429],
        [477, 132, 431],
        [478, 132, 433],
        [479, 131, 435],
        [480, 131, 436],
        [481, 131, 437],
        [482, 130, 438],
        [483, 130, 439],
        [484, 130, 440],
        [485, 130, 441],
        [486, 129, 442],
        [487, 129, 443],
        [488, 129, 444],
        [489, 129, 445],
        [490, 128, 446],
        [491, 128, 447],
        [492, 128, 448],
        [493, 128, 449],
        [494, 127, 450],
        [495, 127, 451],
        [496, 127, 452],
        [497, 127, 452],
        [498, 126, 452],
        [499, 126, 453],
        [500, 126, 453],
        [501, 125, 453],
        [502, 125, 454],
        [503, 125, 454],
        [504, 125, 454],
        [505, 124, 454],
        [506, 124, 455],
        [507, 124, 455],
        [508, 124, 455],
        [509, 123, 455],
        [510, 123, 455],
        [511, 123, 455],
        [512, 123, 455],
        [513, 122, 454],
        [514, 122, 454],
        [515, 122, 454],
        [516, 122, 453],
        [517, 121, 453],
        [518, 121, 453],
        [519, 121, 452],
        [520, 121, 451],
        [521, 120, 451],
        [522, 120, 450],
        [523, 120, 449],
        [524, 119, 448],
        [525, 119, 447],
        [526, 119, 446],
        [527, 119, 445],
        [528, 118, 445],
        [529, 118, 444],
        [530, 118, 443],
        [531, 118, 442],
        [532, 117, 441],
        [533, 117, 440],
        [534, 117, 439],
        [535, 117, 437],
        [536, 116, 435],
        [537, 116, 433],
        [538, 116, 431],
        [539, 116, 429],
        [540, 115, 427],
        [541, 115, 426],
        [542, 115, 424],
        [543, 115, 422],
        [544, 114, 420],
        [545, 114, 418],
        [546, 114, 415],
        [547, 113, 411],
        [548, 114, 406],
        [549, 115, 402],
        [550, 115, 398],
        [551, 116, 394],
        [552, 117, 390],
        [553, 117, 385],
        [554, 118, 381],
        [555, 118, 377],
        [556, 119, 373],
        [557, 120, 368],
        [558, 120, 364],
        [559, 121, 360],
        [560, 122, 356],
        [561, 122, 349],
        [562, 123, 341],
        [563, 124, 334],
        [564, 124, 326],
        [565, 125, 319],
        [566, 126, 311],
        [567, 126, 304],
        [568, 127, 296],
        [569, 127, 289],
        [570, 128, 281],
        [571, 129, 274],
        [572, 129, 266],
        [573, 130, 259],
        [574, 131, 251],
        [575, 131, 244],
        [576, 132, 236],
        [577, 133, 229],
        [578, 133, 221],
        [579, 134, 214],
        [580, 134, 206],
        [581, 135, 199],
        [582, 136, 193],
        [583, 136, 189],
        [584, 137, 186],
        [585, 138, 183],
        [586, 138, 179],
        [587, 139, 176],
        [588, 140, 173],
        [589, 140, 170],
        [590, 141, 167],
        [591, 142, 164],
        [592, 142, 161],
        [593, 143, 158],
        [594, 143, 155],
        [595, 144, 152],
        [596, 145, 149],
        [597, 145, 146],
        [643, 459, 462],
        [644, 455, 463],
        [645, 451, 464],
        [646, 446, 464],
        [647, 442, 465],
        [648, 438, 465],
        [649, 434, 466],
        [650, 429, 467],
        [651, 425, 467],
        [652, 421, 468],
        [653, 417, 468],
        [654, 413, 469],
        [655, 408, 470],
        [656, 404, 470],
        [657, 400, 471],
        [658, 396, 471],
        [659, 391, 472],
        [660, 385, 473],
        [661, 377, 473],
        [662, 370, 474],
        [663, 362, 474],
        [664, 355, 475],
        [665, 347, 476],
        [666, 340, 476],
        [667, 332, 477],
        [668, 325, 477],
        [669, 317, 478],
        [670, 310, 478],
        [671, 302, 479],
        [672, 295, 480],
        [673, 287, 480],
        [674, 280, 480],
        [675, 272, 480],
        [676, 265, 479],
        [677, 257, 479],
        [678, 250, 479],
        [679, 242, 479],
        [680, 235, 478],
        [681, 232, 478],
        [682, 228, 478],
        [683, 225, 478],
        [684, 222, 478],
        [685, 219, 477],
        [686, 216, 477],
        [687, 213, 477],
        [688, 210, 477],
        [689, 207, 476],
        [690, 204, 476],
        [691, 201, 476],
        [692, 198, 476],
        [693, 195, 476],
        [694, 192, 475],
        [695, 189, 475],
        [696, 188, 475],
        [697, 186, 475],
        [698, 185, 474],
        [699, 183, 474],
        [700, 181, 474],
        [701, 180, 474],
        [702, 178, 474],
        [703, 176, 473],
        [704, 175, 473],
        [705, 173, 473],
        [706, 171, 473],
        [707, 170, 472],
        [708, 168, 472],
        [709, 167, 472],
        [710, 165, 472],
        [711, 164, 471],
        [712, 164, 471],
        [713, 163, 471],
        [714, 162, 471],
        [715, 162, 471],
        [716, 161, 470],
        [717, 160, 470],
        [718, 160, 470],
        [719, 159, 470],
        [720, 158, 469],
        [721, 158, 469],
        [722, 158, 469],
        [723, 158, 469],
        [724, 158, 469],
        [725, 158, 468],
        [726, 158, 468],
        [727, 159, 468],
        [728, 160, 468],
        [729, 160, 467],
        [730, 161, 467],
        [731, 162, 467],
        [732, 163, 467],
        [733, 163, 467],
        [734, 164, 466],
        [735, 165, 466],
        [736, 166, 466],
        [737, 168, 466],
        [738, 170, 465],
        [739, 171, 465],
        [740, 173, 465],
        [741, 175, 465],
        [742, 177, 465],
        [743, 179, 464],
        [744, 181, 464],
        [745, 182, 464],
        [746, 184, 464],
        [747, 186, 463],
        [748, 188, 463],
        [749, 190, 463],
        [750, 191, 463],
        [751, 193, 463],
        [752, 195, 462],
        [753, 197, 462],
        [754, 199, 462],
        [755, 201, 462],
        [756, 203, 461],
        [757, 206, 461],
        [758, 209, 461],
        [759, 212, 461],
        [760, 214, 461],
        [761, 217, 460],
        [762, 220, 459],
        [763, 223, 458],
        [764, 225, 456],
        [765, 228, 455],
        [766, 231, 453],
        [767, 233, 452],
        [768, 236, 451],
        [769, 239, 449],
        [770, 242, 448],
        [771, 244, 447],
        [772, 247, 445],
        [773, 250, 444],
        [774, 253, 442],
        [775, 255, 441],
        [776, 258, 440],
        [777, 260, 438],
        [778, 262, 437],
        [779, 264, 436],
        [780, 266, 434],
        [781, 268, 433],
        [782, 270, 432],
        [783, 272, 430],
        [784, 273, 429],
        [785, 275, 427],
        [786, 276, 426],
        [787, 278, 425],
        [788, 280, 423],
        [789, 281, 422],
        [790, 283, 421],
        [791, 285, 419],
        [792, 286, 418],
        [793, 288, 416],
        [794, 290, 415],
        [795, 291, 414],
        [796, 293, 412],
        [797, 295, 411],
        [798, 296, 410],
        [799, 298, 408],
        [800, 299, 407],
        [801, 301, 405],
        [802, 303, 404],
        [803, 304, 403],
        [804, 306, 401],
        [805, 308, 400],
        [806, 309, 399],
        [807, 311, 397],
        [808, 312, 396],
        [809, 313, 394],
        [810, 314, 393],
        [811, 316, 392],
        [812, 317, 390],
        [813, 318, 389],
        [814, 318, 388],
        [815, 319, 386],
        [816, 320, 385],
        [817, 321, 384],
        [818, 322, 382],
        [819, 322, 381],
        [820, 323, 379],
        [821, 324, 378],
        [822, 325, 377],
        [823, 325, 375],
        [824, 326, 374],
        [825, 327, 373],
        [826, 327, 371],
        [827, 328, 370],
        [828, 329, 368],
        [829, 329, 367],
        [830, 330, 366],
        [831, 331, 364],
        [832, 348, 363],
      ],
    },
    {
      r: [
        [246, 198],
        [246, 262],
        [284, 326],
        [366, 374],
        [461, 405],
        [573, 409],
        [760, 395],
        [849, 400],
        [929, 430],
        [987, 473],
        [1024, 530],
        [1029, 605],
        [994, 683],
        [925, 742],
        [806, 792],
        [674, 818],
        [527, 818],
        [374, 816],
        [258, 847],
        [170, 896],
        [107, 956],
        [81, 1022],
        [99, 1086],
        [149, 1144],
        [236, 1189],
        [346, 1216],
        [644, 1246],
        [785, 1272],
        [882, 1303],
        [953, 1353],
        [982, 1416],
        [979, 1473],
        [937, 1526],
        [871, 1561],
        [705, 1618],
        [629, 1655],
        [594, 1691],
        [573, 1753],
        [572, 1845],
      ],
      m: [
        [147, 313, 339],
        [148, 310, 351],
        [149, 307, 338],
        [150, 304, 324],
        [151, 301, 311],
        [249, 369, 396],
        [250, 356, 405],
        [251, 343, 408],
        [252, 329, 411],
        [253, 223, 227, 316, 414],
        [254, 223, 253, 302, 416],
        [255, 223, 286, 289, 419],
        [256, 223, 422],
        [257, 223, 424],
        [258, 223, 425],
        [259, 223, 426],
        [260, 223, 428],
        [261, 223, 429],
        [262, 223, 430],
        [263, 223, 432],
        [264, 222, 433],
        [265, 222, 434],
        [266, 222, 436],
        [267, 222, 437],
        [268, 222, 438],
        [269, 221, 439],
        [270, 221, 439],
        [271, 220, 440],
        [272, 219, 440],
        [273, 219, 441],
        [274, 218, 442],
        [275, 217, 442],
        [276, 215, 443],
        [277, 214, 444],
        [278, 212, 444],
        [279, 210, 445],
        [280, 208, 445],
        [281, 206, 445],
        [282, 203, 445],
        [283, 200, 445],
        [284, 197, 445],
        [285, 193, 445],
        [286, 189, 445],
        [287, 185, 445],
        [288, 181, 445],
        [289, 178, 445],
        [290, 174, 445],
        [291, 170, 445],
        [292, 166, 445],
        [293, 162, 446],
        [294, 159, 446],
        [295, 155, 445],
        [296, 151, 445],
        [297, 147, 444],
        [298, 143, 444],
        [299, 140, 443],
        [300, 136, 443],
        [301, 132, 442],
        [302, 128, 442],
        [303, 126, 442],
        [304, 126, 441],
        [305, 125, 441],
        [306, 124, 440],
        [307, 123, 440],
        [308, 123, 439],
        [309, 122, 439],
        [310, 121, 438],
        [311, 120, 438],
        [312, 120, 438],
        [313, 119, 437],
        [314, 118, 437],
        [315, 117, 435],
        [316, 117, 434],
        [317, 116, 433],
        [318, 115, 432],
        [319, 115, 431],
        [320, 114, 429],
        [321, 113, 428],
        [322, 112, 427],
        [323, 113, 426],
        [324, 113, 425],
        [325, 114, 423],
        [326, 115, 422],
        [327, 115, 421],
        [328, 116, 420],
        [329, 117, 419],
        [330, 117, 418],
        [331, 118, 416],
        [332, 119, 413],
        [333, 119, 411],
        [334, 120, 408],
        [335, 121, 406],
        [336, 121, 404],
        [337, 122, 401],
        [338, 123, 399],
        [339, 123, 396],
        [340, 124, 394],
        [341, 125, 392],
        [342, 125, 389],
        [343, 126, 387],
        [344, 127, 384],
        [345, 127, 382],
        [346, 128, 380],
        [347, 129, 377],
        [348, 129, 374],
        [349, 130, 369],
        [350, 131, 364],
        [351, 131, 359],
        [352, 132, 354],
        [353, 133, 349],
        [354, 133, 344],
        [355, 134, 339],
        [356, 135, 334],
        [357, 135, 181, 239, 329],
        [358, 136, 169],
        [359, 137, 165],
        [360, 137, 161],
        [361, 138, 157],
        [362, 139, 154],
        [363, 139, 150],
        [364, 140, 146],
        [365, 140, 142],
        [445, 420, 424],
        [446, 415, 425],
        [447, 410, 425],
        [448, 405, 426],
        [449, 399, 426],
        [450, 394, 427],
        [451, 389, 427],
        [452, 384, 427],
        [453, 379, 428],
        [454, 374, 428],
        [455, 369, 429],
        [456, 364, 429],
        [457, 359, 430],
        [458, 354, 430],
        [459, 198, 224, 342, 430],
        [460, 195, 431],
        [461, 191, 431],
        [462, 187, 432],
        [463, 183, 432],
        [464, 180, 433],
        [465, 176, 433],
        [466, 172, 433],
        [467, 168, 434],
        [468, 165, 434],
        [469, 162, 435],
        [470, 160, 435],
        [471, 158, 436],
        [472, 157, 436],
        [473, 155, 436],
        [474, 153, 437],
        [475, 151, 437],
        [476, 149, 438],
        [477, 147, 438],
        [478, 146, 439],
        [479, 144, 439],
        [480, 142, 440],
        [481, 140, 440],
        [482, 138, 440],
        [483, 136, 441],
        [484, 135, 441],
        [485, 133, 442],
        [486, 132, 442],
        [487, 131, 443],
        [488, 130, 443],
        [489, 129, 443],
        [490, 128, 444],
        [491, 127, 444],
        [492, 126, 445],
        [493, 125, 445],
        [494, 124, 446],
        [495, 123, 446],
        [496, 122, 446],
        [497, 121, 447],
        [498, 120, 447],
        [499, 119, 448],
        [500, 118, 449],
        [501, 117, 449],
        [502, 116, 450],
        [503, 115, 451],
        [504, 115, 452],
        [505, 115, 453],
        [506, 114, 455],
        [507, 114, 456],
        [508, 113, 458],
        [509, 113, 460],
        [510, 113, 462],
        [511, 112, 464],
        [512, 112, 466],
        [513, 111, 468],
        [514, 112, 470],
        [515, 112, 472],
        [516, 112, 475],
        [517, 112, 477],
        [518, 113, 479],
        [519, 113, 481],
        [520, 113, 483],
        [521, 114, 486],
        [522, 114, 488],
        [523, 115, 490],
        [524, 116, 492],
        [525, 117, 494],
        [526, 117, 494],
        [527, 118, 493],
        [528, 119, 492],
        [529, 120, 492],
        [530, 121, 491],
        [531, 122, 491],
        [532, 123, 490],
        [533, 124, 490],
        [534, 125, 489],
        [535, 125, 489],
        [536, 127, 488],
        [537, 129, 488],
        [538, 131, 487],
        [539, 133, 487],
        [540, 135, 486],
        [541, 137, 485],
        [542, 139, 485],
        [543, 141, 484],
        [544, 143, 484],
        [545, 145, 483],
        [546, 147, 483],
        [547, 149, 482],
        [548, 151, 482],
        [549, 155, 481],
        [550, 159, 481],
        [551, 163, 480],
        [552, 167, 480],
        [553, 171, 479],
        [554, 175, 479],
        [555, 179, 478],
        [556, 183, 477],
        [557, 187, 477],
        [558, 191, 476],
        [559, 201, 476],
        [560, 211, 475],
        [561, 221, 475],
        [562, 231, 474],
        [563, 241, 474],
        [564, 252, 473],
        [565, 262, 473],
        [566, 272, 472],
        [567, 282, 472],
        [568, 292, 471],
        [569, 302, 470],
        [570, 312, 470],
        [571, 322, 469],
        [572, 332, 469],
        [573, 341, 468],
        [574, 347, 468],
        [575, 352, 468],
        [576, 358, 468],
        [577, 363, 468],
        [578, 368, 468],
        [579, 374, 468],
        [580, 379, 468],
        [581, 385, 468],
        [582, 390, 468],
        [583, 395, 469],
        [584, 401, 469],
        [585, 406, 469],
        [586, 411, 469],
        [587, 415, 469],
        [588, 419, 469],
        [589, 422, 469],
        [590, 425, 470],
        [591, 428, 470],
        [592, 431, 470],
        [593, 434, 470],
        [594, 437, 470],
        [595, 441, 470],
        [596, 444, 470],
        [597, 447, 471],
        [598, 450, 471],
        [599, 453, 471],
        [600, 456, 471],
        [601, 459, 471],
        [602, 462, 471],
        [603, 465, 471],
        [604, 468, 472],
        [605, 471, 472],
        [653, 135, 138],
        [654, 135, 142],
        [655, 135, 146],
        [656, 135, 150],
        [657, 135, 155],
        [658, 134, 163],
        [659, 134, 173],
        [660, 134, 183],
        [661, 134, 193],
        [662, 134, 203],
        [663, 134, 214],
        [664, 134, 224],
        [665, 134, 234],
        [666, 134, 244],
        [667, 134, 254],
        [668, 133, 264],
        [669, 133, 274],
        [670, 133, 284],
        [671, 133, 294],
        [672, 133, 304],
        [673, 133, 310],
        [674, 133, 315],
        [675, 133, 321],
        [676, 133, 326],
        [677, 133, 331],
        [678, 132, 337],
        [679, 132, 342],
        [680, 132, 348],
        [681, 132, 353],
        [682, 132, 358],
        [683, 132, 364],
        [684, 132, 369],
        [685, 132, 373],
        [686, 132, 376],
        [687, 132, 379],
        [688, 131, 382],
        [689, 131, 385],
        [690, 131, 388],
        [691, 131, 392],
        [692, 131, 395],
        [693, 131, 398],
        [694, 131, 401],
        [695, 131, 402],
        [696, 131, 404],
        [697, 131, 405],
        [698, 130, 407],
        [699, 130, 408],
        [700, 130, 409],
        [701, 130, 411],
        [702, 130, 412],
        [703, 130, 414],
        [704, 130, 415],
        [705, 130, 417],
        [706, 130, 418],
        [707, 130, 418],
        [708, 129, 419],
        [709, 129, 419],
        [710, 129, 420],
        [711, 129, 420],
        [712, 129, 420],
        [713, 130, 421],
        [714, 130, 421],
        [715, 130, 422],
        [716, 131, 422],
        [717, 131, 422],
        [718, 131, 422],
        [719, 132, 422],
        [720, 132, 422],
        [721, 132, 421],
        [722, 132, 420],
        [723, 133, 420],
        [724, 133, 419],
        [725, 133, 418],
        [726, 134, 417],
        [727, 134, 416],
        [728, 134, 415],
        [729, 135, 413],
        [730, 135, 411],
        [731, 135, 409],
        [732, 136, 407],
        [733, 136, 405],
        [734, 136, 404],
        [735, 137, 402],
        [736, 137, 400],
        [737, 137, 397],
        [738, 138, 394],
        [739, 138, 391],
        [740, 138, 388],
        [741, 139, 385],
        [742, 139, 382],
        [743, 139, 379],
        [744, 140, 376],
        [745, 140, 373],
        [746, 140, 370],
        [747, 141, 368],
        [748, 141, 365],
        [749, 141, 362],
        [750, 142, 359],
        [751, 142, 356],
        [752, 142, 353],
        [753, 142, 350],
        [754, 143, 347],
        [755, 143, 344],
        [756, 143, 341],
        [757, 144, 338],
        [758, 144, 335],
        [759, 144, 332],
        [760, 145, 330],
        [761, 145, 327],
        [762, 145, 324],
        [763, 146, 321],
        [764, 146, 318],
        [765, 146, 316],
        [766, 147, 314],
        [767, 147, 312],
        [768, 147, 310],
        [769, 148, 308],
        [770, 148, 306],
        [771, 148, 304],
        [772, 149, 302],
        [773, 149, 299],
        [774, 149, 297],
        [775, 150, 295],
        [776, 150, 293],
        [777, 150, 291],
        [778, 151, 289],
        [779, 151, 287],
        [780, 151, 285],
        [781, 152, 283],
        [782, 152, 281],
        [783, 152, 279],
        [784, 153, 277],
        [785, 153, 275],
        [786, 153, 273],
        [787, 153, 271],
        [788, 154, 269],
        [789, 154, 268],
        [790, 154, 266],
        [791, 155, 265],
        [792, 155, 264],
        [793, 156, 262],
        [794, 157, 261],
        [795, 158, 260],
        [796, 160, 259],
        [797, 161, 258],
        [798, 162, 257],
        [799, 163, 256],
        [800, 164, 255],
        [801, 165, 254],
        [802, 166, 253],
        [803, 168, 252],
        [804, 169, 251],
        [805, 170, 250],
        [806, 171, 249],
        [807, 172, 248],
        [808, 173, 248],
        [809, 175, 247],
        [810, 176, 246],
        [811, 177, 245],
        [812, 178, 244],
        [813, 179, 243],
        [814, 180, 242],
        [815, 182, 241],
        [816, 183, 240],
        [817, 184, 239],
        [818, 185, 239],
        [819, 186, 238],
        [820, 187, 237],
        [821, 189, 236],
        [822, 190, 236],
        [823, 191, 235],
        [824, 192, 234],
        [825, 193, 234],
        [826, 194, 207],
      ],
    },
  ].map(({ r, m }) => {
    const points = Do(r),
      segments = points.slice(1).map((point, index) => kt(point, points[index]))
    return {
      points,
      lawn: new Map(m.map(([y, ...row]) => [y, row])),
      segments,
      length: segments.reduce((a, b) => a + b, 0),
      line: points.map((p) => p.x + ',' + p.y).join(' '),
    }
  }),
]
let activeTrail = 0
function trailFor(stage) {
  return (stage - 1) % 3
}
function loadTrail(id) {
  if (activeTrail === id) return
  const t = geometry[id]
  if (!t) throw Error('Неизвестная местность')
  activeTrail = id
  Cf = t.points
  Sr = t.segments
  ee = t.length
  Oi = t.line
  lawns = t.lawn
  zD = Cf.at(-1).x
}
function JD(A = () => 0) {
  const e = new WeakMap(),
    f = new WeakMap()
  function r(t, i) {
    const o = t.world,
      n = o.units[i]
    if (!n) return
    const s = VD(n.i)
    if (!s) return
    const v = n,
      g = e.get(n) ?? 1,
      l = gA[n.i].key
    if (l === 'R-06' || l === 'R-08' || l === 'SSR-24' || l === 'SSR-23') {
      const D = l !== 'R-08' && l !== 'SSR-23',
        H = D && zD < v.x ? -1 : 1,
        u = D ? n.repairAt : n.goldAt,
        W = u === void 0 ? -1 : o.clock - u
      if (u !== void 0 && W >= 0 && W < 24 && !(D && o.phase === 'won') && o.phase !== 'lost') {
        let K = f.get(n)
        if (K?.at !== u || !K.done) {
          const j = A()
          ;(!K || K.at !== u) && ((K = { at: u, start: j, offset: Math.floor(W / 3) }), f.set(n, K))
          const Q = Math.max(Math.floor(W / 3), K.offset + Math.max(0, j - K.start))
          if (Q < 8) return { sheet: s, frame: Q, side: H }
          K.done = !0
        }
      }
      if (l !== 'SSR-24' || o.phase !== 'fight') return { sheet: s, frame: 0, side: H }
      const U = n.l[1],
        I = U >= 2 && o.lastLeak !== void 0 && o.clock < o.lastLeak + 80
      if (!U || (!I && o.lives >= (U >= 5 ? 21 : U >= 3 ? 16 : 10))) return { sheet: s, frame: 0, side: g }
    }
    if (o.phase !== 'fight') return { sheet: s, frame: 0, side: g }
    if (['SSR-21', 'SSR-26', 'SSR-27', 'SSR-28', 'SSR-29', 'SSR-42', 'SSR-47', 'SSR-50'].includes(l)) {
      const D = n.supportAt === void 0 ? -1 : o.clock - n.supportAt
      if (D >= 0 && D < 15 && n.supportX !== void 0) {
        const H = (n.supportX < v.x ? -1 : 1) * (l === 'SSR-21' ? -1 : 1)
        return (e.set(n, H), { sheet: s, frame: 3 + Math.floor(D / 3), side: H })
      }
      if (l !== 'SSR-27' && (l !== 'SSR-50' || !n.l[1])) return { sheet: s, frame: 0, side: g }
    }
    if (l === 'SSR-19' || l === 'SSR-27' || l === 'SSR-40' || l === 'SSR-50') {
      let D = t.nearestAlly(i, Math.floor(o.t / 80))
      if (l === 'SSR-40') {
        const W = t.range(n.i, n),
          U = o.units
            .map((I, K) => ({ u: I, i: K }))
            .filter(({ u: I, i: K }) => I && K !== i && gA[I.i].d > 0 && Math.hypot(I.x - v.x, I.y - v.y) <= W)
            .sort((I, K) => K.u.paid - I.u.paid)
        D = U.length ? U[(n.l[1] ? Math.floor(o.t / (n.l[1] >= 3 ? 40 : 80)) : 0) % U.length].i : -1
      }
      if (D < 0) return { sheet: s, frame: 0, side: g }
      const H = o.units[D].x < v.x ? -1 : 1
      e.set(n, H)
      const u = o.t % (l === 'SSR-40' && n.l[1] >= 3 && n.l[1] < 5 ? 40 : 80)
      return { sheet: s, frame: u < 24 ? Math.floor(u / 3) : 0, side: H }
    }
    if (l === 'SSR-16') {
      const D = n.mirrorAt === void 0 ? -1 : o.clock - n.mirrorAt
      if (D >= 0 && D < 15 && n.mirrorX !== void 0) {
        const H = n.mirrorX < v.x ? -1 : 1
        return (e.set(n, H), { sheet: s, frame: 3 + Math.floor(D / 3), side: H })
      }
      return { sheet: s, frame: 0, side: g }
    }
    if (l === 'SSR-13') {
      const D = n.pulseAt === void 0 ? -1 : o.clock - n.pulseAt
      if (D >= 0 && D < 10) {
        const H = n.pulseX === void 0 ? g : n.pulseX < v.x ? -1 : 1
        return (e.set(n, H), { sheet: s, frame: 3 + Math.floor(D / 2), side: H })
      }
      if (n.wait <= 5) {
        const H = t.range(n.i, n),
          u = o.enemies.find((W) => W.hp > 0 && Math.hypot(W.x - v.x, W.y - v.y) <= H)
        if (u) {
          const W = u.x < v.x ? -1 : 1
          return (e.set(n, W), { sheet: s, frame: n.wait > 2 ? 1 : 2, side: W })
        }
      }
      return { sheet: s, frame: 0, side: g }
    }
    if (l === 'SSR-06') {
      const D = n.markAt === void 0 ? -1 : o.clock - n.markAt
      if (D >= 0 && D < 15 && n.markX !== void 0) {
        const H = n.markX < v.x ? -1 : 1
        return (e.set(n, H), { sheet: s, frame: 3 + Math.floor(D / 3), side: H })
      }
      return { sheet: s, frame: 0, side: g }
    }
    if (l === 'SR-09' || l === 'SSR-08' || l === 'SSR-12' || l === 'SSR-25') {
      const D = n.trapAt === void 0 ? -1 : o.clock - n.trapAt
      if (D >= 0 && D < 10 && n.trapX !== void 0) {
        const H = n.trapX < v.x ? -1 : 1
        return (e.set(n, H), { sheet: s, frame: 3 + Math.floor(D / 2), side: H })
      }
      if (n.wait <= 5) {
        const H = l === 'SSR-08' || l === 'SSR-25' ? t.bridaAim(i) : t.honeyAim(i)
        if (H !== void 0) {
          const u = H < v.x ? -1 : 1
          return (e.set(n, u), { sheet: s, frame: n.wait > 2 ? 1 : 2, side: u })
        }
      }
      return { sheet: s, frame: 0, side: g }
    }
    if (l === 'SR-07' || l === 'SR-08') {
      const D = n.cleanAt === void 0 ? -1 : o.clock - n.cleanAt
      if (D >= 0 && D < 15 && n.cleanTo !== void 0 && o.units[n.cleanTo]) {
        const H = o.units[n.cleanTo].x < v.x ? -1 : 1
        return (e.set(n, H), { sheet: s, frame: 3 + Math.floor(D / 3), side: H })
      }
      if (l === 'SR-08' || !n.l[1]) return { sheet: s, frame: 0, side: g }
    }
    if (l === 'R-03' || l === 'R-04' || l === 'SR-07' || l === 'SSR-14' || l === 'SSR-24') {
      const D = t.nearestAlly(i, Math.floor(o.t / 80))
      if (D < 0) return { sheet: s, frame: 0, side: g }
      const H = o.units[D].x < v.x ? -1 : 1
      e.set(n, H)
      const u = o.t % 80
      return { sheet: s, frame: u < 24 ? Math.floor(u / 3) : 0, side: H }
    }
    if (l === 'R-07') {
      const age = o.t - n.last
      if (age >= 0 && age < 8) {
        const h =
          age < 6
            ? o.lines.find(
                (line) => line.age === age && line.x === v.x && line.y === v.y - 50 && line.tx !== undefined,
              )
            : null
        const side = h ? (h.tx < v.x ? -1 : 1) : g
        e.set(n, side)
        return { sheet: s, frame: 3 + Math.floor(age / 2), side }
      }
      if (n.wait <= 5) {
        const reach = t.range(n.i, n)
        const enemy = o.enemies.find((z) => z.hp > 0 && Math.hypot(z.x - v.x, z.y - v.y) <= reach + 32)
        if (enemy) {
          const side = enemy.x < v.x ? -1 : 1
          e.set(n, side)
          return {
            sheet: s,
            frame: n.wait > 2 || Math.hypot(enemy.x - v.x, enemy.y - v.y) > reach + 14 ? 1 : 2,
            side,
          }
        }
      }
      return { sheet: s, frame: 0, side: g }
    }
    const c = o.t - n.last,
      P = ['SR-02', 'SSR-07', 'SSR-44', 'SSR-49'].includes(l) ? 1 : 2
    if (c >= 0 && c <= 4 * P) {
      const D = o.lines.find((W) => W.age === c && W.x === v.x && W.y === v.y - 50 && W.tx !== void 0),
        H =
          n.chordAt === o.clock - c
            ? n.chordX
            : l === 'SR-10'
              ? n.tailX
              : l === 'SR-11'
                ? n.bellX
                : l === 'SR-12'
                  ? n.pollenX
                  : l === 'SSR-04'
                    ? n.harpoonX
                    : l === 'SSR-05'
                      ? n.daggerX
                      : l === 'SSR-09'
                        ? n.sabreX
                        : l === 'SSR-10'
                          ? n.sniperX
                          : void 0,
        u = H !== void 0 ? (H < v.x ? -1 : 1) : D ? (D.tx < v.x ? -1 : 1) : g
      return (
        e.set(n, u),
        {
          sheet: s,
          frame: l === 'SSR-44' && c < 3 ? 3 + (n.shots % 3) : Math.min(7, 3 + Math.floor(c / P)),
          side: u,
        }
      )
    }
    if (n.wait <= 5) {
      const D = t.range(n.i, n),
        H = (U) => U.hp > 0 && Math.hypot(U.x - v.x, U.y - v.y) <= D
      let u =
        l === 'SR-02'
          ? o.enemies.find((U) => (U.k === 1 || U.k === 5) && H(U))
          : l === 'SR-04'
            ? o.enemies.find((U) => U.k === 2 && H(U))
            : void 0
      if (
        ((l === 'SR-11' || l === 'SSR-05') &&
          (u = o.enemies.find((U) => (U.k === 4 || U.k === 5 || U.brood) && H(U))),
        l === 'SSR-05' && !u && (u = o.enemies.find((U) => U.shield && H(U))),
        l === 'SR-06')
      )
        for (const U of o.enemies) H(U) && (!u || U.max > u.max) && (u = U)
      if (l === 'SSR-10') for (const U of o.enemies) H(U) && (!u || U.hp / U.max < u.hp / u.max) && (u = U)
      const W =
        u ??
        (l === 'SR-02' ||
        l === 'SR-04' ||
        l === 'SR-10' ||
        l === 'SR-11' ||
        l === 'SR-12' ||
        l === 'SSR-04' ||
        l === 'SSR-05' ||
        l === 'SSR-09' ||
        l === 'SSR-10'
          ? o.enemies.find(H)
          : void 0) ??
        (l === 'SR-10' ||
        l === 'SR-11' ||
        l === 'SR-12' ||
        l === 'SSR-04' ||
        l === 'SSR-05' ||
        l === 'SSR-09' ||
        l === 'SSR-10'
          ? void 0
          : o.enemies.find((U) => U.hp > 0 && Math.hypot(U.x - v.x, U.y - v.y) <= D + 40))
      if (W) {
        const U = W.x < v.x ? -1 : 1
        return (e.set(n, U), { sheet: s, frame: n.wait > 2 ? 1 : 2, side: U })
      }
    }
    return { sheet: s, frame: 0, side: g }
  }
  return { pose: r }
}
const FD = [
  [32, 536, 277, 917],
  [545, 1021, 775, 917],
  [1038, 1532, 1269, 917],
  [1534, 2026, 1764, 917],
  [36, 537, 275, 1846],
  [538, 1026, 773, 1846],
  [1026, 1517, 1264, 1846],
  [1518, 2030, 1763, 1846],
]
async function YD(A) {
  const e = new Image()
  if (((e.src = A), await e.decode(), e.naturalWidth === 1792 && e.naturalHeight === 224)) return A
  const f = document.createElement('canvas')
  ;((f.width = 8 * 256), (f.height = 320))
  const r = f.getContext('2d')
  r.imageSmoothingQuality = 'high'
  const t = document.createElement('canvas')
  t.height = 700
  for (const [o, [n, s, v, g]] of FD.entries()) {
    const l = (t.width = s - n),
      c = t.getContext('2d', { willReadFrequently: !0 })
    c.drawImage(e, n, g - 690, l, 700, 0, 0, l, 700)
    const P = c.getImageData(0, 0, l, 700),
      D = P.data
    for (let H = 0; H < D.length; H += 4) {
      const u = Math.min(D[H], D[H + 1], D[H + 2])
      u > 214 && (D[H + 3] = Math.min(255, (250 - u) * 7))
    }
    ;(c.putImageData(P, 0, 0), r.drawImage(t, o * 256 + 128 - (v - n) * 0.45, 2, l * 0.45, 315))
  }
  const i = new Image()
  return ((i.src = f.toDataURL('image/webp', 0.96)), await i.decode(), i.src)
}
function OD() {
  const A = new Map(),
    e = new WeakMap()
  function f(r) {
    for (const [t] of A) r.units.some((i) => i === t) || A.delete(t)
    r.units.forEach((t, i) => {
      if (!t || t.hero.skill !== 0) return
      const o = t.x == null ? RA[i] : t,
        n = A.get(t) ?? { frame: 0, side: 1, after: 0 }
      A.set(t, n)
      const s = r.shots.find((v) => v.k === 0 && v.ticks === v.total && v.from.x === o.x && v.from.y === o.y - 81)
      if (s)
        ((n.side = s.to.x < o.x ? -1 : 1),
          (n.frame = 3),
          (n.after = 6),
          e.set(s, { x: o.x + n.side * 74, y: o.y - 123 }))
      else if (n.after) n.frame = [0, 7, 6, 5, 5, 4, 4][n.after--]
      else {
        if (((n.frame = 0), t.delay > 5)) return
        const v = r.enemies
          .filter((P) => Math.hypot(P.x - o.x, P.y - o.y) <= ae(t) + 48)
          .sort((P, D) => D.d - P.d)[0]
        if (!v) return
        const g = Math.hypot(v.x - o.x, v.y - o.y) - ae(t),
          l = LA(v.d + 25)
        if (g > 0 && Math.hypot(l.x - o.x, l.y - o.y) > ae(t) + g) return
        const c = Math.max(t.delay, Math.ceil(g / 6))
        c <= 5 && ((n.side = v.x < o.x ? -1 : 1), (n.frame = c >= 3 ? 1 : 2))
      }
    })
  }
  return { update: f, poses: A, origin: (r) => e.get(r) ?? r.from }
}
function yt(A) {
  const e = A === 5,
    f = A === 4,
    r = e ? 12 : f ? 10 : 9,
    t = new WeakMap(),
    i = new WeakMap()
  function o(s, world) {
    s.units.forEach((v, g) => {
      if (!v || v.hero.skill !== A) return
      const l = v.x == null ? RA[g] : v,
        c = t.get(v) ?? { side: 1, frame: 0, recovery: 0 }
      t.set(v, c)
      const P = s.shots.find((D) => D.k === A && D.ticks === D.total && D.from.x === l.x && D.from.y === l.y - 81)
      if (P)
        ((c.side = f ? 1 : P.to.x < l.x ? -1 : 1),
          (c.frame = 3),
          (c.recovery = 6),
          i.set(
            P,
            e
              ? { x: l.x + c.side * 65, y: l.y - 146 }
              : f
                ? { x: l.x + 48, y: l.y - 128 }
                : { x: l.x + c.side * 73, y: l.y - 94 },
          ))
      else if (c.recovery) c.frame = [0, 7, 6, 5, 5, 4, 4][c.recovery--]
      else {
        if (((c.frame = 0), v.delay > r)) return
        if (A === 2 && world) {
          const u = world.units[g],
            point = u && iceSpot(world, u)
          if (point) {
            c.side = point.x < l.x ? -1 : 1
            c.frame = v.delay > 4 ? 1 : 2
          }
          return
        }
        let D = r + 1
        for (const H of s.enemies) {
          if (Math.hypot(H.x - l.x, H.y - l.y) > ae(v) + 110) continue
          const u = H.stop ? 0 : Math.max(1, H.d - (n.get(H) ?? H.d - 5))
          for (let W = v.delay; W < D; W++) {
            const U = LA(H.d + u * W)
            if (Math.hypot(U.x - l.x, U.y - l.y) <= ae(v)) {
              ;((D = W), (c.side = f ? 1 : U.x < l.x ? -1 : 1))
              break
            }
          }
        }
        D <= r && (c.frame = D > r / 2 ? 1 : 2)
      }
    })
    for (const v of s.enemies) n.set(v, v.d)
  }
  const n = new WeakMap()
  return { update: o, poses: t, origin: (s) => i.get(s) }
}
async function Lt(A, e = 241) {
  const f = new Image()
  if (((f.src = A), await f.decode(), f.naturalWidth === 1792 && f.naturalHeight === 224)) return A
  const r = document.createElement('canvas'),
    t = document.createElement('canvas')
  ;((r.width = r.height = 512), (t.width = 1792), (t.height = 224))
  const i = r.getContext('2d', { willReadFrequently: !0 }),
    o = t.getContext('2d')
  o.imageSmoothingQuality = 'high'
  for (let n = 0; n < 8; n++) {
    i.drawImage(f, (n % 4) * 512, Math.floor(n / 4) * 512, 512, 512, 0, 0, 512, 512)
    const s = i.getImageData(0, 0, 512, 512),
      v = s.data
    for (let g = 0; g < v.length; g += 4) {
      const l = Math.min(v[g], v[g + 1], v[g + 2])
      l > e && (v[g + 3] = ((251 - l) * 255) / (251 - e))
    }
    ;(i.putImageData(s, 0, 0), o.drawImage(r, n * 224, 0, 224, 224))
  }
  return t.toDataURL('image/webp', 0.97)
}
function MD() {
  const A = new WeakMap(),
    e = new WeakMap()
  function f(r) {
    r.units.forEach((t, i) => {
      if (!t || t.hero.skill !== 1) return
      const o = t.x == null ? RA[i] : t,
        n = A.get(t) ?? { side: 1, frame: 0, release: 0 }
      A.set(t, n)
      const s = r.shots.find((v) => v.k === 1 && v.ticks === v.total && v.from.x === o.x && v.from.y === o.y - 81)
      if (s)
        ((n.side = s.to.x < o.x ? -1 : 1),
          (n.frame = 3),
          (n.release = 2),
          e.set(s, { x: o.x + n.side * 68, y: o.y - 116 }))
      else if (n.release) n.frame = n.release-- === 2 ? 4 : 6
      else {
        if (((n.frame = 0), t.delay > 3)) return
        const v = r.enemies.find((g) => Math.hypot(g.x - o.x, g.y - o.y) <= ae(t) + 18)
        v && ((n.side = v.x < o.x ? -1 : 1), (n.frame = t.delay <= 1 ? 2 : 1))
      }
    })
  }
  return { update: f, poses: A, origin: (r) => e.get(r) }
}
const Qr = ['#47eaff', '#bfecff', '#ffca58', '#ff6c1b', '#ffd498', '#35ffdf'],
  { sin: IA, cos: re, PI: kA } = Math,
  tf = 2 * kA
function ZD(A, e = (r) => r.from, f) {
  const r = A.getContext('2d'),
    t = Math.min(0.75, Math.max(0.5, (A.clientWidth * Math.min(2, devicePixelRatio)) / 1152))
  ;((A.width = 1152 * t), (A.height = 2048 * t), r.scale(t, t))
  const grove = groveLayer(r, s),
    signature = attackLayer(r, s),
    i = new Map()
  let o = 0,
    n = []
  function s(j, Q, L, J) {
    let z = i.get(J)
    if (!z) {
      ;((z = document.createElement('canvas')), (z.width = z.height = 96))
      const nA = z.getContext('2d'),
        tA = nA.createRadialGradient(48, 48, 0, 48, 48, 48)
      ;(tA.addColorStop(0, '#ffffff'),
        tA.addColorStop(0.18, J + 'ee'),
        tA.addColorStop(0.45, J + '80'),
        tA.addColorStop(1, J + '00'),
        (nA.fillStyle = tA),
        nA.fillRect(0, 0, 96, 96),
        i.set(J, z))
    }
    r.drawImage(z, j - L, Q - L, L * 2, L * 2)
  }
  function v(j, Q, L, J, z = 0) {
    ;(r.beginPath(),
      r.arc(j, Q, L, 0, tf),
      z ? ((r.lineWidth = z), (r.strokeStyle = J), r.stroke()) : ((r.fillStyle = J), r.fill()))
  }
  function g(j, Q, L, J, z, nA) {
    ;(r.save(),
      r.translate(j, Q),
      r.rotate(L),
      r.beginPath(),
      r.moveTo(-J, 0),
      r.lineTo(-z, z / 2),
      r.lineTo(z * 0.6, 0),
      r.lineTo(-z, -z / 2),
      r.closePath(),
      (r.fillStyle = nA),
      r.fill(),
      r.restore())
  }
  function l(j, Q, L, J) {
    s(j, Q, L * 1.6, J)
    for (let z = 0; z < 4; z++) g(j, Q, (z * kA) / 2, L, 3, '#fffde8')
  }
  function c(j, Q, L) {
    ;(r.save(), r.scale(1, 0.55), r.rotate(L), v(0, 0, j, Q + '26'), v(0, 0, j, Q, 4), v(0, 0, j * 0.78, Q, 2))
    for (let J = 0; J < 24; J++)
      (r.rotate(tf / 24), J % 6 === 0 ? l(0, -j, 12, Q) : g(0, -j * 0.83, kA / 2, j * 0.12, 5, Q))
    r.restore()
  }
  const P = [
    [0, 0],
    [-54, -160],
    [-56, -175],
    [-42, -160],
    [-42, -160],
  ]
  function D(j, Q, L) {
    if (j < 1 || j > 4) return
    ;(r.save(), r.scale(Q, 1))
    const [J, z] = P[j],
      nA = j === 4 ? 0.5 : j / 3
    ;((r.globalCompositeOperation = 'lighter'),
      (r.globalAlpha = 0.25 + 0.52 * nA),
      s(57, -126, 26, '#ffcc58'),
      l(41 + 32 * ((L * 2) % 1), -126, 7, '#fff3be'),
      s(J, z, 19 + nA * 26, '#22edaa'))
    for (let tA = 0; tA < 8; tA++) {
      const X = (L * 1.45 + tA * 0.375 + tA * 0.031) % 1
      r.globalAlpha = IA(X * kA) * 0.95
      const oA = re(tA * 2.4 + X * 4) * (12 + 13 * X)
      ;(s(J + oA, z + 20 - X * 57, 6, '#ffad21'), v(J + oA, z + 20 - X * 57, 2, '#ffed94'))
    }
    r.restore()
  }
  function H(j, Q) {
    const L = e(j),
      { to: J, k: z } = j,
      nA = J.x - L.x,
      tA = J.y - L.y,
      X = Qr[z],
      oA = z === 3 || z === 4 ? 135 : 0,
      bA = L.x + nA * Q,
      M = L.y + tA * Q - 4 * oA * Q * (1 - Q),
      _ = Math.atan2(tA - 4 * oA * (1 - 2 * Q), nA)
    if (z === 2) {
      ;(r.save(), r.translate(J.x, J.y), c(46, X, Q), r.restore())
      return
    }
    for (let O = 1; O <= 9; O++) {
      const $ = Math.max(0, Q - O * 0.028)
      if (((r.globalAlpha = (10 - O) * 0.062), z === 3)) {
        const EA = L.x + nA * $,
          YA = L.y + tA * $ - 4 * oA * $ * (1 - $)
        ;((r.globalAlpha *= 0.55),
          v(EA, YA - O, 6 + O, '#4b3943'),
          O % 2 && s(EA + IA(O * 4) * 9, YA, 10 - O, '#ff8b21'))
        continue
      }
      s(L.x + nA * $, L.y + tA * $ - 4 * oA * $ * (1 - $), 16 - O, X)
    }
    if (((r.globalAlpha = 1), z === 1 && L !== j.from)) {
      const O = Math.min(26, Math.hypot(nA, tA) * 0.13) * IA(kA * Q)
      for (const $ of [-1, 0, 1]) {
        const EA = bA - $ * O * IA(_),
          YA = M + $ * O * re(_),
          OA = _ + $ * 0.36 * re(kA * Q)
        ;(s(EA, YA, 17, X), g(EA, YA, OA, 37, 8, '#244b68'), g(EA, YA, OA, 32, 5, '#efffff'))
      }
      return
    }
    oA
      ? (r.save(),
        r.translate(bA, M),
        r.rotate(Q * 6),
        v(0, 0, 19, '#322337'),
        v(0, 0, 15, z === 3 ? '#4d4758' : '#ac9071'),
        v(-5, -7, 5, '#ffffff99'),
        z === 3 && (g(0, -24, -kA / 2, 13, 6, '#452413'), l(0, -27, 14, '#ffb223')),
        r.restore())
      : z === 5
        ? l(bA, M, 19, X)
        : (s(bA, M, 20, X),
          g(bA, M, _, z ? 44 : 77, z ? 8 : 14, '#174968'),
          g(bA, M, _, z ? 38 : 66, z ? 5 : 10, X),
          g(bA, M, _, 29, 4, '#ffffff'))
  }
  function u(j, Q) {
    const { k: L, x: J, y: z, value: nA, kill: tA } = j,
      X = j.age / 670,
      oA = Math.sqrt(X),
      bA = Qr[L >= 7 ? L - 7 : L] || '#ffdb69'
    if ((r.save(), r.translate(J, z), L === 14)) {
      const M = 110 * (0.68 + 0.32 * Math.min(1, oA * 1.8))
      ;((r.globalAlpha = Math.min(1, 2.6 * (1 - X))), c(M, '#35ffdf', 0), r.scale(1, 0.55))
      const _ = -kA / 2 + tf * (1 - X) ** 3
      ;(g(M * 0.74 * re(_), M * 0.74 * IA(_), _, M * 0.74, 9, '#fff2b0'),
        g(M * 0.5 * re(_ / 4), M * 0.5 * IA(_ / 4), _ / 4, M * 0.5, 12, '#ffcb62'),
        l(0, 0, 16, '#ffdc84'),
        r.restore())
      return
    }
    if (L === 13) {
      for (let M = 0; M < 7; M++) {
        const _ = M * 2.4
        ;((r.globalAlpha = 0.32 * IA(kA * X)),
          v(re(_) * 60 * oA, IA(_) * 36 * oA - 76 * X, 19 + 20 * X, '#503c40'),
          (r.globalAlpha = (1 - X) ** 3),
          s(re(_) * 62 * oA, IA(_) * 47 * oA, 75 * (1 - X), M % 2 ? '#ff5920' : '#ffbd33'),
          (r.globalAlpha = 1 - X))
        const O = re(_) * 116 * oA,
          $ = IA(_) * 83 * oA + 92 * X * X - 87 * X
        ;(s(O, $, 11 * (1 - X), '#ff6c12'), v(O, $, 3 * (1 - X), '#fff2a1'))
      }
      ;((r.globalAlpha = (1 - X) ** 2),
        v(0, 0, 124 * oA, '#ffb74b', 7 * (1 - X)),
        X < 0.32 && l(0, 0, 86 * (1 - X / 0.32), '#ff9020'),
        r.restore())
      return
    }
    if (L >= 7) {
      ;(X < 0.22 && ((r.globalAlpha = 1 - X / 0.22), l(0, 0, 24, bA)), r.restore())
      return
    }
    if (
      (!nA &&
        (L === 2 || L === 6) &&
        ((r.globalAlpha = Math.min(1, (1 - X) * 2)), c((L === 2 ? 60 : 109) * (0.7 + 0.3 * oA), bA, X * 1.45)),
      !nA && L === 2)
    ) {
      ;(r.save(), r.scale(1, 0.72))
      for (let M = 0; M < 2; M++) {
        ;(r.save(), r.rotate(M * kA))
        const _ = Math.max(0, 1 - X * 5) * 29
        r.translate(0, -_)
        for (const [O, $] of [
          ['#482616', 12],
          ['#f3af4a', 7],
        ])
          (r.beginPath(), r.arc(0, 0, 39, kA, tf), (r.strokeStyle = O), (r.lineWidth = $), r.stroke())
        for (let O = 0; O < 5; O++) g((O - 2) * 12, -3, kA / 2, 18, 12, '#ffce74')
        r.restore()
      }
      r.restore()
    }
    if (!nA && L === 4) {
      ;((r.globalAlpha = (1 - X) ** 2), v(0, 0, 86 * oA, bA, 7 * (1 - X)))
      for (let M = 0; M < 7; M++) {
        const _ = M * 2.4
        s(re(_) * 64 * oA, IA(_) * 48 * oA, 68 * (1 - X), M % 2 ? bA : '#ffc637')
      }
    }
    if ((!nA && X < 0.36 && L !== 3 && ((r.globalAlpha = 1 - X / 0.36), l(0, 0, 39 * (1 - X), bA)), L === 6))
      for (let M = 0; M < 12; M++) {
        const _ = M * 2.4 + J,
          O = (34 + ((M * 41) % 66)) * oA
        ;((r.globalAlpha = 1 - X), g(O * re(_), -X * (110 + M * 7), _, 24 * (1 - X), 6, M % 2 ? bA : '#fff9cc'))
      }
    if (tA) {
      const M = 33 + 26 * X,
        _ = -112 * X - 34 * IA(kA * X)
      ;((r.globalAlpha = Math.min(1, 4 * (1 - X))),
        s(M, _, 27, '#ffb116'),
        r.save(),
        r.translate(M, _),
        r.scale(0.25 + 0.75 * Math.abs(re(X * tf)), 1),
        v(0, 0, 13, '#8e4716'),
        v(0, -2, 12, '#ffc831'),
        v(0, -2, 8, '#ffe989', 3),
        r.restore())
    }
    ;(nA &&
      Q &&
      ((r.globalAlpha = Math.min(1, 3 * (1 - X))),
      (r.textAlign = 'center'),
      (r.font = 'bold 38px system-ui'),
      (r.lineWidth = 6),
      (r.strokeStyle = '#40162a'),
      (r.fillStyle = tA ? '#ffe46a' : '#ffebe4'),
      r.strokeText('−' + nA, 0, -38 - oA * 68),
      r.fillText('−' + nA, 0, -38 - oA * 68)),
      r.restore())
  }
  function W(j, Q, L = 0, J = !1) {
    ;(n.push({ x: j.x, y: j.y, age: 0, k: Q, value: L, kill: J }), n.length > 48 && n.shift())
  }
  let U = []
  function I(j, world) {
    if (world) gateChange(world)
    signature.take(world)
    for (const Q of U) Q.ticks === 0 && W(Q.to, Q.k === 3 ? 13 : Q.k === 5 ? 14 : Q.k)
    U = world ? [] : j.shots.filter((Q) => Q.k >= 2 && Q.ticks === 1)
    for (const Q of j.fx) Q.ticks === 10 && W(Q, Q.k, Q.value, Q.kill)
    for (const Q of j.shots) (!world || Q.k === 1) && Q.total === Q.ticks && W(e(Q), 7 + Q.k)
  }
  function K(j, Q, L, J, z, nA) {
    ;((o += j), r.clearRect(0, 0, 1152, 2048))
    const tA = o / 1e3
    grove.draw(j, nA || Q)
    if (nA) {
      gateDraw(r, nA, j)
      r.save()
      for (const X of nA.zones) {
        if (X.u?.i === 57 && X.kind === 'honey') {
          for (let j = -1; j <= 1; j++)
            signature.dawn.pool(
              j ? LA(Math.min(ee, Math.max(0, X.d + j * X.r * 0.63))) : X,
              X.r * 1.13,
              Math.min(0.85, X.life / 14),
            )
          continue
        }
        ;((r.strokeStyle = X.kind === 'fire' ? '#ff9d3540' : X.kind === 'ice' ? '#79dfff40' : '#75d64d40'),
          (r.lineWidth = 48),
          (r.lineCap = 'round'),
          r.beginPath())
        const oA = Math.max(0, X.d - X.r),
          bA = Math.min(ee, X.d + X.r),
          M = LA(oA)
        r.moveTo(M.x, M.y)
        for (let O = oA + 35; O < bA; O += 35) {
          const $ = LA(O)
          r.lineTo($.x, $.y)
        }
        const _ = LA(bA)
        ;(r.lineTo(_.x, _.y), r.stroke())
      }
      signature.lunar.chains(nA)
      for (const unit of nA.units)
        if (unit?.i === 45 && unit.whirl) signature.lunar.swirl(unit.whirl, nA.clock)
        else if (unit?.i === 38 && unit.port) for (const loc of unit.port) signature.pearl.buoy(LA(loc), nA.clock)
      for (const X of nA.traps)
        if (X.u.i === 57) signature.dawn.comb(X)
        else if (X.u.i === 52) signature.echo.trap(X)
        else if (X.u.i === 4) signature.trap(X)
        else if (X.u.i === 6) signature.mine(X)
        else if (X.u.i === 16) signature.honey(X)
        else
          ((r.fillStyle = '#342330'),
            r.beginPath(),
            r.arc(X.x, X.y, 16, 0, 2 * kA),
            r.fill(),
            (r.fillStyle = '#ffcf7e'),
            r.beginPath(),
            r.arc(X.x, X.y, 8, 0, 2 * kA),
            r.fill())
      for (const X of nA.lines)
        if (X.blend != null) blendBurst(r, X)
        else if (!attackLines.has(X))
          ((r.globalAlpha = (6 - X.age) / 8),
            (r.strokeStyle = X.color),
            (r.lineWidth = 5),
            r.beginPath(),
            X.tx !== void 0
              ? (r.moveTo(X.x, X.y), r.lineTo(X.tx, X.ty))
              : r.arc(X.x, X.y, ((X.r ?? 60) * (X.age + 1)) / 6, 0, 2 * kA),
            r.stroke())
      r.restore()
    }
    ;(z?.(r, j, DA(Q), L, nA?.clock),
      Q.units.forEach((X, oA) => {
        if (!X) return
        const { x: bA, y: M } = X.x == null ? RA[oA] : X
        ;(r.save(), r.translate(bA, M))
        const _ = X.hero.skill === 5 ? f?.(oA) : void 0
        ;(_ && D(_.frame, _.side, tA), X.acid && c(72, '#aff740', -tA))
        for (let O = 0; O < X.level; O++)
          s(68 * re(tA + (O * tf) / X.level), 29 * IA(tA + (O * tf) / X.level), 10, Qr[X.hero.skill] ?? '#ffda88')
        r.restore()
      }))
    if (nA) {
      if (nA.nodes?.length) signature.nodes(nA.nodes, nA.clock)
      signature.draw(j)
      for (const b of nA.enemies)
        if (b.hp > 0) {
          if (b.thorn || b.stop) signature.chord.status(b, nA.clock)
          if (b.mute > nA.clock) signature.beacon.silence(b, nA.clock)
        }
      for (const b of nA.enemies) if (b.marked > 1 && b.hp > 0) signature.echo.mark(b, nA.clock)
      for (const u of nA.units)
        if (u?.charged && nA.units[u.charged.p] === u.charged) signature.lunar.charge(u, nA.clock)
    }
    for (const X of Q.shots) if (!nA) H(X, (X.total - X.ticks + L) / X.total)
    n = n.filter((X) => (X.age += j) < 670)
    for (const X of n) u(X, J)
  }
  return {
    draw: K,
    tick: I,
    place: (j, point) => W(point ?? RA[j], 6),
    reset: () => {
      grove.reset()
      signature.reset()
      ;((n = []), (U = []))
    },
  }
}
const GD = 'watch-art:ea7a074ce1b3a1d7a00a.webp',
  _D = '',
  $D = ['aria-label'],
  A0 = { key: 0 },
  e0 = { key: 1, viewBox: '0 0 24 32', 'aria-hidden': 'true' },
  f0 = Tf({
    __name: 'Stars',
    props: { level: {}, acid: {} },
    setup(A) {
      const e = A,
        f = CA(() => (e.level > 10 ? 'radiant' : e.level > 5 ? 'ruby' : 'gold')),
        r = CA(() => (e.level > 10 ? 1 : e.level > 5 ? e.level - 5 : e.level))
      return (t, i) => (
        C(),
        y(
          'div',
          {
            class: xA(['stars', f.value]),
            role: 'img',
            'aria-label': 'Уровень ' + A.level + (A.acid ? ' · Кислота' : ''),
          },
          [
            (C(!0),
            y(
              vA,
              null,
              jA(
                r.value,
                (o) => (
                  C(),
                  y('svg', { key: o, viewBox: '0 0 32 32', 'aria-hidden': 'true' }, [
                    ...(i[0] ||
                      (i[0] = [
                        B(
                          'path',
                          {
                            d: 'M16 2 20 11 30 12 22.5 19 25 29 16 24 7 29 9.5 19 2 12 12 11Z',
                            fill: 'currentColor',
                            stroke: '#361a11',
                            'stroke-width': '4',
                            'stroke-linejoin': 'round',
                            'paint-order': 'stroke',
                          },
                          null,
                          -1,
                        ),
                        B(
                          'path',
                          {
                            fill: '#fff',
                            opacity: '.8',
                            d: 'M16 2 16 16 12 11ZM2 12 16 16 9.5 19ZM16 16 25 29 16 24Z',
                          },
                          null,
                          -1,
                        ),
                        B(
                          'path',
                          {
                            fill: '#8f280c',
                            opacity: '.4',
                            d: 'M16 16 20 11 30 12ZM16 16 22.5 19 25 29ZM16 16 16 24 7 29Z',
                          },
                          null,
                          -1,
                        ),
                      ])),
                  ])
                ),
              ),
              128,
            )),
            A.level > 11 ? (C(), y('b', A0, '×' + m(A.level - 10), 1)) : iA('v-if', !0),
            A.acid
              ? (C(),
                y('svg', e0, [
                  ...(i[1] ||
                    (i[1] = [
                      B(
                        'path',
                        {
                          d: 'M12 2Q-8 30 12 30Q32 30 12 2Z',
                          fill: '#abff30',
                          stroke: '#294103',
                          'stroke-width': '3',
                        },
                        null,
                        -1,
                      ),
                      B('path', { d: 'M9 16 7 22', stroke: 'white', 'stroke-width': '3' }, null, -1),
                    ])),
                ]))
              : iA('v-if', !0),
          ],
          10,
          $D,
        )
      )
    },
  }),
  t0 = qf(f0, [['__scopeId', 'data-v-f0d744ca']]),
  r0 = 'watch-art:dca0d8b36efc868fa13b.webp'
async function To(A) {
  const e = new Image()
  return ((e.src = A), await e.decode(), e)
}
async function i0(A, e, f) {
  const r = await To(A),
    t = Math.floor(r.width / e),
    i = Math.floor(r.height / f)
  return Array.from({ length: e * f }, (o, n) => {
    const s = document.createElement('canvas')
    ;((s.width = t), (s.height = i))
    const v = s.getContext('2d')
    v.drawImage(r, -(n % e) * t, -Math.floor(n / e) * i)
    const g = v.getImageData(0, 0, t, i),
      l = g.data
    {
      const U = [0]
      if ([0, 2, 3, 5].includes(n))
        for (let I = 0; I < t * i; I++) {
          const K = I % t,
            j = Math.floor(I / t),
            Q = 4 * I
          ;(j > i * 0.72 || (n === 0 && K > t * 0.59 && j > i * 0.48)) &&
            Math.min(l[Q], l[Q + 1], l[Q + 2]) > 250 &&
            I % 7 === 0 &&
            U.push(I)
        }
      for (; U.length;) {
        const I = U.pop(),
          K = I * 4
        !l[K + 3] ||
          Math.min(l[K], l[K + 1], l[K + 2]) < 234 ||
          ((l[K + 3] = 0), U.push(I - 1, I + 1, I - t, I + t))
      }
    }
    let c = t,
      P = 0,
      D = i,
      H = 0
    for (let U = 0; U < t * i; U++) {
      if (l[4 * U + 3] < 100) continue
      const I = U % t,
        K = Math.floor(U / t)
      ;((c = Math.min(c, I)), (P = Math.max(P, I)), (D = Math.min(D, K)), (H = Math.max(H, K)))
    }
    v.putImageData(g, 0, 0)
    const u = document.createElement('canvas')
    ;((u.width = 192), (u.height = Math.round((u.width * (H - D + 1)) / (P - c + 1))))
    const W = u.getContext('2d')
    return (
      (W.imageSmoothingQuality = 'high'),
      W.drawImage(s, c, D, P - c + 1, H - D + 1, 0, 0, u.width, u.height),
      u.toDataURL('image/webp', 0.92)
    )
  })
}
const n0 = (A) => Promise.all([To(r0), A ? i0(A, 3, 2) : Promise.resolve([])])
const kf = { poison: '#75d64d80', burn: '#ff9d357b', frost: '#79dfff80', weaken: '#bf78ff80' }
function l0(A, e) {
  const f = []
  return (
    A.venom && f.push(kf.poison),
    A.fire && f.push(kf.burn),
    (A.ice || (A.frostEnd ?? 0) > e) && f.push(kf.frost),
    (A.curse || (A.exposed ?? 0) > e || A.bleed) && f.push(kf.weaken),
    f
  )
}
const qo = [88, 82, 116, 134, 104, 121, 190],
  g0 = [0.7, 0.65, 0.71, 0.7, 0.71, 0.69, 0.81],
  c0 = ['#b884ff', '#ff704c', '#80b8f7', '#f7ac58', '#a9ec61', '#ef80c6', '#cf77ff']
function So(A, e) {
  const f = A === 6,
    r = (qo[A] * 464) / 394,
    t = Math.cos(e),
    i = Math.atan2(Math.sin(e), Math.abs(t)) - 0.53,
    o = Math.max(-0.48, Math.min(0.48, i)) * (f ? 0.32 : 0.72)
  return { size: r, tilt: o, flip: t < 0 ? -1 : 1, offset: ((g0[A] - 0.5) * 416) / 464 }
}
const regalAtlas = new Image()
regalAtlas.src = 'watch-art:ce76606aea394aa101ec.webp'
function crest(g, i, x, y, w, h = w, angle = 0, alpha = 1) {
  if (!regalAtlas.naturalWidth || w < 1 || alpha <= 0) return
  const c = regalAtlas.naturalWidth / 3
  g.save()
  g.globalAlpha *= Math.min(1, alpha)
  g.translate(x, y)
  g.rotate(angle)
  g.drawImage(regalAtlas, (i % 3) * c, Math.floor(i / 3) * c, c, c, -w / 2, -h / 2, w, h)
  g.restore()
}
function regalAura(g, b, z, p, now, mix, quiet, front) {
  const { rage, clock } = b.brood,
    phase = clock + mix,
    beat = quiet ? 0 : Math.sin((now + mix) * 0.38),
    muted = b.mute > now,
    ang = b.angle
  if (b.elite === 3) {
    const t = p?.armor ?? 0
    if (front) {
      if (t > 0 && !quiet) crest(g, 1, 0, -z * 0.23, z * (1.55 - t * 0.5), z, 0, t * 0.75)
    } else if (b.shield > 0 || t > 0) {
      const w = z * (1.36 + 0.038 * beat + 0.32 * t)
      crest(g, 0, 0, -z * 0.09, w, w * 0.69, 0, b.shield > 0 ? 0.91 : t)
    }
    return
  }
  const reaper = b.elite === 5
  const rush = reaper || rage,
    limit = reaper ? 96 : 82
  if ((reaper && (muted || b.brake)) || (!rush && muted)) return
  if (!rush) {
    if (front || phase < 78) return
    const a = Math.min(1, (phase - 78) / 32)
    crest(g, 6, 0, 0, z * (1.72 - 0.38 * a), z * 0.65, 0, 0.3 + 0.65 * a)
    if (!quiet)
      for (let j = 0; j < 3; j++) {
        const q = phase * 0.095 + 2.094 * j
        crest(
          g,
          8,
          z * 0.59 * Math.cos(q),
          z * 0.26 * Math.sin(q) - z * 0.2,
          z * (0.18 + 0.12 * a),
          z * 0.32,
          q * 0.15,
          0.85,
        )
      }
    return
  }
  if (clock < (reaper ? 80 : 48)) return
  const charge = Math.min(1, (phase - (reaper ? 80 : 48)) / (reaper ? 16 : 34))
  if (clock < limit) {
    if (!front) {
      const w = z * (1.9 - 0.66 * charge)
      crest(g, reaper ? 4 : 6, 0, -0.08 * z, w, w * 0.57, 0, 0.32 + 0.62 * charge)
    } else if (!quiet) {
      for (let j = 0; j < 3; j++) {
        const a = 2.094 * j + phase * 0.15,
          r = z * (0.68 - 0.53 * charge)
        crest(
          g,
          reaper ? 5 : 8,
          r * Math.cos(a),
          r * 0.7 * Math.sin(a) - z * 0.24,
          z * 0.22,
          z * 0.22,
          a,
          0.92 * charge,
        )
      }
    }
  } else if (!quiet) {
    if (front) {
      if (phase - limit < 5)
        crest(g, reaper ? 4 : 7, 0, -z * 0.23, z * 1.44, z * 1.44, ang, 1 - (phase - limit) / 5)
    } else {
      g.save()
      g.translate(0, -z * 0.21)
      g.rotate(ang)
      if (reaper) crest(g, 3, -z * 0.52, 0, z * 1.95, z * 0.98, 0, 0.95)
      else
        for (let j = 0; j < 3; j++)
          crest(g, 6, -z * (0.35 + j * 0.33), 0, z * 0.52, z * (1.05 - j * 0.23), 0, 0.81 - j * 0.23)
      g.restore()
    }
  }
}
function regalFall(g, b, z, t, dense) {
  const kind = b.elite === 3 ? 0 : b.elite === 5 ? 3 : 6,
    q = Math.max(0, (t - 0.21) / 0.79),
    Y = -z * 0.19
  if (t < 0.21) {
    const w = z * (0.25 + 2.7 * t)
    crest(g, kind + 1, 0, Y, w, w, 0, t * 4.75)
    return
  }
  const spread = 1 - (1 - q) ** 3,
    w = z * (0.45 + 1.68 * spread)
  crest(g, kind, 0, 0, w, w * 0.54, 0, (1 - q) ** 1.5)
  crest(g, kind + 1, 0, Y, z * (0.82 + 1.17 * spread), z * (0.82 + 1.17 * spread), q * 0.28, 1.55 - 2.3 * q)
  const count = dense ? 6 : kind === 6 ? 12 : 9
  for (let j = 0; j < count; j++) {
    const a = j * 2.4 + 0.27,
      k = 0.55 + ((j * 13) % 7) * 0.081,
      r = z * spread * k
    const x = Math.cos(a) * r,
      y = Y + Math.sin(a) * r * 0.55 + z * (kind === 6 ? -0.61 * q * q : 0.87 * q * q - 0.54 * q)
    const size = z * (0.15 + 0.073 * (j % 3)) * (1 - q * 0.53)
    crest(
      g,
      kind + 2,
      x,
      y,
      size,
      size,
      kind === 6 ? Math.sin(a + q * 5) * 0.58 : a + q * (j % 2 ? 4 : -5),
      Math.min(1, 4 * (1 - q)),
    )
  }
}
const shardArt = new Image()
shardArt.src = 'watch-art:76ccb26aa5a5a9efda48.png'
