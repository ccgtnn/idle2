function Rf(A, e, f) {
  if (e.i === 40) {
    vi(e, f, A)
    return
  }
  f.hp <= 0 ||
    ((f.venom = 80),
    (f.toxic = e),
    (f.dose = Math.min(4, f.dose + 1)),
    f.fire && flashDose(A, e, f),
    e.l[0] && Ze(f, 80),
    f.dose === 4 &&
      e.l[0] >= 2 &&
      (hA(f, 20),
      e.l[0] >= 3 && (f.curse = 60),
      (f.dose = e.l[0] >= 5 ? 3 : 1),
      e.l[0] >= 5 && V(A, e, f, 75, !0)))
}
function he(A, e, f) {
  f.hp <= 0 || (flashDose(A, e, f), (f.fire = 60), (f.hot = e))
}
function ge(A, e, f) {
  return A.enemies.filter((r) => r.hp > 0 && r !== e && fA(e, r) <= f)
}
function Kr(A, e, f, r, t, i = 0) {
  mA(A, f, '#ff9954', r)
  for (let o of A.enemies)
    if (o.hp > 0 && fA(f, o) <= r) {
      let n = o.fire > 0
      ;(he(A, e, o), V(A, e, o, t * (n && e.l[1] ? 1.35 : 1)), o.hp <= 0 && (o.depth = i))
    }
}
function kr(A, e, f, r = !1) {
  const pinned = prioritize(e, f, A.wave)
  let t = f[0],
    [i, o] = e.l,
    n = gA[e.i],
    s = n.d
  if (e.i === 4) return iceThrow(A, e)
  if (e.i === 6 || e.i === 16) {
    let g = Pt(e)
    if (!g.length) return false
    let l = Co(g, e, t)
    ;(Ir(A, e, l), e.i === 6 && o >= 5 && Ir(A, e, g[(g.indexOf(l) + 5) % g.length]), e.shots++, (e.last = A.t))
    return
  }
  if (!t) return
  if (
    (e.forge && s8(A, e, f),
    !pinned && !e.order && e.i === 1 && (t = f.reduce((g, l) => (g.hp > l.hp ? g : l))),
    e.shots++,
    (e.last = A.t),
    e.i >= 10)
  )
    return e.i >= 50
      ? w8(A, e, f, pinned)
      : e.i >= 40
        ? u8(A, e, f, pinned)
        : e.i >= 30
          ? a8(A, e, f)
          : e.i >= 20
            ? v8(A, e, f, pinned)
            : L8(A, e, f, pinned)
  let v = e.shots
  if (e.i === 9) {
    ;((e.focus = e.target === t.id ? e.focus + (i >= 3 ? 6 : 3) : 0), (e.target = t.id))
    let g = i >= 2 && e.focus >= 60 ? Math.max(3, i) : i ? 1 + Math.min(1, e.focus / 60) : 1
    wA(A, e, t, g >= 3 ? '#fff8cd' : '#ff7330')
    let l = o
      ? f
          .filter((c) => (t.x - e.x) * (c.x - e.x) + (t.y - e.y) * (c.y - e.y) > 0.62 * fA(t, e) * fA(c, e))
          .slice(0, o >= 3 ? 9 : 5)
      : [t]
    for (let c of l)
      ((o >= 2 || v % 4 === 0) && he(A, e, c),
        V(A, e, c, s * (c === t ? g : o >= 4 ? 1 : 0.65), g >= 3, v % 3 === 1))
    if (i >= 5 && g >= 5) for (let c of ge(A, t, 145)) V(A, e, c, 18, !0, !1)
    ;(o >= 5 && v % 10 === 0 && Kr(A, e, t, 165, 140), o >= 2 && v % 7 === 0 && xf(A, e, t.d, 85, 'fire', 100))
    return
  }
  if ((e.i < 6 && emitAttack(A, e, t), wA(A, e, t), e.i === 0)) {
    if (
      (V(A, e, t, s * (i >= 4 && t.bleed ? 2 : 1), i >= 2 && v % 4 === 0),
      i >= 3 && ((t.bleed = 60), (t.cut = e)),
      i >= 5 && (t.brood || t.hp <= 0.24 * t.max) && V(A, e, t, t.brood ? 90 : t.hp, !0),
      o >= 3)
    ) {
      let g = t
      for (let l of o >= 5 && v % 3 === 0 ? f.slice(1) : ge(A, t, 200).slice(0, o >= 4 ? 3 : 1))
        (wA(A, g, l, n.color), V(A, e, l, s * 0.65), (g = l))
    }
    o >= 2 && v % 3 === 0 && V(A, e, t, s * 0.55)
  } else if (e.i === 1) {
    let g = i >= 2 && v % (i >= 4 ? 3 : 4) === 0
    if (
      (V(A, e, t, s * (i && t.k === 2 ? 1.4 : 1) * (g ? 2.6 : 1) * (i >= 5 && t.brood ? 2 : 1), g),
      o >= 5 && V(A, e, t, s, !0),
      o)
    ) {
      let l = t.x - e.x,
        c = t.y - e.y
      for (let P of f
        .filter(
          (D) =>
            D !== t &&
            Math.abs((D.x - e.x) * c - (D.y - e.y) * l) < (o >= 3 ? 90 : 45) * fA(e, t) &&
            (D.x - e.x) * l + (D.y - e.y) * c > 0,
        )
        .slice(0, o >= 4 ? 99 : o >= 2 ? 4 : 1))
        (wA(A, e, P), V(A, e, P, s * (o >= 4 ? 1 : 0.8)), o >= 5 && V(A, e, P, s, !0))
    }
  } else if (e.i === 2) (Rf(A, e, t), V(A, e, t, s))
  else if (e.i === 3)
    (Kr(A, e, t, o >= 3 ? 139 : 103, s),
      i && xf(A, e, t.d, i >= 5 ? 200 : i >= 2 ? 90 : 55, 'fire', i >= 3 ? 80 : 40))
  else if (e.i === 5) {
    let g = (o && f[1]) || t,
      l = [t, g]
    o >= 2 && f[2] && l.push(...f.slice(2, o >= 4 ? 8 : o >= 3 ? 6 : 4))
    for (let [c, P] of l.entries()) {
      c && wA(A, l[c - 1], P, n.color)
      let D = P.ice > 0
      ;((c || i >= 3) && i && (P.ice = 40),
        c === 1 && P === t && i >= 2 && hA(t, 20),
        c === l.length - 1 && c && P !== t && o >= 2 && (t.venom && Rf(A, t.toxic, P), t.fire && he(A, t.hot, P)),
        P.ice &&
          P.fire &&
          !P.steam &&
          ((P.steam = 40), blendHit(A, P, 3), V(A, e, P, 35, !0), mA(A, P, '#a9efff')),
        V(A, e, P, s * (D && i >= 4 ? 1.6 : 1) * (o >= 4 ? 1 + 0.15 * c : 1)))
    }
    if (i >= 5 && v % 3 === 0) {
      mA(A, e, n.color, cA(e))
      for (let c of f) (hA(c, 20), V(A, e, c, 60))
    }
    o >= 5 && (wA(A, l.at(-1), t, n.color), V(A, e, t, 32 * l.length))
  }
}
function f8(A) {
  let e = A.units.find((t) => t?.i === 7),
    f = A.units.find((t) => t?.i === 8)
  if (f?.l[1])
    for (let t of A.enemies)
      fA(t, f) <= cA(f) &&
        ((t.root = 2), f.l[1] >= 4 && ((t.cut = f), (t.bleed = 20)), f.l[1] >= 5 && (t.curse = 20))
  for (let t of A.units) t?.i === 17 && m8(A, t)
  let r = null
  for (let t of A.units) {
    if (!t || ke(t.i)) continue
    let i = e && fA(t, e) <= cA(e)
    if (i && A.t % 80 === 6) wingEvent(A, e, t)
    ;(i && (!r || t.last > r.last) && (r = t),
      t.acid > 0 && (t.acid = i && e.l[0] >= 5 ? (tally(A, 7, 'clean'), 0) : t.acid - 1))
    let o = i
        ? e.l[0] >= 5
          ? 0.5
          : e.l[0] >= 2 && A.t % 200 < (e.l[0] >= 4 ? 120 : 60)
            ? 0.35
            : e.l[0]
              ? 0.16
              : 0.08
        : 0,
      n =
        (t.i === 16 && t.l[1] >= 3 ? 2 : 1) *
        (t.i === 4 && t.l[0] >= 3 ? 2 : t.i === 6 && t.l[1] >= 3 ? 1.5 : 1) *
        (1 + o) *
        (t.i === 0 && t.l[1] ? 1.15 : 1) *
        (i && e.l[1] && [3, 4, 5, 6].includes(t.i) ? 1 / 0.9 : 1)
    if (t.i === 4 && t.wait <= 0 && iceCount(A, t) >= 8) continue
    if (
      ((t.wait -=
        ((n *
          (1 + (t.extraRate || 0) + (t.yas > A.clock ? 0.2 : 0) + (t.borrow > A.clock ? t.borrowRate : 0)) *
          (1 + (t.tea || 0) + (t.foxEnd > A.clock ? t.fox : 0) + (t.songEnd > A.clock ? t.song : 0))) /
          (1 - (t.time || 0))) *
        (t.rush > A.clock ? (t.l[1] >= 3 ? 1.5 : 1.2) : 1) *
        (t.acid ? 0.7 + 0.08 * A.skill[7] : 1)),
      t.wait > 0)
    )
      continue
    let s = A.enemies.filter((v) => v.hp > 0 && fA(v, t) <= cA(t))
    if (!s.length && t.i !== 4 && t.i !== 6 && t.i !== 16) {
      ;((t.wait = 0), (t.focus = t.target = 0))
      continue
    }
    if (kr(A, t, s) === false) {
      t.wait = 0
      continue
    }
    ;(recordVolley(A, t, i),
      p8(A, t, s),
      (t.wait = t.instant
        ? ((t.instant = !1), 1)
        : Math.max(-2, t.wait) +
          ((t.i === 21 && t.l[0] >= 4) || (t.i === 52 && t.l[1] >= 4)
            ? 24
            : t.i === 53 && t.l[0] >= 4
              ? 40
              : gA[t.i].cd)))
  }
  if (e?.l[1] >= 2 && r && r.last >= 0 && A.t - e.echo >= (e.l[1] >= 5 ? 120 : e.l[1] >= 3 ? 160 : 240)) {
    let t = A.units.filter((i) => i && i !== r && !ke(i.i) && fA(i, e) <= cA(e))
    for (let i of [r, ...t].slice(0, e.l[1] >= 5 ? 10 : e.l[1] >= 4 ? 2 : 1)) {
      let o = A.enemies.filter((n) => n.hp > 0 && fA(n, i) <= cA(i))
      o.length && (kr(A, i, o, !0), tally(A, e.i, 'copy'), (e.echo = A.t), mA(A, i, '#ebacff'))
    }
  }
}
function t8(A) {
  for (let e = A.traps.length - 1; e >= 0; e--) {
    let f = A.traps[e],
      r = f.u,
      [t, i] = r.l,
      o =
        (r.i !== 4 || !f.armedAt || A.clock >= f.armedAt) &&
        A.enemies.find((n) => n.hp > 0 && Math.abs(n.d - f.d) < 39)
    if (o && (r.i === 52 || r.i === 57)) {
      ;(A.traps.splice(e, 1), Q8(A, f, o))
      continue
    }
    if (o)
      if ((A.traps.splice(e, 1), r.i === 16))
        ((r.pots = (r.pots || 0) + 1),
          (o.honey = 40),
          (o.sticky = t >= 4 ? 0.6 : t ? 0.75 : 0.82),
          t >= 2 && xf(A, r, f.d, 90, 'honey', t >= 3 ? 100 : 60),
          V(A, r, o, 39),
          tideEvent(A, r, f, true))
      else if (r.i === 4) {
        emitAttack(A, r, f, true)
        if ((hA(o, t >= 2 ? 30 : t ? 20 : 12), t >= 2 && !o.brood && (o.brake = 40), i)) {
          Ze(o, 40)
          let n = ge(A, o, 130)[0]
          n && Ze(n, 40)
        }
        if ((i >= 2 && xf(A, r, f.d, i >= 3 ? 135 : 78, 'ice', 60), t >= 4 && (o.shield = 0), t >= 5 || i >= 5))
          for (let n of A.enemies)
            fA(n, f) < (t >= 5 ? 130 : 220) &&
              (n !== o && hA(n, t >= 5 ? 30 : 20), t >= 5 ? (n.curse = 60) : V(A, r, n, 80))
        ;(V(A, r, o, t >= 4 ? 130 : 58), (i >= 5 || t >= 5) && mA(A, f, '#b0faff', i >= 5 ? 220 : 130))
      } else {
        r.i === 6 ? wingEvent(A, r, f, true) : mA(A, f, f.seed ? '#a4ed68' : '#ffcb67', 95)
        for (let n of A.enemies) fA(f, n) < 99 && V(A, r, n, f.seed ? 45 : 74)
        if (!f.seed && t) {
          let n = ge(A, f, t >= 5 ? 320 : 200)
          for (let s = 0; s < (t >= 5 ? 16 : t >= 2 ? 8 : 3) && n.length; s++) {
            let v = n[s % n.length]
            ;(t >= 4 && ((v.cut = r), (v.bleed = 60)), V(A, r, v, t >= 3 ? 18 : 9, t >= 2), wA(A, f, v, '#ffcd62'))
          }
        }
        !f.seed && i && r.credit < (i >= 4 ? 20 : 5) && Me(A, r, i >= 4 ? 2 : 1)
      }
  }
  for (let e of A.zones) {
    e.life--
    for (let f of A.enemies)
      f.hp > 0 &&
        Math.abs(f.d - e.d) <= e.r &&
        (e.kind === 'honey'
          ? ((f.honey = 8),
            e.u.i === 57 && (f.brake = 12),
            (f.sticky = e.u.l[0] >= 4 ? 0.6 : 0.75),
            e.u.l[0] >= 5 && A.t % 10 === 0 && V(A, e.u, f, 18, !0, !1))
          : e.kind === 'ice'
            ? (Ze(f, 8), e.u.l[1] >= 4 && A.t % 10 === 0 && V(A, e.u, f, 12, !0, !1))
            : A.t % 10 === 0 &&
              (he(A, e.u, f), V(A, e.u, f, e.u.i === 3 && e.u.l[0] >= 4 ? (e.u.l[0] >= 5 ? 20 : 12) : 6, !0, !1)))
  }
  A.zones = A.zones.filter((e) => e.life > 0)
}
function r8(A, e) {
  if (e.ice && e.wet) freezeFilm(A, e)
  for (let r of [
    'spark',
    'crack',
    'wet',
    'honey',
    'curse',
    'guard',
    'steam',
    'lock',
    'root',
    'ice',
    'brake',
    'slow',
  ])
    e[r] > 0 && e[r]--
  let f = Uf[e.k]
  if (e.elite === 3)
    !e.brood.rage &&
      e.hp <= e.max * 0.5 &&
      ((e.brood.rage = !0), (e.shield = Math.max(e.shield, Math.round(e.max * 0.16))))
  else if (e.elite === 5) {
    const r = e.brood
    ;((r.clock = (r.clock + 1) % 110),
      (r.rage = r.clock >= 80),
      (f = r.clock >= 96 ? 12 : r.rage ? 0 : 3.9),
      (e.mute > A.clock || e.brake) && (f = 3.9))
  } else if (e.brood) {
    let r = e.brood
    if (
      (r.clock++,
      e.hp <= e.max * 0.5 && !r.rage && ((r.rage = !0), (r.clock = 0)),
      !r.rage && !(e.mute > A.clock) && r.clock >= 110)
    ) {
      r.clock = 0
      for (let t = 0; t < 3; t++) mo(A, t === 2 ? 1 : 0, Math.max(0, e.d - 52 * (t + 1)))
    }
    r.rage && ((f = r.clock >= 82 ? 13 : r.clock >= 48 ? 0 : 4.6), r.clock >= 98 && (r.clock = 0))
  }
  if (
    (e.k === 5 && e.hp < e.max / 2 && !e.brake && (f *= 1.3), e.k === 4 && !(e.mute > A.clock) && A.t % 60 === 0)
  ) {
    let r = A.units.find((t) => t && fA(t, e) < 300 && !ke(t.i))
    r && !(r.ward > A.clock) && !c8(A, e, r) && !X8(A, e, r) && wA(A, e, r, '#aeff4a')
  }
  if (
    (e.stop > 0
      ? e.stop--
      : (e.d +=
          f *
          Math.min(
            e.filmUntil > A.clock ? 0.6 : 1,
            e.frostEnd > A.clock ? e.frost : 1,
            e.honey ? e.sticky : 1,
            e.ice ? 0.75 : e.slow ? 0.8 : e.wet ? 0.82 : e.root ? 0.85 : 1,
          )),
    Object.assign(e, LA(e.d)),
    e.d >= ee)
  ) {
    P8(A, e)
    return
  }
  if (e.wound) {
    let { u: r, next: t } = e.wound
    if (!e.bleed) e.wound = null
    else if (e.d >= t && ((e.wound.next += 60), V(A, r, e, r.l[1] >= 3 ? 22 : 9, !0, !1), r.l[1] >= 5))
      for (let i of ge(A, e, 120)) V(A, r, i, 22, !0, !1)
  }
  if (
    (e.bleed && (A.t % 10 === 0 && V(A, e.cut, e, 9, !0, !1), e.bleed--),
    e.fire && A.t % 10 === 0 && V(A, e.hot, e, 8, !0, !1),
    e.fire && e.fire--,
    e.venom)
  ) {
    if (
      (A.t % 10 === 0 &&
        V(
          A,
          e.toxic,
          e,
          (e.toxic.i === 40 ? (e.toxic.l[0] >= 3 ? 7 : 4) : e.toxic.l[0] >= 4 ? 8 : 4) * e.dose,
          !0,
          !1,
        ),
      e.toxic.i !== 57 &&
        e.toxic.i !== 40 &&
        e.toxic.l[1] >= 2 &&
        A.t % (e.toxic.l[1] >= 3 ? 20 : 40) === 0 &&
        e.infected !== A.t)
    )
      for (let r of ge(A, e, e.toxic.l[1] >= 4 ? 230 : 150).slice(0, 2)) ((r.infected = A.t), Rf(A, e.toxic, r))
    --e.venom || (e.dose = 0)
  }
}
function i8(A) {
  let e,
    f = 0
  for (; (e = A.enemies.find((r) => !r.dead && r.hp <= 0));) {
    if (
      ((e.dead = !0),
      tally(A, e.finisher, 'kills'),
      tally(A, e.finisher, 'loot', bo[e.k]),
      A.kills++,
      (A.gold += bo[e.k]),
      e.venom && e.toxic.i !== 57 && e.toxic.i !== 40 && e.toxic.l[1])
    )
      if (e.toxic.l[1] >= 5) {
        mA(A, e, '#aff777', 150)
        for (let r of ge(A, e, 150)) (Rf(A, e.toxic, r), V(A, e.toxic, r, 60, !0))
      } else {
        let r = ge(A, e, 180)[0]
        r && Rf(A, e.toxic, r)
      }
    ;(e.fire &&
      e.hot.i === 3 &&
      e.hot.l[1] >= 2 &&
      f < (e.hot.l[1] >= 5 ? 8 : 3) &&
      (f++, Kr(A, e.hot, e, e.hot.l[1] >= 5 ? 180 : 110, e.hot.l[1] >= 4 ? 85 : 48, f)),
      e.fire && e.hot.i === 9 && e.hot.l[1] >= 2 && xf(A, e.hot, e.d, 66, 'fire', 100))
  }
  A.enemies = A.enemies.filter((r) => !r.dead)
}
function n8(A) {
  ;(C8(A), D8(A))
  for (const u of A.units) if (u?.quarry) applyQuarry(u, A.wave, null)
  for (let f of A.units)
    f &&
      (f.i === 16 &&
        f.full &&
        f.l[1] &&
        (Me(A, f, f.pots >= 3 && f.l[1] >= 2 ? (f.l[1] >= 4 ? 16 : 8) : 3),
        f.l[1] >= 5 &&
          f.pots >= 3 &&
          (A.lives < 20 && tally(A, f.i, 'repair'), (A.lives = Math.min(20, A.lives + 1)))),
      f.i === 8 &&
        f.full &&
        ((f.streak = A.breach ? 0 : Math.min(5, f.streak + 1)),
        !A.breach &&
          f.l[0] >= 4 &&
          (tally(A, f.i, 'repair', Math.min(20 - A.lives, f.l[0] >= 5 ? 2 : 1)),
          (A.lives = Math.min(20, A.lives + (f.l[0] >= 5 ? 2 : 1)))),
        Me(A, f, f.l[0] >= 5 ? 30 : f.l[0] ? 11 + (f.l[0] >= 3 ? 5 : 0) + (f.l[0] >= 2 ? 2 * f.streak : 0) : 6)),
      f.i === 6 &&
        f.l[1] >= 2 &&
        Me(A, f, Math.min((f.l[1] >= 4 ? 20 : 14) - f.credit, 3 * A.traps.filter((r) => r.u === f).length)))
  let e = 18 + 2 * A.skill[2] + Math.min(11, Math.max(0, A.wave - 4)) * 9
  ;((A.gold += e),
    (A.traps = A.traps.filter((tr) => tr.u.i === 4)),
    (A.zones = []),
    (A.report = 'Волна ' + A.wave + ' отбита · +' + e + (A.bonus ? ' и +' + A.bonus + ' за поддержку' : '')),
    A.wave === si.length ? (A.phase = 'won') : (A.wave++, (A.phase = 'ready')))
}
function df(A, e, f) {
  ;((A.strip = Math.max(A.stripEnd > f - 80 ? A.strip : 0, e)), (A.stripEnd = f))
}
function Te(A, e, f, r) {
  ;((e.frost = Math.min(e.frostEnd > A.clock ? e.frost : 1, 1 - f)), (e.frostEnd = A.clock + r))
}
function o8(A) {
  for (const e of A.units)
    if (e) {
      ;((e.forge = null),
        (e.counts ??= {}),
        (e.kinds ??= []),
        (e.stolen ??= new Set()),
        (e.nextPulse ??= 0),
        (e.nextWave ??= 0),
        (e.thefts ??= 0),
        (e.stealTime ??= 0))
      const [f, r] = e.l
      if (e.i === 27)
        for (const t of A.enemies)
          fA(t, e) <= cA(e) &&
            !e.stolen.has(t.id) &&
            (e.stolen.add(t.id),
            e.stolen.size % (f >= 4 ? 1 : f ? 2 : 4) === 0 && Me(A, e, f >= 3 ? 2 : 1, t),
            f >= 2 && !e.elitePaid && [3, 5, 6].includes(t.k) && (Me(A, e, 10, t), (e.elitePaid = !0)))
      if ((e.i === 26 && f) || (e.i === 28 && r))
        for (const t of A.enemies) fA(t, e) <= cA(e) && Te(A, t, e.i === 26 ? (f >= 5 ? 0.4 : 0.2) : 0.3, 3)
    }
  for (const e of A.units)
    if (e?.i === 29 && e.l[1]) {
      const f = A.units
        .filter((r) => r && r !== e && !ke(r.i) && fA(r, e) <= cA(e))
        .sort((r, t) => fA(r, e) - fA(t, e))
      for (const r of f.slice(0, e.l[1] >= 5 ? 10 : e.l[1] >= 3 ? 4 : 2)) r.forge = e
    }
}
function s8(A, e, f) {
  let r = e.forge
  if (!r || !f.length) return
  let t = r.l[1],
    i = f[0]
  if ((he(A, r, i), t >= 2 && e.shots % (t >= 4 ? 3 : 5) === 0))
    for (const o of f
      .filter((n) => Math.abs((n.x - e.x) * (i.y - e.y) - (n.y - e.y) * (i.x - e.x)) <= 65 * fA(i, e))
      .slice(0, 6))
      (wA(A, e, o, '#ffa44e'), V(A, r, o, (gA[e.i].d || 24) * (t >= 5 ? 1.5 : 1), !0))
}
function v8(A, e, f, pinned) {
  const [r, t] = e.l,
    { d: i, color: o } = gA[e.i],
    n = e.shots,
    s = A.clock
  let v = f[0]
  ;(!pinned && !e.order && e.i === 20 && (v = f.find((c) => c.k === 1 || c.k === 5) || v),
    !pinned && !e.order && (e.i === 22 || e.i === 24) && (v = f.find((c) => c.k === 2) || v))
  const g = [v, ...f.filter((c) => c !== v)]
  function l(c, P, D = !1) {
    ;(wA(A, e, c, o), V(A, e, c, P, D))
  }
  switch (e.i) {
    case 20:
      for (const [c, P] of g.slice(0, t >= 5 ? 99 : t >= 3 ? 5 : t >= 2 ? 3 : 1).entries()) {
        const D = P.k === 1 || P.k === 5
        if ((t && Te(A, P, c ? 0.1 : 0.2, 42), c && t < 4)) continue
        const H = (r >= 4 && D) || (r >= 2 && P.k === 5 && P.hp < P.max / 2)
        l(
          P,
          r >= 5 && D && P.hp < P.max * 0.35
            ? P.hp
            : i * (D && r ? (r >= 3 ? 2 : 1.25) : 1) * (H ? 2 : 1) * (c ? (t >= 5 ? 0.85 : 0.65) : 1),
        )
      }
      break
    case 21:
      for (const c of f.slice(0, [2, 3, 5, 7, 7, 99][r]))
        (hA(c, r >= 2 ? 40 : 10),
          r >= 2 && Ze(c, 50),
          t && ((c.net = t >= 5 ? 1.35 : t >= 3 ? 1.2 : 1.1), (c.netEnd = s + (t >= 5 ? 80 : 40))),
          t >= 2 && df(c, t >= 4 ? 0.35 : 0.15, s + 40),
          l(c, i * (r >= 5 ? 2 : 1)))
      break
    case 22:
      for (const c of g.slice(0, r >= 5 ? 99 : r >= 3 ? 2 : 1))
        if (
          (r && $e(c, c.d - (r >= 4 ? 95 : r >= 2 ? 60 : 35)),
          r >= 2 && (c.brake = 55),
          t && df(c, t >= 3 ? 0.25 : 0.1, s + 80),
          t >= 5 && (c.shield = 0),
          l(c, i * (r >= 5 && c.brood ? 3 : 1)),
          c.k === 2 && t >= 2)
        )
          for (const P of Kf(A, c, 190).slice(0, t >= 4 ? 3 : 1)) l(P, 40, t >= 5)
      break
    case 23: {
      const c = e.lastKind === v.k
      e.lastKind = v.k
      let P = (e.counts[v.k] = (e.counts[v.k] || 0) + 1)
      if (
        (l(
          v,
          i *
            (c && r ? (r >= 3 ? 1.6 : 1.25) : !c && t ? (t >= 3 ? 1.9 : 1.4) : 1) *
            (r >= 5 && P % 2 === 0 ? 3 : r === 4 && P % 3 === 0 ? 2 : 1),
          r >= 2 && P >= 5,
        ),
        e.kinds.includes(v.k) || e.kinds.push(v.k),
        t >= 2 && e.kinds.length >= (t >= 4 ? 2 : 3))
      ) {
        for (const D of f) (t >= 5 || e.kinds.includes(D.k)) && l(D, i * (t >= 5 ? 1.5 : 1))
        e.kinds = []
      }
      break
    }
    case 24: {
      const c = v.k === 2 && !v.excavated
      if (
        (r && df(v, r >= 3 ? 0.35 : 0.15, s + 80),
        c &&
          ((v.excavated = !0),
          t &&
            Me(
              A,
              e,
              Math.max(0, Math.min(t >= 3 ? 8 : 3, (t >= 5 ? 30 : t >= 3 ? 24 : t >= 2 ? 16 : 3) - e.credit)),
            ),
          t >= 4))
      )
        for (const D of Kf(A, v, 170)) l(D, t >= 5 ? 160 : 80)
      const P = r >= 5 ? 200 : 115
      ;(r >= 2 && A.rubble.push({ x: v.x, y: v.y, r: P, hero: e, until: s + 80 }), l(v, i * (r >= 5 ? 2 : 1)))
      for (const D of Kf(A, v, P)) V(A, e, D, i * 0.65)
      break
    }
    case 25: {
      ;(!pinned && !e.order && (v = f.find((P) => !P.debt) || v), wA(A, e, v))
      const c = { e: v, hero: e, at: s + (t >= 3 ? 20 : t ? 30 : 60), sum: 0, power: i, r: r >= 4 ? 210 : 135 }
      ;(knotStarts.set(c, s), A.nodes.push(c), r && !v.debt && (v.debt = c))
      break
    }
    case 26: {
      let c = r >= 2 && n % (r >= 3 ? 3 : 5) === 0
      for (const [P, D] of f.slice(0, r >= 4 ? 99 : 3).entries()) {
        c && (P < 3 || r >= 5) && hA(D, 10)
        const H = D.wet
        ;(t && ((D.wet = t >= 3 ? 100 : 60), (D.salt = Math.max(H ? D.salt : 0, t >= 4 ? 4 : t >= 2 ? 1 : 0))),
          l(D, i + (t >= 5 && H ? 75 : 0)))
      }
      break
    }
    case 27: {
      if (t && e.stealTime <= s) {
        let c = f.find((P) => P.shield || (P.k === 5 && P.hp < P.max / 2))
        if (c && ((e.stealTime = s + (t >= 3 ? 60 : 120)), (c.brake = 120), (c.shield = 0), t >= 2))
          for (const P of A.units.filter((D) => D && D !== e && fA(D, e) <= cA(e)).slice(0, t >= 5 ? 10 : 2))
            ((P.tdBoost = e.i), (P.boost = t >= 4 ? 1.35 : 1.2), (P.boostEnd = s + (t >= 4 ? 120 : 60)))
      }
      ;(t >= 5 && (v.shield = 0), l(v, i * (r >= 5 ? 1 + 0.03 * e.credit : 1)))
      break
    }
    case 28: {
      if (
        (r >= 3 || n % 2 === 0) &&
        ((v.ice = 48),
        (v.layers = (v.layers || 0) + 1),
        v.layers >= (r >= 4 ? 2 : 3) &&
          ((v.layers = 0),
          hA(v, r ? 26 : 12),
          r >= 2 && (v.brood && (v.curse = 65), l(v, i * (r >= 5 ? 5 : 3))),
          r >= 5))
      )
        for (const c of Kf(A, v, 165)) V(A, e, c, 140)
      if (t >= 3 && s >= e.nextPulse) {
        e.nextPulse = s + 40
        for (const c of f) V(A, e, c, 50)
      }
      if (t >= 2 && s >= e.nextWave) {
        e.nextWave = s + (t >= 4 ? 60 : 120)
        for (const c of A.enemies)
          (t >= 5 || Math.abs(c.d - v.d) <= 150) && ((c.ice = 55), l(c, t >= 5 ? 165 : 80))
      }
      l(v, i)
      break
    }
    case 29:
      for (const c of g.slice(0, r >= 5 ? 4 : 1))
        (r && df(c, r >= 3 ? 0.35 : 0.3, s + 80),
          r >= 3 && (c.shield = 0),
          r >= 2 && (c.k !== 2 || r >= 3) && ((c.melt = e), (c.meltEnd = s + 80)),
          he(A, e, c))
      l(v, i)
      break
  }
}
function Kf(A, e, f) {
  return A.enemies.filter((r) => r !== e && r.hp > 0 && fA(r, e) <= f)
}
function l8(A) {
  for (const r of A.echoes)
    if (r.at === A.clock && A.units[r.h.p] === r.h) {
      const t = [r.q, ...Kf(A, r.q, 170)].filter((i) => i.hp > 0 && !i.escaped).slice(0, r.area ? 3 : 1)
      for (const i of t) (V(A, r.h, i, r.damage), wA(A, r.h, i))
    }
  A.echoes = A.echoes.filter((r) => r.at > A.clock)
  const e = A.clock
  for (const r of A.enemies)
    r.meltEnd > e && e % 20 === 0 && V(A, r.melt, r, r.hp * (r.melt.l[0] >= 4 ? 0.04 : 0.02), !0)
  A.rubble = A.rubble.filter((r) => r.until > e && A.units[r.hero.p] === r.hero)
  for (const r of A.rubble)
    for (const t of A.enemies)
      fA(t, r) <= r.r &&
        ((t.curse = Math.max(t.curse || 0, 3)),
        r.hero.l[0] >= 4 && (r.until - e) % 40 === 1 && V(A, r.hero, t, 50))
  let f = []
  for (const r of A.nodes) {
    const { hero: t, e: i } = r,
      [o, n] = t.l
    if (A.units[t.p] !== t) continue
    if (i.hp <= 0 && o >= 2 && !r.small) {
      const v = A.enemies.filter((g) => g.hp > 0).sort((g, l) => l.hp - g.hp)[0]
      v && (i.debt === r && delete i.debt, (r.e = v), v.debt || (v.debt = r))
    }
    if (r.at > e) {
      f.push(r)
      continue
    }
    const s = r.e
    ;(s.debt === r && delete s.debt, emberShot(A, t, s, 1))
    for (const v of A.enemies)
      fA(v, s) <= r.r &&
        (o >= 5 && (v.curse = 60), V(A, t, v, r.power + r.sum * (o >= 5 ? 0.6 : o >= 3 ? 0.35 : 0.2)))
    if (!r.small && n >= 2)
      for (let v = 0; v < (n >= 5 ? 4 : 2); v++)
        f.push({
          hero: t,
          e: LA(Math.max(0, s.d + (v % 2 ? 1 : -1) * (60 + 55 * Math.floor(v / 2)))),
          at: e + 9,
          small: !0,
          r: 100,
          power: gA[25].d * (n >= 4 ? 0.9 : 0.45),
          sum: 0,
        })
  }
  A.nodes = f
}
function ke(A) {
  return [7, 8, 17, 36, 37, 39, 46, 47, 49, 51, 54, 55, 56, 58, 59, 60, 64, 65, 66, 67, 68].includes(A)
}
function le(A, e) {
  return A.units.filter((f) => f && !ke(f.i) && fA(f, e) <= cA(e)).sort((f, r) => fA(f, e) - fA(r, e))
}
function st(A) {
  if (A.port) return A.port
  let e = [],
    f = []
  for (let t = 0; t < ee; t += 20) fA(A, LA(t)) <= cA(A) ? (f.length || e.push(f), f.push(t)) : (f = [])
  const r = e.sort((t, i) => i.length - t.length)[0]
  return (A.port = [r[0], r.at(-1)])
}
function g8(A) {
  for (const e of A.units) e && (e.lunch = e.scope = e.time = 0)
  for (const e of A.units)
    if (e) {
      const [f, r] = e.l
      if (e.i === 36 && r)
        for (const t of le(A, e).slice(0, r >= 5 ? 10 : r >= 3 ? 2 : 1))
          t.lunch = r >= 5 ? 0.2 : r >= 3 ? 0.1 : 0.05
      if (e.i === 37) {
        const allies = le(A, e).slice(0, f >= 5 ? 10 : f >= 3 ? 3 : 2)
        if (allies.length && A.t % 80 === 9)
          pearlShot(A, e, allies[Math.floor(A.t / 80) % allies.length], 0, e, 0, true)
        for (const t of allies) t.scope = [0.06, 0.06, 0.1, 0.1, 0.16, 0.22][f]
        if (r)
          for (const t of A.enemies.filter((i) => fA(i, e) <= cA(e)).slice(0, r >= 4 ? 3 : 1))
            ((t.sign = A.clock + (r >= 2 ? 40 : 1)), (t.mark = r >= 5 ? 1.25 : r >= 3 ? 1.12 : 1.05))
      }
      if (e.i === 38) {
        const [t, i] = st(e),
          o = A.enemies.filter((n) => n.d >= t && n.d <= i)
        for (const n of o) Te(A, n, f ? 0.35 : 0.2, 3)
        if (f >= 2 && A.clock >= (e.backAt || 0) && o.some((n) => n.d > t + 100)) {
          e.backAt = A.clock + (f >= 4 ? 120 : 160)
          for (const n of o.filter((s) => !s.brood && !s.returned).slice(0, f >= 3 ? 7 : 4))
            ((n.returned = !0), $e(n, t), f >= 5 && (hA(n, 20), V(A, e, n, 160)))
          mA(A, LA(t), gA[e.i].color, 85)
        }
      }
      if (e.i === 39 && r) {
        const t = le(A, e)
        for (const i of t) i.time = r >= 3 ? 0.22 : 0.15
        if (r >= 2 && A.t >= (e.resetAt || (r >= 5 ? 120 : r >= 4 ? 160 : 240))) {
          e.resetAt = A.t + (r >= 5 ? 120 : r >= 4 ? 160 : 240)
          for (const i of t.sort((o, n) => n.wait - o.wait).slice(0, r >= 5 ? 10 : 2)) ((i.wait = 0), wA(A, e, i))
        }
      }
    }
}
function c8(A, e, f) {
  for (const r of A.units)
    if (r) {
      const t = r.l[1]
      if (r.i === 33 && t && A.clock >= (r.reflect || 0) && (f === r || (t >= 2 && fA(r, f) <= cA(r)))) {
        ;(tally(A, r.i, 'guard'), (r.reflect = A.clock + (t >= 3 ? 60 : 120)))
        for (const i of t >= 5 ? A.enemies.filter((o) => o.k === 4) : [e])
          (t >= 2 && (i.curse = 60), V(A, r, i, t >= 5 ? 300 : t >= 4 ? 150 : 60), wA(A, r, i))
        return !0
      }
      if (r.i === 36 && t >= 2 && fA(r, f) <= cA(r) && (r.saves || 0) < (t >= 4 ? 3 : 1))
        return (tally(A, r.i, 'guard'), (r.saves = (r.saves || 0) + 1), mA(A, f, gA[r.i].color), !0)
    }
  return !1
}
function gateCast(A, f) {
  if (f.supportAt !== A.clock) pearlShot(A, f, LA(ee))
  fe(A, f, LA(ee).x)
}
const groveAtlas = new Image()
groveAtlas.src = 'watch-art:dfedc546f85f8fc02a3a.webp'
function groveLayer(g, glow) {
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const plants = [
    [51, 614, 104, 1],
    [185, 761, 73, 0],
    [489, 582, 64, 0],
    [784, 343, 62, 0],
    [1056, 474, 88, 1],
    [1082, 879, 91, 0],
    [1012, 1000, 127, 1],
    [918, 1111, 67, 0],
    [192, 851, 64, 1],
    [104, 1267, 114, 1],
    [335, 1341, 64, 0],
    [790, 1304, 56, 0],
    [1095, 1521, 125, 1],
    [87, 1573, 116, 1],
    [158, 1725, 83, 0],
    [397, 1822, 72, 0],
    [1009, 1786, 81, 0],
    [938, 1621, 54, 0],
    [693, 215, 70, 1],
    [444, 1051, 49, 0],
  ]
  const flies = [
    [98, 677],
    [1070, 768],
    [288, 961],
    [1000, 1153],
    [201, 1421],
    [763, 1266],
    [375, 1770],
    [961, 1684],
    [825, 307],
    [556, 584],
  ]
  const trees = [
    [47, 511, 200, 315],
    [1050, 86, -120, 362],
    [1080, 865, -102, 371],
    [31, 1293, 130, 400],
    [1104, 1342, -83, 315],
  ]
  let elapsed = 0,
    flash = 0,
    boss = false,
    prev = 0,
    wave = 0
  function sprite(k, x, y, w, h, a, alpha, anchor = 0.5) {
    if (!groveAtlas.naturalWidth || alpha < 0.01) return
    const c = groveAtlas.naturalWidth / 2
    g.save()
    g.globalAlpha = alpha
    g.translate(x, y)
    g.rotate(a)
    g.drawImage(groveAtlas, (k % 2) * c, (k >> 1) * c, c, c, -w / 2, -h * anchor, w, h)
    g.restore()
  }
  function draw(dt, A) {
    const busy = A.enemies.length > 25,
      spawn = A.spawn || 0
    if (wave !== A.wave || spawn < prev) {
      wave = A.wave
      prev = 0
      flash = 0
      boss = false
    }
    if (spawn > prev && A.phase === 'fight') {
      const b = A.enemies.find((x) => x.d < 50 && x.brood)
      if (b || flash <= 0 || !boss) {
        boss = !!b
        flash = 1
      }
    }
    prev = spawn
    elapsed += Math.min(dt, 75) * 0.001
    const t = reduced ? 0 : elapsed,
      beat = 0.5 + 0.5 * Math.sin(t * 2.2),
      pulse = reduced ? 0 : flash
    flash = Math.max(0, flash - dt / (boss ? 980 : 475))
    if (activeTrail !== 0) {
      const moon = activeTrail === 2,
        origin = Cf[0],
        color = moon ? '#9d6bff' : '#ff851f'
      g.save()
      g.globalCompositeOperation = 'lighter'
      g.globalAlpha = 0.22 + beat * 0.08 + pulse * 0.22
      glow(origin.x, origin.y, 104, color)
      g.globalAlpha = 0.21 + beat * 0.14 + pulse * 0.22
      if (moon) {
        glow(116, 346, 76, color)
        glow(430, 172, 54, color)
      } else {
        glow(745, 162, 60, color)
        glow(1044, 305, 76, color)
      }
      if (pulse > 0)
        crest(
          g,
          boss ? 7 : 6,
          origin.x,
          origin.y,
          125 + 64 * (1 - pulse),
          125 + 64 * (1 - pulse),
          t * 0.9,
          pulse * (boss ? 0.88 : 0.54),
        )
      if (!reduced)
        for (let i = 0; i < (busy ? 4 : 10); i++) {
          const f = (i * 0.618 + t * 0.24) % 1
          g.globalAlpha = 0.76 * Math.sin(f * Math.PI)
          glow(
            origin.x + Math.sin(i * 31 + t * 0.64) * 91,
            origin.y + 97 - 181 * f,
            5 + (i % 6),
            moon ? '#97e9ff' : '#ffbc55',
          )
        }
      g.restore()
      return
    }
    g.save()
    g.globalCompositeOperation = 'lighter'
    g.globalAlpha = 0.19 + beat * 0.08 + pulse * 0.16
    glow(230, 226, 111, '#7c24ea')
    g.globalAlpha = 0.19 + beat * 0.13 + pulse * 0.38
    glow(125, 388, 87, '#9e38ff')
    glow(452, 196, 68, '#ba52ff')
    const w = 123 + beat * 14 + pulse * (boss ? 73 : 39)
    crest(g, 6, 239, 226, w, w, -t * 0.53, 0.94)
    if (pulse > 0) {
      g.globalAlpha = pulse * 0.66
      crest(g, boss ? 7 : 6, 239, 223, 166 + (1 - pulse) * 55, 166 + (1 - pulse) * 55, t * 1.4, boss ? 0.56 : 0.74)
    }
    for (let i = 0; i < (busy ? 6 : 13); i++) {
      const f = (i * 0.618 + t * 0.23) % 1
      g.globalAlpha = 0.78 * Math.sin(f * Math.PI)
      glow(222 + Math.sin(31 * i + t * 0.65) * 174, 426 - f * 309, 6 + (i % 7), '#cb77ff')
    }
    for (let i = 0; i < (busy ? 3 : 7); i++) {
      const f = (t * 0.46 + i * 0.393) % 1
      g.globalAlpha = 0.62 * Math.sin(f * Math.PI)
      glow(1006 + f * 141, 1618 + f * 60 + 6 * Math.sin(7 * i + t * 2), 4 + (i % 4), '#c0f8ff')
    }
    g.restore()
    for (let i = 0; i < plants.length; i++) {
      const [x, y, size, k] = plants[i],
        wind = Math.sin(t * 1.65 + x * 0.011 + y * 0.005) + 0.32 * Math.sin(3.2 * t + i)
      sprite(k, x, y, size, size, wind * 0.104, 0.96, 0.88)
    }
    if (reduced) return
    for (let i = 0; i < (busy ? 2 : trees.length); i++) {
      const [x, y, dx, dy] = trees[i],
        q = (i * 0.38 + t * (0.119 + 0.013 * i)) % 1,
        a = i * 3 + q * 9
      sprite(
        2,
        x + dx * q + 38 * Math.sin(a),
        y + q * dy,
        31,
        27 * (0.32 + 0.68 * Math.abs(Math.sin(a))),
        a * 0.8,
        0.87 * Math.sin(q * Math.PI),
      )
    }
    for (let i = 0; i < (busy ? 4 : flies.length); i++) {
      const [x, y] = flies[i],
        a = i * 3 + t * 0.92,
        u = x + 44 * Math.sin(a),
        v = y + 22 * Math.cos(a * 1.48),
        light = 0.51 + 0.44 * Math.sin(t * 2.85 + i * 9)
      g.save()
      g.globalCompositeOperation = 'lighter'
      g.globalAlpha = light * 0.78
      glow(u, v, 23, '#ffc530')
      g.restore()
      sprite(3, u, v, 22, 19 + 3 * Math.sin(22 * t + i), Math.cos(a) * 0.4, 0.58 + light * 0.4)
    }
  }
  return {
    draw,
    reset() {
      wave = prev = flash = 0
      boss = false
    },
  }
}

