const a0 = { class: 'td-shell' },
  B0 = { class: 'canopy', 'aria-hidden': 'true' },
  b0 = { class: 'hud barTD' },
  H0 = { class: 'trim', 'aria-hidden': 'true' },
  u0 = { class: 'resources' },
  w0 = ['aria-label'],
  Q0 = ['aria-label'],
  d0 = { class: 'wave' },
  X0 = { key: 1, class: 'royal alertTD' },
  p0 = { class: 'trim', 'aria-hidden': 'true' },
  C0 = { class: 'track' },
  y0 = ['points'],
  L0 = ['points'],
  m0 = ['aria-label', 'onClick'],
  U0 = ['src'],
  x0 = ['src', 'alt', 'data-frame'],
  R0 = ['src', 'data-frame'],
  h0 = ['src', 'data-frame'],
  T0 = ['src', 'data-frame'],
  q0 = ['src', 'data-frame'],
  S0 = ['src', 'data-frame'],
  j0 = ['src', 'data-frame'],
  W0 = ['src'],
  E0 = { key: 8 },
  N0 = ['src'],
  I0 = { key: 1 },
  K0 = { key: 4, class: 'hint' },
  k0 = { key: 5, class: 'hint' },
  V0 = ['disabled'],
  z0 = ['disabled'],
  J0 = ['aria-label'],
  F0 = { key: 11, class: 'foot barTD' },
  Y0 = { class: 'trim', 'aria-hidden': 'true' },
  O0 = ['title', 'aria-label'],
  M0 = { class: 'incoming' },
  Z0 = ['alt', 'src'],
  G0 = ['disabled'],
  _0 = { class: 'summary' },
  $0 = ['src'],
  Aa = { class: 'stats' },
  ea = { key: 0 },
  fa = { key: 0 },
  ta = { class: 'trade' },
  ra = ['disabled'],
  ia = { key: 1 },
  na = { key: 0 },
  oa = { class: 'label' },
  sa = { class: 'choices' },
  va = ['aria-label', 'aria-pressed', 'onClick'],
  la = ['src'],
  ga = { key: 1 },
  ca = { class: 'order' },
  Pa = ['disabled'],
  Da = { key: 13, class: 'veil center' },
  aa = { key: 0, class: 'crest', 'aria-hidden': 'true' },
  Ba = { class: 'end-location' },
  ba = { key: 1 },
  Ha = { key: 2, class: 'parade' },
  ua = ['src', 'alt'],
  wa = { class: 'end-stats' },
  Qa = { key: 0 },
  da = { key: 3 },
  Xa = { key: 4 },
  pa = { key: 5 },
  Ca = { key: 6 },
  ya = { key: 7, class: 'saved-note' },
  La = { class: 'end-actions' },
  ma = ['disabled'],
  Ua = ['aria-checked'],
  xa = { class: 'end-secondary' },
  Ra = ['disabled'],
  ha = ['disabled'],
  Ta = ['disabled'],
  dr = 1e4,
  qa = Tf({
    __name: 'Battle',
    props: {
      direct: { type: Boolean },
      stage: {},
      team: {},
      mastery: {},
      saveMastery: { type: Function },
      mage: {},
      artillery: {},
      bomber: {},
      fairy: {},
      ranger: {},
      atlas: {},
      trial: { type: Boolean },
      preview: { type: Boolean },
      save: { type: Function },
    },
    emits: ['close'],
    setup(A, { emit: e }) {
      const f = A,
        r = e,
        t = lA(Vt(f.team, f.stage)),
        i = lA(-1),
        o = lA(!1),
        n = lA(1),
        s = lA(!0),
        v = Ls(),
        g = CA(() => x8),
        l = CA(() => RP(f.team, !!(f.trial || f.preview))),
        c = lA(),
        P = lA(!0),
        D = lA(!1),
        H = f.stage ?? 1,
        arena = lA(trailFor(H)),
        u = f.trial ? 'lab' : f.preview ? 'preview' : 'game',
        W = 'idle2.forest30.v1.' + u,
        U = 'idle2.forestBattle.v1.' + u + '.' + H,
        I = lA(At(f.mastery))
      loadTrail(arena.value)
      if (!f.mastery)
        try {
          I.value = At(JSON.parse(localStorage.getItem(W) ?? 'null'))
        } catch {
          D.value = !0
        }
      let K = 0
      function j() {
        const Y = At(I.value),
          p = ++K
        if (f.saveMastery)
          f.saveMastery(Y)
            .then(() => {
              p === K && (D.value = !1)
            })
            .catch(() => {
              p === K && (D.value = !0)
            })
        else
          try {
            ;(localStorage.setItem(W, JSON.stringify(Y)), (D.value = !1))
          } catch {
            D.value = !0
          }
      }
      function Q(Y, p, h) {
        ;(p && NA(),
          rr(!p),
          (c.value = h),
          (v.value = new vt(l.value, I.value, Y, p > 0, p || 1, H)),
          (arena.value = v.value.world.trail),
          loadTrail(arena.value),
          (t.value = mr(v.value.view)),
          (P.value = !1),
          (Pe = !p),
          NA())
      }
      function L() {
        ;(cr(t), PA?.place(i.value, sites.value[i.value]), (Pe = !0), NA())
      }
      function J() {
        ;(t.value.units[i.value] && (c.value = void 0), L(), (i.value = -1))
      }
      function z(Y) {
        d.value = Y
      }
      const nA = lA(!1),
        tA = lA([]),
        X = lA(''),
        oA = lA(''),
        bA = lA(''),
        M = lA(0),
        _ = MD(),
        O = lA(''),
        $ = yt(3),
        EA = lA(''),
        YA = yt(4),
        OA = CA(() => {
          const Y = t.value
          if (!EA.value) return []
          const p = Y.phase === 'fight' && Y.tick > 0
          return Y.units.map((h, F) => {
            if (!h || h.hero.skill !== 4) return
            const uA = p ? YA.poses.get(h) : void 0
            return { side: uA?.side ?? 1, frame: uA?.frame || ((M.value + 3 * F) % 14 >= 9 ? 7 : 0) }
          })
        }),
        FA = lA(''),
        af = yt(5),
        ze = CA(() => {
          const Y = t.value
          if (!FA.value) return []
          const p = Y.phase === 'fight' && Y.tick > 0
          return Y.units.map((h, F) => {
            if (!h || h.hero.skill !== 5) return
            const uA = p ? af.poses.get(h) : void 0
            return { side: uA?.side ?? 1, frame: uA?.frame || ((M.value + 3 * F) % 16 >= 11 ? 7 : 0) }
          })
        }),
        Bf = CA(() => {
          const Y = t.value
          if (!O.value) return []
          const p = Y.phase === 'fight' && Y.tick > 0
          return Y.units.map((h, F) => {
            if (!h || h.hero.skill !== 3) return
            const uA = p ? $.poses.get(h) : void 0
            return { side: uA?.side ?? 1, frame: uA?.frame || ((M.value + F) % 14 > 9 ? 7 : 0) }
          })
        }),
        Qe = CA(() => {
          const Y = t.value
          if (!bA.value) return []
          const p = Y.phase === 'fight' && Y.tick > 0
          return Y.units.map((h, F) => {
            if (!h || h.hero.skill !== 1) return
            const uA = p ? _.poses.get(h) : void 0
            return { side: uA?.side ?? 1, frame: uA?.frame || [0, 7, 0, 7][(M.value + F) % 4] }
          })
        }),
        Je = yt(2),
        Af = CA(() => {
          const Y = t.value,
            p = Y.phase === 'fight' && Y.tick > 0
          return Y.units.map((h, F) => {
            if (!h || h.hero.skill !== 2) return
            const uA = p ? Je.poses.get(h) : void 0
            return { side: uA?.side ?? 1, frame: uA?.frame || ((M.value + F * 3) % 17 >= 12 ? 7 : 0) }
          })
        }),
        qe = OD(),
        Dt = CA(() => {
          const Y = t.value,
            p = Y.phase === 'fight' && Y.tick > 0
          return Y.units.map((h, F) => {
            if (!h || h.hero.skill !== 0) return
            const uA = p ? qe.poses.get(h) : void 0
            return { side: uA?.side ?? 1, frame: uA?.frame || ((M.value + 3 * F) % 17 >= 12 ? 7 : 0) }
          })
        }),
        a = JD(() => M.value),
        b = CA(() => {
          const Y = t.value.units,
            p = v.value
          return p ? Y.map((h, F) => (h ? a.pose(p, F) : void 0)) : []
        }),
        w = CA(() => t.value.units[i.value]),
        scoutWave = CA(() => {
          const view = t.value
          return v.value ? v.value.world.wave : view.wave + 1
        }),
        S = CA(() => {
          const Y = g.value[scoutWave.value - 1] ?? []
          return [...new Set(Y)].map((p) => ({ k: p, count: Y.filter((h) => h === p).length }))
        }),
        d = lA(),
        x = CA(() =>
          v.value
            ? w.value
              ? v.value.world.units.some(localSource)
                ? cA(relayBase(v.value.world).group.units[i.value] ?? v.value.world.units[i.value])
                : ae(w.value)
              : d.value
                ? pickedSite.value && !ke(d.value.i) && v.value.world.units.some(localSource)
                  ? relayDraft(v.value.world, d.value.i, pickedSite.value).radius
                  : v.value.range(d.value.i)
                : 0
            : w.value
              ? ae(w.value)
              : d.value
                ? VA[d.value.skill].range
                : 0,
        )
      function N(Y) {
        watchPlan.value = null
        resetGrass?.()
        adjustBuy.value = null
        if (v.value?.world.units[Y]) v.value.pendingSite = undefined
        if (((i.value = Y), v.value)) {
          d.value = void 0
          return
        }
        d.value =
          f.team.find((p) => of(t.value, p) > 0 && VA[p.skill].cost <= t.value.gold) ??
          f.team.find((p) => of(t.value, p) > 0) ??
          f.team[0]
      }
      const E = lA([]),
        T = CA(() => t.value.enemies.find((Y) => Y.brood)),
        R = ['Тёмная опушка', 'Заражённый ручей', 'Разлом скверны', 'Старый тракт', 'Гнездовье роя'],
        Z = CA(() => R[Math.min(4, Math.floor(t.value.wave / 3))]),
        k = CA(() => t.value.phase === 'ready' && bossBrief[scoutWave.value]),
        G = CA(() => !v.value && f.trial && !t.value.wave && !t.value.units.some(Boolean) && i.value < 0)
      function rA() {
        !f.trial ||
          t.value.wave ||
          t.value.units.some(Boolean) ||
          ((t.value.wave = g.value.length - 1), (t.value.gold = 2400))
      }
      function aA() {
        !G.value ||
          !nA.value ||
          ((Pe = !0),
          Ct(t.value, 0, f.team[0].id),
          Ct(t.value, 1, f.team[1].id),
          Ct(t.value, 2, f.team[1].id),
          bf())
      }
      const HA = lA()
      let PA, XA, resetGrass
      const scout = lA(false)
      let scoutFrom = null
      function showScout(e) {
        if (!freeWorld()) return
        resetGrass?.()
        scoutFrom = e?.currentTarget
        scout.value = true
      }
      function saveOrders() {
        cr(t)
        Pe = !0
        NA()
      }
      function hideScout() {
        scout.value = false
        scoutFrom?.focus?.({ preventScroll: true })
        scoutFrom = null
      }
      function scoutKey(e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          showScout(e)
        }
      }
      const pickedSite = lA(null),
        adjustBuy = lA(null),
        watchPlan = lA(null)
      function inspectTeam(plan) {
        if (!adjustBuy.value && v.value?.world.units[i.value]) watchPlan.value = plan
      }
      function finalizeTrade(plan) {
        const run = v.value,
          slot = i.value
        if (
          !watchPlan.value?.trade ||
          !run ||
          slot !== plan.slot ||
          run.world.units[slot] !== plan.unit ||
          run.refund(plan.unit) !== plan.refund
        )
          return
        watchPlan.value = null
        run.sell(slot)
        J()
      }
      function watchPanel() {
        if (watchPlan.value?.trade && v.value?.world.units[i.value])
          return (
            C(),
            pf(
              TradePanel,
              {
                key: 'saleMap',
                run: v.value,
                slot: i.value,
                onBack: () => (watchPlan.value = null),
                onConfirm: finalizeTrade,
              },
              null,
              8,
              ['run', 'slot'],
            )
          )

        return watchPlan.value && v.value?.world.units[i.value]
          ? (C(),
            pf(
              WatchMap,
              {
                key: 'teamMap',
                run: v.value,
                unit: v.value.world.units[i.value],
                params: watchPlan.value,
                onBack: () => (watchPlan.value = null),
              },
              null,
              8,
              ['run', 'unit', 'params'],
            ))
          : iA('v-if', !0)
      }
      function adjustable() {
        const run = v.value
        return (
          run &&
          i.value >= 0 &&
          run.world.units[i.value] === null &&
          run.pendingSite &&
          d.value &&
          ['ready', 'fight'].includes(run.world.phase)
        )
      }
      function startAdjust(fn) {
        if (adjustable()) adjustBuy.value = fn
      }
      function setDraft(spot) {
        if (!adjustBuy.value || !adjustable() || siteReason(v.value.world.units, spot)) return
        v.value.pendingSite = spot
        pickedSite.value = spot
      }
      function leaveDraft() {
        watchPlan.value = null
        adjustBuy.value = null
        if (v.value) v.value.pendingSite = undefined
        i.value = -1
      }
      function acceptDraft() {
        if (!adjustBuy.value || !adjustable()) return
        const buy = adjustBuy.value
        adjustBuy.value = null
        buy()
      }
      function drawAdjust() {
        return adjustBuy.value && adjustable()
          ? (C(),
            pf(
              AimField,
              {
                key: 'fine',
                run: v.value,
                hero: d.value,
                site: pickedSite.value,
                slot: i.value,
                onMove: setDraft,
                onAccept: acceptDraft,
                onBack: () => (adjustBuy.value = null),
                onCancel: leaveDraft,
              },
              null,
              8,
              ['run', 'hero', 'site', 'slot'],
            ))
          : iA('v-if', !0)
      }
      const sites = CA(() => {
        const run = v.value,
          selected = i.value,
          view = t.value
        if (!run) return RA
        return view.units.map((u, slot) => (u ? { x: u.x, y: u.y } : selected === slot ? pickedSite.value : null))
      })
      function chooseSite(spot, hero) {
        const run = v.value
        if (!run || siteReason(run.world.units, spot)) return
        const index = run.world.units.indexOf(null)
        if (hero) {
          if (!run.free(hero) || run.world.gold < gA[hero.i].cost) return
          c.value = hero
        }
        pickedSite.value = spot
        run.pendingSite = spot
        N(index)
      }
      function freeWorld() {
        return !scout.value &&
          v.value &&
          nA.value &&
          !P.value &&
          !o.value &&
          i.value < 0 &&
          ['ready', 'fight'].includes(t.value.phase)
          ? v.value.world
          : null
      }
      const qA = (Y) => ({ left: Y.x / 11.52 + '%', top: Y.y / 20.48 + '%' }),
        te = qA(LA(0))
      function se(Y) {
        const p = i.value
        ;(Ct(t.value, p, Y), t.value.units[p] && (PA?.place(p), (Pe = !0), NA()), (i.value = -1))
      }
      function ce() {
        const Y = i.value
        ;(Il(t.value, Y), PA?.place(Y), NA())
      }
      const Se = lA(!1)
      function MA() {
        const Y = w.value
        if (!f.trial || Se.value || !Y || Y.hero.skill !== 0 || Y.hero.stars !== 18) return
        let p = 0
        for (let h = Y.level; h < Y.hero.stars; h++) p += yf({ ...Y, level: h })
        ;((t.value.gold += p), (Se.value = !0), NA())
      }
      const dA = lA(0)
      function earlyGold() {
        return Math.min(10, Math.ceil(dA.value / 1000))
      }
      function bf() {
        if (scout.value) return
        const run = v.value
        if (
          !nA.value ||
          !run ||
          o.value ||
          P.value ||
          i.value >= 0 ||
          run.world.phase !== 'ready' ||
          !run.canStart()
        )
          return
        const reward = earlyGold()
        if (!run.launch()) return
        dA.value = 0
        if (reward) {
          run.world.gold += reward
          run.view.gold = run.world.gold
        }
        cr(t)
        Pe = !0
        NA()
      }
      let Fe = 0,
        at = 0,
        Sf = 0,
        Bt = 0,
        tr = 0
      const Hf = lA('')
      let Pe = !1,
        bt = 0
      function Ht() {
        Pe = !1
        try {
          localStorage.removeItem(U)
        } catch {}
      }
      function NA() {
        if (!(!Pe || v.value?.test))
          try {
            const Y = v.value ? v.value.checkpoint() : Yl(DA(t.value), H),
              p = JSON.stringify({
                kind: v.value ? 'watch' : 'classic',
                data: Y,
                remaining: dA.value,
                speed: n.value,
                numbers: s.value,
                funded: Se.value,
              })
            if (p.length > 2e6) throw Error('Снимок боя слишком большой')
            ;(localStorage.setItem(U, p), (Hf.value = ''))
          } catch {
            Hf.value = 'Не удалось сохранить бой. Не закрывай страницу.'
          }
      }
      function Vo() {
        try {
          const Y = localStorage.getItem(U)
          if (!Y) return
          const p = JSON.parse(Y)
          if (typeof p.data != 'string') throw Error('Некорректный снимок')
          if (p.kind === 'watch') {
            const h = vt.resume(p.data, l.value, H)
            arena.value = h.world.trail
            loadTrail(arena.value)
            ;((v.value = h), (t.value = mr(h.view)), Gi(I.value, h) && j())
          } else if (p.kind === 'classic') return
          else throw Error('Некорректный снимок')
          ;((Pe = !0),
            (P.value = !1),
            (o.value = !0),
            (dA.value = Number.isFinite(p.remaining) ? Math.max(0, Math.min(dr, p.remaining)) : 0),
            (n.value = [1, 2, 3].includes(p.speed) ? p.speed : 1),
            (s.value = p.numbers !== !1),
            (Se.value = p.funded === !0),
            t.value.phase === 'won' && (X.value = 'Повторить сохранение'))
        } catch {
          Hf.value = 'Не удалось восстановить прежний бой. Можно начать новый.'
        }
      }
      function rr(Y = !0) {
        scout.value = false
        scoutFrom = null
        watchPlan.value = null
        resetGrass?.()
        adjustBuy.value = null
        pickedSite.value = null
        ;(Y ? Ht() : (Pe = !1),
          (c.value = void 0),
          (v.value = void 0),
          (Fe = at = Sf = Bt = tr = 0),
          (dA.value = 0),
          (Se.value = !1),
          (uf = 0),
          PA?.reset(),
          XA?.reset(),
          (t.value = Vt(f.team, H)),
          (o.value = !1),
          (i.value = -1),
          (X.value = ''),
          (bt = 0))
      }
      function Jo() {
        !v.value && !t.value.units.some(Boolean) && !t.value.wave ? r('close') : (P.value = !1)
      }
      function gi() {
        scout.value = false
        scoutFrom = null
        ;((o.value = !0), NA())
      }
      function ci() {
        document.hidden && (t.value.phase === 'fight' || dA.value > 0) ? gi() : document.hidden && NA()
      }
      let ir = 0,
        nr = 0,
        uf = 0
      async function Pi() {
        if (!v.value?.test) {
          if (!f.save) {
            Ht()
            return
          }
          X.value = 'Сохранение…'
          try {
            ;(await f.save(), (X.value = 'Территория освобождена'), Ht())
          } catch {
            ;((X.value = 'Повторить сохранение'), NA())
          }
        }
      }
      return (
        Kn(async () => {
          ;(Vo(),
            (resetGrass = meadowControl(HA.value.parentElement, freeWorld, chooseSite, (id) => {
              const run = v.value,
                unit = run.team.find((h) => h.i === id)
              return unit && run.free(unit) && run.world.gold >= gA[id].cost
                ? { unit, radius: run.range(id) }
                : null
            })),
            document.addEventListener('visibilitychange', ci),
            window.addEventListener('pagehide', NA),
            (PA = ZD(
              HA.value,
              (h) => Je.origin(h) ?? af.origin(h) ?? YA.origin(h) ?? $.origin(h) ?? _.origin(h) ?? qe.origin(h),
              (h) => ze.value[h],
            )))
          let Y = 0
          function p(h) {
            ir = requestAnimationFrame(p)
            const F = nr ? h - nr : 0,
              uA = Math.min(80, F)
            if (((nr = h), scout.value || P.value || o.value || i.value >= 0 || document.hidden)) return
            ;(nA.value && ((Y += uA), (M.value = Math.floor(Y / 130))),
              dA.value > 0 &&
                t.value.units.some(Boolean) &&
                ((dA.value = Math.max(0, dA.value - F)), dA.value || bf()))
            const jf = t.value.phase === 'fight'
            if (jf) {
              for (
                f.trial &&
                  F > 0 &&
                  ((Fe += F),
                  at++,
                  (Sf = Math.max(Sf, t.value.enemies.length)),
                  Fe >= 1e3 && ((Bt = Math.round((1e3 * at) / Fe)), (tr = Sf), (Fe = at = Sf = 0))),
                  uf += uA * n.value;
                uf >= 50 && t.value.phase === 'fight';
              ) {
                uf -= 50
                const ut = DA(t.value).enemies
                ;(XA?.beforeStep(ut),
                  v.value
                    ? (v.value.step(), cr(t), t.value.phase !== 'fight' && Gi(I.value, v.value) && j())
                    : Jl(t.value),
                  XA?.afterStep(ut, DA(t.value).fx),
                  Je.update(t.value, v.value?.world),
                  oA.value && qe.update(t.value),
                  bA.value && _.update(t.value),
                  EA.value && YA.update(t.value),
                  FA.value && af.update(t.value),
                  O.value && $.update(t.value),
                  PA?.tick(t.value, v.value?.world))
              }
              ;(String(t.value.phase) === 'ready' && ((dA.value = dr), NA()),
                String(t.value.phase) === 'won' && !v.value?.test && (NA(), Pi()),
                String(t.value.phase) === 'lost' && !v.value?.test && Ht())
            }
            ;(t.value.phase !== 'fight' && (uf = 0),
              Pe && (jf || dA.value) && ((bt += F), bt >= 5e3 && ((bt = 0), NA())),
              PA?.draw(uA * (jf ? n.value : 1), t.value, uf / 50, s.value, XA?.draw, v.value?.world))
          }
          ir = requestAnimationFrame(p)
          try {
            const [[h, F], uA, jf, ut, Fo, Yo] = await Promise.all([
              n0(f.atlas),
              f.ranger ? YD(f.ranger).catch(() => '') : '',
              f.fairy ? Lt(f.fairy).catch(() => '') : '',
              f.bomber ? Lt(f.bomber, 218).catch(() => '') : '',
              f.mage ? Lt(f.mage, 235).catch(() => '') : '',
              f.artillery ? Lt(f.artillery, 235).catch(() => '') : '',
            ])
            ;((EA.value = Yo),
              (FA.value = Fo),
              (O.value = ut),
              (bA.value = jf),
              (oA.value = uA),
              (XA = P0(h)),
              (E.value = XA.icons),
              (nA.value = !0),
              (tA.value = F))
          } catch {
            X.value = 'Ошибка загрузки графики'
          }
        }),
        kn(() => {
          ;(NA(),
            cancelAnimationFrame(ir),
            document.removeEventListener('visibilitychange', ci),
            window.removeEventListener('pagehide', NA))
        }),
        (Y, p) => (
          C(),
          y('div', a0, [
            B(
              'div',
              {
                class: xA([
                  'field',
                  'terrain' + arena.value,
                  { 'free-lawn': !!v.value, frozen: o.value || scout.value || i.value >= 0 },
                ]),
              },
              [
                p[34] || (p[34] = B('div', { class: 'sun', 'aria-hidden': 'true' }, null, -1)),
                B('div', B0, [
                  (C(),
                  y(
                    vA,
                    null,
                    jA(8, (h) =>
                      B(
                        'i',
                        {
                          key: h,
                          style: pA({
                            left: ((h * 37) % 97) + '%',
                            animationDelay: -h * 3.7 + 's',
                            animationDuration: 13 + (h % 5) * 3 + 's',
                          }),
                        },
                        null,
                        4,
                      ),
                    ),
                    64,
                  )),
                ]),
                B('div', b0, [
                  B('div', H0, [
                    (C(),
                    y(
                      vA,
                      null,
                      jA(4, (h) => B('i', { key: h })),
                      64,
                    )),
                    p[14] || (p[14] = B('b', null, null, -1)),
                  ]),
                  B('div', u0, [
                    (C(),
                    y(
                      'span',
                      { key: 'life' + t.value.lives, 'aria-label': 'Здоровье ' + t.value.lives },
                      [
                        p[15] || (p[15] = B('i', { class: 'heart' }, null, -1)),
                        SA(m(t.value.lives) + m(v.value?.world.shield ? '+' + v.value.world.shield : ''), 1),
                      ],
                      8,
                      w0,
                    )),
                    (C(),
                    y(
                      'span',
                      { key: 'gold' + t.value.gold, 'aria-label': 'Золото ' + t.value.gold },
                      [p[16] || (p[16] = B('i', { class: 'coin' }, null, -1)), SA(m(t.value.gold), 1)],
                      8,
                      Q0,
                    )),
                    B(
                      'div',
                      {
                        class: 'wave scoutTrigger',
                        role: 'button',
                        tabindex: 0,
                        'aria-label': 'Разведка волн',
                        onClick: showScout,
                        onKeydown: scoutKey,
                      },
                      [
                        SA('Волна ' + m(v.value?.world.wave ?? t.value.wave) + '/' + m(g.value.length), 1),
                        B('div', null, [
                          B(
                            'i',
                            {
                              style: pA({
                                width:
                                  (100 *
                                    (t.value.phase === 'fight'
                                      ? t.value.wave - 1 + t.value.spawn / g.value[t.value.wave - 1].length
                                      : t.value.wave)) /
                                    g.value.length +
                                  '%',
                              }),
                            },
                            null,
                            4,
                          ),
                        ]),
                      ],
                    ),
                  ]),
                  B(
                    'button',
                    { onClick: p[0] || (p[0] = (h) => (n.value = (n.value % 3) + 1)) },
                    '×' + m(n.value),
                    1,
                  ),
                  B('button', { 'aria-label': 'Пауза', onClick: gi }, [
                    ...(p[17] || (p[17] = [B('i', { class: 'pauseIcon' }, null, -1)])),
                  ]),
                ]),
                t.value.phase === 'fight' && t.value.wave < g.value.length && t.value.tick < 38
                  ? (C(), y('div', { class: 'salute', key: t.value.wave }, 'Волна ' + m(t.value.wave), 1))
                  : iA('v-if', !0),
                k.value && i.value < 0
                  ? (C(),
                    y('div', X0, [
                      B('b', null, k.value[0] + ' · волна ' + scoutWave.value, 1),
                      B(
                        'span',
                        null,
                        (scoutWave.value === 30
                          ? 'Призывает жуков, затем делает рывки.'
                          : scoutWave.value === 20
                            ? 'Замирает перед рывком.'
                            : 'Восстанавливает щит при 50% здоровья.') + ' Прорыв — поражение.',
                        1,
                      ),
                    ]))
                  : iA('v-if', !0),
                T.value && i.value < 0
                  ? (C(),
                    y(
                      'div',
                      { key: 2, class: xA(['royal meter', { red: T.value.brood?.rage }]) },
                      [
                        B('div', p0, [
                          (C(),
                          y(
                            vA,
                            null,
                            jA(4, (h) => B('i', { key: h })),
                            64,
                          )),
                          p[19] || (p[19] = B('b', null, null, -1)),
                        ]),
                        B('div', null, [
                          B(
                            'b',
                            null,
                            m(T.value.elite === 3 ? 'Бронелом' : T.value.elite === 5 ? 'Жнец' : 'Матка роя') +
                              ' · ' +
                              m(T.value.brood?.rage ? 'II' : 'I'),
                            1,
                          ),
                          SA(' ' + m(Math.ceil((100 * T.value.hp) / T.value.max)) + '%', 1),
                        ]),
                        B('div', C0, [
                          B('div', { style: pA({ width: (100 * T.value.hp) / T.value.max + '%' }) }, null, 4),
                        ]),
                        B(
                          'div',
                          null,
                          m(
                            T.value.elite === 3
                              ? T.value.shield
                                ? 'Щит · ' + Math.ceil(T.value.shield)
                                : 'Без щита'
                              : T.value.elite === 5
                                ? T.value.brood?.rage
                                  ? 'Рывок!'
                                  : 'Разгон'
                                : q(Zi)(T.value) === 'Матка роя'
                                  ? 'Собирает рой'
                                  : q(Zi)(T.value),
                          ),
                          1,
                        ),
                      ],
                      2,
                    ))
                  : iA('v-if', !0),
                !watchPlan.value &&
                i.value >= 0 &&
                sites.value[i.value] &&
                x.value &&
                !bondGlobal(v.value?.world.units[i.value] ?? d.value ?? {})
                  ? (C(),
                    y(
                      vA,
                      { key: 3 },
                      [
                        B(
                          'div',
                          {
                            class: 'ring',
                            style: pA({ ...qA(sites.value[i.value]), width: x.value / 5.76 + '%' }),
                          },
                          null,
                          4,
                        ),
                        sightCanvas(v.value, i.value, d.value, sites.value[i.value], x.value),
                      ],
                      64,
                    ))
                  : iA('v-if', !0),
                (C(!0),
                y(
                  vA,
                  null,
                  jA(sites.value, (h, F) =>
                    h
                      ? (C(),
                        y(
                          'button',
                          {
                            key: F,
                            class: 'pad',
                            'aria-label': t.value.units[F]?.hero.name || 'Размещение',
                            style: pA(qA(h)),
                            onClick: (uA) => N(F),
                          },
                          [
                            t.value.units[F]
                              ? (C(),
                                y(
                                  vA,
                                  { key: 0 },
                                  [
                                    b.value[F]
                                      ? (C(),
                                        y(
                                          'div',
                                          {
                                            key: 0,
                                            class: 'hero roster-sprite',
                                            style: pA({ scale: b.value[F].side + ' 1' }),
                                          },
                                          [
                                            B(
                                              'img',
                                              {
                                                src: b.value[F].sheet,
                                                alt: t.value.units[F].hero.name,
                                                'data-frame': b.value[F].frame,
                                                style: pA({
                                                  transform: 'translateX(-' + b.value[F].frame * 12.5 + '%)',
                                                }),
                                              },
                                              null,
                                              12,
                                              x0,
                                            ),
                                          ],
                                          4,
                                        ))
                                      : Af.value[F]
                                        ? (C(),
                                          y(
                                            'div',
                                            {
                                              key: 1,
                                              class: 'hero trapper',
                                              style: pA({ scale: Af.value[F].side + ' 1' }),
                                            },
                                            [
                                              B(
                                                'img',
                                                {
                                                  src: q(GD),
                                                  alt: 'Ловчая',
                                                  'data-frame': Af.value[F].frame,
                                                  style: pA({
                                                    transform: 'translateX(-' + Af.value[F].frame * 12.5 + '%)',
                                                  }),
                                                },
                                                null,
                                                12,
                                                R0,
                                              ),
                                            ],
                                            4,
                                          ))
                                        : ze.value[F]
                                          ? (C(),
                                            y(
                                              'div',
                                              {
                                                key: 2,
                                                class: 'hero mage',
                                                style: pA({ scale: ze.value[F].side + ' 1' }),
                                              },
                                              [
                                                B(
                                                  'img',
                                                  {
                                                    src: FA.value,
                                                    alt: 'Чародейка',
                                                    'data-frame': ze.value[F].frame,
                                                    style: pA({
                                                      transform: 'translateX(-' + ze.value[F].frame * 12.5 + '%)',
                                                    }),
                                                  },
                                                  null,
                                                  12,
                                                  h0,
                                                ),
                                              ],
                                              4,
                                            ))
                                          : OA.value[F]
                                            ? (C(),
                                              y(
                                                'div',
                                                {
                                                  key: 3,
                                                  class: 'hero artillery',
                                                  style: pA({ scale: OA.value[F].side + ' 1' }),
                                                },
                                                [
                                                  B(
                                                    'img',
                                                    {
                                                      src: EA.value,
                                                      alt: 'Артиллеристка',
                                                      'data-frame': OA.value[F].frame,
                                                      style: pA({
                                                        transform:
                                                          'translateX(-' + OA.value[F].frame * 12.5 + '%)',
                                                      }),
                                                    },
                                                    null,
                                                    12,
                                                    T0,
                                                  ),
                                                ],
                                                4,
                                              ))
                                            : Bf.value[F]
                                              ? (C(),
                                                y(
                                                  'div',
                                                  {
                                                    key: 4,
                                                    class: 'hero bomber',
                                                    style: pA({ scale: Bf.value[F].side + ' 1' }),
                                                  },
                                                  [
                                                    B(
                                                      'img',
                                                      {
                                                        src: O.value,
                                                        alt: 'Подрывница',
                                                        'data-frame': Bf.value[F].frame,
                                                        style: pA({
                                                          transform:
                                                            'translateX(-' + Bf.value[F].frame * 12.5 + '%)',
                                                        }),
                                                      },
                                                      null,
                                                      12,
                                                      q0,
                                                    ),
                                                  ],
                                                  4,
                                                ))
                                              : Qe.value[F]
                                                ? (C(),
                                                  y(
                                                    'div',
                                                    {
                                                      key: 5,
                                                      class: 'hero fairy',
                                                      style: pA({ scale: Qe.value[F].side + ' 1' }),
                                                    },
                                                    [
                                                      B(
                                                        'img',
                                                        {
                                                          src: bA.value,
                                                          alt: 'Перехватчица',
                                                          'data-frame': Qe.value[F].frame,
                                                          style: pA({
                                                            transform:
                                                              'translateX(-' + Qe.value[F].frame * 12.5 + '%)',
                                                          }),
                                                        },
                                                        null,
                                                        12,
                                                        S0,
                                                      ),
                                                    ],
                                                    4,
                                                  ))
                                                : oA.value && t.value.units[F].hero.skill === 0
                                                  ? (C(),
                                                    y(
                                                      'div',
                                                      {
                                                        key: 6,
                                                        class: 'hero ranger',
                                                        style: pA({ scale: (Dt.value[F]?.side ?? 1) + ' 1' }),
                                                      },
                                                      [
                                                        B(
                                                          'img',
                                                          {
                                                            src: oA.value,
                                                            alt: 'Арбалетчица',
                                                            'data-frame': Dt.value[F]?.frame ?? 0,
                                                            style: pA({
                                                              transform:
                                                                'translateX(-' +
                                                                (Dt.value[F]?.frame ?? 0) * 12.5 +
                                                                '%)',
                                                            }),
                                                          },
                                                          null,
                                                          12,
                                                          j0,
                                                        ),
                                                      ],
                                                      4,
                                                    ))
                                                  : (!v.value && A.atlas) || t.value.units[F].hero.image
                                                    ? (C(),
                                                      y(
                                                        'img',
                                                        {
                                                          key: 7,
                                                          class: xA([
                                                            'hero',
                                                            {
                                                              firing: t.value.shots.some(
                                                                (uA) =>
                                                                  uA.from.x === h.x &&
                                                                  uA.from.y === h.y - 81 &&
                                                                  uA.ticks >= uA.total - 1,
                                                              ),
                                                              portrait: !!v.value || !A.atlas,
                                                              air:
                                                                !v.value &&
                                                                A.atlas &&
                                                                [1, 4].includes(t.value.units[F].hero.skill),
                                                            },
                                                          ]),
                                                          src:
                                                            !v.value && A.atlas
                                                              ? tA.value[t.value.units[F].hero.skill]
                                                              : t.value.units[F].hero.image,
                                                          alt: '',
                                                        },
                                                        null,
                                                        10,
                                                        W0,
                                                      ))
                                                    : (C(), y('strong', E0, m(t.value.units[F].hero.name), 1)),
                                    (C(),
                                    pf(
                                      t0,
                                      {
                                        key: t.value.units[F].level,
                                        level: t.value.units[F].level,
                                        acid: t.value.units[F].acid,
                                      },
                                      null,
                                      8,
                                      ['level', 'acid'],
                                    )),
                                  ],
                                  64,
                                ))
                              : i.value === F && d.value
                                ? (C(),
                                  y(
                                    vA,
                                    { key: 1 },
                                    [
                                      v.value && VD(d.value.i)
                                        ? (C(),
                                          y('div', { key: 3, class: 'hero roster-sprite placing' }, [
                                            B('img', { src: VD(d.value.i), alt: d.value.name }, null, 8, [
                                              'src',
                                              'alt',
                                            ]),
                                          ]))
                                        : (!v.value && A.atlas) || d.value.image
                                          ? (C(),
                                            y(
                                              'img',
                                              {
                                                key: 0,
                                                class: xA(['hero ghost', { portrait: !!v.value || !A.atlas }]),
                                                src: !v.value && A.atlas ? tA.value[d.value.skill] : d.value.image,
                                                alt: '',
                                              },
                                              null,
                                              10,
                                              N0,
                                            ))
                                          : (C(), y('strong', I0, m(d.value.name), 1)),
                                    ],
                                    64,
                                  ))
                                : iA('v-if', !0),
                          ],
                          12,
                          m0,
                        ))
                      : iA('v-if', !0),
                  ),
                  128,
                )),
                B('canvas', { ref_key: 'canvas', ref: HA, 'aria-hidden': 'true' }, null, 512),
                i.value < 0 && !t.value.wave && !t.value.units.some(Boolean) && !v.value
                  ? (C(),
                    y(
                      'div',
                      K0,
                      m(A.team.length ? 'Выбери место для защитницы' : 'Сначала призови героиню на Алтаре'),
                      1,
                    ))
                  : iA('v-if', !0),
                v.value && !v.value.canStart() && i.value < 0
                  ? (C(),
                    y(
                      'div',
                      k0,
                      m(
                        c.value
                          ? c.value.name + ' · выбери поляну'
                          : t.value.units.some(Boolean)
                            ? 'Выбери поляну для атакующей героини'
                            : 'Тяни портрет или нажми на поляну',
                      ),
                      1,
                    ))
                  : iA('v-if', !0),
                P.value
                  ? (C(),
                    pf(
                      Rg,
                      {
                        key: 7,
                        direct: !v.value && !t.value.units.some(Boolean) && !t.value.wave,
                        classic: !1,
                        team: l.value,
                        trial: f.trial,
                        stage: q(H),
                        data: I.value,
                        warning: D.value,
                        notice: Hf.value,
                        onSave: j,
                        onPlay: Q,
                        onClose: Jo,
                      },
                      null,
                      8,
                      ['direct', 'classic', 'team', 'trial', 'stage', 'data', 'warning', 'notice'],
                    ))
                  : iA('v-if', !0),
                dA.value
                  ? (C(),
                    y(
                      'button',
                      {
                        key: 10,
                        class: xA(['countdown wave-call', { urgent: dA.value <= 3e3 }]),
                        type: 'button',
                        onClick: () => {
                          if (dA.value > 0) bf()
                        },
                        disabled: !nA.value || o.value || P.value || i.value >= 0 || !v.value?.canStart(),
                        style: pA({ ...qA(LA(0)), '--remaining': (dA.value / dr) * 100 + '%' }),
                        'aria-label':
                          'Начать волну ' +
                          (t.value.wave + 1) +
                          ' сейчас, осталось ' +
                          earlyGold() +
                          ' с, награда ' +
                          earlyGold() +
                          ' золота',
                      },
                      [
                        B('img', { src: 'watch-art:9df63af9a8727b9dc5ed.webp', alt: '' }),
                        B('span', null, 'Волна ' + m(t.value.wave + 1), 1),
                        B('strong', { key: Math.ceil(dA.value / 1e3) }, m(earlyGold()) + 'с', 1),
                        B('b', null, '+' + m(earlyGold()), 1),
                        B('i'),
                      ],
                      14,
                      ['aria-label', 'disabled', 'onClick'],
                    ))
                  : iA('v-if', !0),
                T.value
                  ? iA('v-if', !0)
                  : (C(),
                    y('div', F0, [
                      B('div', Y0, [
                        (C(),
                        y(
                          vA,
                          null,
                          jA(4, (h) => B('i', { key: h })),
                          64,
                        )),
                        p[20] || (p[20] = B('b', null, null, -1)),
                      ]),
                      B(
                        'div',
                        {
                          class: 'location-badge',
                          title: terrainNames[arena.value],
                          'aria-label': terrainNames[arena.value],
                        },
                        null,
                        8,
                        O0,
                      ),
                      B(
                        'div',
                        {
                          class: 'incoming scoutList',
                          role: 'button',
                          tabindex: 0,
                          'aria-label': 'Состав волны',
                          onClick: showScout,
                          onKeydown: scoutKey,
                        },
                        [
                          (C(!0),
                          y(
                            vA,
                            null,
                            jA(
                              S.value,
                              ({ k: h, count: F }) => (
                                C(),
                                y('span', { key: h }, [
                                  B(
                                    'img',
                                    {
                                      alt: bugName(h, scoutWave.value),
                                      class: xA({ crowned: h === q(ao) }),
                                      src: E.value[bugArt(h, scoutWave.value)],
                                    },
                                    null,
                                    10,
                                    Z0,
                                  ),
                                  B('b', null, '×' + m(F), 1),
                                ])
                              ),
                            ),
                            128,
                          )),
                        ],
                      ),
                      B(
                        'button',
                        {
                          class: 'go',
                          disabled:
                            !nA.value ||
                            !t.value.units.some(Boolean) ||
                            (v.value && !v.value.canStart()) ||
                            t.value.phase !== 'ready',
                          onClick: bf,
                        },
                        m(
                          t.value.phase === 'fight'
                            ? t.value.spawn + ' / ' + g.value[t.value.wave - 1].length
                            : dA.value
                              ? 'Сейчас'
                              : 'В бой',
                        ),
                        9,
                        G0,
                      ),
                    ])),
                scout.value && v.value
                  ? (C(),
                    pf(
                      ScoutPanel,
                      { key: 'scout', run: v.value, icons: E.value, onClose: hideScout, onCommit: saveOrders },
                      null,
                      8,
                      ['run', 'icons'],
                    ))
                  : iA('v-if', !0),
                freeWorld() && v.value.world.units.includes(null)
                  ? (C(),
                    pf(
                      Lineup,
                      {
                        key: 'deploy',
                        run: v.value,
                        money: t.value.gold,
                        count: t.value.units.filter(Boolean).length,
                      },
                      null,
                      8,
                      ['run', 'money', 'count'],
                    ))
                  : iA('v-if', !0),
                i.value >= 0 && sites.value[i.value]
                  ? (C(),
                    y(
                      'div',
                      {
                        key: 12,
                        class: xA([
                          'veil',
                          { upper: sites.value[i.value].y > 1080, aiming: !!adjustBuy.value || !!watchPlan.value },
                        ]),
                        onClick: p[7] || (p[7] = oi(leaveDraft, ['self'])),
                      },
                      [
                        drawAdjust(),
                        watchPanel(),
                        B(
                          'div',
                          { class: xA(['panel', { watchPost: v.value }]) },
                          [
                            B(
                              'button',
                              { class: 'close', 'aria-label': 'Закрыть', onClick: p[2] || (p[2] = leaveDraft) },
                              '×',
                            ),
                            v.value
                              ? (C(),
                                pf(
                                  Ro,
                                  {
                                    key: 0,
                                    run: v.value,
                                    pos: i.value,
                                    preferred: c.value?.i,
                                    target: adjustBuy.value ? null : pickedSite.value,
                                    onAdjust: startAdjust,
                                    onSurvey: inspectTeam,
                                    onPreview: z,
                                    onChange: L,
                                    onClose: J,
                                  },
                                  null,
                                  8,
                                  ['run', 'pos', 'preferred', 'target'],
                                ))
                              : w.value
                                ? (C(),
                                  y(
                                    vA,
                                    { key: 1 },
                                    [
                                      B('div', _0, [
                                        A.atlas || w.value.hero.image
                                          ? (C(),
                                            y(
                                              'img',
                                              {
                                                key: 0,
                                                src: A.atlas ? tA.value[w.value.hero.skill] : w.value.hero.image,
                                                alt: '',
                                              },
                                              null,
                                              8,
                                              $0,
                                            ))
                                          : iA('v-if', !0),
                                        B('div', null, [
                                          B('b', null, m(w.value.hero.name), 1),
                                          p[21] || (p[21] = B('br', null, null, -1)),
                                          SA(m(q(VA)[w.value.hero.skill].name), 1),
                                        ]),
                                      ]),
                                      B('div', Aa, [
                                        B('span', null, [
                                          p[22] || (p[22] = SA('Уровень', -1)),
                                          B('b', null, m(w.value.level) + ' / ' + m(w.value.hero.stars) + ' ★', 1),
                                        ]),
                                        B('span', null, [
                                          p[23] || (p[23] = SA('Урон', -1)),
                                          B('b', null, [
                                            SA(m(q(Wr)(w.value)) + ' ', 1),
                                            w.value.level < w.value.hero.stars
                                              ? (C(),
                                                y(
                                                  'em',
                                                  ea,
                                                  '→ ' + m(q(Wr)({ ...w.value, level: w.value.level + 1 })),
                                                  1,
                                                ))
                                              : iA('v-if', !0),
                                          ]),
                                        ]),
                                        B('span', null, [
                                          p[24] || (p[24] = SA('Радиус', -1)),
                                          B('b', null, [
                                            SA(m(q(ae)(w.value)) + ' ', 1),
                                            w.value.level < w.value.hero.stars
                                              ? (C(),
                                                y(
                                                  'em',
                                                  fa,
                                                  '→ ' + m(q(ae)({ ...w.value, level: w.value.level + 1 })),
                                                  1,
                                                ))
                                              : iA('v-if', !0),
                                          ]),
                                        ]),
                                      ]),
                                      B(
                                        'button',
                                        {
                                          class: 'aim',
                                          onClick:
                                            p[3] ||
                                            (p[3] = (h) => {
                                              ;((w.value.priority = (w.value.priority + 1) % 5), NA())
                                            }),
                                        },
                                        '◎ Цель · ' +
                                          m(
                                            ['Первая', 'Сильная', 'Быстрая', 'Слабая', 'Матка'][w.value.priority],
                                          ) +
                                          ' ↻',
                                        1,
                                      ),
                                      f.trial &&
                                      !Se.value &&
                                      w.value.hero.skill === 0 &&
                                      w.value.level < 18 &&
                                      w.value.hero.stars === 18
                                        ? (C(),
                                          y('button', { key: 0, class: 'fund', onClick: MA }, 'Золото до ×8'))
                                        : iA('v-if', !0),
                                      B('div', ta, [
                                        B(
                                          'button',
                                          {
                                            onClick:
                                              p[4] ||
                                              (p[4] = (h) => {
                                                ;(q(Kl)(t.value, i.value), (i.value = -1), NA())
                                              }),
                                          },
                                          [
                                            SA('Продать · +' + m(Math.floor(w.value.spent * 0.75)) + ' ', 1),
                                            p[25] || (p[25] = B('i', { class: 'coin' }, null, -1)),
                                          ],
                                        ),
                                        w.value.level < w.value.hero.stars
                                          ? (C(),
                                            y(
                                              'button',
                                              {
                                                key: 0,
                                                class: 'go',
                                                disabled: q(yf)(w.value) > t.value.gold,
                                                onClick: p[5] || (p[5] = (h) => ce()),
                                              },
                                              [
                                                SA('Улучшить · ' + m(q(yf)(w.value)) + ' ', 1),
                                                p[26] || (p[26] = B('i', { class: 'coin' }, null, -1)),
                                              ],
                                              8,
                                              ra,
                                            ))
                                          : (C(), y('span', ia, 'Предел звёзд')),
                                      ]),
                                    ],
                                    64,
                                  ))
                                : (C(),
                                  y(
                                    vA,
                                    { key: 2 },
                                    [
                                      d.value
                                        ? (C(),
                                          y(
                                            vA,
                                            { key: 1 },
                                            [
                                              B('div', oa, [
                                                SA(
                                                  m(d.value.name) +
                                                    ' · ' +
                                                    m(d.value.stars) +
                                                    '★ · ' +
                                                    m(t.value.gold) +
                                                    ' ',
                                                  1,
                                                ),
                                                p[27] || (p[27] = B('i', { class: 'coin' }, null, -1)),
                                              ]),
                                              B('div', sa, [
                                                (C(!0),
                                                y(
                                                  vA,
                                                  null,
                                                  jA(
                                                    A.team,
                                                    (h) => (
                                                      C(),
                                                      y(
                                                        'button',
                                                        {
                                                          class: 'pick',
                                                          key: h.id,
                                                          'aria-label': h.name,
                                                          'aria-pressed': d.value.id === h.id,
                                                          onClick: (F) => (d.value = h),
                                                        },
                                                        [
                                                          A.atlas || h.image
                                                            ? (C(),
                                                              y(
                                                                'img',
                                                                {
                                                                  key: 0,
                                                                  src: A.atlas ? tA.value[h.skill] : h.image,
                                                                  alt: '',
                                                                },
                                                                null,
                                                                8,
                                                                la,
                                                              ))
                                                            : (C(), y('span', ga, m(h.name.slice(0, 3)), 1)),
                                                          B('small', null, '×' + m(q(of)(t.value, h)), 1),
                                                          B(
                                                            'b',
                                                            {
                                                              class: xA({
                                                                poor: q(VA)[h.skill].cost > t.value.gold,
                                                              }),
                                                            },
                                                            m(q(VA)[h.skill].cost),
                                                            3,
                                                          ),
                                                        ],
                                                        8,
                                                        va,
                                                      )
                                                    ),
                                                  ),
                                                  128,
                                                )),
                                              ]),
                                              B('div', ca, [
                                                B('div', null, [
                                                  SA(m(q(VA)[d.value.skill].name), 1),
                                                  p[28] || (p[28] = B('br', null, null, -1)),
                                                  B(
                                                    'small',
                                                    null,
                                                    'Урон ' +
                                                      m(q(VA)[d.value.skill].power) +
                                                      ' · Радиус ' +
                                                      m(x.value),
                                                    1,
                                                  ),
                                                ]),
                                                B(
                                                  'button',
                                                  {
                                                    class: 'buy',
                                                    disabled:
                                                      !q(of)(t.value, d.value) ||
                                                      q(VA)[d.value.skill].cost > t.value.gold,
                                                    onClick: p[6] || (p[6] = (h) => se(d.value.id)),
                                                  },
                                                  [
                                                    SA(
                                                      m(
                                                        q(of)(t.value, d.value)
                                                          ? q(VA)[d.value.skill].cost > t.value.gold
                                                            ? 'Не хватает ' +
                                                              (q(VA)[d.value.skill].cost - t.value.gold)
                                                            : 'Поставить · ' + q(VA)[d.value.skill].cost
                                                          : 'Все заняты',
                                                      ) + ' ',
                                                      1,
                                                    ),
                                                    p[29] || (p[29] = B('i', { class: 'coin' }, null, -1)),
                                                  ],
                                                  8,
                                                  Pa,
                                                ),
                                              ]),
                                            ],
                                            64,
                                          ))
                                        : (C(), y('p', na, 'Призови героиню на Алтаре')),
                                    ],
                                    64,
                                  )),
                          ],
                          2,
                        ),
                      ],
                      2,
                    ))
                  : o.value || ['lost', 'won'].includes(t.value.phase) || X.value.startsWith('Ошибка')
                    ? (C(),
                      y('div', Da, [
                        B(
                          'div',
                          { class: xA(['panel endpanel', { victory: t.value.phase === 'won' }]) },
                          [
                            t.value.phase === 'won' || t.value.phase === 'lost'
                              ? (C(), y('div', aa, m(t.value.phase === 'won' ? '♛' : '✕'), 1))
                              : iA('v-if', !0),
                            B(
                              'h2',
                              null,
                              m(
                                t.value.phase === 'won'
                                  ? 'Территория освобождена'
                                  : t.value.phase === 'lost'
                                    ? 'Рой прорвался'
                                    : 'Бой на паузе',
                              ),
                              1,
                            ),
                            B(
                              'small',
                              Ba,
                              'Этап ' +
                                m(q(H)) +
                                ' · ' +
                                m(v.value?.mode ? 'Натиск' : 'Дозор') +
                                ' · ' +
                                terrainNames[arena.value],
                              1,
                            ),
                            t.value.phase === 'won'
                              ? (C(), y('p', ba, 'Матка повержена. Дорога в поселение снова открыта.'))
                              : iA('v-if', !0),
                            !v.value && t.value.phase === 'won' && A.atlas
                              ? (C(),
                                y('div', Ha, [
                                  (C(!0),
                                  y(
                                    vA,
                                    null,
                                    jA(
                                      A.team.filter((h) => q(of)(t.value, h) < h.copies),
                                      (h, F) => (
                                        C(),
                                        y(
                                          'img',
                                          {
                                            key: h.id,
                                            src: tA.value[h.skill],
                                            style: pA({ animationDelay: 0.3 + F * 0.14 + 's' }),
                                            alt: h.name,
                                          },
                                          null,
                                          12,
                                          ua,
                                        )
                                      ),
                                    ),
                                    128,
                                  )),
                                ]))
                              : iA('v-if', !0),
                            B('div', wa, [
                              B('div', null, [
                                p[30] || (p[30] = B('small', null, 'Волна', -1)),
                                B('b', null, m(t.value.wave) + ' / ' + m(g.value.length), 1),
                              ]),
                              B('div', null, [
                                p[31] || (p[31] = B('small', null, 'Здоровье', -1)),
                                B('b', null, m(t.value.lives) + ' / 20', 1),
                              ]),
                              v.value && !v.value.test
                                ? (C(),
                                  y('div', Qa, [
                                    p[32] || (p[32] = B('small', null, 'Рекорд', -1)),
                                    B('b', null, m(I.value.best[v.value.mode]) + ' / 30', 1),
                                  ]))
                                : iA('v-if', !0),
                            ]),
                            o.value && f.trial && q(Bt)
                              ? (C(),
                                y(
                                  'small',
                                  da,
                                  'За последнюю секунду · ' + m(q(Bt)) + ' FPS · до ' + m(q(tr)) + ' жуков',
                                  1,
                                ))
                              : iA('v-if', !0),
                            v.value?.test ? (C(), y('p', Xa, 'Тест · без сохранения')) : iA('v-if', !0),
                            X.value && X.value !== 'Территория освобождена'
                              ? (C(), y('p', pa, m(X.value), 1))
                              : iA('v-if', !0),
                            Hf.value
                              ? (C(), y('p', Ca, m(Hf.value), 1))
                              : o.value && q(Pe) && !v.value?.test
                                ? (C(), y('small', ya, '✓ Бой сохранён на этом устройстве'))
                                : iA('v-if', !0),
                            D.value
                              ? (C(), y('button', { key: 8, onClick: j }, 'Повторить запись мастерства'))
                              : iA('v-if', !0),
                            X.value.startsWith('Повторить')
                              ? (C(), y('button', { key: 9, onClick: Pi }, 'Сохранить'))
                              : iA('v-if', !0),
                            v.value
                              ? (C(), pf(BattleBook, { key: 'stats', run: v.value }, null, 8, ['run']))
                              : iA('v-if', !0),
                            B('div', La, [
                              o.value && !['won', 'lost'].includes(t.value.phase)
                                ? (C(),
                                  y(
                                    'button',
                                    { key: 0, class: 'go', onClick: p[8] || (p[8] = (h) => (o.value = !1)) },
                                    'Продолжить',
                                  ))
                                : iA('v-if', !0),
                              A.stage
                                ? (C(),
                                  y(
                                    'button',
                                    {
                                      key: 1,
                                      class: xA({ go: !o.value || ['won', 'lost'].includes(t.value.phase) }),
                                      disabled: X.value === 'Сохранение…',
                                      onClick:
                                        p[9] ||
                                        (p[9] = (h) => {
                                          ;(NA(), r('close'))
                                        }),
                                    },
                                    'К карте',
                                    10,
                                    ma,
                                  ))
                                : iA('v-if', !0),
                              o.value && !['won', 'lost'].includes(t.value.phase)
                                ? (C(),
                                  y(
                                    'button',
                                    {
                                      key: 2,
                                      class: 'option',
                                      role: 'switch',
                                      'aria-checked': s.value,
                                      onClick: p[10] || (p[10] = (h) => (s.value = !s.value)),
                                    },
                                    [
                                      p[33] || (p[33] = B('span', null, 'Числа урона', -1)),
                                      B('i', { class: xA({ on: s.value }) }, null, 2),
                                    ],
                                    8,
                                    Ua,
                                  ))
                                : iA('v-if', !0),
                              B('div', xa, [
                                v.value
                                  ? (C(),
                                    y(
                                      'button',
                                      {
                                        key: 0,
                                        disabled: X.value === 'Сохранение…',
                                        onClick: p[11] || (p[11] = (h) => (P.value = !0)),
                                      },
                                      'Древо и новый бой',
                                      8,
                                      Ra,
                                    ))
                                  : iA('v-if', !0),
                                v.value
                                  ? (C(),
                                    y(
                                      'button',
                                      {
                                        key: 1,
                                        onClick:
                                          p[12] ||
                                          (p[12] = (h) => Q(v.value.mode, v.value.test ? v.value.world.wave : 0)),
                                        disabled: X.value === 'Сохранение…',
                                      },
                                      'Повторить дозор',
                                      8,
                                      ha,
                                    ))
                                  : iA('v-if', !0),
                              ]),
                            ]),
                          ],
                          2,
                        ),
                      ]))
                    : iA('v-if', !0),
              ],
              2,
            ),
          ])
        )
      )
    },
  }),
  jo = qf(qa, [['__scopeId', 'data-v-5a78a658']]),
  Wo = 'watch-art:85ea90ad6623b3f17c34.webp',
  Eo = 'watch-art:bf818dc58d4afd3aee8c.webp',
  No = 'watch-art:c3f403dc879591a05d96.webp',
  Io = 'watch-art:a64600e3b065c1371a17.webp',
  Ko = 'watch-art:a8be10ec82436e716915.webp',
  Sa = { key: 1, class: 'journey' },
  ja = { class: 'progress', 'aria-label': 'Пройдено этапов' },
  Wa = { class: 'land' },
  Ea = ['src'],
  Na = ['disabled', 'aria-label', 'onClick'],
  Ia = ['disabled'],
  Ka = { class: 'region-index' },
  ka = ['disabled'],
  Va = { class: 'stage-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Этап кампании' },
  za = { class: 'stage-actions' },
  Ja = Tf({
    __name: 'Campaign',
    props: {
      team: {},
      cleared: {},
      atlas: {},
      trial: { type: Boolean },
      preview: { type: Boolean },
      mastery: {},
      saveMastery: { type: Function },
      save: { type: Function },
    },
    emits: ['close'],
    setup(A) {
      const e = A,
        f = lA(Math.floor(Math.min(_f - 1, e.cleared) / Ee)),
        r = lA(0),
        t = lA(0),
        i = CA(() => xl[f.value]),
        o = CA(() =>
          i.value.points.map(([s, v], g) => {
            const l = f.value * Ee + g + 1
            return {
              id: l,
              x: s,
              y: v,
              boss: l % Ee === 0,
              done: l <= e.cleared,
              locked: !e.trial && !e.preview && l > e.cleared + 1,
            }
          }),
        )
      function n() {
        ;(t.value === e.cleared && e.cleared < _f && (f.value = Math.floor(e.cleared / Ee)), (t.value = 0))
      }
      return (s, v) =>
        t.value
          ? (C(),
            pf(
              jo,
              {
                key: 0,
                stage: t.value,
                team: A.team,
                trial: A.trial,
                preview: A.preview,
                atlas: A.atlas,
                ranger: q(Ko),
                mage: q(Wo),
                fairy: q(Io),
                bomber: q(No),
                artillery: q(Eo),
                mastery: A.mastery,
                'save-mastery': A.saveMastery,
                save: A.save ? () => A.save(t.value) : void 0,
                onClose: n,
              },
              null,
              8,
              [
                'stage',
                'team',
                'trial',
                'preview',
                'atlas',
                'ranger',
                'mage',
                'fairy',
                'bomber',
                'artillery',
                'mastery',
                'save-mastery',
                'save',
              ],
            ))
          : (C(),
            y('section', Sa, [
              B('header', null, [
                !A.trial && !A.preview
                  ? (C(),
                    y(
                      'button',
                      {
                        key: 0,
                        'aria-label': 'В окрестности',
                        class: 'back',
                        onClick: v[0] || (v[0] = (g) => s.$emit('close')),
                      },
                      '‹',
                    ))
                  : iA('v-if', !0),
                B('div', null, [
                  B('strong', null, m(q(nf)[f.value][0]), 1),
                  B('small', null, m(q(nf)[f.value][1]), 1),
                ]),
                B('span', ja, m(A.cleared) + ' / ' + m(q(_f)), 1),
              ]),
              B('div', Wa, [
                B('img', { class: 'terrain', src: i.value.image, alt: '', draggable: 'false' }, null, 8, Ea),
                (C(!0),
                y(
                  vA,
                  null,
                  jA(
                    o.value,
                    (g) => (
                      C(),
                      y(
                        'button',
                        {
                          key: g.id,
                          disabled: g.locked,
                          class: xA([
                            'sigil',
                            { flag: !0, done: g.done, boss: g.boss, current: g.id === A.cleared + 1 },
                          ]),
                          'aria-label':
                            'Уровень ' +
                            g.id +
                            (g.boss ? ' · Босс' : '') +
                            (g.done ? ' · Пройден' : g.id === A.cleared + 1 ? ' · Текущий' : ''),
                          style: pA({ left: g.x / 4.5 + '%', top: g.y / 8 + '%' }),
                          onClick: (l) => (r.value = g.id),
                        },
                        [
                          B(
                            'img',
                            {
                              class: 'waymark',
                              src: tdMedal(g.id, g.done, g.id === A.cleared + 1, g.boss),
                              alt: '',
                              draggable: 'false',
                            },
                            null,
                            8,
                            ['src'],
                          ),
                          B('span', { class: 'fort-id' }, m(g.id), 1),
                        ],
                        14,
                        Na,
                      )
                    ),
                  ),
                  128,
                )),
              ]),
              B('footer', null, [
                B(
                  'button',
                  {
                    'aria-label': 'Предыдущий регион',
                    disabled: !f.value,
                    onClick: v[1] || (v[1] = (g) => f.value--),
                  },
                  '‹',
                  8,
                  Ia,
                ),
                B('div', Ka, [
                  SA('Регион ' + m(f.value + 1) + ' из ' + m(q(nf).length), 1),
                  B('small', null, 'Этапы ' + m(f.value * q(Ee) + 1) + '–' + m((f.value + 1) * q(Ee)), 1),
                ]),
                B(
                  'button',
                  {
                    'aria-label': 'Следующий регион',
                    disabled: f.value === q(nf).length - 1,
                    onClick: v[2] || (v[2] = (g) => f.value++),
                  },
                  '›',
                  8,
                  ka,
                ),
              ]),
              r.value
                ? (C(),
                  y(
                    'div',
                    { key: 0, class: 'shade', onClick: v[5] || (v[5] = oi((g) => (r.value = 0), ['self'])) },
                    [
                      B('div', Va, [
                        B('small', null, m(q(nf)[f.value][0]), 1),
                        B('h2', null, 'Уровень ' + m(r.value) + m(r.value % q(Ee) === 0 ? ' · Босс' : ''), 1),
                        B('p', null, m(r.value <= A.cleared ? 'Повторный бой' : q(nf)[f.value][1]), 1),
                        B(
                          'div',
                          { class: 'terrainCard terrain' + trailFor(r.value) },
                          [B('strong', null, m(terrainNames[trailFor(r.value)]), 1)],
                          2,
                        ),
                        B('div', za, [
                          B('button', { onClick: v[3] || (v[3] = (g) => (r.value = 0)) }, 'Назад'),
                          B(
                            'button',
                            {
                              class: 'primary',
                              onClick:
                                v[4] ||
                                (v[4] = (g) => {
                                  ;((t.value = r.value), (r.value = 0))
                                }),
                            },
                            'В бой',
                          ),
                        ]),
                      ]),
                    ],
                  ))
                : iA('v-if', !0),
            ]))
    },
  }),
  Fa = qf(Ja, [['__scopeId', 'data-v-ac8d719d']])
