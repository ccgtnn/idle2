// Forest watch simulation. One advance = 50 ms. All temporary effects belong to a single world.
import {health as IA,speed as lA,loot as bA,pads as O,onRoad as Z,end as K} from './classic'
import {defenders as u} from './roster'
const orders = ["000000", "000110010", "100200110", "2220000110", "001110221101", "30001020012", "44010024101", "22003311100012", "00550120055101", "220060011221", "1122551002211211", "30300220012410032", "144011122003144011122003", "305110240015305110240015", "223344111111551122330", "11115555111155551111", "22230222302223022230", "404441111440422001155", "113355002244113355002244", "44551162211554411", "550111155011115501111550", "223324422332442233244", "441115555441115555441115555", "0303303033003033030330", "441255324412553244125532", "225551115555222111555111555", "334422443344224433442244", "5115511442251155114422551111", "35524413355244133552441335524", "22334461100551223344001155"]
const D = (e: any, A: any) => Math.hypot(e.x - A.x, e.y - A.y)
const rankPrice = (e: any, A: any) => Math.round(u[e.i].cost * (e.i === 8 && A === 0 ? 0.24 : 1) * [0.5, 0.85, 1.1, 1.55, 2.2, 0][e.l[A]] / 5) * 5
const radius = (e: any) => u[e.i].r * (1 + .02 * (e.skill?.[8] || 0)) * (1 + (e.ext || 0)) * (1 + (e.scope || 0)) * (e.i === 30 && e.l[1] ? (e.l[1] >= 3 ? 1.25 : 1.10) : 1) * (e.i === 10 && e.l[0] >= 3 ? 1.25 : e.i === 1 && e.l[0] >= 5 ? 5 : e.i === 1 && e.l[0] >= 3 ? 1.35 : e.i === 7 && e.l[0] >= 3 ? 1.3 : e.i === 0 && e.l[0] ? 1.12 : 1)
const copyLimit = (e: any) => [7, 8, 9, 16, 17, 18, 19, 27, 28, 29, 36, 37, 38, 39, 44, 45, 46, 47, 48, 49, 51, 54, 55, 56, 58, 59, 60, 61, 64, 65, 66, 67, 68].includes(e) ? 1 : 2
const canRank = (e: any, A: any) => e.l[A] < 5 && (e.l[A] < 2 || e.l[1 - A] < 3);
function createWorld(e: any, A = false, t = 1, ranks: number[] = [], level = 0, stage = 1) {
    const skill = Array.from({ length: 9 }, (_: any, i: any) => ranks[i] || 0);
    return { team: [...e], skill, level, stage, shield: skill[6], test: A, wave: t, phase: "ready" as const, gold: A ? 3e3 : 200 + 10 * skill[0], lives: 20, t: 0, clock: 0, spawn: 0, units: Array(10).fill(null), enemies: [], traps: [], zones: [], fx: [], lines: [], kills: 0, bonus: 0, seq: 0, combos: 0, breach: false, report: "", id: 0 };
}
function placeUnit(e: any, A: any, t: any) {
    return !O[A] || e.units[A] || !e.team.includes(t) || e.gold < u[t].cost || e.units.filter((f: any) => f?.i === t).length >= copyLimit(t) ? false : (e.gold -= u[t].cost, e.units[A] = { ...O[A], skill: e.skill, low: !u[t].key.startsWith("SSR"), p: A, i: t, l: [0, 0], paid: u[t].cost, shots: 0, wait: 0, acid: 0, echo: 0, streak: 0, full: e.phase === "ready", credit: 0, damage: 0, target: 0, focus: 0, last: -1e6 }, true);
}
function buyRank(e: any, A: any, t: any) {
    let f = e.units[A];
    if (!f || !canRank(f, t) || e.gold < rankPrice(f, t))
        return false;
    let c = rankPrice(f, t);
    return e.gold -= c, f.paid += c, f.l[t]++, true;
}
function sellUnit(e: any, A: any) {
    let t = e.units[A];
    t && (e.gold += Math.floor(t.paid * ([.7, .75, .8, .85][t.skill[1]])), e.units[A] = null, e.traps = e.traps.filter((f: any) => f.u !== t), e.zones = e.zones.filter((f: any) => f.u !== t));
}
function layTrap(e: any, A: any, t: any, f = false) {
    if (e.traps.filter((c: any) => c.u === A).length >= (A.i === 6 && A.l[1] >= 5 ? 16 : 8))
        return;
    const point = Z(t);
    e.traps.push({ ...point, u: A, d: t, seed: f });
    if (A.i === 16) {
        A.trapAt = e.clock;
        A.trapX = point.x;
    }
}
function roadSamples(e: any) {
    let A = [];
    for (let t = 0; t < K; t += 26)
        D(Z(t), e) < radius(e) - 10 && A.push(t);
    return A;
}
// Reuse the exact placement rule to aim the cosmetic wind-up.
function trapDistance(h: number[], A: any, c: any) {
    return c ? h.reduce((a: any, s: any) => Math.abs(s - c.d - 18) < Math.abs(a - c.d - 18) ? s : a) : h[(A.shots * 7 + Math.floor(h.length * 0.4)) % h.length];
}
function honeyAim(w: any, A: any): number | undefined {
    if (w.traps.filter((c: any) => c.u === A).length >= 8)
        return;
    const samples = A.ds ?? roadSamples(A);
    if (!samples.length)
        return;
    const target = w.enemies.find((q: any) => q.hp > 0 && D(q, A) <= radius(A));
    return Z(trapDistance(samples, A, target)).x;
}
function snareDistance(samples: number[], target: any) {
    return samples.reduce((p, q) => Math.abs(q - target.d - 13) < Math.abs(p - target.d - 13) ? q : p);
}
function snareLimit(h: any) {
    return h.i === 52 ? (h.l[1] >= 3 ? 9 : h.l[1] ? 5 : 2) : 6;
}
function bridaAim(w: any, h: any): number | undefined {
    if (w.traps.filter((t: any) => t.u === h && !t.mini).length >= snareLimit(h))
        return;
    const near = (q: any) => q.hp > 0 && D(q, h) <= radius(h);
    const target = w.enemies.find((q: any) => q.brood && near(q)) || w.enemies.find(near);
    if (!target)
        return;
    const samples = h.lanes ?? roadSamples(h);
    return samples.length ? Z(snareDistance(samples, target)).x : undefined;
}
function startWave(e: any) {
    if (e.phase !== "ready" || !e.units.some((A: any) => A && !passive(A.i)))
        return false;
    e.pulses = [];
    e.echoes = [];
    e.nodes = [];
    e.rubble = [];
    for (const unit of e.units)
        if (unit) {
            unit.spared = unit.tyra = unit.renew = 0;
            unit.voices = [];
            unit.charged = unit.before = null;
            unit.rescues = unit.gather = unit.pull = unit.charge = unit.clean = unit.refresh = 0;
            unit.healed = unit.gate = false;
            unit.saves = unit.resetAt = 0;
            unit.prev = null;
            unit.counts = {};
            unit.kinds = [];
            unit.thefts = 0;
            unit.elitePaid = false;
            unit.lastKind = -1;
            unit.stolen = new Set();
            unit.nextPulse = unit.nextWave = unit.stealTime = 0;
            if (unit.i === 53) delete unit.pulseAt;
            if (unit.i === 55) delete unit.mirrorAt;
            if (unit.i === 56) delete unit.repairAt;
        }
    e.phase = "fight", e.t = e.spawn = e.bonus = 0, e.breach = false, e.report = "";
    for (let A of e.units)
        if (A && (A.full = true, A.pots = A.gravity = A.heal = 0, A.credit = A.wait = A.acid = A.focus = A.echo = 0, A.last = -1e6, A.i === 8 && A.l[1] >= 2)) {
            let t = roadSamples(A), f = A.l[1] >= 3 ? 8 : 4;
            for (let c = 0; c < f; c++)
                layTrap(e, A, t[Math.floor(t.length * (c + 0.5) / f)], true);
        }
    return true;
}
function spawnBug(e: any, A: any, t = 0) {
    let f = Math.round(IA[A] * (1 + (e.stage - 1) * .0015 + (e.stage % 12 === 0 ? .04 : 0)) * (1 + Math.max(0,e.wave-20)*.022) * (A===6 && e.wave===30 ? 1.35 : 1) * (1 + Math.max(0, e.wave - 6) * .014 + e.level * (.09 + .009 * e.wave)) * (A === 6 ? (e.wave === 10 ? .24 : e.wave === 20 ? .48 : .82) : 1 + Math.max(0, e.wave - 17) * .025) * (1 + (e.wave - 1) * 0.22)), c: any = { ...Z(t), d: t, k: A, id: ++e.id, max: f, hp: f, stop: 0, slow: 0, ice: 0, fire: 0, venom: 0, dose: 0, acid: 0, guard: 0, dead: false, shield: A === 2 ? Math.round(f * 0.16) : 0, brood: A === 6 ? { rage: false, clock: 0 } : null };
    if (c.brood && e.wave === 10) {
        c.elite = 3;
        c.shield = Math.round(f * .16);
    }
    if (c.brood && e.wave === 20)
        c.elite = 5;
    return e.enemies.push(c), c;
}
function bonusGold(e: any, A: any, t: any) {
    let f = Math.min(t, 30 - e.bonus);
    e.gold += f, e.bonus += f, A.credit += f;
}
function drawPulse(e: any, A: any, t: any, f = 60) {
    e.lines.length < 42 && e.lines.push({ x: A.x, y: A.y, color: t, r: f, age: 0 });
}
function beam(e: any, A: any, t: any, f = u[A.i].color) {
    e.lines.length < 42 && e.lines.push({ x: A.x, y: A.y - 50, tx: t.x, ty: t.y - 20, color: f, age: 0 });
}
function $(e: any, A: any, t: any, f: any, c: any, l: any) {
    e.zones.length >= 30 && e.zones.shift(), e.zones.push({ ...Z(t), d: t, r: f, u: A, kind: c, life: l });
}
function slow(e: any, A: any) {
    e.slow = Math.max(e.slow, A);
}
function stunBug(e: any, A: any) {
    if (e.brood) {
        slow(e, 20);
        return;
    }
    e.guard || (e.stop = Math.max(e.stop, A), e.guard = A + 30);
}
function damage(e: any, A: any, t: any, f: any, c = false, l = true) {
    if (t.hp <= 0)
        return;
    let n = e.tag?.k === t.k && e.tag.until > e.clock && e.units[e.tag.u.p] === e.tag.u ? e.tag.u.l[1] : 0;
    (n >= 5 || t.crack) && (c = true);
    if (t.sign > e.clock && t.mark === 1.25)
        c = true;
    if (l && A.nextPower) {
        f *= A.nextPower;
        A.nextPower = 0;
    }
    if (A.sight > e.clock)
        c = true;
    if (l && A.charged)
        f += empowered(e, A, t) || 0;
    let r = f * (1 + (A.low ? .04 * e.skill[3] : 0) + (t.k === 2 || t.k === 3 ? .05 * e.skill[4] : t.k === 6 ? .06 * e.skill[5] : 0)) * (A.inspire || 1) * (t.marked || 1) * (t.exposed > e.clock ? t.expose : 1) * (A.watch >= 2 && [3, 5, 6].includes(t.k) ? A.watch >= 4 ? 1.35 : 1.2 : 1) * (1 + (A.lunch || 0)) * (t.sign > e.clock ? t.mark : 1) * (t.netEnd > e.clock ? t.net : 1) * (n >= 4 ? 1.2 : n >= 2 ? 1.1 : 1) * (A.boostEnd > e.clock ? A.boost : 1) * (t.curse > 0 ? 1.25 : 1) * (t.k === 2 && !c ? Math.min(1, .65 + (t.stripEnd > e.clock ? t.strip : 0)) : 1);
    if (t.shield && !c) {
        let B = Math.min(t.shield, r);
        t.shield -= B, r -= B;
    }
    if (r > 0)
        linkDamage(e, t, r);
    if (t.debt)
        t.debt.sum += Math.min(t.hp, r);
    A.damage += Math.min(t.hp, r), t.hp -= r, l && t.hp > 0 && !e.fx.some((B: any) => B.id === t.id) && e.fx.push({ id: t.id, ticks: 10, x: t.x, y: t.y, k: 0, kill: false, value: Math.round(r) });
}
function poison(e: any, A: any, t: any) {
    if (A.i === 40) {
        venom(A, t);
        return;
    }
    t.hp <= 0 || (t.venom = 80, t.toxic = A, t.dose = Math.min(4, t.dose + 1), A.l[0] && slow(t, 80), t.dose === 4 && A.l[0] >= 2 && (stunBug(t, 20), A.l[0] >= 3 && (t.curse = 60), t.dose = A.l[0] >= 5 ? 3 : 1, A.l[0] >= 5 && damage(e, A, t, 75, true)));
}
function ignite(e: any, A: any, t: any) {
    t.hp <= 0 || (t.venom && t.combo !== e.t && !(t.lock > 0) && (t.lock = 35, t.combo = e.t, e.combos++, damage(e, A, t, 10 * t.dose, true, false), drawPulse(e, t, "#aff777", 45)), t.fire = 60, t.hot = A);
}
function nearby(e: any, A: any, t: any) {
    return e.enemies.filter((f: any) => f.hp > 0 && f !== A && D(A, f) <= t);
}
function blast(e: any, A: any, t: any, f: any, c: any, l = 0) {
    drawPulse(e, t, "#ff9954", f);
    for (let n of e.enemies)
        if (n.hp > 0 && D(t, n) <= f) {
            let r = n.fire > 0;
            ignite(e, A, n), damage(e, A, n, c * (r && A.l[1] ? 1.35 : 1)), n.hp <= 0 && (n.depth = l);
        }
}
function attack(e: any, A: any, t: any, f = false) {
    let c = t[0], [l, n] = A.l, r = u[A.i], B = r.d;
    if (A.i === 6 || A.i === 4 || A.i === 16) {
        let h = A.ds ?? (A.ds = roadSamples(A)), w = trapDistance(h, A, c);
        layTrap(e, A, w), A.i === 6 && n >= 5 && layTrap(e, A, h[(h.indexOf(w) + 5) % h.length]), A.shots++, A.last = e.t;
        return;
    }
    if (!c)
        return;
    if (A.forge)
        forged(e, A, t);
    if (A.i === 1 && (c = t.reduce((h: any, w: any) => h.hp > w.hp ? h : w)), A.shots++, A.last = e.t, A.i >= 10)
        return A.i >= 50 ? talent(e, A, t) : A.i >= 40 ? fifth(e, A, t) : A.i >= 30 ? fourth(e, A, t) : A.i >= 20 ? newAttack(e, A, t) : secondGroup(e, A, t);
    let Q = A.shots;
    if (A.i === 9) {
        A.focus = A.target === c.id ? A.focus + (l >= 3 ? 6 : 3) : 0, A.target = c.id;
        let h = l >= 2 && A.focus >= 60 ? Math.max(3, l) : l ? 1 + Math.min(1, A.focus / 60) : 1;
        beam(e, A, c, h >= 3 ? "#fff8cd" : "#ff7330");
        let w = n ? t.filter((a: any) => (c.x - A.x) * (a.x - A.x) + (c.y - A.y) * (a.y - A.y) > 0.62 * D(c, A) * D(a, A)).slice(0, n >= 3 ? 9 : 5) : [c];
        for (let a of w)
            (n >= 2 || Q % 4 === 0) && ignite(e, A, a), damage(e, A, a, B * (a === c ? h : n >= 4 ? 1 : 0.65), h >= 3, Q % 3 === 1);
        if (l >= 5 && h >= 5)
            for (let a of nearby(e, c, 145))
                damage(e, A, a, 18, true, false);
        n >= 5 && Q % 10 === 0 && blast(e, A, c, 165, 140), n >= 2 && Q % 7 === 0 && $(e, A, c.d, 85, "fire", 100);
        return;
    }
    if (beam(e, A, c), A.i === 0) {
        if (damage(e, A, c, B * (l >= 4 && c.bleed ? 2 : 1), l >= 2 && Q % 4 === 0), l >= 3 && (c.bleed = 60, c.cut = A), l >= 5 && (c.brood || c.hp <= 0.24 * c.max) && damage(e, A, c, c.brood ? 90 : c.hp, true), n >= 3) {
            let h = c;
            for (let w of n >= 5 && Q % 3 === 0 ? t.slice(1) : nearby(e, c, 200).slice(0, n >= 4 ? 3 : 1))
                beam(e, h, w, r.color), damage(e, A, w, B * 0.65), h = w;
        }
        n >= 2 && Q % 3 === 0 && damage(e, A, c, B * 0.55);
    }
    else if (A.i === 1) {
        let h = l >= 2 && Q % (l >= 4 ? 3 : 4) === 0;
        if (damage(e, A, c, B * (l && c.k === 2 ? 1.4 : 1) * (h ? 2.6 : 1) * (l >= 5 && c.brood ? 2 : 1), h), n >= 5 && damage(e, A, c, B, true), n) {
            let w = c.x - A.x, a = c.y - A.y;
            for (let s of t.filter((i: any) => i !== c && Math.abs((i.x - A.x) * a - (i.y - A.y) * w) < (n >= 3 ? 90 : 45) * D(A, c) && (i.x - A.x) * w + (i.y - A.y) * a > 0).slice(0, n >= 4 ? 99 : n >= 2 ? 4 : 1))
                beam(e, A, s), damage(e, A, s, B * (n >= 4 ? 1 : 0.8)), n >= 5 && damage(e, A, s, B, true);
        }
    }
    else if (A.i === 2)
        poison(e, A, c), damage(e, A, c, B);
    else if (A.i === 3)
        blast(e, A, c, n >= 3 ? 139 : 103, B), l && $(e, A, c.d, l >= 5 ? 200 : l >= 2 ? 90 : 55, "fire", l >= 3 ? 80 : 40);
    else if (A.i === 5) {
        let h = n && t[1] || c, w = [c, h];
        n >= 2 && t[2] && w.push(...t.slice(2, n >= 4 ? 8 : n >= 3 ? 6 : 4));
        for (let [a, s] of w.entries()) {
            a && beam(e, w[a - 1], s, r.color);
            let i = s.ice > 0;
            (a || l >= 3) && l && (s.ice = 40), a === 1 && s === c && l >= 2 && stunBug(c, 20), a === w.length - 1 && a && s !== c && n >= 2 && (c.venom && poison(e, c.toxic, s), c.fire && ignite(e, c.hot, s)), s.ice && s.fire && !s.steam && (s.steam = 40, e.combos++, damage(e, A, s, 35, true), drawPulse(e, s, "#a9efff")), damage(e, A, s, B * (i && l >= 4 ? 1.6 : 1) * (n >= 4 ? 1 + 0.15 * a : 1));
        }
        if (l >= 5 && Q % 3 === 0) {
            drawPulse(e, A, r.color, radius(A));
            for (let a of t)
                stunBug(a, 20), damage(e, A, a, 60);
        }
        n >= 5 && (beam(e, w.at(-1), c, r.color), damage(e, A, c, 32 * w.length));
    }
}
function fireUnits(e: any) {
    let A = e.units.find((c: any) => c?.i === 7), t = e.units.find((c: any) => c?.i === 8);
    if (t?.l[1])
        for (let c of e.enemies)
            D(c, t) <= radius(t) && (c.root = 2, t.l[1] >= 4 && (c.cut = t, c.bleed = 20), t.l[1] >= 5 && (c.curse = 20));
    for (let c of e.units)
        c?.i === 17 && cleanseAcid(e, c);
    let f = null;
    for (let c of e.units) {
        if (!c || passive(c.i))
            continue;
        let l = A && D(c, A) <= radius(A);
        l && (!f || c.last > f.last) && (f = c), c.acid > 0 && (c.acid = l && A.l[0] >= 5 ? 0 : c.acid - 1);
        let n = l ? A.l[0] >= 5 ? 0.5 : A.l[0] >= 2 && e.t % 200 < (A.l[0] >= 4 ? 120 : 60) ? 0.35 : A.l[0] ? 0.16 : 0.08 : 0, r = (c.i === 16 && c.l[1] >= 3 ? 2 : 1) * (c.i === 4 && c.l[0] >= 3 ? 2 : c.i === 6 && c.l[1] >= 3 ? 1.5 : 1) * (1 + n) * (c.i === 0 && c.l[1] ? 1.15 : 1) * (l && A.l[1] && [3, 4, 5, 6].includes(c.i) ? 1 / 0.9 : 1);
        if (c.wait -= r * (1 + (c.extraRate || 0) + (c.yas > e.clock ? .2 : 0) + (c.borrow > e.clock ? c.borrowRate : 0)) * (1 + (c.tea || 0) + (c.foxEnd > e.clock ? c.fox : 0) + (c.songEnd > e.clock ? c.song : 0)) / (1 - (c.time || 0)) * (c.rush > e.clock ? (c.l[1] >= 3 ? 1.5 : 1.2) : 1) * (c.acid ? 0.7 + .08 * e.skill[7] : 1), c.wait > 0)
            continue;
        let B = e.enemies.filter((Q: any) => Q.hp > 0 && D(Q, c) <= radius(c));
        if (!B.length && c.i !== 4 && c.i !== 6 && c.i !== 16) {
            c.wait = 0, c.focus = c.target = 0;
            continue;
        }
        attack(e, c, B), companions(e, c, B), c.wait = c.instant ? (c.instant = false, 1) : Math.max(-2, c.wait) + (c.i === 21 && c.l[0] >= 4 ? 24 : c.i === 52 && c.l[1] >= 4 ? 24 : c.i === 53 && c.l[0] >= 4 ? 40 : u[c.i].cd);
    }
    if (A?.l[1] >= 2 && f && f.last >= 0 && e.t - A.echo >= (A.l[1] >= 5 ? 120 : A.l[1] >= 3 ? 160 : 240)) {
        let c = e.units.filter((l: any) => l && l !== f && !passive(l.i) && D(l, A) <= radius(A));
        for (let l of [f, ...c].slice(0, A.l[1] >= 5 ? 10 : A.l[1] >= 4 ? 2 : 1)) {
            let n = e.enemies.filter((r: any) => r.hp > 0 && D(r, l) <= radius(l));
            n.length && (attack(e, l, n, true), A.echo = e.t, drawPulse(e, l, "#ebacff"));
        }
    }
}
function triggerTraps(e: any) {
    for (let A = e.traps.length - 1; A >= 0; A--) {
        let t = e.traps[A], f = t.u, [c, l] = f.l, n = e.enemies.find((r: any) => r.hp > 0 && Math.abs(r.d - t.d) < 39);
        if (n && (f.i === 52 || f.i === 57)) {
            e.traps.splice(A, 1);
            snare(e, t, n);
            continue;
        }
        if (n)
            if (e.traps.splice(A, 1), f.i === 16)
                f.pots = (f.pots || 0) + 1, n.honey = 40, n.sticky = c >= 4 ? 0.6 : c ? 0.75 : 0.82, c >= 2 && $(e, f, t.d, 90, "honey", c >= 3 ? 100 : 60), damage(e, f, n, 39), drawPulse(e, t, "#ffbf35", 90);
            else if (f.i === 4) {
                if (stunBug(n, c >= 2 ? 30 : c ? 20 : 12), c >= 2 && !n.brood && (n.brake = 40), l) {
                    slow(n, 40);
                    let r = nearby(e, n, 130)[0];
                    r && slow(r, 40);
                }
                if (l >= 2 && $(e, f, t.d, l >= 3 ? 135 : 78, "ice", 60), c >= 4 && (n.shield = 0), c >= 5 || l >= 5)
                    for (let r of e.enemies)
                        D(r, t) < (c >= 5 ? 130 : 220) && (r !== n && stunBug(r, c >= 5 ? 30 : 20), c >= 5 ? r.curse = 60 : damage(e, f, r, 80));
                damage(e, f, n, c >= 4 ? 130 : 58), drawPulse(e, t, "#b0faff", l >= 5 ? 220 : c >= 5 ? 130 : 75);
            }
            else {
                drawPulse(e, t, t.seed ? "#a4ed68" : "#ffcb67", 95);
                for (let r of e.enemies)
                    D(t, r) < 99 && damage(e, f, r, t.seed ? 45 : 74);
                if (!t.seed && c) {
                    let r = nearby(e, t, c >= 5 ? 320 : 200);
                    for (let B = 0; B < (c >= 5 ? 16 : c >= 2 ? 8 : 3) && r.length; B++) {
                        let Q = r[B % r.length];
                        c >= 4 && (Q.cut = f, Q.bleed = 60), damage(e, f, Q, c >= 3 ? 18 : 9, c >= 2), beam(e, t, Q, "#ffcd62");
                    }
                }
                !t.seed && l && f.credit < (l >= 4 ? 20 : 5) && bonusGold(e, f, l >= 4 ? 2 : 1);
            }
    }
    for (let A of e.zones) {
        A.life--;
        for (let t of e.enemies)
            t.hp > 0 && Math.abs(t.d - A.d) <= A.r && (A.kind === "honey" ? (t.honey = 8, A.u.i === 57 && (t.brake = 12), t.sticky = A.u.l[0] >= 4 ? 0.6 : 0.75, A.u.l[0] >= 5 && e.t % 10 === 0 && damage(e, A.u, t, 18, true, false)) : A.kind === "ice" ? (slow(t, 8), A.u.l[1] >= 4 && e.t % 10 === 0 && damage(e, A.u, t, 12, true, false)) : e.t % 10 === 0 && (ignite(e, A.u, t), damage(e, A.u, t, A.u.i === 3 && A.u.l[0] >= 4 ? A.u.l[0] >= 5 ? 20 : 12 : 6, true, false)));
    }
    e.zones = e.zones.filter((A: any) => A.life > 0);
}
function moveBug(e: any, A: any) {
    for (let f of ["spark", "crack", "wet", "honey", "curse", "guard", "steam", "lock", "root", "ice", "brake", "slow"])
        A[f] > 0 && A[f]--;
    let t = lA[A.k];
    if (A.elite === 3) {
        if (!A.brood.rage && A.hp <= A.max * .5) {
            A.brood.rage = true;
            A.shield = Math.max(A.shield, Math.round(A.max * .16));
        }
    }
    else if (A.elite === 5) {
        const f = A.brood;
        f.clock = (f.clock + 1) % 110;
        f.rage = f.clock >= 80;
        t = f.clock >= 96 ? 12 : f.rage ? 0 : 3.9;
        if (A.mute > e.clock || A.brake)
            t = 3.9;
    }
    else if (A.brood) {
        let f = A.brood;
        if (f.clock++, A.hp <= A.max * 0.5 && !f.rage && (f.rage = true, f.clock = 0), !f.rage && !(A.mute > e.clock) && f.clock >= 110) {
            f.clock = 0;
            for (let c = 0; c < 3; c++)
                spawnBug(e, c === 2 ? 1 : 0, Math.max(0, A.d - 52 * (c + 1)));
        }
        f.rage && (t = f.clock >= 82 ? 13 : f.clock >= 48 ? 0 : 4.6, f.clock >= 98 && (f.clock = 0));
    }
    if (A.k === 5 && A.hp < A.max / 2 && !A.brake && (t *= 1.3), A.k === 4 && !(A.mute > e.clock) && e.t % 60 === 0) {
        let f = e.units.find((c: any) => c && D(c, A) < 300 && !passive(c.i));
        f && !(f.ward > e.clock) && !defend(e, A, f) && !guard70(e, A, f) && (beam(e, A, f, "#aeff4a"));
    }
    if (A.stop > 0 ? A.stop-- : A.d += t * Math.min(A.frostEnd > e.clock ? A.frost : 1, A.honey ? A.sticky : 1, A.ice ? 0.75 : A.slow ? 0.8 : A.wet ? 0.82 : A.root ? 0.85 : 1), Object.assign(A, Z(A.d)), A.d >= K) {
        leak(e, A);
        return;
    }
    if (A.wound) {
        let { u: f, next: c } = A.wound;
        if (!A.bleed)
            A.wound = null;
        else if (A.d >= c && (A.wound.next += 60, damage(e, f, A, f.l[1] >= 3 ? 22 : 9, true, false), f.l[1] >= 5))
            for (let l of nearby(e, A, 120))
                damage(e, f, l, 22, true, false);
    }
    if (A.bleed && (e.t % 10 === 0 && damage(e, A.cut, A, 9, true, false), A.bleed--), A.fire && e.t % 10 === 0 && damage(e, A.hot, A, 8, true, false), A.fire && A.fire--, A.venom) {
        if (e.t % 10 === 0 && damage(e, A.toxic, A, (A.toxic.i === 40 ? (A.toxic.l[0] >= 3 ? 7 : 4) : A.toxic.l[0] >= 4 ? 8 : 4) * A.dose, true, false), A.toxic.i !== 57 && A.toxic.i !== 40 && A.toxic.l[1] >= 2 && e.t % (A.toxic.l[1] >= 3 ? 20 : 40) === 0 && A.infected !== e.t)
            for (let f of nearby(e, A, A.toxic.l[1] >= 4 ? 230 : 150).slice(0, 2))
                f.infected = e.t, poison(e, A.toxic, f);
        --A.venom || (A.dose = 0);
    }
}
function clearDead(e: any) {
    let A, t = 0;
    for (; A = e.enemies.find((f: any) => !f.dead && f.hp <= 0);) {
        if (A.dead = true, e.kills++, e.gold += bA[A.k], A.venom && A.toxic.i !== 57 && A.toxic.i !== 40 && A.toxic.l[1])
            if (A.toxic.l[1] >= 5) {
                drawPulse(e, A, "#aff777", 150);
                for (let f of nearby(e, A, 150))
                    poison(e, A.toxic, f), damage(e, A.toxic, f, 60, true);
            }
            else {
                let f = nearby(e, A, 180)[0];
                f && poison(e, A.toxic, f);
            }
        A.fire && A.hot.i === 3 && A.hot.l[1] >= 2 && t < (A.hot.l[1] >= 5 ? 8 : 3) && (t++, blast(e, A.hot, A, A.hot.l[1] >= 5 ? 180 : 110, A.hot.l[1] >= 4 ? 85 : 48, t)), A.fire && A.hot.i === 9 && A.hot.l[1] >= 2 && $(e, A.hot, A.d, 66, "fire", 100);
    }
    e.enemies = e.enemies.filter((f: any) => !f.dead);
}
function endWave(e: any) {
    gate70(e);
    finishSupport(e);
    for (let t of e.units)
        t && (t.i === 16 && t.full && t.l[1] && (bonusGold(e, t, t.pots >= 3 && t.l[1] >= 2 ? t.l[1] >= 4 ? 16 : 8 : 3), t.l[1] >= 5 && t.pots >= 3 && (e.lives = Math.min(20, e.lives + 1))), t.i === 8 && t.full && (t.streak = e.breach ? 0 : Math.min(5, t.streak + 1), !e.breach && t.l[0] >= 4 && (e.lives = Math.min(20, e.lives + (t.l[0] >= 5 ? 2 : 1))), bonusGold(e, t, t.l[0] >= 5 ? 30 : t.l[0] ? 11 + (t.l[0] >= 3 ? 5 : 0) + (t.l[0] >= 2 ? 2 * t.streak : 0) : 6)), t.i === 6 && t.l[1] >= 2 && bonusGold(e, t, Math.min((t.l[1] >= 4 ? 20 : 14) - t.credit, 3 * e.traps.filter((f: any) => f.u === t).length)));
    let A = 18 + 2 * e.skill[2] + Math.min(11, Math.max(0, e.wave - 4)) * 9;
    e.gold += A, e.traps = [], e.zones = [], e.report = "Волна " + e.wave + " отбита · +" + A + (e.bonus ? " и +" + e.bonus + " за поддержку" : ""), e.wave === orders.length ? e.phase = "won" : (e.wave++, e.phase = "ready");
}
function soften(bug: any, amount: any, end: any) {
    bug.strip = Math.max(bug.stripEnd > end - 80 ? bug.strip : 0, amount);
    bug.stripEnd = end;
}
function frost(world: any, bug: any, pct: any, ticks: any) {
    bug.frost = Math.min(bug.frostEnd > world.clock ? bug.frost : 1, 1 - pct);
    bug.frostEnd = world.clock + ticks;
}
function preWave(world: any) {
    for (const hero of world.units)
        if (hero) {
            hero.forge = null;
            hero.counts ??= {};
            hero.kinds ??= [];
            hero.stolen ??= new Set();
            hero.nextPulse ??= 0;
            hero.nextWave ??= 0;
            hero.thefts ??= 0;
            hero.stealTime ??= 0;
            const [a, z] = hero.l;
            if (hero.i === 27) {
                for (const q of world.enemies)
                    if (D(q, hero) <= radius(hero) && !hero.stolen.has(q.id)) {
                        hero.stolen.add(q.id);
                        if (hero.stolen.size % (a >= 4 ? 1 : a ? 2 : 4) === 0)
                            bonusGold(world, hero, a >= 3 ? 2 : 1);
                        if (a >= 2 && !hero.elitePaid && [3, 5, 6].includes(q.k)) {
                            bonusGold(world, hero, 10);
                            hero.elitePaid = true;
                        }
                    }
            }
            if (hero.i === 26 && a || hero.i === 28 && z) {
                for (const q of world.enemies)
                    if (D(q, hero) <= radius(hero))
                        frost(world, q, hero.i === 26 ? (a >= 5 ? .4 : .2) : .3, 3);
            }
        }
    for (const hero of world.units)
        if (hero?.i === 29 && hero.l[1]) {
            const friends = world.units.filter((p: any) => p && p !== hero && !passive(p.i) && D(p, hero) <= radius(hero)).sort((p: any, q: any) => D(p, hero) - D(q, hero));
            for (const friend of friends.slice(0, hero.l[1] >= 5 ? 10 : hero.l[1] >= 3 ? 4 : 2))
                friend.forge = hero;
        }
}
function forged(world: any, hero: any, targets: any) {
    let smith = hero.forge;
    if (!smith || !targets.length)
        return;
    let level = smith.l[1], q = targets[0];
    ignite(world, smith, q);
    if (level >= 2 && hero.shots % (level >= 4 ? 3 : 5) === 0) {
        for (const victim of targets.filter((p: any) => Math.abs((p.x - hero.x) * (q.y - hero.y) - (p.y - hero.y) * (q.x - hero.x)) <= 65 * D(q, hero)).slice(0, 6)) {
            beam(world, hero, victim, '#ffa44e');
            damage(world, smith, victim, (u[hero.i].d || 24) * (level >= 5 ? 1.5 : 1), true);
        }
    }
}
function newAttack(world: any, hero: any, T: any) {
    const [a, z] = hero.l, { d: v, color } = u[hero.i], n = hero.shots, now = world.clock;
    let e = T[0];
    if (hero.i === 20)
        e = T.find((q: any) => q.k === 1 || q.k === 5) || e;
    if (hero.i === 22 || hero.i === 24)
        e = T.find((q: any) => q.k === 2) || e;
    const list = [e, ...T.filter((q: any) => q !== e)];
    function shoot(q: any, power: any, pierce = false) { beam(world, hero, q, color); damage(world, hero, q, power, pierce); }
    switch (hero.i) {
        case 20:
            for (const [idx, q] of list.slice(0, z >= 5 ? 99 : z >= 3 ? 5 : z >= 2 ? 3 : 1).entries()) {
                const fast = q.k === 1 || q.k === 5;
                if (z)
                    frost(world, q, idx ? .1 : .2, 42);
                if (idx && z < 4)
                    continue;
                const twice = a >= 4 && fast || a >= 2 && q.k === 5 && q.hp < q.max / 2;
                shoot(q, a >= 5 && fast && q.hp < q.max * .35 ? q.hp : v * (fast && a ? (a >= 3 ? 2 : 1.25) : 1) * (twice ? 2 : 1) * (idx ? (z >= 5 ? .85 : .65) : 1));
            }
            break;
        case 21:
            for (const q of T.slice(0, [2, 3, 5, 7, 7, 99][a])) {
                stunBug(q, a >= 2 ? 40 : 10);
                if (a >= 2)
                    slow(q, 50);
                if (z) {
                    q.net = z >= 5 ? 1.35 : z >= 3 ? 1.2 : 1.1;
                    q.netEnd = now + (z >= 5 ? 80 : 40);
                }
                if (z >= 2)
                    soften(q, z >= 4 ? .35 : .15, now + 40);
                shoot(q, v * (a >= 5 ? 2 : 1));
            }
            break;
        case 22:
            for (const q of list.slice(0, a >= 5 ? 99 : a >= 3 ? 2 : 1)) {
                if (a)
                    pushBack(q, q.d - (a >= 4 ? 95 : a >= 2 ? 60 : 35));
                if (a >= 2)
                    q.brake = 55;
                if (z)
                    soften(q, z >= 3 ? .25 : .1, now + 80);
                if (z >= 5)
                    q.shield = 0;
                shoot(q, v * (a >= 5 && q.brood ? 3 : 1));
                if (q.k === 2 && z >= 2)
                    for (const other of zNear(world, q, 190).slice(0, z >= 4 ? 3 : 1))
                        shoot(other, 40, z >= 5);
            }
            break;
        case 23: {
            const repeat = hero.lastKind === e.k;
            hero.lastKind = e.k;
            let count = hero.counts[e.k] = (hero.counts[e.k] || 0) + 1;
            shoot(e, v * (repeat && a ? (a >= 3 ? 1.6 : 1.25) : !repeat && z ? (z >= 3 ? 1.9 : 1.4) : 1) * (a >= 5 && count % 2 === 0 ? 3 : a === 4 && count % 3 === 0 ? 2 : 1), a >= 2 && count >= 5);
            if (!hero.kinds.includes(e.k))
                hero.kinds.push(e.k);
            if (z >= 2 && hero.kinds.length >= (z >= 4 ? 2 : 3)) {
                for (const q of T)
                    if (z >= 5 || hero.kinds.includes(q.k))
                        shoot(q, v * (z >= 5 ? 1.5 : 1));
                hero.kinds = [];
            }
            break;
        }
        case 24: {
            const armored = e.k === 2 && !e.excavated;
            if (a)
                soften(e, a >= 3 ? .35 : .15, now + 80);
            if (armored) {
                e.excavated = true;
                if (z)
                    bonusGold(world, hero, Math.max(0, Math.min(z >= 3 ? 8 : 3, (z >= 5 ? 30 : z >= 3 ? 24 : z >= 2 ? 16 : 3) - hero.credit)));
                if (z >= 4)
                    for (const q of zNear(world, e, 170))
                        shoot(q, z >= 5 ? 160 : 80);
            }
            const r = a >= 5 ? 200 : 115;
            if (a >= 2)
                world.rubble.push({ x: e.x, y: e.y, r, hero, until: now + 80 });
            drawPulse(world, e, color, r);
            shoot(e, v * (a >= 5 ? 2 : 1));
            for (const q of zNear(world, e, r))
                damage(world, hero, q, v * .65);
            break;
        }
        case 25: {
            e = T.find((q: any) => !q.debt) || e;
            beam(world, hero, e);
            const item = { e, hero, at: now + (z >= 3 ? 20 : z ? 30 : 60), sum: 0, power: v, r: a >= 4 ? 210 : 135 };
            world.nodes.push(item);
            if (a && !e.debt)
                e.debt = item;
            break;
        }
        case 26: {
            let stun = a >= 2 && n % (a >= 3 ? 3 : 5) === 0;
            for (const [idx, q] of T.slice(0, a >= 4 ? 99 : 3).entries()) {
                if (stun && (idx < 3 || a >= 5))
                    stunBug(q, 10);
                const wet = q.wet;
                if (z) {
                    q.wet = z >= 3 ? 100 : 60;
                    q.salt = Math.max(wet ? q.salt : 0, z >= 4 ? 4 : z >= 2 ? 1 : 0);
                }
                shoot(q, v + (z >= 5 && wet ? 75 : 0));
            }
            break;
        }
        case 27: {
            if (z && hero.stealTime <= now) {
                let q = T.find((p: any) => p.shield || p.k === 5 && p.hp < p.max / 2);
                if (q) {
                    hero.stealTime = now + (z >= 3 ? 60 : 120);
                    q.brake = 120;
                    q.shield = 0;
                    if (z >= 2)
                        for (const friend of world.units.filter((p: any) => p && p !== hero && D(p, hero) <= radius(hero)).slice(0, z >= 5 ? 10 : 2)) {
                            friend.boost = z >= 4 ? 1.35 : 1.2;
                            friend.boostEnd = now + (z >= 4 ? 120 : 60);
                        }
                }
            }
            if (z >= 5)
                e.shield = 0;
            shoot(e, v * (a >= 5 ? 1 + .03 * hero.credit : 1));
            break;
        }
        case 28: {
            if (a >= 3 || n % 2 === 0) {
                e.ice = 48;
                e.layers = (e.layers || 0) + 1;
                if (e.layers >= (a >= 4 ? 2 : 3)) {
                    e.layers = 0;
                    stunBug(e, a ? 26 : 12);
                    if (a >= 2) {
                        if (e.brood)
                            e.curse = 65;
                        shoot(e, v * (a >= 5 ? 5 : 3));
                    }
                    if (a >= 5)
                        for (const q of zNear(world, e, 165))
                            damage(world, hero, q, 140);
                }
            }
            if (z >= 3 && now >= hero.nextPulse) {
                hero.nextPulse = now + 40;
                for (const q of T)
                    damage(world, hero, q, 50);
            }
            if (z >= 2 && now >= hero.nextWave) {
                hero.nextWave = now + (z >= 4 ? 60 : 120);
                for (const q of world.enemies)
                    if (z >= 5 || Math.abs(q.d - e.d) <= 150) {
                        q.ice = 55;
                        shoot(q, z >= 5 ? 165 : 80);
                    }
            }
            shoot(e, v);
            break;
        }
        case 29:
            for (const q of list.slice(0, a >= 5 ? 4 : 1)) {
                if (a)
                    soften(q, a >= 3 ? .35 : .30, now + 80);
                if (a >= 3)
                    q.shield = 0;
                if (a >= 2 && (q.k !== 2 || a >= 3)) {
                    q.melt = hero;
                    q.meltEnd = now + 80;
                }
                ignite(world, hero, q);
            }
            shoot(e, v);
            break;
    }
}
function zNear(world: any, q: any, r: any) { return world.enemies.filter((p: any) => p !== q && p.hp > 0 && D(p, q) <= r); }
function delayed(world: any) {
    for (const item of world.echoes)
        if (item.at === world.clock && world.units[item.h.p] === item.h) {
            const victims = [item.q, ...zNear(world, item.q, 170)].filter((q: any) => q.hp > 0 && !q.escaped).slice(0, item.area ? 3 : 1);
            for (const q of victims) {
                damage(world, item.h, q, item.damage);
                beam(world, item.h, q);
            }
        }
    world.echoes = world.echoes.filter((x: any) => x.at > world.clock);
    const now = world.clock;
    for (const q of world.enemies)
        if (q.meltEnd > now && now % 20 === 0)
            damage(world, q.melt, q, q.hp * (q.melt.l[0] >= 4 ? .04 : .02), true);
    world.rubble = world.rubble.filter((f: any) => f.until > now && world.units[f.hero.p] === f.hero);
    for (const f of world.rubble)
        for (const q of world.enemies)
            if (D(q, f) <= f.r) {
                q.curse = Math.max(q.curse || 0, 3);
                if (f.hero.l[0] >= 4 && (f.until - now) % 40 === 1)
                    damage(world, f.hero, q, 50);
            }
    let next = [];
    for (const node of world.nodes) {
        const { hero, e } = node, [a, z] = hero.l;
        if (world.units[hero.p] !== hero)
            continue;
        if (e.hp <= 0 && a >= 2 && !node.small) {
            const target = world.enemies.filter((p: any) => p.hp > 0).sort((p: any, q: any) => q.hp - p.hp)[0];
            if (target) {
                if (e.debt === node)
                    delete e.debt;
                node.e = target;
                if (!target.debt)
                    target.debt = node;
            }
        }
        if (node.at > now) {
            next.push(node);
            continue;
        }
        const q = node.e;
        if (q.debt === node)
            delete q.debt;
        drawPulse(world, q, '#ff89d3', node.r);
        for (const p of world.enemies)
            if (D(p, q) <= node.r) {
                if (a >= 5)
                    p.curse = 60;
                damage(world, hero, p, node.power + node.sum * (a >= 5 ? .60 : a >= 3 ? .35 : .2));
            }
        if (!node.small && z >= 2)
            for (let i = 0; i < (z >= 5 ? 4 : 2); i++)
                next.push({ hero, e: Z(Math.max(0, q.d + (i % 2 ? 1 : -1) * (60 + 55 * Math.floor(i / 2)))), at: now + 9, small: true, r: 100, power: u[25].d * (z >= 4 ? .9 : .45), sum: 0 });
    }
    world.nodes = next;
}
function passive(i: any) { return [7, 8, 17, 36, 37, 39, 46, 47, 49, 51, 54, 55, 56, 58, 59, 60, 64, 65, 66, 67, 68].includes(i); }
function allies(w: any, h: any) {
    return w.units.filter((p: any) => p && !passive(p.i) && D(p, h) <= radius(h)).sort((p: any, q: any) => D(p, h) - D(q, h));
}
function harbor(h: any) {
    if (h.port)
        return h.port;
    let runs = [], cur = [];
    for (let dist = 0; dist < K; dist += 20) {
        if (D(h, Z(dist)) <= radius(h)) {
            if (!cur.length)
                runs.push(cur);
            cur.push(dist);
        }
        else
            cur = [];
    }
    const longest = runs.sort((p: any, q: any) => q.length - p.length)[0];
    return h.port = [longest[0], longest.at(-1)];
}
function setup(w: any) {
    for (const p of w.units)
        if (p) {
            p.lunch = p.scope = p.time = 0;
        }
    for (const h of w.units)
        if (h) {
            const [a, z] = h.l;
            if (h.i === 36 && z)
                for (const p of allies(w, h).slice(0, z >= 5 ? 10 : z >= 3 ? 2 : 1))
                    p.lunch = z >= 5 ? .2 : z >= 3 ? .1 : .05;
            if (h.i === 37) {
                for (const p of allies(w, h).slice(0, a >= 5 ? 10 : a >= 3 ? 3 : 2))
                    p.scope = [.06, .06, .10, .10, .16, .22][a];
                if (z)
                    for (const q of w.enemies.filter((q: any) => D(q, h) <= radius(h)).slice(0, z >= 4 ? 3 : 1)) {
                        q.sign = w.clock + (z >= 2 ? 40 : 1);
                        q.mark = z >= 5 ? 1.25 : z >= 3 ? 1.12 : 1.05;
                    }
            }
            if (h.i === 38) {
                const [lo, hi] = harbor(h);
                const pool = w.enemies.filter((q: any) => q.d >= lo && q.d <= hi);
                for (const q of pool)
                    frost(w, q, a ? .35 : .2, 3);
                if (a >= 2 && w.clock >= (h.backAt || 0) && pool.some((q: any) => q.d > lo + 100)) {
                    h.backAt = w.clock + (a >= 4 ? 120 : 160);
                    for (const q of pool.filter((q: any) => !q.brood && !q.returned).slice(0, a >= 3 ? 7 : 4)) {
                        q.returned = true;
                        pushBack(q, lo);
                        if (a >= 5) {
                            stunBug(q, 20);
                            damage(w, h, q, 160);
                        }
                    }
                    drawPulse(w, Z(lo), u[h.i].color, 85);
                }
            }
            if (h.i === 39 && z) {
                const team = allies(w, h);
                for (const p of team)
                    p.time = z >= 3 ? .22 : .15;
                if (z >= 2 && w.t >= (h.resetAt || (z >= 5 ? 120 : z >= 4 ? 160 : 240))) {
                    h.resetAt = w.t + (z >= 5 ? 120 : z >= 4 ? 160 : 240);
                    for (const p of team.sort((p: any, q: any) => q.wait - p.wait).slice(0, z >= 5 ? 10 : 2)) {
                        p.wait = 0;
                        beam(w, h, p);
                    }
                }
            }
        }
}
function defend(w: any, bug: any, target: any) {
    for (const h of w.units)
        if (h) {
            const z = h.l[1];
            if (h.i === 33 && z && w.clock >= (h.reflect || 0) && (target === h || z >= 2 && D(h, target) <= radius(h))) {
                h.reflect = w.clock + (z >= 3 ? 60 : 120);
                for (const q of z >= 5 ? w.enemies.filter((x: any) => x.k === 4) : [bug]) {
                    if (z >= 2)
                        q.curse = 60;
                    damage(w, h, q, z >= 5 ? 300 : z >= 4 ? 150 : 60);
                    beam(w, h, q);
                }
                return true;
            }
            if (h.i === 36 && z >= 2 && D(h, target) <= radius(h) && (h.saves || 0) < (z >= 4 ? 3 : 1)) {
                h.saves = (h.saves || 0) + 1;
                drawPulse(w, target, u[h.i].color);
                return true;
            }
        }
    return false;
}
function leak(w: any, bug: any) {
    bug.escaped = true;
    if (w.lives <= 0)
        return;
    if (bug.brood) {
        w.lives = 0;
        w.breach = true;
        return;
    }
    const h = w.units.find((p: any) => p?.i === 39), a = h?.l[0] || 0;
    let damage = bug.k === 3 ? 4 : 1;
    if (w.shield) {
        let saved = Math.min(damage, w.shield);
        w.shield -= saved;
        damage -= saved;
        if (!damage)
            return;
    }
    w.lastLeak = w.clock;
    if (h && a >= 2 && (w.rewinds || 0) < (a >= 5 ? 3 : a >= 3 ? 2 : 1)) {
        w.rewinds = (w.rewinds || 0) + 1;
        drawPulse(w, h, u[h.i].color);
        return;
    }
    if (h && a && w.healedWave !== w.wave) {
        damage = Math.max(0, damage - (a >= 4 ? 2 : 1));
        w.healedWave = w.wave;
    }
    if (h && damage >= w.lives && !w.lastHeart) {
        damage = w.lives - 1;
        w.lastHeart = true;
    }
    w.lives = Math.max(0, w.lives - damage);
    w.breach = true;
}
function finishSupport(w: any) {
    for (const h of w.units)
        if (h?.full) {
            const a = h.l[0];
            if (h.i === 36) {
                const credit = h.credit;
                bonusGold(w, h, w.breach && a ? 5 : [3, 5, 8, 11, 14, 20][a]);
                if (h.credit > credit)
                    h.goldAt = w.clock; // Cosmetic event: only gold actually awarded.
            }
            if (h.i === 39 && a >= 5 && !w.breach)
                w.lives = Math.min(20, w.lives + 1);
        }
}
function fourth(w: any, h: any, T: any) {
    const [a, z] = h.l, { color, d: v } = u[h.i], n = h.shots, e = T[0];
    function shoot(q: any, power: any, pierce = false) { beam(w, h, q, color); damage(w, h, q, power, pierce); }
    switch (h.i) {
        case 30:
            if (a >= 2 && !h.gate) {
                const r = T.find((q: any) => q.k === 5 && q.hp < q.max / 2 && !q.brake);
                if (r) {
                    r.brake = 100;
                    stunBug(r, 15);
                    h.gate = true;
                }
            }
            if (n % (a >= 5 ? 3 : a >= 3 ? 4 : 5) === 0)
                for (const q of T.slice(0, a >= 5 ? 3 : 1))
                    stunBug(q, a >= 4 ? 18 : a ? 11 : 7);
            for (const q of T.slice(0, z >= 2 && n % 5 === 0 ? z >= 5 ? 99 : z >= 4 ? 5 : 2 : 1))
                shoot(q, v * (z >= 5 && n % 5 === 0 ? 1.5 : 1));
            break;
        case 31: {
            h.harpoonX = e.x; // Keep the primary aim independently of pierce hits and line budget.
            const list = T.slice(0, [1, 2, 4, 6, 6, 99][z]);
            const anchor = a && n % (a >= 5 ? 2 : a >= 3 ? 3 : 4) === 0;
            if (anchor)
                stunBug(e, a >= 4 ? 30 : 12);
            for (const q of list) {
                if (a >= 2 && q.k === 5 && q.hp < q.max / 2)
                    stunBug(q, 28);
                if (z >= 4 || z >= 2 && q === list.at(-1))
                    soften(q, z >= 4 ? .35 : .25, w.clock + 80);
                shoot(q, v * (z >= 5 ? 1.5 : 1) * (anchor && a >= 5 && q === e ? 3 : 1) * (q === e ? 1 : .73));
            }
            break;
        }
        case 32: {
            h.sabreX = e.x; // Primary slash direction, independent of multi-hit and line budget.
            const spin = z >= 2 && n % (z >= 5 ? 2 : z >= 3 ? 3 : 4) === 0;
            for (const q of T.slice(0, spin ? z >= 5 ? 99 : 8 : z >= 4 ? 6 : z ? 4 : 2)) {
                shoot(q, v * (spin && z >= 5 ? 1.8 : 1) * (T.length === 1 && a ? a >= 3 ? 2 : 1.35 : 1), a >= 4);
                if (a >= 2 && [3, 5, 6].includes(q.k)) {
                    damage(w, h, q, v, true);
                    if (a >= 5)
                        damage(w, h, q, 2 * v, true);
                }
            }
            if (spin)
                drawPulse(w, h, color, radius(h));
            break;
        }
        case 33: {
            let prev = h;
            const list = T.slice(0, a >= 3 ? 7 : a ? 4 : 2);
            list.forEach((q: any, k: any) => { beam(w, prev, q, color); damage(w, h, q, v * (k ? .78 : 1) * (a >= 5 ? 1 + .25 * k : 1)); prev = q; });
            if (a >= 2 && (list.length > 1 || a >= 4)) {
                beam(w, prev, e, color);
                damage(w, h, e, 2 * v);
            }
            break;
        }
        case 34: {
            const fresh = e.hp >= e.max * (a >= 3 ? .8 : 1), weak = e.hp < e.max * (z >= 3 ? .45 : .30);
            let power = v * (a && fresh ? 1.6 : 1) * (z && weak ? 1.5 : 1);
            for (const q of T.slice(0, z >= 5 ? 6 : z >= 2 ? 2 : 1)) {
                const hp = q.hp;
                shoot(q, power);
                if (q.hp > 0)
                    break;
                power = Math.max(0, power - hp) * (z >= 4 ? 2 : 1);
                if (!power)
                    break;
            }
            if (a >= 2 && fresh)
                for (const q of T.slice(1, a >= 5 ? 6 : 4)) {
                    shoot(q, v * (a >= 5 ? 1.3 : .7));
                    if (a >= 4) {
                        q.bleed = 60;
                        q.cut = h;
                    }
                }
            break;
        }
        case 35: {
            h.tailX = e.x; // Visual direction, even when the bounded line pool is full.
            const wake = h.prev == null || w.clock - h.prev >= u[h.i].cd + 10 || h.ready || a >= 3 && w.clock >= h.alarm;
            h.prev = w.clock;
            h.ready = false;
            if (wake)
                h.alarm = w.clock + 80;
            for (const q of T.slice(0, wake && a >= 5 ? 99 : z >= 4 ? 4 : z ? 2 : 1)) {
                if (wake && a >= 2)
                    stunBug(q, 14);
                shoot(q, v * (wake && a ? [1, 1.6, 1.6, 1.6, 2.5, 3.5][a] : 1) * (q === e || wake && a >= 5 ? 1 : z >= 4 ? .65 : .5));
                if (q.hp <= 0 && z >= 2) {
                    h.rush = w.clock + 40;
                    if (z >= 5)
                        h.ready = true;
                }
            }
            break;
        }
        case 38: {
            const [lo, hi] = harbor(h);
            shoot(e, v);
            for (const q of T)
                if (z >= 5 || q.d >= lo && q.d <= hi) {
                    if (z >= 2 && n % (z >= 4 ? 2 : 3) === 0) {
                        q.brake = 60;
                        q.shield = 0;
                    }
                    if (z)
                        shoot(q, v * (z >= 5 ? 2.5 : z >= 3 ? 1.8 : 1.2));
                }
            break;
        }
    }
}
function cleanse(w: any, h: any, count: any, ward: any) {
    let cleared = 0;
    for (const p of allies(w, h))
        if (p.acid > 0 && cleared < count) {
            if (h.i === 46 && cleared === 0) {
                // Cosmetic event: record only a real cleanse and its first recipient.
                h.cleanAt = w.clock;
                h.cleanTo = p.p;
            }
            p.acid = 0;
            cleared++;
            p.ward = Math.max(p.ward || 0, w.clock + ward);
            beam(w, h, p);
            w.wasCleaned = true;
        }
    return cleared;
}
function venom(h: any, q: any) {
    const a = h.l[0];
    q.toxic = h;
    q.venom = a ? 100 : 80;
    q.dose = Math.min(a >= 5 ? 4 : a >= 2 ? 2 : 1, q.dose + 1);
}
function poolPoint(h: any) {
    const high = harbor(h)[1];
    return h.whirl ??= Object.assign(Z(high - 50), { d: high - 50 });
}
function aura5(w: any) {
    const now = w.clock;
    for (const p of w.units)
        if (p)
            p.tea = 0;
    const onyx = w.units.some((h: any) => h?.i === 48);
    if (onyx)
        for (const q of w.enemies) {
            q.samples ??= Array(40).fill(q.hp);
            q.recent = Math.max(0, q.samples[now % 40] - q.hp);
            q.samples[now % 40] = q.hp;
        }
    for (const h of w.units)
        if (h && h.i >= 40) {
            const [a, s] = h.l;
            if (h.i === 49) {
                const team = allies(w, h), targets = w.enemies.filter((q: any) => D(q, h) <= radius(h));
                const forced = a === 5 && now >= (h.refresh || 0);
                if (forced)
                    h.refresh = now + 100;
                for (const p of team)
                    if (p.acid || forced) {
                        w.wasCleaned = true;
                        p.acid = 0;
                        p.fox = a >= 3 ? .4 : a ? .25 : .12;
                        p.foxEnd = now + 60;
                    }
                if (s && now >= (h.seal || 0)) {
                    const q = targets.find((q: any) => q.shield > 0);
                    if (q && team.length) {
                        q.shield = 0;
                        team[0].boost = s >= 4 ? 1.5 : 1.3;
                        team[0].boostEnd = now + 80;
                        beam(w, h, q);
                    }
                    const src = s >= 2 && targets.find((q: any) => q.fire || q.venom || q.ice || q.curse);
                    if (src)
                        for (const other of targets.filter((q: any) => q !== src).slice(0, s >= 3 ? 5 : 2)) {
                            let slots = 3;
                            if (src.fire) {
                                ignite(w, src.hot, other);
                                slots--;
                            }
                            if (src.venom) {
                                other.venom = src.venom;
                                other.toxic = src.toxic;
                                other.dose = src.dose;
                                slots--;
                            }
                            if (src.ice) {
                                other.ice = src.ice;
                                slots--;
                            }
                            if (src.curse && slots)
                                other.curse = src.curse;
                        }
                    if (s >= 5)
                        for (const victim of targets)
                            victim.curse = 40;
                    if (q || src || s >= 5)
                        h.seal = now + (s >= 4 ? 40 : 100);
                }
            }
            if (h.i === 40 && s && now >= (h.clean || 0)) {
                if (cleanse(w, h, s >= 3 ? 2 : 1, s >= 4 ? 80 : 0)) {
                    h.clean = now + (s >= 2 ? 120 : 180);
                    if (s >= 5)
                        for (const q of w.enemies)
                            if (D(q, h) <= radius(h))
                                venom(h, q);
                }
            }
            if (h.i === 45) {
                const point = poolPoint(h), size = s >= 3 ? 210 : 140;
                for (const q of w.enemies)
                    if (Math.abs(q.d - point.d) < size) {
                        frost(w, q, s ? .3 : .15, 4);
                        if (s >= 5) {
                            q.wet = 60;
                            if (w.t % 20 === 0)
                                damage(w, h, q, 55);
                        }
                        if (a && q.d > point.d && !q.rescued && !q.brood && h.rescues < (a >= 4 ? 5 : a >= 2 ? 3 : 1)) {
                            q.rescued = true;
                            h.rescues++;
                            pushBack(q, q.d - (a >= 5 ? 250 : a >= 3 ? 170 : 100));
                            if (a >= 5)
                                damage(w, h, q, 140);
                            drawPulse(w, point, u[h.i].color, size);
                        }
                    }
            }
            if (h.i === 46) {
                if (s)
                    for (const p of allies(w, h).slice(0, [0, 1, 2, 3, 3, 10][s]))
                        p.tea = [0, .08, .12, .12, .18, .25][s];
                if (now >= (h.clean || 0) && cleanse(w, h, a >= 5 ? 10 : a >= 3 ? 2 : 1, a >= 4 ? 100 : a >= 2 ? 40 : 0))
                    h.clean = now + (a >= 5 ? 40 : a ? 80 : 120);
            }
            if (h.i === 47 && now >= (h.charge || 0)) {
                const team = allies(w, h).filter((p: any) => ![4, 6, 16].includes(p.i)).slice(0, [1, 2, 3, 4, 4, 10][s]);
                if (team.length) {
                    h.charge = now + (s >= 5 || a >= 5 ? 60 : 120);
                    for (const p of team) {
                        p.charged = h;
                        if (s >= 2) {
                            p.song = s >= 4 ? .25 : .15;
                            p.songEnd = now + (s >= 4 ? 80 : 60);
                        }
                        beam(w, h, p);
                    }
                }
            }
        }
    const fox = w.units.find((h: any) => h?.i === 49 && h.l[0] >= 2);
    if (fox && w.wasCleaned)
        for (const p of w.units)
            if (p && !passive(p.i)) {
                p.fox = fox.l[0] >= 3 ? .4 : .25;
                p.foxEnd = now + (fox.l[0] >= 4 ? 80 : 40);
            }
    w.wasCleaned = false;
}
function linkDamage(w: any, q: any, power: any) {
    if (w.sharing || !q.chain || q.chain.until <= w.clock)
        return;
    const { hero, list } = q.chain;
    if (w.units[hero.p] !== hero)
        return;
    const a = hero.l[0];
    w.sharing = true;
    for (const p of list)
        if (p !== q && p.hp > 0) {
            const bonus = a >= 2 ? Math.max(0, power - q.hp) : 0;
            damage(w, hero, p, Math.min(power, q.hp) * [.12, .25, .25, .35, .5, .5][a] + bonus, true, false);
        }
    w.sharing = false;
}
function empowered(w: any, p: any, q: any) {
    const h = p.charged;
    if (!h || w.units[h.p] !== h)
        return;
    p.charged = null;
    const a = h.l[0], base = u[p.i].d;
    if (a >= 2)
        w.echoes.push({ h, q, at: w.clock + 8, damage: base * (a >= 4 ? 1.2 : .75), area: a >= 5 });
    return base * (a >= 3 ? 1.2 : a ? .8 : .4);
}
function fifth(w: any, h: any, T: any) {
    const [a, s] = h.l, { d: v, color } = u[h.i], n = h.shots, now = w.clock;
    let e = T[0];
    const shot = (q: any, power: any, pierce = false) => { beam(w, h, q, color); damage(w, h, q, power, pierce); };
    switch (h.i) {
        case 40:
            for (const q of T.slice(0, a >= 4 ? 3 : 1)) {
                venom(h, q);
                shot(q, v);
                if (a >= 5 && q.dose >= 4) {
                    q.dose = 1;
                    damage(w, h, q, 65, true);
                }
            }
            break;
        case 41: {
            h.pollenX = e.x; // The first target defines the throw, not the later ricochets.
            const list = T.slice(0, a >= 3 ? 5 : a >= 2 ? 4 : 2);
            for (const [idx, q] of list.entries()) {
                if (a && idx === 1)
                    frost(w, q, .15, 40);
                if (idx === 3 || a >= 5 && n % 3 === 0)
                    stunBug(q, a >= 4 ? 20 : 10);
                shot(q, v * (idx === 0 || s >= 4 ? 1 : idx === 1 && s ? .7 : .5));
            }
            if (s >= 2 && list.length > 1)
                shot(e, v * (s >= 5 ? .75 * list.length : s >= 3 ? 1 : .5));
            break;
        }
        case 42: {
            const idle = h.before == null ? 1000 : now - h.before;
            const wake = idle >= u[h.i].cd + 12 || s && n % (s >= 3 ? 2 : s >= 2 ? 3 : 4) === 0;
            if (wake && a >= 2)
                for (const q of T)
                    stunBug(q, 20);
            for (const q of T.slice(0, wake && a >= 5 ? 99 : wake && a >= 3 ? 3 : 1)) {
                shot(q, v * (wake ? (a >= 5 ? 3.5 : a && idle >= (a >= 4 ? 40 : 80) ? 3 : 2) : 1) * (s >= 2 && [3, 5, 6].includes(q.k) ? s >= 4 ? 1.7 : 1.3 : 1));
            }
            if (wake && s >= 5)
                shot(e, v * 2);
            h.before = now;
            break;
        }
        case 43: {
            e = T.reduce((x: any, y: any) => x.hp / x.max <= y.hp / y.max ? x : y);
            const crit = a && e.hp / e.max < (a >= 3 ? .6 : .4);
            shot(e, v * (crit ? a >= 5 ? 3 : 2 : 1), !!crit && a >= 5);
            if (e.hp <= 0) {
                if (a >= 2 && now >= (h.quick || 0)) {
                    h.quick = now + (a >= 4 ? 20 : 60);
                    h.instant = true;
                }
                if (s) {
                    const ok = cleanse(w, h, s >= 3 ? 2 : 1, 0);
                    if (s >= 2 && (ok || s >= 5))
                        for (const p of allies(w, h))
                            p.ward = now + (s >= 4 ? 100 : 60);
                }
            }
            break;
        }
        case 44: {
            T = T.slice().sort((x: any, y: any) => Number(!!y.brood) - Number(!!x.brood));
            const list = T.slice(0, [2, 3, 5, 6, 6, 99][s]), chain = { list, hero: h, until: now + 55 };
            for (const q of list) {
                q.chain = chain;
                if (s >= 2)
                    frost(w, q, s >= 4 ? .35 : .25, 55);
                if (a >= 5)
                    q.curse = 60;
                if (s >= 5)
                    damage(w, h, q, 60, true, false);
            }
            shot(e, v);
            break;
        }
        case 45: {
            const point = poolPoint(h);
            if (s >= 2 && now >= (h.gather || 0) && T.length > 1) {
                h.gather = now + (s >= 4 ? 80 : 120);
                for (const q of T.slice(0, s >= 4 ? 6 : 3))
                    pushBack(q, Math.max(q.d - 130, T.at(-1).d));
            }
            shot(e, v);
            drawPulse(w, point, color, 65);
            break;
        }
        case 48: {
            e = T.find((q: any) => q.brood) || T.reduce((x: any, y: any) => (x.recent || 0) >= (y.recent || 0) ? x : y);
            const echo = e.recent || 0;
            if (a && now >= (h.pull || 0)) {
                h.pull = now + (a >= 5 ? 60 : 100);
                for (const q of T.slice(0, a >= 3 ? 5 : 3)) {
                    pushBack(q, q.d - (a >= 3 ? 120 : 80));
                    if (a >= 5)
                        q.curse = 60;
                    if (a >= 2)
                        damage(w, h, q, (q.recent || 0) * (a >= 4 ? .45 : .30), true);
                }
            }
            shot(e, v + echo * .12);
            if (s && e.hp <= 0) {
                const pool = w.enemies.filter((q: any) => q.hp > 0 && (D(q, h) <= radius(h) || s >= 2 && [3, 5, 6].includes(q.k))).sort((x: any, y: any) => y.max - x.max);
                for (let k = 0; k < (s >= 5 ? 6 : s >= 3 ? 4 : 2) && pool.length; k++) {
                    const q = pool[k % pool.length];
                    shot(q, s >= 5 ? 128 : 64, s >= 4);
                    if (q.hp <= 0)
                        pool.splice(pool.indexOf(q), 1);
                }
            }
            break;
        }
    }
}
function silence(w: any, q: any, t: any) {
    q.mute = Math.max(q.mute || 0, w.clock + t);
    if (q.brood && !q.brood.rage && q.brood.clock >= 74 && !(q.resist > w.clock)) {
        q.brood.clock = 35;
        q.resist = w.clock + 160;
    }
    if (q.k === 5)
        q.brake = t;
}
function talent(w: any, h: any, targets: any) {
    const [a, s] = h.l, n = h.shots, now = w.clock, { d: v, color } = u[h.i];
    let e = targets[0];
    if ([52, 57, 62, 63].includes(h.i) && targets.some((q: any) => q.brood)) {
        targets = targets.slice().sort((x: any, y: any) => Number(!!y.brood) - Number(!!x.brood));
        e = targets[0];
    }
    const shot = (q: any, amount: number) => { beam(w, h, q, color); damage(w, h, q, amount); };
    const casters = targets.filter((q: any) => q.k === 4 || q.k === 5 || q.brood);
    switch (h.i) {
        case 50: {
            e = casters[0] || targets.find((q: any) => q.shield) || e;
            h.daggerX = e.x; // Primary target, independent of shield-break splash and line budget.
            if (a && casters.length && now >= (h.spell || 0)) {
                h.spell = now + (a >= 3 ? 100 : 160);
                for (const q of casters.slice(0, a >= 5 ? 99 : a >= 4 ? 4 : a >= 2 ? 2 : 1)) {
                    silence(w, q, [0, 24, 60, 60, 100, 120][a]);
                    if (a >= 5)
                        q.curse = 100;
                }
            }
            let shield = e.shield;
            if (s)
                e.shield = Math.max(0, e.shield - e.max * .16 * (s >= 5 ? 1 : s >= 3 ? .5 : .2));
            damage(w, h, e, v, s >= 4);
            beam(w, h, e);
            if (shield && !e.shield && s >= 2)
                for (const q of nearby(w, e, 210).slice(0, s >= 5 ? 6 : 3))
                    shot(q, v * 1.7);
            break;
        }
        case 52:
        case 57: {
            const ds = h.lanes ??= roadSamples(h), pos = snareDistance(ds, e);
            if (w.traps.filter((t: any) => t.u === h && !t.mini).length < snareLimit(h)) {
                const point = Z(pos);
                w.traps.push({ ...point, d: pos, u: h });
                if (h.i === 52) {
                    h.trapAt = now;
                    h.trapX = point.x;
                }
            }
            break;
        }
        case 53:
            h.pulseAt = now;
            h.pulseX = e.x;
            if (a)
                for (const q of casters.slice(0, a >= 2 ? 99 : 1))
                    silence(w, q, a >= 3 ? 80 : a >= 2 ? 40 : 20);
            for (const q of targets) {
                if (a >= 5)
                    stunBug(q, 20);
                damage(w, h, q, v);
            }
            drawPulse(w, h, color, radius(h));
            for (let k = 1; k <= (s >= 4 ? 2 : s ? 1 : 0); k++)
                w.pulses.push({ h, at: now + k * 20 });
            break;
        case 61: {
            const wall = barrier(h);
            shot(e, v);
            if (Math.abs(e.d - wall) < 90)
                drawPulse(w, e, color, 80);
            break;
        }
        case 62: {
            const group = targets.slice(0, [1, 2, 2, 4, 4, 7][s]);
            for (const q of group) {
                if (!q.thorn || q.thorn.h !== h)
                    q.thorn = { h, next: q.d + (a >= 3 ? 30 : 40) };
                q.thorn.end = now + (a >= 5 ? 120 : 60);
                if (s && group.length > 1 && !q.bond)
                    q.bond = { h, other: q === e ? group[1] : e, end: now + 42 };
                shot(q, q === e ? v : v * .55);
            }
            break;
        }
        case 63: {
            const group = targets.slice(0, [1, 2, 2, 3, 3, 6][s]);
            for (const q of group) {
                if (q !== e && s >= 4)
                    pushBack(q, q.d + Math.min(60, e.d - q.d));
                stunBug(q, q === e ? (a >= 4 ? 40 : a ? 26 : 12) : 10);
                if (a >= 2 && !q.release)
                    q.release = { h, at: now + q.stop };
                const clash = s >= 2 && group.length > 1 && group.some((p: any) => p !== q && D(q, p) < 135);
                shot(q, v * (clash ? (s >= 5 ? 2.2 : 1.4) : q === e ? 1 : .45));
            }
            break;
        }
        case 69:
            h.bellX = (casters[0] || e).x; // Cosmetic aim, independent of the bounded line pool.
            if (now >= (h.spell || 0)) {
                h.spell = now + (a >= 3 ? 80 : 140);
                for (const q of casters.slice(0, a >= 5 ? 99 : a >= 2 ? 2 : 1))
                    silence(w, q, [18, 30, 30, 30, 80, 120][a]);
                if (s)
                    for (const q of targets)
                        frost(w, q, s >= 3 ? .30 : .15, 64);
                if (s >= 2)
                    for (const p of allies(w, h).slice(0, s >= 5 ? 10 : s >= 4 ? 4 : 2))
                        p.ward = now + (s >= 5 ? 120 : 60);
                drawPulse(w, h, color, radius(h));
            }
            shot(casters[0] || e, v);
            break;
    }
}
function snare(w: any, t: any, e: any) {
    const h = t.u, [a, s] = h.l, now = w.clock;
    if (h.i === 52) {
        for (const q of a >= 5 && !t.mini ? [e, ...nearby(w, e, 160)] : [e]) {
            stunBug(q, t.mini ? (s >= 5 ? 20 : 10) : a ? 40 : 20);
            if (a >= 2) {
                q.exposed = now + 40;
                q.expose = a >= 4 ? 1.4 : 1.25;
            }
            damage(w, h, q, t.mini ? (s >= 5 ? 85 : 20) : a >= 3 ? 130 : 83);
        }
        if (s >= 2 && !t.mini && w.traps.length < 36)
            for (const off of [-63, 68])
                w.traps.push({ ...Z(t.d + off), u: h, d: t.d + off, mini: true });
        drawPulse(w, t, '#ffc366', 75);
    }
    else {
        const r = a >= 3 ? 165 : 110;
        for (const q of [e, ...nearby(w, e, r)].slice(0, a ? 3 : 1)) {
            frost(w, q, a >= 4 ? .4 : a ? .25 : .15, 45);
            if (s) {
                q.toxic = h;
                q.venom = s >= 5 ? 120 : 60;
                q.dose = s >= 5 ? 4 : s >= 3 ? 2 : 1;
                if (s >= 2)
                    soften(q, s >= 4 ? .35 : .2, now + q.venom);
            }
            damage(w, h, q, 81);
        }
        if (a >= 2) {
            $(w, h, t.d, r, 'honey', 80);
            h.liquefied = true;
        }
        drawPulse(w, t, '#e7eb66', r);
    }
}
function barrier(h: any) { return h.wall ??= (harbor(h)[0] + harbor(h)[1]) / 2; }
function field(w: any) {
    const now = w.clock;
    for (const q of w.enemies) {
        q.marked = 1;
        if (q.release && q.release.at <= now) {
            const { h } = q.release;
            q.release = null;
            q.exposed = now + 60;
            q.expose = h.l[0] >= 3 ? 1.3 : 1.2;
            if (h.l[0] >= 5)
                damage(w, h, q, 180);
        }
        if (q.thorn && q.thorn.end >= now) {
            const { h, next } = q.thorn, a = h.l[0];
            if (q.d >= next) {
                q.thorn.next = q.d + (a >= 3 ? 30 : 40);
                const rush = q.k === 5 && q.hp < q.max / 2 || q.brood?.rage && q.brood.clock >= 82;
                damage(w, h, q, 53 * [.2, .35, .35, .35, .65, 1][a] * (rush && a >= 2 ? 4 : 1), true, false);
            }
        }
        else
            q.thorn = null;
        if (q.bond) {
            const { h, other, end } = q.bond, s = h.l[1];
            if (end <= now || other.hp <= 0 || other.escaped || D(q, other) > 190) {
                q.bond = null;
                if (s >= 2) {
                    stunBug(q, s >= 4 ? 32 : 18);
                    if (s >= 5)
                        damage(w, h, q, 120);
                }
            }
            else
                frost(w, q, .15, 3);
        }
    }
    for (const p of w.units)
        if (p) {
            p.extraRate = p.ext = p.watch = p.watchShots = 0;
            p.bastion = null;
            p.inspire = p.mentorUntil > now ? p.oldMentor : 1;
            p.mirror = p.chorus = p.tutor = null;
        }
    for (const h of w.units)
        if (h && h.i >= 50) {
            const [a, s] = h.l, team = allies(w, h), T = w.enemies.filter((q: any) => q.hp > 0 && D(h, q) <= radius(h));
            switch (h.i) {
                case 51: {
                    const amount = s >= 5 ? 99 : s >= 3 ? 4 : s ? 2 : 1;
                    if (s >= 2 && h.tracked?.some((q: any) => q.hp <= 0))
                        h.spread = now + 60;
                    const previous = h.tracked || [];
                    h.tracked = T.slice().sort((x: any, y: any) => Number(!!y.brood) - Number(!!x.brood)).slice(0, amount + (h.spread > now ? (s >= 4 ? 4 : 2) : 0));
                    // Only a new primary or newly marked secondary launches a visual gesture.
                    const marked = h.tracked[0] !== previous[0] ? h.tracked[0] : h.tracked.find((q: any, i: number) => q !== previous[i] && !previous.includes(q));
                    if (marked) {
                        h.markAt = now;
                        h.markX = marked.x;
                    }
                    h.tracked.forEach((q: any, i: any) => { q.marked = i ? (s >= 5 ? 1.22 : 1.08) : a >= 5 ? 1.55 : a >= 3 ? 1.35 : a >= 2 ? 1.15 + .04 * Math.min(3, team.length) : a ? 1.15 : 1.08; if (a >= 4)
                        q.crack = 3; });
                    break;
                }
                case 54:
                    for (const p of team) {
                        p.ext += a >= 3 ? .21 : a ? .14 : .06;
                        p.watch = a;
                        p.extraRate += s >= 3 ? .2 : s ? .1 : 0;
                        p.watchShots = s;
                    }
                    break;
                case 55:
                    if (team[0])
                        team[0].mirror = h;
                    break;
                case 56:
                    if (s)
                        for (const p of team) {
                            const recently = s >= 2 && now < w.lastLeak + 80;
                            if (recently || w.lives < (s >= 5 ? 21 : s >= 3 ? 16 : 10))
                                p.extraRate += (s >= 4 ? .25 : .18) * (recently ? 2 : 1);
                        }
                    break;
                case 58:
                    if (s >= 2 && w.t % (s >= 5 ? 40 : s >= 3 ? 80 : 120) === 0) {
                        for (const q of T) {
                            ignite(w, h, q);
                            damage(w, h, q, s >= 4 ? 150 : 66);
                        }
                        drawPulse(w, h, u[h.i].color, radius(h));
                    }
                    break;
                case 59:
                    if (a >= 2 && w.t % 160 < (a >= 5 ? 160 : a >= 3 ? 100 : 60))
                        for (const p of team)
                            p.ward = now + 2;
                    if (s && T.length && now >= (h.vine || 0)) {
                        h.vine = now + (s >= 4 ? 60 : 100);
                        for (const q of T.slice(0, [0, 1, 3, 5, 5, 99][s])) {
                            stunBug(q, s >= 5 ? 30 : 12);
                            beam(w, h, q);
                            if (s >= 5)
                                damage(w, h, q, 100);
                        }
                    }
                    break;
                case 60:
                    if (s && w.t % 10 < (s >= 4 ? 10 : 3))
                        for (const p of team)
                            if (p.acid)
                                p.acid--;
                    if (now >= (h.ferry || 0)) {
                        const sick = w.units.filter((p: any) => p?.acid).sort((p: any, q: any) => D(h, q) - D(h, p)).slice(0, a >= 5 ? 10 : a >= 4 ? 3 : a ? 2 : 1);
                        if (sick.length) {
                            h.ferry = now + (a >= 3 ? 100 : 160);
                            w.wasCleaned = true;
                            for (const p of sick) {
                                p.acid = 0;
                                beam(w, h, p);
                                if (a >= 2) {
                                    p.borrow = now + 80;
                                    p.borrowRate = Math.max(.08, ...team.map((x: any) => x.extraRate));
                                }
                            }
                            if (s >= 2)
                                for (const p of s >= 5 ? team : sick)
                                    p.nextPower = s >= 3 ? 2.2 : 1.7;
                        }
                    }
                    break;
                case 61: {
                    const wall = barrier(h);
                    if (s)
                        for (const p of team)
                            p.bastion = h;
                    if (now >= (h.renew || 0)) {
                        h.renew = now + 80;
                        h.blocks = [1, 2, 4, 6, 6, 99][a];
                        h.broken = false;
                    }
                    for (const q of T)
                        if (Math.abs(q.d - wall) < 35 && q.wall !== h && h.blocks > 0) {
                            q.wall = h;
                            h.blocks--;
                            stunBug(q, a >= 4 ? 32 : a ? 20 : 10);
                            if (a >= 2 && !h.broken) {
                                q.brake = 60;
                                h.broken = true;
                            }
                            if (a >= 5)
                                damage(w, h, q, 180);
                        }
                    break;
                }
                case 64: {
                    team.sort((p: any, q: any) => q.paid - p.paid);
                    const selected = s >= 5 ? team : [team[s ? Math.floor(w.t / (s >= 3 ? 40 : 80)) % team.length : 0]];
                    for (const p of selected)
                        if (p) {
                            p.tutor = h;
                            p.inspire = 1 + [.12, .22, .22, .32, .32, .50][a];
                            if (s >= 2) {
                                p.oldMentor = p.inspire;
                                p.mentorUntil = now + (s >= 4 ? 200 : 120);
                            }
                        }
                    break;
                }
                case 65:
                    team.sort((p: any, q: any) => q.paid - p.paid).slice(0, s >= 4 ? 5 : s ? 3 : 1).forEach((p: any, i: any) => { p.chorus = h; p.solo = i === 0; });
                    break;
                case 66:
                    team.forEach((p: any, i: any) => {
                        if (i < (a >= 3 ? 2 : 1))
                            p.extraRate += a >= 5 ? .22 : a >= 2 && w.t % 160 < (a >= 4 ? 80 : 40) ? .18 : a ? .10 : .06;
                        if (s && i < (s >= 4 ? 3 : 1)) {
                            p.ext += s >= 5 ? .2 : s >= 3 ? .12 : .05;
                            if (s >= 2)
                                p.sight = now + 2;
                        }
                    });
                    break;
                case 67:
                    if (now >= (h.clean || 0)) {
                        const sick = team.filter((p: any) => p.acid);
                        if (sick.length) {
                            h.clean = now + (a >= 3 ? 80 : 120);
                            w.wasCleaned = true;
                            h.cleanAt = now;
                            h.cleanTo = sick[0].p;
                            for (const p of sick.slice(0, a ? 2 : 1))
                                p.acid = 0;
                            if (a >= 2)
                                for (const p of a >= 5 ? team : sick.slice(0, 2))
                                    p.yas = now + (a >= 4 ? 100 : 40);
                        }
                    }
                    break;
                case 68:
                    if (w.lives < 20 && !w.repaired) {
                        w.lives++;
                        w.repaired = true;
                        h.repairAt = w.clock; // Cosmetic event, never used by combat.
                    }
                    if (a && h.lastWave !== w.wave) {
                        h.lastWave = w.wave;
                        if (!h.bandage || a >= 4 || a >= 2 && w.wave - h.bandage >= 2) {
                            h.bandage = w.wave;
                            for (const p of team.slice(0, a >= 5 ? 10 : a >= 3 ? 2 : 1))
                                p.band = true;
                        }
                    }
                    if (s)
                        for (const q of w.enemies)
                            if (q.d > K - (s >= 3 ? 400 : 240))
                                frost(w, q, s >= 5 ? .4 : s >= 4 ? .3 : s >= 2 && w.lives < 10 ? .25 : .15, 3);
                    break;
            }
        }
    for (const pulse of w.pulses)
        if (pulse.at === now && w.units[pulse.h.p] === pulse.h) {
            const h = pulse.h, s = h.l[1];
            // A resonance is a real pulse even with no surviving targets.
            h.pulseAt = now;
            const aim = w.enemies.find((q: any) => q.hp > 0 && D(h, q) <= radius(h));
            if (aim) h.pulseX = aim.x;
            drawPulse(w, h, u[h.i].color, radius(h));
            for (const q of w.enemies)
                if (D(h, q) <= radius(h)) {
                    if (s >= 2)
                        q.crack = 80;
                    damage(w, h, q, 129 * (s >= 5 ? 1.2 : s >= 3 ? .7 : .4));
                }
        }
    w.pulses = w.pulses.filter((p: any) => p.at > now);
}
function guard70(w: any, q: any, p: any) {
    if (p.band) {
        p.band = false;
        return true;
    }
    if (p.tyra > 0) {
        p.tyra--;
        return true;
    }
    let duration = 50;
    for (const h of w.units)
        if (h && D(h, p) <= radius(h)) {
            const [a, s] = h.l;
            if (h.i === 55 && s && w.clock >= (h.decoy || 0)) {
                h.decoy = w.clock + (s >= 3 ? 60 : 140);
                h.mirrorAt = w.clock;
                h.mirrorX = q.x;
                if (s >= 2)
                    for (const v of (s >= 5 ? w.enemies.filter((x: any) => D(x, h) <= radius(h)) : [q, ...nearby(w, q, 155).slice(0, 2)])) {
                        v.exposed = w.clock + 60;
                        v.expose = s >= 5 ? 1.25 : 1.18;
                        damage(w, h, v, s >= 4 ? 170 : 70);
                    }
                return true;
            }
            if (h.i === 58 && w.clock >= (h.protect || 0)) {
                h.protect = w.clock + (a >= 3 ? 60 : a ? 100 : 160);
                if (s)
                    ignite(w, h, q);
                for (const ally of allies(w, h)) {
                    if (a >= 2)
                        ally.tyra = a >= 4 ? 2 : 1;
                    if (a >= 5)
                        ally.wait = 0;
                }
                return true;
            }
            if (h.i === 59)
                duration = Math.min(duration, a >= 4 ? 12 : a ? 25 : 35);
            if (h.i === 67 && s) {
                if (s >= 2 && (p.spared || 0) < (s >= 5 ? 3 : s >= 4 ? 2 : 1)) {
                    p.spared = (p.spared || 0) + 1;
                    h.cleanAt = w.clock;
                    h.cleanTo = p.p;
                    return true;
                }
                duration = Math.min(duration, s >= 3 ? 30 : 40);
            }
        }
    p.acid = duration;
    return false;
}
function companions(w: any, p: any, T: any) {
    const e = T[0], n = p.shots, v = u[p.i].d;
    if (!e || !v)
        return;
    const again = (h: any, q: any, mult: any) => { if (q.hp > 0) {
        beam(w, h, q);
        damage(w, h, q, v * mult);
    } };
    if (p.bastion) {
        const g = p.bastion, s = g.l[1], pt = Z(barrier(g));
        const along = (e.x - p.x) * (pt.x - p.x) + (e.y - p.y) * (pt.y - p.y);
        if (D(pt, e) <= 160 || along > 0 && along <= D(e, p) ** 2 && Math.abs((e.x - p.x) * (pt.y - p.y) - (e.y - p.y) * (pt.x - p.x)) < 110 * D(e, p)) {
            again(g, e, s >= 3 ? .25 : .12);
            if (s >= 2)
                for (const q of T.slice(1, s >= 5 ? 7 : s >= 4 ? 4 : 2))
                    again(g, q, s >= 5 ? 1 : .65);
        }
    }
    if (p.watchShots >= 2 && n % (p.watchShots >= 4 ? 3 : 5) === 0)
        for (const q of T.slice(1, p.watchShots >= 5 ? 7 : 3))
            again(p, q, .7);
    if (p.tutor?.l[0] >= 2 && n % (p.tutor.l[0] >= 4 ? 3 : 5) === 0)
        again(p.tutor, e, p.tutor.l[0] >= 5 ? 1 : .6);
    if (p.mirror) {
        const h = p.mirror, a = h.l[0];
        if (n % [6, 5, 3, 3, 2, 2][a] === 0) {
            let animated = false;
            for (const q of T.slice(0, a >= 5 ? 3 : 1)) {
                if (!animated && q.hp > 0) {
                    h.mirrorAt = w.clock;
                    h.mirrorX = q.x;
                    animated = true;
                }
                if (a >= 2) {
                    if ([3, 9, 29].includes(p.i))
                        ignite(w, h, q);
                    else if ([2, 40].includes(p.i))
                        poison(w, p, q);
                    else
                        slow(q, 18);
                }
                again(h, q, [.35, .5, .5, .8, .8, 1.2][a]);
            }
        }
    }
    if (p.chorus) {
        const h = p.chorus, [a, s] = h.l;
        if (p.solo && n % (a >= 4 ? 2 : a ? 3 : 4) === 0)
            again(h, e, a >= 3 ? 1 : a ? .65 : .4);
        if (p.solo && a >= 2 && Math.max(...p.l) >= 2 && w.clock >= (h.copy || 0)) {
            h.copy = w.clock + (a >= 5 ? 100 : 200);
            const ts = T.filter((q: any) => q.hp > 0);
            if (ts.length)
                attack(w, p, ts, true);
        }
        if (s && n % (s >= 5 ? 3 : s >= 3 ? 4 : 5) === 0) {
            again(h, e, .65);
            h.voices = (h.voices || []).filter((v: any) => v.at > w.clock - 40 && v.p !== p);
            h.voices.push({ p, at: w.clock });
            if (s >= 2 && h.voices.length >= 3) {
                for (const q of w.enemies)
                    if (D(q, h) <= radius(h))
                        q.curse = 60;
                h.voices = [];
            }
        }
    }
}
function gate70(w: any) {
    const h = w.units.find((p: any) => p?.i === 56 && p.full);
    if (!h || w.t < (h.l[0] ? 140 : 200) || w.breach && h.l[0] < 5)
        return;
    const a = h.l[0], lives = w.lives, shield = w.shield || 0;
    if (w.lives === 20 && a >= 2)
        w.shield = Math.max(w.shield || 0, Math.min(a >= 4 ? 3 : 1, (w.shield || 0) + 1));
    else
        w.lives = Math.min(20, w.lives + (a >= 5 ? 3 : a >= 3 ? 2 : 1));
    if (w.lives > lives || (w.shield || 0) > shield)
        h.repairAt = w.clock; // Cosmetic event: actual healing or shield gain.
}
function advance(e: any) {
    if (e.lines = e.lines.filter((t: any) => ++t.age < 6), e.phase !== "fight")
        return;
    let A = orders[e.wave - 1];
    e.spawn < A.length && e.t % (Math.max(10, 21 - e.wave) - e.level) === 0 && spawnBug(e, +A[e.spawn++]), e.t++, e.clock++, e.fx = e.fx.filter((t: any) => --t.ticks > 7);
    for (let t of e.enemies.slice())
        moveBug(e, t);
    if (e.enemies = e.enemies.filter((t: any) => !t.escaped).sort((t: any, f: any) => f.d - t.d), e.lives <= 0) {
        e.phase = "lost";
        return;
    }
    setup(e), field(e), aura5(e), preWave(e), fireUnits(e), triggerTraps(e), delayed(e), clearDead(e), !e.enemies.length && e.spawn === A.length && endWave(e);
}
function pushBack(e: any, A: any) {
    if (e.brood) {
        slow(e, 18);
        return;
    }
    e.d = Math.max(0, A), Object.assign(e, Z(e.d));
}
function secondGroup(e: any, A: any, t: any) {
    let [f, c] = A.l, { d: l, color: n } = u[A.i], r = A.shots, B = t[0], Q = (s: any) => [3, 5, 6].includes(s.k);
    A.i === 12 && (B = t.reduce((s: any, i: any) => lA[i.k] > lA[s.k] ? i : s)), A.i === 12 && f >= 4 && t[0].d >= K * 0.75 && (B = t[0]), A.i === 13 && (B = t.reduce((s: any, i: any) => s.hp / s.max <= i.hp / i.max ? s : i)), A.i === 14 && (B = t.reduce((s: any, i: any) => s.max >= i.max ? s : i));
    let h = t.filter((s: any) => s !== B), w = [B, ...h];
    A.focus = A.target === B.id ? A.focus + 1 : 0, A.target = B.id;
    function a(s: any, i: any, v = false) {
        beam(e, A, s, n), damage(e, A, s, i, v);
    }
    switch (A.i) {
        case 10:
            a(B, l * (f ? 1.2 : 1) * (f >= 2 && B.k === 3 ? 1.4 : 1) * (f >= 5 && r % 3 === 0 ? 3 : 1), f >= 4);
            for (let [s, i] of h.slice(0, [0, 1, 2, 4, 4, 99][c]).entries())
                a(i, l * (c >= 5 ? 1 : c >= 4 ? 0.8 : c >= 3 ? 0.5 : s ? 0.35 : 0.4));
            break;
        case 11: {
            let s = c >= 5 ? 99 : c >= 3 ? 3 : c ? 2 : 1;
            if (c >= 2 && r % (c >= 4 ? 2 : 3) === 0) {
                drawPulse(e, A, n, radius(A));
                for (let v of t.slice(0, c >= 5 ? 99 : 3))
                    stunBug(v, 12);
            }
            for (let v of t.slice(0, s)) {
                let P = v === B && f >= 2 && r % (f >= 4 ? 3 : 5) === 0 ? v.hp * (f >= 5 ? 0.06 : 0.03) : 0;
                a(v, l * (c >= 5 ? 1.5 : 1) * (f && v === B ? 1 + Math.min(f >= 3 ? 1 : 0.5, 0.1 * A.focus) : 1) + P, f >= 5);
            }
            break;
        }
        case 12:
            for (let s of w.slice(0, [1, 2, 5, 5, 8, 99][c]))
                f >= 2 && (s.brake = 50), a(s, l * [1, 0.65, 0.5, 0.7, 0.7, 1][c] * (f && s.k === 1 ? f >= 3 ? 2 : 1.35 : 1) * (f >= 2 ? 2 : 1) * (f >= 5 && s.d >= K * 0.75 ? 3 : 1));
            break;
        case 13: {
            A.sniperX = B.x; // Aim at the actual lowest health ratio, including executions.
            let s = B.hp / B.max, i = f >= 2 && !B.brood && s < [0, 0, 0.15, 0.15, 0.25, 0.4][f];
            c && (B.bleed = c >= 4 ? 120 : 60, B.cut = A, c >= 2 && !B.wound && (B.wound = { u: A, next: B.d + 60 })), a(B, i ? B.hp : l * (f && s < (f >= 3 ? 0.5 : 0.3) ? 1.5 : 1) * (f >= 2 && B.brood && s < 0.3 ? 1.7 : 1) + (f >= 5 && B.brood && s < 0.5 ? 100 : 0), i);
            break;
        }
        case 14:
            c && (e.tag = { k: B.k, until: e.clock + (c >= 3 ? 140 : 80), u: A }), a(B, l * (f && A.focus ? f >= 3 ? 1.5 : 1.2 : 1) * (f >= 2 && Q(B) && (f >= 5 && A.focus || r % (f >= 4 ? 3 : 4) === 0) ? f >= 5 ? 3 : 2 : 1));
            break;
        case 15: {
            let s = f && r % (f >= 3 ? 3 : 4) === 0;
            for (let i of t.slice(0, c >= 5 ? 99 : c >= 3 ? 3 : 1))
                i.wet = 80, i.salt = c, c >= 5 && (i.curse = 60);
            if (s)
                for (let i of t.slice(0, f >= 5 ? 99 : f >= 2 ? 3 : 1))
                    pushBack(i, i.d - (f >= 4 ? 85 : 35)), f >= 2 && (i.brake = 45), f >= 5 && damage(e, A, i, 80);
            a(B, l);
            break;
        }
        case 18: {
            if (e.clock >= (A.gravity || 0)) {
                A.gravity = e.clock + (f >= 4 ? 60 : 100);
                let s = t.slice(0, f >= 5 ? 99 : f >= 3 ? 10 : f ? 5 : 3), i = s[Math.floor(s.length / 2)].d;
                drawPulse(e, B, n, 140);
                for (let v of s)
                    v.brood && damage(e, A, v, 3 * l, true), pushBack(v, Math.min(v.d + 60, Math.max(v.d - 190, i))), f >= 5 && (v.curse = 60);
                if (f >= 2)
                    for (let v of s.slice(0, f >= 5 ? 99 : 8))
                        damage(e, A, v, l * (f >= 5 ? 3.5 : 2.4));
            }
            if (a(B, l), c)
                for (let s = 0; s < [0, 2, 4, 6, 6, 8][c]; s++) {
                    let i = t[s % t.length];
                    c >= 2 && r % 3 === 0 && (i.shield = 0, i.crack = 80), a(i, l * (c >= 4 ? 0.7 : 0.35) * (c >= 5 && r % 3 === 0 ? 2 : 1));
                }
            break;
        }
        case 19: {
            let s = c >= 2 && r % (c >= 4 ? 5 : 8) === 0, i = t.slice(0, [3, 6, 10, 10, 14, 99][f]);
            i.some((P: any) => P.wet && P.salt >= 2) && i.push(...e.enemies.filter((P: any) => P.wet && P.hp > 0 && !i.includes(P)).slice(0, 2));
            let v = A;
            for (let P of i) {
                beam(e, v, P, n), v = P, s && (P.shield = 0, c >= 5 && (P.curse = 60)), P.wet && (f >= 5 && stunBug(P, 12), P.spark || (e.combos++, P.spark = 30));
                let p = l * (s ? c >= 5 ? 6 : 3.5 : 1) * (c && i.length === 1 ? c >= 3 ? 3 : 2 : 1) * (P.wet && P.salt ? P.salt >= 4 ? 1.5 : 1.2 : 1);
                damage(e, A, P, p), P.wet && f >= 2 && damage(e, A, P, p * (f >= 3 ? 2 : 1));
            }
            break;
        }
    }
}
function cleanseAcid(e: any, A: any) {
    let [t, f] = A.l, c = e.units.filter((n: any) => n && n !== A && D(A, n) <= radius(A));
    if (t >= 5)
        for (let n of c)
            n.ward = e.clock + 2;
    if (A.heal > e.clock)
        return;
    A.heal = e.clock + (t >= 4 ? 60 : 120);
    let l = c.filter((n: any) => n.acid).slice(0, t >= 3 ? 99 : t ? 2 : 1);
    for (let n of l)
        n.acid = 0, t >= 2 && (n.ward = e.clock + 80), beam(e, A, n);
    if (f)
        for (let n of f >= 5 || !l.length && f >= 2 ? c : l)
            n.boost = l.includes(n) ? f >= 4 ? 1.4 : 1.2 : f >= 5 ? 1.35 : 1.12, n.boostEnd = e.clock + (f >= 3 ? 120 : 60);
    (l.length || f >= 2) && drawPulse(e, A, u[A.i].color, radius(A));
}

export {orders,copyLimit,passive,allies,createWorld,placeUnit,sellUnit,buyRank,rankPrice,canRank,radius,startWave,advance,honeyAim,bridaAim}