const oakDoor = new Image(),
  gateViews = new WeakMap()
oakDoor.src = 'watch-art:217cd66afcffd3388b60.webp'
function gateState(A) {
  let v = gateViews.get(A)
  if (!v) {
    v = { hp: A.lives, shield: A.shield || 0, time: 0, hit: 0, guard: 0, heal: 0, loss: 0, repair: 0 }
    gateViews.set(A, v)
  }
  return v
}
function gateChange(A, blocked = false) {
  const v = gateState(A),
    hp = A.lives,
    shield = A.shield || 0
  if (v.hp > hp) {
    v.loss = v.hp - hp
    v.hit = 1
  }
  if (hp > v.hp) {
    v.heal = 1
    v.repair = hp - v.hp
  }
  if (shield !== v.shield || blocked) v.guard = 1
  v.hp = hp
  v.shield = shield
}
function gateArch(g) {
  g.beginPath()
  g.moveTo(-76, 99)
  g.lineTo(-76, -29)
  g.lineTo(-70, -62)
  g.bezierCurveTo(-52, -116, 52, -116, 70, -62)
  g.lineTo(76, -29)
  g.lineTo(76, 99)
  g.closePath()
  g.clip()
}
function gateDraw(g, A, dt) {
  if (!oakDoor.naturalWidth) return
  const v = gateState(A),
    hp = A.lives
  v.time += dt
  const quiet = gateQuiet,
    crit = hp <= 5 && hp > 0,
    pulse = quiet ? 0.5 : 0.5 + 0.5 * Math.sin(v.time * 0.005)
  const impact = v.hit,
    guard = v.guard,
    heal = v.heal
  v.hit = Math.max(0, impact - dt / 570)
  v.guard = Math.max(0, guard - dt / 640)
  v.heal = Math.max(0, heal - dt / 810)
  const shock = quiet ? 0 : Math.sin((1 - impact) * 32) * 5 * impact ** 3
  g.save()
  g.translate(activeTrail ? zD : 576, activeTrail ? 1875 : 1832)
  if (activeTrail) g.scale(0.99, 1.03)
  g.save()
  gateArch(g)
  if (hp > 0) {
    g.fillStyle = '#231714'
    g.fillRect(-80, -110, 160, 214)
  }
  if (hp > 0 || impact > 0) {
    g.save()
    g.translate(shock, hp > 0 ? 0 : 205 * (1 - impact) ** 2)
    const damage = hp <= 10 ? 1 : 0
    if (damage < 1) g.drawImage(oakDoor, 0, 0, 256, 352, -84, -112, 168, 219)
    if (damage > 0) {
      g.globalAlpha = damage
      g.drawImage(oakDoor, 256, 0, 256, 352, -84, -112, 168, 219)
      g.globalAlpha = 1
    }
    g.restore()
  }
  function wash(c, a) {
    if (a > 0) {
      g.globalAlpha = a
      g.fillStyle = c
      g.fillRect(-80, -110, 160, 214)
      g.globalAlpha = 1
    }
  }
  if (crit) wash('#ff3910', 0.06 + 0.105 * pulse)
  wash('#ff642a', impact ** 4 * 0.45)
  wash('#74ffb2', heal * 0.24)
  wash('#51dfff', guard * 0.3)
  g.restore()
  function art(img, n, x, y, size, alpha, angle = 0) {
    if (!img.naturalWidth || alpha <= 0) return
    const c = img.naturalWidth / 3
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.globalAlpha = Math.min(1, alpha)
    g.drawImage(img, (n % 3) * c, Math.floor(n / 3) * c, c, c, -size / 2, -size / 2, size, size)
    g.restore()
  }
  if (hp > 0 && (A.shield > 0 || (guard > 0 && !impact))) {
    art(dawnArt, 4, 0, -5, 75 + guard * 31, 0.92)
    art(beaconArt, 4, 0, -5, 176 + (1 - guard) * 91, guard)
  }
  if (impact > 0 && !quiet) {
    const t = 1 - impact
    art(regalAtlas, 1, 0, -2, 75 + 155 * t, 0.86 - 1.8 * t)
    for (let j = 0; j < (v.loss >= 4 ? 8 : 4); j++) {
      const dx = (j % 2 ? 1 : -1) * (45 + 13 * j)
      art(regalAtlas, 2, dx * t, t * (190 * t - 135 - j * 12), 19 + (j % 3) * 6, impact, j + t * 6)
    }
  }
  if (crit && !quiet)
    for (let j = 0; j < 3; j++) {
      const t = (v.time / 1070 + j / 3) % 1
      art(beaconArt, 6, (j % 2 ? -1 : 1) * (49 + j * 7), 58 - 131 * t, 31, 0.88 * Math.sin(t * Math.PI))
    }
  if (heal > 0) {
    const t = 1 - heal
    art(dawnArt, 8, 0, -3, 139 + 57 * t, heal)
    art(beaconArt, 6, 0, -16, 109, heal)
    g.globalAlpha = Math.min(1, heal * 3)
    g.textAlign = 'center'
    g.font = 'bold 42px Georgia'
    g.fillStyle = '#abffbe'
    g.strokeStyle = '#123326'
    g.lineWidth = 7
    g.strokeText('+' + v.repair, 0, -56 - 58 * t)
    g.fillText('+' + v.repair, 0, -56 - 58 * t)
  }
  g.restore()
}
const gateQuiet = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

function P8(A, e) {
  const old = gateState(A).hp
  gateLeak(A, e)
  gateChange(A, A.lives === old)
}
function gateLeak(A, e) {
  if (((e.escaped = !0), A.lives <= 0)) return
  if (e.brood) {
    ;((A.lives = 0), (A.breach = !0))
    return
  }
  const f = A.units.find((i) => i?.i === 39),
    r = f?.l[0] || 0
  let t = e.k === 3 ? 4 : 1
  if (A.shield) {
    let i = Math.min(t, A.shield)
    if (((A.shield -= i), (t -= i), !t)) return
  }
  const threat = Math.min(A.lives, t)
  if (((A.lastLeak = A.clock), f && r >= 2 && (A.rewinds || 0) < (r >= 5 ? 3 : r >= 3 ? 2 : 1))) {
    ;((A.rewinds = (A.rewinds || 0) + 1), gateCast(A, f))
    tally(A, 39, 'save', threat)
    return
  }
  ;(f &&
    r &&
    A.healedWave !== A.wave &&
    ((t = Math.max(0, t - (r >= 4 ? 2 : 1))), (A.healedWave = A.wave), gateCast(A, f)),
    f && t >= A.lives && !A.lastHeart && ((t = A.lives - 1), (A.lastHeart = !0), gateCast(A, f)),
    tally(A, 39, 'save', threat - Math.min(A.lives, t)),
    (A.lives = Math.max(0, A.lives - t)),
    (A.breach = !0))
}
function D8(A) {
  for (const e of A.units)
    if (e?.full) {
      const f = e.l[0]
      if (e.i === 36) {
        const r = e.credit
        ;(Me(A, e, A.breach && f ? 5 : [3, 5, 8, 11, 14, 20][f]),
          e.credit > r && ((e.goldAt = A.clock), pearlShot(A, e, e, 0, e, e.credit - r)))
      }
      e.i === 39 &&
        f >= 5 &&
        !A.breach &&
        (A.lives < 20 && tally(A, e.i, 'repair'), (A.lives = Math.min(20, A.lives + 1)))
    }
}
function a8(A, e, f) {
  const [r, t] = e.l,
    { color: i, d: o } = gA[e.i],
    n = e.shots,
    s = f[0]
  function v(g, l, c = !1, bonus = false) {
    ;(wA(A, e, g, i, -1, -1, bonus, (e.i === 32 || e.i === 35) && g !== s), V(A, e, g, l, c))
  }
  switch (e.i) {
    case 30: {
      let stopped = false
      if (r >= 2 && !e.gate) {
        const g = f.find((l) => l.k === 5 && l.hp < l.max / 2 && !l.brake)
        g && ((g.brake = 100), (stopped = g === s && !g.brood && !g.guard), hA(g, 15), (e.gate = !0))
      }
      if (n % (r >= 5 ? 3 : r >= 3 ? 4 : 5) === 0)
        for (const g of f.slice(0, r >= 5 ? 3 : 1))
          ((stopped ||= g === s && !g.brood && !g.guard), hA(g, r >= 4 ? 18 : r ? 11 : 7))
      for (const g of f.slice(0, t >= 2 && n % 5 === 0 ? (t >= 5 ? 99 : t >= 4 ? 5 : 2) : 1))
        v(g, o * (t >= 5 && n % 5 === 0 ? 1.5 : 1), false, g === s && stopped)
      break
    }
    case 31: {
      e.harpoonX = s.x
      const g = f.slice(0, [1, 2, 4, 6, 6, 99][t]),
        l = r && n % (r >= 5 ? 2 : r >= 3 ? 3 : 4) === 0
      l && hA(s, r >= 4 ? 30 : 12)
      for (const c of g)
        (r >= 2 && c.k === 5 && c.hp < c.max / 2 && hA(c, 28),
          (t >= 4 || (t >= 2 && c === g.at(-1))) && df(c, t >= 4 ? 0.35 : 0.25, A.clock + 80),
          v(c, o * (t >= 5 ? 1.5 : 1) * (l && r >= 5 && c === s ? 3 : 1) * (c === s ? 1 : 0.73)))
      break
    }
    case 32: {
      e.sabreX = s.x
      const g = t >= 2 && n % (t >= 5 ? 2 : t >= 3 ? 3 : 4) === 0
      for (const l of f.slice(0, g ? (t >= 5 ? 99 : 8) : t >= 4 ? 6 : t ? 4 : 2))
        (v(l, o * (g && t >= 5 ? 1.8 : 1) * (f.length === 1 && r ? (r >= 3 ? 2 : 1.35) : 1), r >= 4),
          r >= 2 && [3, 5, 6].includes(l.k) && (V(A, e, l, o, !0), r >= 5 && V(A, e, l, 2 * o, !0)))
      break
    }
    case 33: {
      let g = e
      const l = f.slice(0, r >= 3 ? 7 : r ? 4 : 2)
      ;(l.forEach((c, P) => {
        ;(wA(A, g, c, i, -1, P), V(A, e, c, o * (P ? 0.78 : 1) * (r >= 5 ? 1 + 0.25 * P : 1)), (g = c))
      }),
        r >= 2 && (l.length > 1 || r >= 4) && (wA(A, g, s, i, -1, l.length), V(A, e, s, 2 * o)))
      break
    }
    case 34: {
      const g = s.hp >= s.max * (r >= 3 ? 0.8 : 1),
        l = s.hp < s.max * (t >= 3 ? 0.45 : 0.3)
      let c = o * (r && g ? 1.6 : 1) * (t && l ? 1.5 : 1)
      for (const P of f.slice(0, t >= 5 ? 6 : t >= 2 ? 2 : 1)) {
        const D = P.hp
        if ((v(P, c), P.hp > 0 || ((c = Math.max(0, c - D) * (t >= 4 ? 2 : 1)), !c))) break
      }
      if (r >= 2 && g)
        for (const P of f.slice(1, r >= 5 ? 6 : 4))
          (v(P, o * (r >= 5 ? 1.3 : 0.7)), r >= 4 && ((P.bleed = 60), (P.cut = e)))
      break
    }
    case 35: {
      e.tailX = s.x
      const g = e.prev == null || A.clock - e.prev >= gA[e.i].cd + 10 || e.ready || (r >= 3 && A.clock >= e.alarm)
      ;((e.prev = A.clock), (e.ready = !1), g && (e.alarm = A.clock + 80))
      for (const l of f.slice(0, g && r >= 5 ? 99 : t >= 4 ? 4 : t ? 2 : 1))
        (g && r >= 2 && hA(l, 14),
          v(
            l,
            o *
              (g && r ? [1, 1.6, 1.6, 1.6, 2.5, 3.5][r] : 1) *
              (l === s || (g && r >= 5) ? 1 : t >= 4 ? 0.65 : 0.5),
            false,
            g,
          ),
          l.hp <= 0 && t >= 2 && ((e.rush = A.clock + 40), t >= 5 && (e.ready = !0)))
      break
    }
    case 38: {
      const [g, l] = st(e)
      v(s, o)
      for (const c of f)
        (t >= 5 || (c.d >= g && c.d <= l)) &&
          (t >= 2 && n % (t >= 4 ? 2 : 3) === 0 && ((c.brake = 60), (c.shield = 0)),
          t && v(c, o * (t >= 5 ? 2.5 : t >= 3 ? 1.8 : 1.2)))
      break
    }
  }
}
function Vr(A, e, f, r) {
  let t = 0
  for (const i of le(A, e))
    i.acid > 0 &&
      t < f &&
      (e.i === 46 && t === 0 && ((e.cleanAt = A.clock), (e.cleanTo = i.p)),
      tally(A, e.i, 'clean'),
      (i.acid = 0),
      t++,
      (i.ward = Math.max(i.ward || 0, A.clock + r)),
      wA(A, e, i),
      (A.wasCleaned = !0))
  return t
}
function vi(A, e, world) {
  const f = A.l[0]
  ;((e.toxic = A), (e.venom = f ? 100 : 80), (e.dose = Math.min(f >= 5 ? 4 : f >= 2 ? 2 : 1, e.dose + 1)))
  if (e.fire) flashDose(world, A, e)
}
function Uo(A) {
  const e = st(A)[1]
  return (A.whirl ??= Object.assign(LA(e - 50), { d: e - 50 }))
}
function B8(A) {
  const e = A.clock
  for (const t of A.units) t && (t.tea = 0)
  if (A.units.some((t) => t?.i === 48))
    for (const t of A.enemies)
      ((t.samples ??= Array(40).fill(t.hp)),
        (t.recent = Math.max(0, t.samples[e % 40] - t.hp)),
        (t.samples[e % 40] = t.hp))
  for (const t of A.units)
    if (t && t.i >= 40) {
      const [i, o] = t.l
      if (t.i === 49) {
        const n = le(A, t),
          s = A.enemies.filter((g) => fA(g, t) <= cA(t)),
          v = i === 5 && e >= (t.refresh || 0)
        v && (t.refresh = e + 100)
        for (const g of n)
          (g.acid || v) &&
            (echoShot(A, t, g, true),
            fe(A, t, g.x),
            (A.wasCleaned = !0),
            g.acid && tally(A, t.i, 'clean'),
            (g.acid = 0),
            (g.fox = i >= 3 ? 0.4 : i ? 0.25 : 0.12),
            (g.foxEnd = e + 60))
        if (o && e >= (t.seal || 0)) {
          const g = s.find((c) => c.shield > 0)
          g &&
            n.length &&
            ((g.shield = 0),
            (n[0].tdBoost = t.i),
            (n[0].boost = o >= 4 ? 1.5 : 1.3),
            (n[0].boostEnd = e + 80),
            fe(A, t, g.x),
            wA(A, t, g))
          const l = o >= 2 && s.find((c) => c.fire || c.venom || c.ice || c.curse)
          if (l)
            for (const c of s.filter((P) => P !== l).slice(0, o >= 3 ? 5 : 2)) {
              let P = 3
              ;(l.fire && (he(A, l.hot, c), P--),
                l.venom && ((c.venom = l.venom), (c.toxic = l.toxic), (c.dose = l.dose), P--),
                l.ice && ((c.ice = l.ice), P--),
                l.curse && P && (c.curse = l.curse))
            }
          if (o >= 5) for (const c of s) c.curse = 40
          ;(g || l || o >= 5) && (t.seal = e + (o >= 4 ? 40 : 100))
        }
      }
      if (
        t.i === 40 &&
        o &&
        e >= (t.clean || 0) &&
        Vr(A, t, o >= 3 ? 2 : 1, o >= 4 ? 80 : 0) &&
        ((t.clean = e + (o >= 2 ? 120 : 180)), o >= 5)
      )
        for (const n of A.enemies) fA(n, t) <= cA(t) && vi(t, n, A)
      if (t.i === 45) {
        const n = Uo(t),
          s = o >= 3 ? 210 : 140
        for (const v of A.enemies)
          Math.abs(v.d - n.d) < s &&
            (Te(A, v, o ? 0.3 : 0.15, 4),
            o >= 5 && ((v.wet = 60), A.t % 20 === 0 && V(A, t, v, 55)),
            i &&
              v.d > n.d &&
              !v.rescued &&
              !v.brood &&
              t.rescues < (i >= 4 ? 5 : i >= 2 ? 3 : 1) &&
              ((v.rescued = !0),
              t.rescues++,
              $e(v, v.d - (i >= 5 ? 250 : i >= 3 ? 170 : 100)),
              i >= 5 && V(A, t, v, 140),
              mA(A, n, gA[t.i].color, s)))
      }
      if (t.i === 46) {
        if (o)
          for (const n of le(A, t).slice(0, [0, 1, 2, 3, 3, 10][o])) n.tea = [0, 0.08, 0.12, 0.12, 0.18, 0.25][o]
        e >= (t.clean || 0) &&
          Vr(A, t, i >= 5 ? 10 : i >= 3 ? 2 : 1, i >= 4 ? 100 : i >= 2 ? 40 : 0) &&
          (t.clean = e + (i >= 5 ? 40 : i ? 80 : 120))
      }
      if (t.i === 47 && e >= (t.charge || 0)) {
        const n = le(A, t)
          .filter((s) => ![4, 6, 16].includes(s.i))
          .slice(0, [1, 2, 3, 4, 4, 10][o])
        if (n.length) {
          ;((t.charge = e + (o >= 5 || i >= 5 ? 60 : 120)), fe(A, t, n[0].x))
          for (const s of n)
            ((s.charged = t),
              o >= 2 && ((s.song = o >= 4 ? 0.25 : 0.15), (s.songEnd = e + (o >= 4 ? 80 : 60))),
              wA(A, t, s))
        }
      }
    }
  const r = A.units.find((t) => t?.i === 49 && t.l[0] >= 2)
  if (r && A.wasCleaned)
    for (const t of A.units)
      t && !ke(t.i) && ((t.fox = r.l[0] >= 3 ? 0.4 : 0.25), (t.foxEnd = e + (r.l[0] >= 4 ? 80 : 40)))
  A.wasCleaned = !1
}
function b8(A, e, f) {
  if (A.sharing || !e.chain || e.chain.until <= A.clock) return
  const { hero: r, list: t } = e.chain
  if (A.units[r.p] !== r) return
  const i = r.l[0]
  A.sharing = !0
  for (const o of t)
    if (o !== e && o.hp > 0) {
      const n = i >= 2 ? Math.max(0, f - e.hp) : 0
      V(A, r, o, Math.min(f, e.hp) * [0.12, 0.25, 0.25, 0.35, 0.5, 0.5][i] + n, !0, !1)
    }
  A.sharing = !1
}
function H8(A, e, f) {
  const r = e.charged
  if (!r || A.units[r.p] !== r) return
  tally(A, r.i, 'charge')
  e.charged = null
  const t = r.l[0],
    i = gA[e.i].d
  return (
    t >= 2 && A.echoes.push({ h: r, q: f, at: A.clock + 8, damage: i * (t >= 4 ? 1.2 : 0.75), area: t >= 5 }),
    i * (t >= 3 ? 1.2 : t ? 0.8 : 0.4)
  )
}
function u8(A, e, f, pinned) {
  const [r, t] = e.l,
    { d: i, color: o } = gA[e.i],
    n = e.shots,
    s = A.clock
  let v = f[0]
  const g = (l, c, P = !1) => {
    ;(wA(A, e, l, o), V(A, e, l, c, P))
  }
  switch (e.i) {
    case 40:
      for (const l of f.slice(0, r >= 4 ? 3 : 1))
        (vi(e, l, A), g(l, i), r >= 5 && l.dose >= 4 && ((l.dose = 1), V(A, e, l, 65, !0)))
      break
    case 41: {
      e.pollenX = v.x
      const l = f.slice(0, r >= 3 ? 5 : r >= 2 ? 4 : 2)
      for (const [c, P] of l.entries())
        (pearlShot(A, e, P, c, c ? l[c - 1] : e),
          r && c === 1 && Te(A, P, 0.15, 40),
          (c === 3 || (r >= 5 && n % 3 === 0)) && hA(P, r >= 4 ? 20 : 10),
          g(P, i * (c === 0 || t >= 4 ? 1 : c === 1 && t ? 0.7 : 0.5)))
      t >= 2 &&
        l.length > 1 &&
        (pearlShot(A, e, v, l.length, l.at(-1)), g(v, i * (t >= 5 ? 0.75 * l.length : t >= 3 ? 1 : 0.5)))
      break
    }
    case 42: {
      const l = e.before == null ? 1e3 : s - e.before,
        c = l >= gA[e.i].cd + 12 || (t && n % (t >= 3 ? 2 : t >= 2 ? 3 : 4) === 0)
      if (c && r >= 2) for (const P of f) hA(P, 20)
      for (const P of f.slice(0, c && r >= 5 ? 99 : c && r >= 3 ? 3 : 1))
        g(
          P,
          i *
            (c ? (r >= 5 ? 3.5 : r && l >= (r >= 4 ? 40 : 80) ? 3 : 2) : 1) *
            (t >= 2 && [3, 5, 6].includes(P.k) ? (t >= 4 ? 1.7 : 1.3) : 1),
        )
      ;(c && t >= 5 && g(v, i * 2), (e.before = s))
      break
    }
    case 43: {
      !pinned && !e.order && (v = f.reduce((c, P) => (c.hp / c.max <= P.hp / P.max ? c : P)))
      const l = r && v.hp / v.max < (r >= 3 ? 0.6 : 0.4)
      if (
        (g(v, i * (l ? (r >= 5 ? 3 : 2) : 1), !!l && r >= 5),
        v.hp <= 0 && (r >= 2 && s >= (e.quick || 0) && ((e.quick = s + (r >= 4 ? 20 : 60)), (e.instant = !0)), t))
      ) {
        const c = Vr(A, e, t >= 3 ? 2 : 1, 0)
        if (t >= 2 && (c || t >= 5)) for (const P of le(A, e)) P.ward = s + (t >= 4 ? 100 : 60)
      }
      break
    }
    case 44: {
      f = f.slice().sort((P, D) => +!!D.brood - +!!P.brood)
      const l = f.slice(0, [2, 3, 5, 6, 6, 99][t]),
        c = { list: l, hero: e, until: s + 55 }
      for (const P of l)
        ((P.chain = c),
          t >= 2 && Te(A, P, t >= 4 ? 0.35 : 0.25, 55),
          r >= 5 && (P.curse = 60),
          t >= 5 && V(A, e, P, 60, !0, !1))
      g(v, i)
      break
    }
    case 45: {
      const l = Uo(e)
      if (t >= 2 && s >= (e.gather || 0) && f.length > 1) {
        e.gather = s + (t >= 4 ? 80 : 120)
        for (const c of f.slice(0, t >= 4 ? 6 : 3)) $e(c, Math.max(c.d - 130, f.at(-1).d))
      }
      g(v, i)
      break
    }
    case 48: {
      !pinned &&
        !e.order &&
        (v = f.find((c) => c.brood) || f.reduce((c, P) => ((c.recent || 0) >= (P.recent || 0) ? c : P)))
      const l = v.recent || 0
      if (r && s >= (e.pull || 0)) {
        e.pull = s + (r >= 5 ? 60 : 100)
        for (const c of f.slice(0, r >= 3 ? 5 : 3))
          ($e(c, c.d - (r >= 3 ? 120 : 80)),
            r >= 5 && (c.curse = 60),
            r >= 2 && V(A, e, c, (c.recent || 0) * (r >= 4 ? 0.45 : 0.3), !0))
      }
      if ((g(v, i + l * 0.12), t && v.hp <= 0)) {
        const c = A.enemies
          .filter((P) => P.hp > 0 && (fA(P, e) <= cA(e) || (t >= 2 && [3, 5, 6].includes(P.k))))
          .sort((P, D) => D.max - P.max)
        for (let P = 0; P < (t >= 5 ? 6 : t >= 3 ? 4 : 2) && c.length; P++) {
          const D = c[P % c.length]
          ;(g(D, t >= 5 ? 128 : 64, t >= 4), D.hp <= 0 && c.splice(c.indexOf(D), 1))
        }
      }
      break
    }
  }
}
function wr(A, e, f) {
  ;((e.mute = Math.max(e.mute || 0, A.clock + f)),
    e.brood &&
      !e.brood.rage &&
      e.brood.clock >= 74 &&
      !(e.resist > A.clock) &&
      ((e.brood.clock = 35), (e.resist = A.clock + 160)),
    e.k === 5 && (e.brake = f))
}
function w8(A, e, f, pinned) {
  const [r, t] = e.l
  e.shots
  const i = A.clock,
    { d: o, color: n } = gA[e.i]
  let s = f[0]
  !pinned &&
    !e.order &&
    [52, 57, 62, 63].includes(e.i) &&
    f.some((l) => l.brood) &&
    ((f = f.slice().sort((l, c) => +!!c.brood - +!!l.brood)), (s = f[0]))
  const v = (l, c) => {
      ;(wA(A, e, l, n), V(A, e, l, c))
    },
    g = f.filter((l) => l.k === 4 || l.k === 5 || l.brood)
  switch (e.i) {
    case 50: {
      if (
        (!pinned && !e.order && (s = g[0] || f.find((c) => c.shield) || s),
        (e.daggerX = s.x),
        r && g.length && i >= (e.spell || 0))
      ) {
        e.spell = i + (r >= 3 ? 100 : 160)
        for (const c of g.slice(0, r >= 5 ? 99 : r >= 4 ? 4 : r >= 2 ? 2 : 1))
          (wr(A, c, [0, 24, 60, 60, 100, 120][r]), r >= 5 && (c.curse = 100))
      }
      let l = s.shield
      if (
        (t && (s.shield = Math.max(0, s.shield - s.max * 0.16 * (t >= 5 ? 1 : t >= 3 ? 0.5 : 0.2))),
        V(A, e, s, o, t >= 4),
        wA(A, e, s),
        l && !s.shield && t >= 2)
      )
        for (const c of ge(A, s, 210).slice(0, t >= 5 ? 6 : 3)) v(c, o * 1.7)
      break
    }
    case 52:
    case 57: {
      const l = Pt(e)
      if (!l.length) break
      const c = yo(l, s)
      if (A.traps.filter((P) => P.u === e && !P.mini).length < Lo(e)) {
        const P = LA(c)
        ;(A.traps.push({ ...P, d: c, u: e }),
          e.i === 52 ? echoShot(A, e, A.traps.at(-1)) : dawnShot(A, e, A.traps.at(-1)),
          (e.trapAt = i),
          (e.trapX = P.x))
      }
      break
    }
    case 53:
      if (((e.pulseAt = i), (e.pulseX = s.x), r))
        for (const l of g.slice(0, r >= 2 ? 99 : 1)) wr(A, l, r >= 3 ? 80 : r >= 2 ? 40 : 20)
      for (const l of f) (r >= 5 && hA(l, 20), V(A, e, l, o))
      echoShot(A, e, e, false, false, cA(e))
      for (let l = 1; l <= (t >= 4 ? 2 : t ? 1 : 0); l++) A.pulses.push({ h: e, at: i + l * 20 })
      break
    case 61: {
      const l = li(e)
      ;(v(s, o), Math.abs(s.d - l) < 90 && mA(A, s, n, 80))
      break
    }
    case 62: {
      const l = f.slice(0, [1, 2, 2, 4, 4, 7][t])
      for (const c of l)
        ((!c.thorn || c.thorn.h !== e) && (c.thorn = { h: e, next: c.d + (r >= 3 ? 30 : 40) }),
          (c.thorn.end = i + (r >= 5 ? 120 : 60)),
          t && l.length > 1 && !c.bond && (c.bond = { h: e, other: c === s ? l[1] : s, end: i + 42 }),
          v(c, c === s ? o : o * 0.55))
      break
    }
    case 63: {
      const l = f.slice(0, [1, 2, 2, 3, 3, 6][t])
      for (const c of l) {
        ;(c !== s && t >= 4 && $e(c, c.d + Math.min(60, s.d - c.d)),
          chordStop(c, c === s ? (r >= 4 ? 40 : r ? 26 : 12) : 10, 3, i),
          r >= 2 && !c.release && (c.release = { h: e, at: i + c.stop }))
        const P = t >= 2 && l.length > 1 && l.some((D) => D !== c && fA(c, D) < 135)
        v(c, o * (P ? (t >= 5 ? 2.2 : 1.4) : c === s ? 1 : 0.45))
      }
      break
    }
    case 69:
      if (((e.bellX = (pinned || e.order ? s : g[0] || s).x), i >= (e.spell || 0))) {
        e.spell = i + (r >= 3 ? 80 : 140)
        for (const l of g.slice(0, r >= 5 ? 99 : r >= 2 ? 2 : 1)) wr(A, l, [18, 30, 30, 30, 80, 120][r])
        if (t) for (const l of f) Te(A, l, t >= 3 ? 0.3 : 0.15, 64)
        if (t >= 2)
          for (const l of le(A, e).slice(0, t >= 5 ? 10 : t >= 4 ? 4 : 2)) l.ward = i + (t >= 5 ? 120 : 60)
        e.ringAt = i
      }
      v(pinned || e.order ? s : g[0] || s, o)
      break
  }
}
function Q8(A, e, f) {
  const r = e.u,
    [t, i] = r.l,
    o = A.clock
  if (r.i === 52) {
    for (const n of t >= 5 && !e.mini ? [f, ...ge(A, f, 160)] : [f])
      (hA(n, e.mini ? (i >= 5 ? 20 : 10) : t ? 40 : 20),
        t >= 2 && ((n.exposed = o + 40), (n.expose = t >= 4 ? 1.4 : 1.25)),
        V(A, r, n, e.mini ? (i >= 5 ? 85 : 20) : t >= 3 ? 130 : 83))
    if (i >= 2 && !e.mini && A.traps.length < 36)
      for (const n of [-63, 68]) A.traps.push({ ...LA(e.d + n), u: r, d: e.d + n, mini: !0 })
    echoShot(A, r, e, false, true)
  } else {
    const n = t >= 3 ? 165 : 110
    for (const s of [f, ...ge(A, f, n)].slice(0, t ? 3 : 1))
      (Te(A, s, t >= 4 ? 0.4 : t ? 0.25 : 0.15, 45),
        i &&
          ((s.toxic = r),
          (s.venom = i >= 5 ? 120 : 60),
          (s.dose = i >= 5 ? 4 : i >= 3 ? 2 : 1),
          i >= 2 && df(s, i >= 4 ? 0.35 : 0.2, o + s.venom)),
        V(A, r, s, 81))
    ;(t >= 2 && (xf(A, r, e.d, n, 'honey', 80), (r.liquefied = !0)), dawnShot(A, r, e, 'burst'))
  }
}
function li(A) {
  return (A.wall ??= (st(A)[0] + st(A)[1]) / 2)
}
function d8(A) {
  const e = A.clock
  for (const f of A.enemies) {
    if (((f.marked = 1), f.release && f.release.at <= e)) {
      const { h: r } = f.release
      ;((f.release = null),
        (f.exposed = e + 60),
        (f.expose = r.l[0] >= 3 ? 1.3 : 1.2),
        r.l[0] >= 5 && V(A, r, f, 180))
    }
    if (f.thorn && f.thorn.end >= e) {
      const { h: r, next: t } = f.thorn,
        i = r.l[0]
      if (f.d >= t) {
        f.thorn.flash = e
        f.thorn.next = f.d + (i >= 3 ? 30 : 40)
        const o = (f.k === 5 && f.hp < f.max / 2) || (f.brood?.rage && f.brood.clock >= 82)
        V(A, r, f, 53 * [0.2, 0.35, 0.35, 0.35, 0.65, 1][i] * (o && i >= 2 ? 4 : 1), !0, !1)
      }
    } else f.thorn = null
    if (f.bond) {
      const { h: r, other: t, end: i } = f.bond,
        o = r.l[1]
      i <= e || t.hp <= 0 || t.escaped || fA(f, t) > 190
        ? ((f.bond = null), o >= 2 && (hA(f, o >= 4 ? 32 : 18), o >= 5 && V(A, r, f, 120)))
        : Te(A, f, 0.15, 3)
    }
  }
  for (const f of A.units)
    f &&
      ((f.extraRate = f.ext = f.watch = f.watchShots = 0),
      (f.bastion = null),
      (f.inspire = f.mentorUntil > e ? f.oldMentor : 1),
      (f.mirror = f.chorus = f.tutor = null))
  for (const f of A.units)
    if (f && f.i >= 50) {
      const [r, t] = f.l,
        i = le(A, f),
        o = A.enemies.filter((n) => n.hp > 0 && fA(f, n) <= cA(f))
      switch (f.i) {
        case 51: {
          const n = t >= 5 ? 99 : t >= 3 ? 4 : t ? 2 : 1
          t >= 2 && f.tracked?.some((g) => g.hp <= 0) && (f.spread = e + 60)
          const s = f.tracked || []
          f.tracked = o
            .slice()
            .sort((g, l) => +!!l.brood - +!!g.brood)
            .slice(0, n + (f.spread > e ? (t >= 4 ? 4 : 2) : 0))
          const v = f.tracked[0] !== s[0] ? f.tracked[0] : f.tracked.find((g, l) => g !== s[l] && !s.includes(g))
          ;(v && ((f.markAt = e), (f.markX = v.x), echoShot(A, f, v)),
            f.tracked.forEach((g, l) => {
              ;((g.marked = l
                ? t >= 5
                  ? 1.22
                  : 1.08
                : r >= 5
                  ? 1.55
                  : r >= 3
                    ? 1.35
                    : r >= 2
                      ? 1.15 + 0.04 * Math.min(3, i.length)
                      : r
                        ? 1.15
                        : 1.08),
                r >= 4 && (g.crack = 3))
            }))
          break
        }
        case 54:
          if (i.length && A.t % 80 === 9) dawnShot(A, f, i[Math.floor(A.t / 80) % i.length], 'ally')
          for (const n of i)
            ((n.ext += r >= 3 ? 0.21 : r ? 0.14 : 0.06),
              (n.watch = r),
              (n.extraRate += t >= 3 ? 0.2 : t ? 0.1 : 0),
              (n.watchShots = t))
          break
        case 55:
          i[0] && (i[0].mirror = f)
          break
        case 56:
          if (t)
            for (const n of i) {
              const s = t >= 2 && e < A.lastLeak + 80
              if (
                (s || A.lives < (t >= 5 ? 21 : t >= 3 ? 16 : 10)) &&
                A.t % 80 === 9 &&
                n === i[Math.floor(A.t / 80) % i.length]
              )
                dawnShot(A, f, n, 'ally')
              ;(s || A.lives < (t >= 5 ? 21 : t >= 3 ? 16 : 10)) &&
                ((n.tdRescue = e), (n.extraRate += (t >= 4 ? 0.25 : 0.18) * (s ? 2 : 1)))
            }
          break
        case 58:
          if (t >= 2 && A.t % (t >= 5 ? 40 : t >= 3 ? 80 : 120) === 0) {
            o.length && (fe(A, f, o[0].x), dawnShot(A, f, o[0]))
            for (const n of o) (he(A, f, n), V(A, f, n, t >= 4 ? 150 : 66))
            mA(A, f, gA[f.i].color, cA(f))
          }
          break
        case 59:
          if (r >= 2 && A.t % 160 < (r >= 5 ? 160 : r >= 3 ? 100 : 60)) for (const n of i) n.ward = e + 2
          if (t && o.length && e >= (f.vine || 0)) {
            ;((f.vine = e + (t >= 4 ? 60 : 100)), fe(A, f, o[0].x))
            for (const n of o.slice(0, [0, 1, 3, 5, 5, 99][t]))
              (hA(n, t >= 5 ? 30 : 12), wA(A, f, n), t >= 5 && V(A, f, n, 100))
          }
          break
        case 60:
          if (t && A.t % 10 < (t >= 4 ? 10 : 3)) for (const n of i) n.acid && n.acid--
          if (e >= (f.ferry || 0)) {
            const n = A.units
              .filter((s) => s?.acid)
              .sort((s, v) => fA(f, v) - fA(f, s))
              .slice(0, r >= 5 ? 10 : r >= 4 ? 3 : r ? 2 : 1)
            if (n.length) {
              ;((f.ferry = e + (r >= 3 ? 100 : 160)), fe(A, f, n[0].x), (A.wasCleaned = !0))
              for (const s of n)
                (tally(A, f.i, 'clean'),
                  (s.acid = 0),
                  wA(A, f, s),
                  r >= 2 && ((s.borrow = e + 80), (s.borrowRate = Math.max(0.08, ...i.map((v) => v.extraRate)))))
              if (t >= 2) for (const s of t >= 5 ? i : n) s.nextPower = t >= 3 ? 2.2 : 1.7
            }
          }
          break
        case 61: {
          const n = li(f)
          if (t) for (const s of i) s.bastion = f
          e >= (f.renew || 0) && ((f.renew = e + 80), (f.blocks = [1, 2, 4, 6, 6, 99][r]), (f.broken = !1))
          for (const s of o)
            Math.abs(s.d - n) < 35 &&
              s.wall !== f &&
              f.blocks > 0 &&
              ((s.wall = f),
              f.blocks--,
              chordStop(s, r >= 4 ? 32 : r ? 20 : 10, 1, e),
              r >= 2 && !f.broken && ((s.brake = 60), (f.broken = !0)),
              r >= 5 && V(A, f, s, 180))
          break
        }
        case 64: {
          i.sort((s, v) => v.paid - s.paid)
          const n = t >= 5 ? i : [i[t ? Math.floor(A.t / (t >= 3 ? 40 : 80)) % i.length : 0]]
          for (const s of n)
            s &&
              (A.t % (t >= 3 && t < 5 ? 40 : 80) === 9 && chordShot(A, f, s),
              (s.tutor = f),
              (s.inspire = 1 + [0.12, 0.22, 0.22, 0.32, 0.32, 0.5][r]),
              t >= 2 && ((s.oldMentor = s.inspire), (s.mentorUntil = e + (t >= 4 ? 200 : 120))))
          break
        }
        case 65:
          i.sort((n, s) => s.paid - n.paid)
            .slice(0, t >= 4 ? 5 : t ? 3 : 1)
            .forEach((n, s) => {
              ;((n.chorus = f), (n.solo = s === 0))
            })
          break
        case 66:
          i.forEach((n, s) => {
            if (A.t % 80 === 9 && s < Math.max(r >= 3 ? 2 : 1, t >= 4 ? 3 : 1)) beaconShot(A, f, n)
            ;(s < (r >= 3 ? 2 : 1) &&
              ((n.tdSpeed = e),
              (n.extraRate += r >= 5 ? 0.22 : r >= 2 && A.t % 160 < (r >= 4 ? 80 : 40) ? 0.18 : r ? 0.1 : 0.06)),
              t &&
                s < (t >= 4 ? 3 : 1) &&
                ((n.ext += t >= 5 ? 0.2 : t >= 3 ? 0.12 : 0.05), t >= 2 && (n.sight = e + 2)))
          })
          break
        case 67:
          if (e >= (f.clean || 0)) {
            const n = i.filter((s) => s.acid)
            if (n.length) {
              ;((f.clean = e + (r >= 3 ? 80 : 120)), (A.wasCleaned = !0), (f.cleanAt = e), (f.cleanTo = n[0].p))
              for (const s of n.slice(0, r ? 2 : 1)) (tally(A, f.i, 'clean'), (s.acid = 0), beaconShot(A, f, s))
              if (r >= 2) for (const s of r >= 5 ? i : n.slice(0, 2)) s.yas = e + (r >= 4 ? 100 : 40)
            }
          }
          break
        case 68:
          if (
            (A.lives < 20 &&
              !A.repaired &&
              (tally(A, f.i, 'repair'),
              A.lives++,
              (A.repaired = !0),
              (f.repairAt = A.clock),
              beaconShot(A, f, LA(ee), 'repair')),
            r &&
              f.lastWave !== A.wave &&
              ((f.lastWave = A.wave), !f.bandage || r >= 4 || (r >= 2 && A.wave - f.bandage >= 2)))
          ) {
            f.bandage = A.wave
            for (const n of i.slice(0, r >= 5 ? 10 : r >= 3 ? 2 : 1)) n.band = !0
          }
          if (t)
            for (const n of A.enemies)
              n.d > ee - (t >= 3 ? 400 : 240) &&
                Te(A, n, t >= 5 ? 0.4 : t >= 4 ? 0.3 : t >= 2 && A.lives < 10 ? 0.25 : 0.15, 3)
          break
      }
    }
  for (const f of A.pulses)
    if (f.at === e && A.units[f.h.p] === f.h) {
      const r = f.h,
        t = r.l[1]
      r.pulseAt = e
      const i = A.enemies.find((o) => o.hp > 0 && fA(r, o) <= cA(r))
      ;(i && (r.pulseX = i.x), echoShot(A, r, r, false, false, cA(r)))
      for (const o of A.enemies)
        fA(r, o) <= cA(r) && (t >= 2 && (o.crack = 80), V(A, r, o, 129 * (t >= 5 ? 1.2 : t >= 3 ? 0.7 : 0.4)))
    }
  A.pulses = A.pulses.filter((f) => f.at > e)
}
function X8(A, e, f) {
  if (f.band) return (beaconShot(A, f, f, 'block'), (f.band = !1), tally(A, 68, 'guard'), !0)
  if (f.tyra > 0) return (dawnShot(A, f, f, 'block'), f.tyra--, tally(A, 58, 'guard'), !0)
  let ivy,
    r = 50
  for (const t of A.units)
    if (t && fA(t, f) <= cA(t)) {
      const [i, o] = t.l
      if (t.i === 55 && o && A.clock >= (t.decoy || 0)) {
        if (
          (tally(A, t.i, 'guard'),
          (t.decoy = A.clock + (o >= 3 ? 60 : 140)),
          (t.mirrorAt = A.clock),
          (t.mirrorX = e.x),
          dawnShot(A, t, e),
          o >= 2)
        )
          for (const n of o >= 5 ? A.enemies.filter((s) => fA(s, t) <= cA(t)) : [e, ...ge(A, e, 155).slice(0, 2)])
            ((n.exposed = A.clock + 60), (n.expose = o >= 5 ? 1.25 : 1.18), V(A, t, n, o >= 4 ? 170 : 70))
        return !0
      }
      if (t.i === 58 && A.clock >= (t.protect || 0)) {
        ;(tally(A, t.i, 'guard'),
          (t.protect = A.clock + (i >= 3 ? 60 : i ? 100 : 160)),
          fe(A, t, f.x),
          dawnShot(A, t, f, 'ally'),
          o && he(A, t, e))
        for (const n of le(A, t)) (i >= 2 && (n.tyra = i >= 4 ? 2 : 1), i >= 5 && (n.wait = 0))
        return !0
      }
      if ((t.i === 59 && ((ivy = t), (r = Math.min(r, i >= 4 ? 12 : i ? 25 : 35))), t.i === 67 && o)) {
        if (o >= 2 && (f.spared || 0) < (o >= 5 ? 3 : o >= 4 ? 2 : 1))
          return (
            tally(A, t.i, 'guard'),
            (f.spared = (f.spared || 0) + 1),
            (t.cleanAt = A.clock),
            (t.cleanTo = f.p),
            beaconShot(A, t, f),
            !0
          )
        r = Math.min(r, o >= 3 ? 30 : 40)
      }
    }
  if (ivy) {
    tally(A, ivy.i, 'guard')
    fe(A, ivy, f.x)
    dawnShot(A, ivy, f, 'ally')
  }
  return ((f.acid = r), !1)
}
function p8(A, e, f) {
  const r = f[0],
    t = e.shots,
    i = gA[e.i].d
  if (!r || !i) return
  const o = (n, s, v) => {
    s.hp > 0 && (wA(A, n, s), V(A, n, s, i * v))
  }
  if (e.bastion) {
    const n = e.bastion,
      s = n.l[1],
      v = LA(li(n)),
      g = (r.x - e.x) * (v.x - e.x) + (r.y - e.y) * (v.y - e.y)
    if (
      (fA(v, r) <= 160 ||
        (g > 0 &&
          g <= fA(r, e) ** 2 &&
          Math.abs((r.x - e.x) * (v.y - e.y) - (r.y - e.y) * (v.x - e.x)) < 110 * fA(r, e))) &&
      (o(n, r, s >= 3 ? 0.25 : 0.12), s >= 2)
    )
      for (const l of f.slice(1, s >= 5 ? 7 : s >= 4 ? 4 : 2)) o(n, l, s >= 5 ? 1 : 0.65)
  }
  if (e.watchShots >= 2 && t % (e.watchShots >= 4 ? 3 : 5) === 0)
    for (const n of f.slice(1, e.watchShots >= 5 ? 7 : 3)) o(e, n, 0.7)
  if (
    (e.tutor?.l[0] >= 2 && t % (e.tutor.l[0] >= 4 ? 3 : 5) === 0 && o(e.tutor, r, e.tutor.l[0] >= 5 ? 1 : 0.6),
    e.mirror)
  ) {
    const n = e.mirror,
      s = n.l[0]
    if (t % [6, 5, 3, 3, 2, 2][s] === 0) {
      let v = !1
      for (const g of f.slice(0, s >= 5 ? 3 : 1))
        (!v && g.hp > 0 && (tally(A, n.i, 'copy'), (n.mirrorAt = A.clock), (n.mirrorX = g.x), (v = !0)),
          s >= 2 && ([3, 9, 29].includes(e.i) ? he(A, n, g) : [2, 40].includes(e.i) ? Rf(A, e, g) : Ze(g, 18)),
          o(n, g, [0.35, 0.5, 0.5, 0.8, 0.8, 1.2][s]))
    }
  }
  if (e.chorus) {
    const n = e.chorus,
      [s, v] = n.l
    if (
      (e.solo &&
        t % (s >= 4 ? 2 : s ? 3 : 4) === 0 &&
        (r.hp > 0 && fe(A, n, r.x), r.hp > 0 && tally(A, n.i, 'copy'), o(n, r, s >= 3 ? 1 : s ? 0.65 : 0.4)),
      e.solo && s >= 2 && Math.max(...e.l) >= 2 && A.clock >= (n.copy || 0))
    ) {
      ;((n.copy = A.clock + (s >= 5 ? 100 : 200)), f.some((l) => l.hp > 0) && fe(A, n, r.x))
      const g = f.filter((l) => l.hp > 0)
      g.length && (tally(A, n.i, 'copy'), kr(A, e, g, !0))
    }
    if (
      v &&
      t % (v >= 5 ? 3 : v >= 3 ? 4 : 5) === 0 &&
      (r.hp > 0 && fe(A, n, r.x),
      r.hp > 0 && tally(A, n.i, 'copy'),
      o(n, r, 0.65),
      (n.voices = (n.voices || []).filter((g) => g.at > A.clock - 40 && g.p !== e)),
      n.voices.push({ p: e, at: A.clock }),
      v >= 2 && n.voices.length >= 3)
    ) {
      for (const g of A.enemies) fA(g, n) <= cA(n) && (g.curse = 60)
      n.voices = []
    }
  }
}
function C8(A) {
  const e = A.units.find((i) => i?.i === 56 && i.full)
  if (!e || A.t < (e.l[0] ? 140 : 200) || (A.breach && e.l[0] < 5)) return
  const f = e.l[0],
    r = A.lives,
    t = A.shield || 0
  ;(A.lives === 20 && f >= 2
    ? (A.shield = Math.max(A.shield || 0, Math.min(f >= 4 ? 3 : 1, (A.shield || 0) + 1)))
    : (A.lives = Math.min(20, A.lives + (f >= 5 ? 3 : f >= 3 ? 2 : 1))),
    tally(A, e.i, 'repair', A.lives - r),
    tally(A, e.i, 'wall', (A.shield || 0) - t),
    (A.lives > r || (A.shield || 0) > t) && ((e.repairAt = A.clock), dawnShot(A, e, LA(ee), 'gate')))
}
function y8(A) {
  if (((A.lines = A.lines.filter((f) => ++f.age < 6)), A.phase !== 'fight')) return
  let e = si[A.wave - 1]
  ;(A.spawn < e.length && A.t % (Math.max(10, 21 - A.wave) - A.level) === 0 && mo(A, +e[A.spawn++]),
    A.t++,
    A.clock++,
    (A.fx = A.fx.filter((f) => --f.ticks > 7)))
  for (let f of A.enemies.slice()) r8(A, f)
  if (((A.enemies = A.enemies.filter((f) => !f.escaped).sort((f, r) => r.d - f.d)), A.lives <= 0)) {
    A.phase = 'lost'
    return
  }
  ;(g8(A), d8(A), B8(A), o8(A), f8(A), t8(A), l8(A), i8(A), !A.enemies.length && A.spawn === e.length && n8(A))
}
function $e(A, e) {
  if (A.brood) {
    Ze(A, 18)
    return
  }
  ;((A.d = Math.max(0, e)), Object.assign(A, LA(A.d)))
}
function L8(A, e, f, pinned) {
  let [r, t] = e.l,
    { d: i, color: o } = gA[e.i],
    n = e.shots,
    s = f[0],
    v = (P) => [3, 5, 6].includes(P.k)
  ;(!pinned && !e.order && e.i === 12 && (s = f.reduce((P, D) => (Uf[D.k] > Uf[P.k] ? D : P))),
    e.i === 12 && r >= 4 && f[0].d >= ee * 0.75 && (s = f[0]),
    !pinned && !e.order && e.i === 13 && (s = f.reduce((P, D) => (P.hp / P.max <= D.hp / D.max ? P : D))),
    !pinned && !e.order && e.i === 14 && (s = f.reduce((P, D) => (P.max >= D.max ? P : D))))
  let g = f.filter((P) => P !== s),
    l = [s, ...g]
  ;((e.focus = e.target === s.id ? e.focus + 1 : 0), (e.target = s.id))
  function c(P, D, H = !1) {
    ;(wA(A, e, P, o), V(A, e, P, D, H))
  }
  switch (e.i) {
    case 10:
      c(s, i * (r ? 1.2 : 1) * (r >= 2 && s.k === 3 ? 1.4 : 1) * (r >= 5 && n % 3 === 0 ? 3 : 1), r >= 4)
      for (let [P, D] of g.slice(0, [0, 1, 2, 4, 4, 99][t]).entries())
        c(D, i * (t >= 5 ? 1 : t >= 4 ? 0.8 : t >= 3 ? 0.5 : P ? 0.35 : 0.4))
      break
    case 11: {
      let P = t >= 5 ? 99 : t >= 3 ? 3 : t ? 2 : 1
      if (t >= 2 && n % (t >= 4 ? 2 : 3) === 0) {
        mA(A, e, o, cA(e))
        for (let D of f.slice(0, t >= 5 ? 99 : 3)) hA(D, 12)
      }
      for (let D of f.slice(0, P)) {
        let H = D === s && r >= 2 && n % (r >= 4 ? 3 : 5) === 0 ? D.hp * (r >= 5 ? 0.06 : 0.03) : 0
        c(
          D,
          i * (t >= 5 ? 1.5 : 1) * (r && D === s ? 1 + Math.min(r >= 3 ? 1 : 0.5, 0.1 * e.focus) : 1) + H,
          r >= 5,
        )
      }
      break
    }
    case 12:
      for (let P of l.slice(0, [1, 2, 5, 5, 8, 99][t]))
        (r >= 2 && (P.brake = 50),
          c(
            P,
            i *
              [1, 0.65, 0.5, 0.7, 0.7, 1][t] *
              (r && P.k === 1 ? (r >= 3 ? 2 : 1.35) : 1) *
              (r >= 2 ? 2 : 1) *
              (r >= 5 && P.d >= ee * 0.75 ? 3 : 1),
          ))
      break
    case 13: {
      e.sniperX = s.x
      let P = s.hp / s.max,
        D = r >= 2 && !s.brood && P < [0, 0, 0.15, 0.15, 0.25, 0.4][r]
      ;(t &&
        ((s.bleed = t >= 4 ? 120 : 60), (s.cut = e), t >= 2 && !s.wound && (s.wound = { u: e, next: s.d + 60 })),
        c(
          s,
          D
            ? s.hp
            : i * (r && P < (r >= 3 ? 0.5 : 0.3) ? 1.5 : 1) * (r >= 2 && s.brood && P < 0.3 ? 1.7 : 1) +
                (r >= 5 && s.brood && P < 0.5 ? 100 : 0),
          D,
        ))
      break
    }
    case 14:
      ;(t && (A.tag = { k: s.k, until: A.clock + (t >= 3 ? 140 : 80), u: e }),
        c(
          s,
          i *
            (r && e.focus ? (r >= 3 ? 1.5 : 1.2) : 1) *
            (r >= 2 && v(s) && ((r >= 5 && e.focus) || n % (r >= 4 ? 3 : 4) === 0) ? (r >= 5 ? 3 : 2) : 1),
        ))
      break
    case 15: {
      let P = r && n % (r >= 3 ? 3 : 4) === 0
      for (let D of f.slice(0, t >= 5 ? 99 : t >= 3 ? 3 : 1))
        ((D.salt = Math.max(D.wet ? D.salt || 0 : 0, t)), (D.wet = 80), t >= 5 && (D.curse = 60))
      if (P)
        for (let D of f.slice(0, r >= 5 ? 99 : r >= 2 ? 3 : 1))
          ($e(D, D.d - (r >= 4 ? 85 : 35)), r >= 2 && (D.brake = 45), r >= 5 && V(A, e, D, 80))
      c(s, i)
      break
    }
    case 18: {
      if (A.clock >= (e.gravity || 0)) {
        e.gravity = A.clock + (r >= 4 ? 60 : 100)
        let P = f.slice(0, r >= 5 ? 99 : r >= 3 ? 10 : r ? 5 : 3),
          D = P[Math.floor(P.length / 2)].d
        arcShot(A, e, LA(D), 24, true)
        for (let H of P)
          (H.brood && V(A, e, H, 3 * i, !0),
            $e(H, Math.min(H.d + 60, Math.max(H.d - 190, D))),
            r >= 5 && (H.curse = 60))
        if (r >= 2) for (let H of P.slice(0, r >= 5 ? 99 : 8)) V(A, e, H, i * (r >= 5 ? 3.5 : 2.4))
      }
      if ((c(s, i), t))
        for (let P = 0; P < [0, 2, 4, 6, 6, 8][t]; P++) {
          let D = f[P % f.length]
          ;(t >= 2 && n % 3 === 0 && ((D.shield = 0), (D.crack = 80)),
            c(D, i * (t >= 4 ? 0.7 : 0.35) * (t >= 5 && n % 3 === 0 ? 2 : 1)))
        }
      break
    }
    case 19: {
      let P = t >= 2 && n % (t >= 4 ? 5 : 8) === 0,
        D = f.slice(0, [3, 6, 10, 10, 14, 99][r])
      wetChain(A, D)
      let H = e,
        hop = 0
      for (let u of D) {
        ;(wA(A, H, u, o, hop++),
          (H = u),
          P && ((u.shield = 0), t >= 5 && (u.curse = 60)),
          u.wet && (r >= 5 && hA(u, 12), u.spark || (blendHit(A, u, 2), (u.spark = 30))))
        let W =
          i *
          (P ? (t >= 5 ? 6 : 3.5) : 1) *
          (t && D.length === 1 ? (t >= 3 ? 3 : 2) : 1) *
          (u.wet && u.salt ? (u.salt >= 4 ? 1.5 : 1.2) : 1)
        ;(V(A, e, u, W), u.wet && r >= 2 && V(A, e, u, W * (r >= 3 ? 2 : 1)))
      }
      break
    }
  }
}
function m8(A, e) {
  let [f, r] = e.l,
    t = A.units.filter((n) => n && n !== e && fA(e, n) <= cA(e))
  if (f >= 5) for (let n of t) n.ward = A.clock + 2
  if (e.heal > A.clock) return
  e.heal = A.clock + (f >= 4 ? 60 : 120)
  let i = t.filter((n) => n.acid).slice(0, f >= 3 ? 99 : f ? 2 : 1)
  const o = i[0] ?? (r >= 2 ? t[0] : void 0)
  o && fe(A, e, o.x)
  for (let n of i) (tally(A, e.i, 'clean'), (n.acid = 0), f >= 2 && (n.ward = A.clock + 80), wA(A, e, n))
  if (r)
    for (let n of r >= 5 || (!i.length && r >= 2) ? t : i)
      (!i.includes(n) && tideEvent(A, e, n),
        (n.tdBoost = e.i),
        (n.boost = i.includes(n) ? (r >= 4 ? 1.4 : 1.2) : r >= 5 ? 1.35 : 1.12),
        (n.boostEnd = A.clock + (r >= 3 ? 120 : 60)))
}
const xo = (A) => Math.floor(A.best[0] / 2) + Math.floor(A.best[1] / 10),
  zt = (A) => xo(A) - A.ranks.reduce((e, f) => e + f, 0),
  $f = (A, e) => e % 3 === 0 || A.ranks[e - 1] >= 2
function At(A) {
  const e = { best: [0, 0], ranks: Array(9).fill(0) }
  if (
    !Array.isArray(A?.best) ||
    A.best.length !== 2 ||
    !A.best.every((f) => Number.isInteger(f) && f >= 0 && f <= 30)
  )
    return e
  if (((e.best = A.best.slice()), Array.isArray(A.ranks) && A.ranks.length === 9)) {
    const f = { best: e.best, ranks: A.ranks.slice() }
    if (f.ranks.every((r, t) => Number.isInteger(r) && r >= 0 && r <= 3 && (!r || $f(f, t))) && zt(f) >= 0)
      return f
  }
  return e
}
function U8(A, e) {
  return !$f(A, e) || zt(A) <= 0 || !(A.ranks[e] < 3) ? !1 : (A.ranks[e]++, !0)
}
const x8 = si.map((A) => Array.from(A, Number))
function Gi(A, e) {
  const f = e.view.phase === 'won' ? 30 : e.view.phase === 'ready' ? e.view.wave : Math.max(0, e.view.wave - 1)
  return e.test || f <= A.best[e.mode] ? !1 : ((A.best[e.mode] = f), !0)
}
const helpKeys = {
  buff: 'залпов с усилением',
  mark: 'попаданий по метке',
  charge: 'зарядов потрачено',
  clean: 'очищений',
  guard: 'защит от кислоты',
  repair: 'ОЗ ворот восстановлено',
  save: 'урона воротам предотвращено',
  wall: 'щита ворот создано',
  copy: 'повторных залпов',
}
function newEntry(id) {
  return { id, hp: 0, kills: 0, coins: 0, loot: 0, armor: 0 }
}
function initBook(w) {
  if (w.statsTD) return
  const partial = !!(w.clock || w.kills || (w.wave > 1 && !w.test))
  w.statsTD = {
    rows: {},
    wave: {},
    partial,
    num: w.phase === 'fight' ? w.wave : 0,
    missing: partial && w.phase === 'fight',
  }
  for (const u of w.units)
    if (u) {
      const row = (w.statsTD.rows[u.i] ??= newEntry(u.i))
      row.hp += u.damage || 0
    }
}
function tally(w, id, key, n = 1) {
  if (!n || id == null || !w.statsTD) return
  const b = w.statsTD
  const row = (b.rows[id] ??= newEntry(id)),
    entry = (b.wave[id] ??= newEntry(id))
  row[key] = (row[key] || 0) + n
  entry[key] = (entry[key] || 0) + n
}
function recordVolley(w, u, fast) {
  if (fast) tally(w, 7, 'buff')
  if (u.lunch) tally(w, 36, 'buff')
  if (u.scope) tally(w, 37, 'buff')
  if (u.time) tally(w, 39, 'buff')
  if (u.tea) tally(w, 46, 'buff')
  if (u.foxEnd > w.clock) tally(w, 49, 'buff')
  if (u.boostEnd > w.clock && u.tdBoost != null && !(u.tdBoost === 49 && u.foxEnd > w.clock))
    tally(w, u.tdBoost, 'buff')
  if (u.ext) tally(w, 54, 'buff')
  if (u.borrow > w.clock) tally(w, 60, 'buff')
  if (u.inspire > 1) tally(w, 64, 'buff')
  if (u.yas > w.clock) tally(w, 67, 'buff')
  if (u.songEnd > w.clock) tally(w, 47, 'buff')
  if (u.tdSpeed === w.clock) tally(w, 66, 'buff')
  if (u.tdRescue === w.clock) tally(w, 56, 'buff')
}
function bookRows(w, wave) {
  const b = w.statsTD,
    table = wave ? b.wave : b.rows,
    ids = new Set(Object.keys(table).map(Number))
  if (!wave) for (const u of w.units) if (u) ids.add(u.i)
  return [...ids]
    .filter((id) => gA[id])
    .map((id) => {
      const row = table[id] || newEntry(id)
      return {
        ...row,
        money: row.coins + row.loot,
        active: w.units.some((u) => u?.i === id),
        help: Object.keys(helpKeys)
          .filter((k) => row[k] > 0)
          .map((k) => helpKeys[k] + ' · ' + row[k]),
      }
    })
}
const BattleBook = Tf({
  props: { run: {} },
  setup(props) {
    const run = props.run,
      w = run.world,
      b = w.statsTD,
      open = lA(false),
      mode = lA(0),
      wave = lA(false)
    const labels = ['Урон', 'Убийства', 'Золото', 'Помощь'],
      keys = ['hp', 'kills', 'money', 'help'],
      fmt = (n) => Math.round(n).toLocaleString('ru-RU')
    function btn(name, fn, sel, cls = 'logTab') {
      return B('button', { class: cls, 'aria-pressed': sel, onClick: fn }, name)
    }
    return () => {
      const rows = bookRows(w, wave.value),
        k = keys[mode.value],
        support = k === 'help'
      if (!open.value)
        return B('div', { class: 'tdBook' }, [
          btn('Статистика боя   ›', () => (open.value = true), false, 'logLaunch'),
        ])
      rows.sort((x, y) =>
        support ? Number(!!y.help.length) - Number(!!x.help.length) || x.id - y.id : y[k] - x[k] || x.id - y.id,
      )
      const sum = support ? 0 : rows.reduce((a, row) => a + row[k], 0)
      const note = [
        'Урон по здоровью без избыточного урона. Урон по щиту показан отдельно.',
        'Добивание засчитывается источнику последнего урона, включая ловушки и яды.',
        'Награды за добивания и доход от навыков. Бонусы волн и продажи исключены.',
        'Показаны срабатывания поддержки. Один залп может получить помощь от нескольких героинь.',
      ][mode.value]
      const items = []
      for (const row of rows) {
        if (support && !row.help.length) continue
        const h = gA[row.id],
          face = faceArt[row.id] || run.team.find((t) => t.i === row.id)?.image
        const pct = sum ? (row[k] * 100) / sum : 0
        const list = [
          B('div', { class: 'logName' }, [
            B('strong', null, h.n + (row.active ? '' : ' · продана')),
            B('b', null, support ? '' : fmt(row[k])),
          ]),
        ]
        if (!support) list.push(B('div', { class: 'logLine' }, [B('div', { style: { width: pct + '%' } })]))
        const info = support
          ? row.help.join('  •  ')
          : k === 'money'
            ? 'Добивания ' + fmt(row.loot) + ' · навыки ' + fmt(row.coins)
            : (sum ? pct.toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + '%' : '—') +
              (k === 'hp' && row.armor ? ' · по щиту ' + fmt(row.armor) : '')
        list.push(B('div', { class: 'logInfo' }, info))
        items.push(
          B('div', { key: row.id, class: 'logItem' }, [B('img', { src: face, alt: '' }), B('div', null, list)]),
        )
      }
      const head = [
        btn('‹ Назад', () => (open.value = false), false, 'logBack'),
        B('strong', null, 'Статистика боя'),
      ]
      const parts = [
        B('div', { class: 'logHead' }, head),
        B('div', { class: 'logGroup' }, [
          btn('Весь бой', () => (wave.value = false), !wave.value),
          ...(b.num ? [btn('Волна ' + b.num, () => (wave.value = true), wave.value)] : []),
        ]),
        B(
          'div',
          { class: 'logGroup' },
          labels.map((label, i) => btn(label, () => (mode.value = i), mode.value === i)),
        ),
        B(
          'div',
          { class: 'logTotal' },
          support ? 'Поддержка союзниц и ворот' : labels[mode.value] + ' · ' + fmt(sum),
        ),
      ]
      if (wave.value ? b.missing : b.partial)
        parts.push(B('div', { class: 'logInfo' }, 'Старое сохранение · часть данных недоступна'))
      parts.push(
        B(
          'div',
          { class: 'logList', key: k + wave.value },
          items.length
            ? items
            : [B('div', { class: 'logInfo' }, support ? 'Пока нет срабатываний поддержки' : 'Пока нет данных')],
        ),
        B('div', { class: 'logInfo' }, note),
      )
      return B(
        'div',
        {
          class: 'tdBook expanded',
          style: { '--accent': ['#ffbc83', '#ef928a', '#ffda76', '#87e4cc'][mode.value] },
        },
        parts,
      )
    }
  },
})
