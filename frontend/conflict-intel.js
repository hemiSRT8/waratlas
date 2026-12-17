// Режим Conflict Intelligence: конфлікт як окремий робочий простір над мапою.
// Ліворуч — аналітичний бриф (статус, тривалість, сторони, підтримка, вирівнювання, економічний ефект, активність, джерела),
// праворуч — Actors & Relations (два табори з силою зв'язку, фільтри, мінімережа, висновки ATLAS),
// знизу — What changed · Recent events · Timeline; на мапі — шари MapLibre (лінії підтримки, події) і легенда-перемикач.
// Модель загальна: війна = жертва (b у знамені) + усі нападники з тією ж датою; табори — блоки, потоки допомоги, угоди.
// Правило проєкту: жодних позицій ЗСУ, влучань по Україні й роботи ППО — лінії фронту й місця влучань не показуються.
import { esc, fmtDate } from "./sections.js";

const ALLY = [63, 201, 255], ENEMY = [255, 46, 67];
const CAT = { strike: ["military", "Military", "b"], economy: ["economic", "Economic", "w"], sanctions: ["economic", "Economic", "w"],
  politics: ["diplomatic", "Diplomatic", "c"], humanitarian: ["humanitarian", "Humanitarian", "g"] };
const catOf = (e) => CAT[e.type] ?? CAT[e.category] ?? ["diplomatic", "Diplomatic", "c"];
const SEV = { b: "High", w: "Medium", c: "Low", g: "Low" };
// вкладки war room; третій елемент — чи є вже вміст (решта показана, але не клікабельна)
const TABS = [["overview", "Overview", true], ["actors", "Actors"], ["territory", "Territory"], ["events", "Events"], ["timeline", "Timeline"], ["analysis", "Analysis"]];
// кадр огляду для окремих воєн (налаштовується під кожен конфлікт); інакше — регіон за сторонами
const VIEW = { "UKR|2022-02-24": [[-8, 31], [52, 61]] }; // Британія — Ірак — Москва
const pctTxt = (v, d = 1) => `${v > 0 ? "+" : ""}${v.toFixed(d)}%`;
const bn = (v) => `€${v >= 10 ? v.toFixed(0) : v.toFixed(1)}B`;
const big = (n) => (n >= 1e12 ? (n / 1e12).toFixed(2) + "T" : n >= 1e9 ? (n / 1e9).toFixed(1) + "B" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "K" : String(n));

export function createConflictIntel({ map, world, alliances, blocs, flows, leaders, profiles, territory, series, wb, features, countryName,
  board, insetsBase, onPeek, onOpenConflict, onSelect, metrics = [] }) {
  const brief = document.createElement("aside"), actors = document.createElement("aside"), strip = document.createElement("section"), legend = document.createElement("div");
  brief.className = "ci-brief"; actors.className = "ci-actors"; strip.className = "ci-strip"; legend.className = "ci-legend";
  document.body.append(brief, actors, strip, legend);
  let M = null, tab = "overview", filter = "all", popup = null;
  const hidden = new Set();

  const lead = (id) => leaders.find((l) => l.id === id);
  const iso2 = (id) => (id === "EU" ? "eu" : (world.houses.find((h) => h.id === id)?.code ?? lead(id)?.flag ?? features.find((f) => f.properties.a3 === id)?.properties.iso2)?.toLowerCase());
  const flag = (id, cls = "") => { const c = iso2(id); return c ? `<img class="ci-flag ${cls}" src="https://flagcdn.com/${c}.svg" alt="">` : `<span class="ci-flag ci-flag-x ${cls}">${esc(id.slice(0, 2))}</span>`; };
  const name = (id) => countryName(id);
  const ser = (s, id) => (s === "pop.total" ? series : wb[s])?.points.filter((p) => p.actor === id).sort((a, b) => a.year - b.year) ?? [];
  const at = (s, id, y) => ser(s, id).find((p) => p.year === y);
  const capital = (id) => { const l = lead(id); if (l) return [l.longitude, l.latitude];
    const f = features.find((x) => x.properties.a3 === id); if (!f) return null;
    const g = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates];
    const ring = g.reduce((a, b) => (b[0].length > a[0].length ? b : a))[0], xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };

  // ── модель конфлікту для країни: де вона сторона, а якщо ні — війна, яку вона підтримує
  const WARS = () => {
    const ws = world.banners.filter((b) => b.kind === "war"), out = new Map();
    for (const b of ws) { const k = `${b.b}|${b.since}`; if (!out.has(k)) out.set(k, { key: k, victim: b.b, aggressors: [], label: b.label, since: b.since, sources: [] });
      const w = out.get(k); w.aggressors.push(b.a); if (b.source) w.sources.push(b.source); }
    return [...out.values()];
  };
  function sideOf(parties, other) {
    const acc = new Map();
    const add = (id, s, cat, why, amount = 0) => {
      if (!id || parties.includes(id) || other.includes(id)) return;
      const e = acc.get(id) ?? { id, s: 0, cats: new Set(), why: [], amount: 0 };
      e.s = Math.max(e.s, s); cat.forEach((c) => e.cats.add(c)); if (why && !e.why.includes(why)) e.why.push(why); e.amount += amount;
      acc.set(id, e);
    };
    for (const p of parties) {
      for (const b of world.banners.filter((x) => x.kind !== "war" && (x.a === p || x.b === p))) {
        const o = b.a === p ? b.b : b.a;
        if (b.kind === "alliance") add(o, 3, ["military", "diplomatic"], b.label);
        else if (b.kind === "partnership") add(o, 2, ["diplomatic", "economic"], b.label);
        else add(o, 1, ["diplomatic"], b.label);
      }
      const byFrom = new Map();
      for (const f of flows.filter((x) => x.to === p && x.kind !== "procurement")) { const v = byFrom.get(f.from) ?? { sum: 0, kinds: new Set() }; v.sum += f.amountEurBn ?? 0; v.kinds.add(f.kind); byFrom.set(f.from, v); }
      for (const [from, v] of byFrom) add(from, v.sum >= 3 ? 3 : v.sum >= 0.5 ? 2 : 1, [...v.kinds].map((k) => (k === "military" ? "military" : "economic")),
        `${[...v.kinds].join(" & ")} aid${v.sum ? ` ${bn(v.sum)}` : ""}`, v.sum);
      for (const bl of blocs.filter((x) => x.members.some((m) => m.id === p) || world.banners.some((b) => b.kind !== "war" && ((b.a === p && b.b === x.id) || (b.b === p && b.a === x.id))))) {
        add(bl.hub, 3, ["military", "diplomatic"], `${bl.name} lead power`);
        for (const m of bl.members) add(m.id, 1, ["diplomatic"], `${bl.name} member`);
      }
    }
    const tier = (x) => lead(x)?.tier ?? 9;
    return [...acc.values()].sort((a, b) => b.s - a.s || b.amount - a.amount || tier(a.id) - tier(b.id));
  }
  function build(id) {
    const all = WARS();
    const w = all.find((x) => x.victim === id || x.aggressors.includes(id))
      ?? all.find((x) => flows.some((f) => f.from === id && (f.to === x.victim || x.aggressors.includes(f.to))))
      ?? all.find((x) => blocs.some((bl) => bl.members.some((m) => m.id === id) && world.banners.some((b) => b.kind !== "war" && [b.a, b.b].includes(bl.id) && [b.a, b.b].includes(x.victim))));
    if (!w) return null;
    const V = [w.victim], A = w.aggressors;
    let sv = sideOf(V, A), sa = sideOf(A, V);
    // актор в обох таборах — лишається там, де зв'язок сильніший
    sa = sa.filter((e) => { const o = sv.find((x) => x.id === e.id); return !o || e.s > o.s; });
    sv = sv.filter((e) => !sa.some((x) => x.id === e.id));
    // ліва сторона — табір вибраної країни
    const mine = A.includes(id) || sa.some((e) => e.id === id);
    const L = mine ? { parties: A, side: sa, role: "aggressor" } : { parties: V, side: sv, role: "defender" };
    const R = mine ? { parties: V, side: sv, role: "defender" } : { parties: A, side: sa, role: "aggressor" };
    const evs = world.chronicle.filter((e) => e.actors?.some((x) => [...V, ...A].includes(x)) && Date.parse(e.date) >= Date.parse(w.since) - 864e5)
      .sort((a, b) => b.date.localeCompare(a.date));
    return { ...w, focus: id, V, A, L, R, evs, all };
  }

  // ── метрики
  function duration(since) {
    const a = new Date(since), b = new Date(world.at);
    let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
    return m >= 12 ? `${Math.floor(m / 12)}y ${m % 12}m` : `${Math.max(m, 0)}m`;
  }
  function since(s, id, y0) { const p = ser(s, id), a = p.find((x) => x.year === y0) ?? p.filter((x) => x.year <= y0).at(-1), b = p.at(-1);
    return a && b && b.year > a.year ? { a, b, d: s === "mil.gdp" ? b.value - a.value : ((b.value - a.value) / a.value) * 100 } : null; }
  function activity(evs) {
    const now = Date.parse(world.at), D = 30 * 864e5;
    const cur = evs.filter((e) => now - Date.parse(e.date) <= D).length, prev = evs.filter((e) => { const x = now - Date.parse(e.date); return x > D && x <= 2 * D; }).length;
    const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(world.at); d.setDate(1); d.setMonth(d.getMonth() - 11 + i); return d; });
    const counts = months.map((d) => evs.filter((e) => { const x = new Date(e.date); return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth(); }).length);
    const level = cur >= 5 ? ["High", "b", 3] : cur >= 2 ? ["Medium", "w", 2] : ["Low", "c", 1];
    return { cur, prev, d: prev ? ((cur - prev) / prev) * 100 : null, months, counts, level };
  }
  function sources(m) {
    const all = [...m.sources, ...flows.filter((f) => [...m.V, ...m.A].includes(f.to)).map((f) => f.source), ...m.evs.flatMap((e) => e.sources ?? []),
      ...[...m.V, ...m.A].flatMap((p) => { const t = territory.find((x) => x.id === p); return [t?.occupiedSource, t?.areaSource]; })].filter(Boolean);
    const uniq = [...new Map(all.map((s) => [s.url, s])).values()];
    const wbN = ["gdp.usd", "mil.gdp", "cpi.inflation", "gdp.growth"].filter((s) => wb[s]?.points.length).length + 1;
    const kind = (s) => (/kiel|russia matters|isw|sipri/i.test(s.publisher) ? "Research institutes" : /wikipedia/i.test(s.publisher) ? "Reference (tier 2)" : "Open-source news");
    const groups = new Map([["Statistics · World Bank", { n: wbN, t1: wbN }]]);
    for (const s of uniq) { const k = kind(s), g = groups.get(k) ?? { n: 0, t1: 0 }; g.n++; if (s.tier === 1) g.t1++; groups.set(k, g); }
    const n = [...groups.values()].reduce((a, g) => a + g.n, 0), t1 = [...groups.values()].reduce((a, g) => a + g.t1, 0);
    return { groups: [...groups].sort((a, b) => b[1].n - a[1].n), conf: n ? Math.round((t1 / n) * 100) : 0, n };
  }

  // ── ліворуч: бриф
  // ── порівняльні рядки досьє: підпис, два великі числа (табір ліворуч / праворуч), тонка частка, приглушені примітки
  const CM = (m, id, k) => metrics.filter((x) => x.conflict === m.key && x.actor === id && x.metric === k);
  const cm = (m, id, k) => CM(m, id, k).at(-1);
  const num = (n) => big(Math.round(n)).replace(/\.0(?=[A-Z]|$)/, "");
  const rng = (x, f = num) => (x.valueHi ? `${f(x.value)}–${f(x.valueHi)}` : f(x.value));
  const mid = (x) => (x.valueHi ? (x.value + x.valueHi) / 2 : x.value);
  const mon = (d) => new Date(d).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  function cmp(label, a, b, o = {}) {
    if (!a && !b) return "";
    const val = (x) => (x ? x.txt : `<span class="n">—</span>`);
    const both = a?.v > 0 && b?.v > 0 && o.bar !== false, hi = both && (a.v > b.v ? a : b), lo = both && (a.v > b.v ? b : a);
    const ratio = both && hi.v / lo.v >= 1.1 ? `<em>${o.inv ? "" : `${esc(name(hi.id))} `}×${(hi.v / lo.v).toFixed(1)}</em>` : "";
    return `<div class="cd-r"><small>${label}${ratio}</small><b class="l ${a?.tone ?? ""}">${val(a)}</b><b class="r ${b?.tone ?? ""}">${val(b)}</b>
      ${both ? `<span class="cd-bar"><i class="l" style="flex:${a.v}"></i><i class="r" style="flex:${b.v}"></i></span>` : ""}
      <em class="l">${a?.sub ?? ""}</em><em class="r">${b?.sub ?? ""}</em></div>`;
  }
  const sec = (n, title, hint, body, attr = "") => (body.trim() ? `<section class="cd-sec"${attr}><h4><i>${n}</i>${title}${hint ? `<em>${hint}</em>` : ""}</h4>${body}</section>` : "");
  const V = (id, v, txt, sub, tone) => (v == null ? null : { id, v, txt, sub, tone });
  const fromCM = (m, id, k, f = num, sub) => { const x = cm(m, id, k); return x && V(id, mid(x), rng(x, f), sub ? sub(x) : x.note ? esc(x.note) : mon(x.asOf)); };
  const usd = (n) => `$${num(n)}`;
  const delta = (id, v, f, good) => v && V(id, Math.abs(v.d), `${v.d > 0 ? "+" : ""}${f(v.d)}`, `${v.a.year} → ${v.b.year}`, good ? ((v.d < 0) === (good > 0) ? "b" : "g") : "");

  function renderBrief(m) {
    const l = m.L.parties[0], r = m.R.parties[0], y0 = +m.since.slice(0, 4) - 1, act = activity(m.evs), P = [l, r];
    const prof = (id) => profiles.find((x) => x.id === id);
    const aid = (S) => S.side.reduce((a, e) => a + e.amount, 0);
    const pop = (id) => { const p = ser("pop.total", id).at(-1); return p ? V(id, p.value, num(p.value), `${p.year} · World Bank`) : prof(id)?.population && V(id, prof(id).population, num(prof(id).population), "estimate"); };
    const milex = (id) => { const x = cm(m, id, "milex.usd"), g = cm(m, id, "milex.gdp"), w = ser("mil.usd", id).at(-1);
      return x ? V(id, x.value, usd(x.value), `${g ? `${g.value}% of GDP · ` : ""}${x.asOf.slice(0, 4)}`) : w && V(id, w.value, usd(w.value), `${w.year}`); };
    const pc = (d) => `${d.toFixed(1)}%`, pp = (d) => `${d.toFixed(1)} pp`;
    const t = territory.find((x) => m.V.includes(x.id) && x.occupiedKm2);

    // динаміка окупації: ряд з досьє конфлікту + поточне значення з territory
    let terr = "";
    if (t) {
      const cur = (t.occupiedKm2 / t.areaKm2) * 100;
      const pts = [...CM(m, t.id, "occupied.pct").map((x) => ({ d: x.asOf, v: x.value, n: x.note })), { d: t.occupiedAsOf ?? world.at, v: cur, n: "Latest" }]
        .sort((a, b) => a.d.localeCompare(b.d));
      const peak = pts.reduce((a, b) => (b.v > a.v ? b : a)), W = 320, H = 64, t0 = Date.parse(m.since), t1 = Date.parse(pts.at(-1).d);
      const X = (d) => 8 + ((Date.parse(d) - t0) / Math.max(1, t1 - t0)) * (W - 16), Y = (v) => H - 14 - (v / Math.max(30, peak.v)) * (H - 24);
      const chart = pts.length > 1 ? `<svg class="cd-tc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line class="ax" x1="8" x2="${W - 8}" y1="${H - 14}" y2="${H - 14}"/>
        <polyline points="${pts.map((p) => `${X(p.d).toFixed(1)},${Y(p.v).toFixed(1)}`).join(" ")}"/>
        ${pts.map((p, i) => `<circle cx="${X(p.d).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="${i === pts.length - 1 ? 3 : 2}"${i === pts.length - 1 ? ' class="now"' : ""}><title>${mon(p.d)} · ${p.v.toFixed(1)}%${p.n ? ` · ${esc(p.n)}` : ""}</title></circle>
          <text x="${X(p.d).toFixed(1)}" y="${(Y(p.v) - 6).toFixed(1)}">${p.v.toFixed(0)}%</text><text class="d${i === pts.length - 1 ? " e" : i ? "" : " s"}" x="${X(p.d).toFixed(1)}" y="${H - 3}">${new Date(p.d).toLocaleDateString("en-GB", { month: "short", year: "2-digit" })}</text>`).join("")}</svg>` : "";
      terr = `<div class="cd-occ"><b>${cur.toFixed(1)}<i>%</i></b><span><b>${Math.round(t.occupiedKm2).toLocaleString("en-GB")} km²</b> of ${esc(name(t.id))} under occupation
          <em>${peak !== pts.at(-1) ? `${(peak.v - cur).toFixed(1)} pp below ${mon(peak.d)} peak · ` : ""}as of ${fmtDate(t.occupiedAsOf ?? world.at)}</em></span></div>
        <span class="cd-occbar"><i style="width:${cur}%"></i></span>${chart}${t.occupiedNote ? `<p class="cd-note">${esc(t.occupiedNote)}</p>` : ""}`;
    }

    const lossSub = (id) => (x) => { const k = cm(m, id, "losses.killed"); return (k ? rng(k) + " killed · " : "") + mon(x.asOf); };
    const srcs = [...new Map(metrics.filter((x) => x.conflict === m.key && x.source).map((x) => [x.source.publisher, x.source])).values()];
    brief.innerHTML = `<header class="ci-h"><span>Conflict intelligence</span><i class="ci-pill b">● Active</i></header>
      <div class="cd-hd"><h2><span class="l" data-peek="${l}">${esc(m.L.parties.map(name).join(" & "))}</span><s>vs</s><span class="r" data-peek="${r}">${esc(m.R.parties.map(name).join(" & "))}</span></h2>
        <p>${esc(m.label)} · since ${fmtDate(m.since)}</p>
        <dl><div><dt>Duration</dt><dd>${duration(m.since)}</dd></div><div><dt>Events · 30d</dt><dd>${act.cur}${act.d != null ? `<em class="${act.d >= 0 ? "b" : "g"}">${act.d >= 0 ? "▲" : "▼"}${Math.abs(act.d).toFixed(0)}%</em>` : ""}</dd></div>
          <div><dt>Intensity</dt><dd class="${act.level[1]}">${act.level[0]}</dd></div></dl></div>
      <div class="cd-cols"><span class="l">${flag(l)}${esc(name(l))}</span><span class="r">${esc(name(r))}${flag(r)}</span></div>
      ${sec("02", "Force comparison", "", cmp("Active military", ...P.map((id) => prof(id)?.armyActive && V(id, prof(id).armyActive, num(prof(id).armyActive))))
        + cmp("Reserve", ...P.map((id) => prof(id)?.armyReserve && V(id, prof(id).armyReserve, num(prof(id).armyReserve))))
        + cmp("Mobilisation pool", ...P.map((id) => fromCM(m, id, "manpower.fit")))
        + cmp("Military spending", ...P.map(milex))
        + cmp("Combat losses", ...P.map((id) => fromCM(m, id, "losses.total", num, lossSub(id)))))}
      ${sec("03", "Population impact", "", cmp("Population", ...P.map(pop))
        + cmp(`Change since ${y0}`, ...P.map((id) => delta(id, since("pop.total", id, y0), pc, 1)), { bar: false })
        + cmp("Refugees abroad", ...P.map((id) => fromCM(m, id, "refugees")), { bar: false })
        + cmp("Internally displaced", ...P.map((id) => fromCM(m, id, "idp") ?? (prof(id)?.displaced && V(id, prof(id).displaced, num(prof(id).displaced), "estimate"))), { bar: false })
        + cmp("Military-age men", ...P.map((id) => fromCM(m, id, "men.military_age", (v) => `${v.toFixed(1)}%`)), { bar: false }))}
      ${sec("04", "Territory", "", terr, ' data-tab="territory"')}
      ${sec("05", "Economic cost of war", `since ${y0}`, cmp("GDP, US$", ...P.map((id) => delta(id, since("gdp.usd", id, y0), pc, 1)), { bar: false })
        + cmp("Defence spending", ...P.map((id) => delta(id, since("mil.usd", id, y0), (d) => `${d.toFixed(0)}%`, 0)), { bar: false })
        + cmp("Defence burden", ...P.map((id) => delta(id, since("mil.gdp", id, y0), pp, -1)), { bar: false })
        + cmp("Tracked aid received", ...[m.L, m.R].map((S) => { const v = aid(S); return v ? V(S.parties[0], v, bn(v), "Kiel Institute & others") : null; }), { bar: false })
        + cmp("War damage", ...P.map((id) => fromCM(m, id, "damage.usd", usd)), { bar: false }))}
      ${srcs.length ? `<p class="cd-src">≈ estimates · ${srcs.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.publisher)}</a>`).join(" · ")}</p>` : ""}`;
  }

  // ── праворуч: табори, мережа, висновки, джерела
  function renderActors(m) {
    const ok = (e) => filter === "all" || e.cats.has(filter);
    const col = (S, cls) => { const p = S.parties[0], ld = lead(p), list = S.side.filter(ok);
      return `<div class="ci-col ${cls}"><h4>${flag(p)}${esc(name(p))} &amp; ${S.role === "aggressor" ? "partners" : "allies"}</h4>
        ${ld ? `<div class="ci-ld" data-peek="${p}"><img src="${esc(ld.image)}" alt=""><span><b>${esc(ld.leaderName)}</b><small>${esc(ld.role || "Leader")}</small></span></div>` : ""}
        ${S.parties.slice(1).map((x) => `<div class="ci-ld sm" data-peek="${x}">${flag(x)}<span><b>${esc(name(x))}</b><small>co-belligerent</small></span></div>`).join("")}
        <ul>${list.slice(0, 6).map((e) => `<li data-peek="${e.id}" title="${esc(e.why.join(" · "))}">${flag(e.id)}<span>${esc(name(e.id))}</span><b>${"+".repeat(e.s)}</b></li>`).join("")}</ul>
        ${list.length > 6 ? `<p class="ci-more">+${list.length - 6} more</p>` : list.length ? "" : `<p class="ci-more">none on record</p>`}</div>`; };
    const LN = m.L.side.filter(ok).slice(0, 5), RN = m.R.side.filter(ok).slice(0, 5), lp = m.L.parties[0], rp = m.R.parties[0];
    const ny = (i, n) => 60 + (i - (n - 1) / 2) * 24;
    const net = `<svg class="ci-net" viewBox="0 0 340 130">
      ${LN.map((e, i) => `<path class="a s${e.s}" d="M62,${ny(i, LN.length)} C110,${ny(i, LN.length)} 105,60 132,60"/>`).join("")}
      ${RN.map((e, i) => `<path class="x s${e.s}" d="M278,${ny(i, RN.length)} C230,${ny(i, RN.length)} 235,60 208,60"/>`).join("")}
      <path class="vs" d="M146,60 L194,60"/>
      ${LN.map((e, i) => `<g class="nd a" data-peek="${e.id}"><rect x="4" y="${ny(i, LN.length) - 9}" width="58" height="18" rx="9"/><text x="33" y="${ny(i, LN.length) + 3.5}">${esc(e.id)}</text></g>`).join("")}
      ${RN.map((e, i) => `<g class="nd x" data-peek="${e.id}"><rect x="278" y="${ny(i, RN.length) - 9}" width="58" height="18" rx="9"/><text x="307" y="${ny(i, RN.length) + 3.5}">${esc(e.id)}</text></g>`).join("")}
      <g class="hub a" data-peek="${lp}"><circle cx="139" cy="60" r="13"/><text x="139" y="88">${esc(name(lp))}</text></g>
      <g class="hub x" data-peek="${rp}"><circle cx="201" cy="60" r="13"/><text x="201" y="88">${esc(name(rp))}</text></g>
      <text class="vt" x="170" y="56">vs</text></svg>`;
    const src = sources(m);
    const sup = (S) => { const v = S.side.reduce((a, e) => a + e.amount, 0), key = S.side.filter((e) => e.s >= 2).slice(0, 3);
      return `<div class="cs-${S === m.L ? "l" : "r"}"><small>${flag(S.parties[0], "xs")}${esc(name(S.parties[0]))}</small><b>${S.side.length}</b><em>states &amp; blocs${v ? ` · <span>${bn(v)}</span> aid` : ""}</em>
        <p>${key.map((e) => `<span data-peek="${e.id}">${esc(name(e.id))}</span>`).join(" · ") || "—"}</p></div>`; };
    actors.innerHTML = `<header class="ci-h"><span>06 · External support</span></header><div class="cs-sum">${sup(m.L)}${sup(m.R)}</div>
      <header class="ci-h"><span>Actors &amp; relations</span></header>
      <div class="ci-filters">${["all", "military", "economic", "diplomatic"].map((f) => `<button data-f="${f}" aria-pressed="${f === filter}">${f}</button>`).join("")}</div>
      <div class="ci-cols2">${col(m.L, "a")}${col(m.R, "x")}</div>
      <div class="ci-sub"><span>Relationship network</span><em>click a node to locate</em></div>${net}
      <div class="ci-sub ci-ana"><span>08 · ATLAS analysis</span><em>derived from sourced data</em></div><ul class="ci-ins">${insights(m).map(([tone, ic, txt]) => `<li class="${tone}"><i>${ic}</i><span>${txt}</span></li>`).join("")}</ul>
      <div class="ci-sub"><span>Sources &amp; confidence</span><em>${src.n} sources</em></div>
      <ul class="ci-src">${src.groups.map(([k, g]) => `<li><span>${esc(k)}</span><b class="${g.t1 === g.n ? "g" : "w"}">${g.t1 === g.n ? "High" : "Medium"}</b><em>${g.n}</em></li>`).join("")}</ul>
      <div class="ci-conf"><small>Overall confidence <em>share of tier-1 sources</em></small><span class="ci-m"><i style="width:${src.conf}%"></i></span><b>${src.conf}%</b></div>`;
  }
  function insights(m) {
    const l = m.L.parties[0], r = m.R.parties[0], y0 = +m.since.slice(0, 4) - 1, out = [];
    const nL = m.L.side.length, nR = m.R.side.length, x = (id, k) => cm(m, id, k), N = (id) => `<b>${esc(name(id))}</b>`;
    const lt = [l, r].map((id) => x(id, "losses.total")), mx = [l, r].map((id) => x(id, "milex.usd")), mg = [l, r].map((id) => x(id, "milex.gdp"));
    if (lt[0] && lt[1]) { const [a, b] = lt.map(mid), [hi, lo] = a > b ? [l, r] : [r, l];
      out.push(["b", "✕", `${N(hi)} has taken <b>×${(Math.max(a, b) / Math.min(a, b)).toFixed(1)}</b> the casualties of ${esc(name(lo))}: ≈${num(Math.max(a, b))} vs ≈${num(Math.min(a, b))} (${esc(lt[0].source.publisher)}, ${mon(lt[0].asOf)}).`]); }
    if (mx[0] && mx[1] && mg[0] && mg[1]) { const i = mx[0].value > mx[1].value ? 0 : 1, rich = [l, r][i], poor = [l, r][1 - i];
      out.push(["w", "⛨", `${N(rich)} outspends ×${(mx[i].value / mx[1 - i].value).toFixed(1)} in dollars, but ${N(poor)} commits <b>${mg[1 - i].value}%</b> of GDP vs ${mg[i].value}%: a war economy at full stretch.`]); }
    const fit = [l, r].map((id) => x(id, "manpower.fit"));
    if (fit[0] && fit[1]) { const [a, b] = fit.map((f) => f.value);
      out.push(["w", "◎", `Manpower asymmetry: ${N(a > b ? l : r)} holds a <b>×${(Math.max(a, b) / Math.min(a, b)).toFixed(1)}</b> deeper mobilisation pool.`]); }
    for (const id of [l, r]) { const rf = x(id, "refugees"), dp = x(id, "idp"), p = ser("pop.total", id).find((q) => q.year === y0) ?? ser("pop.total", id).at(-1), n = (rf?.value ?? 0) + (dp?.value ?? 0);
      if (n && p) out.push(["b", "⇄", `<b>${((n / p.value) * 100).toFixed(0)}%</b> of the pre-war population of ${esc(name(id))} is abroad or internally displaced (${num(n)}).`]); }
    const t = territory.find((q) => m.V.includes(q.id) && q.occupiedKm2), occ = t ? CM(m, t.id, "occupied.pct") : [];
    if (occ.length) { const cur = (t.occupiedKm2 / t.areaKm2) * 100, pk = occ.reduce((a, b) => (b.value > a.value ? b : a));
      const lo = occ.filter((q) => q.asOf > pk.asOf).reduce((a, b) => (b.value < a.value ? b : a), { value: cur, asOf: world.at });
      out.push([cur > lo.value ? "b" : "g", "▦", `Occupation at <b>${cur.toFixed(1)}%</b>: ${(pk.value - cur).toFixed(1)} pp below the ${mon(pk.asOf)} peak, ${cur >= lo.value ? "+" : ""}${(cur - lo.value).toFixed(1)} pp since ${mon(lo.asOf)}.`]); }
    out.push([nL >= nR ? "g" : "b", "◆", `${esc(name(l))} draws on <b>${nL}</b> states and blocs on record vs <b>${nR}</b> for ${esc(name(r))}.`]);
    const top = flows.filter((f) => m.L.parties.includes(f.to) && f.amountEurBn).sort((a, b) => b.amountEurBn - a.amountEurBn)[0];
    if (top) out.push(["c", "€", `Largest tracked support: ${esc(top.label)} — <b>${bn(top.amountEurBn)}</b> (${esc(top.source?.publisher ?? "")}).`]);
    const backers = m.R.side.filter((e) => e.s >= 2).slice(0, 4);
    if (backers.length) out.push(["b", "▲", `${esc(name(r))} is backed by ${backers.map((e) => `<b>${esc(name(e.id))}</b>`).join(", ")} through treaties and partnerships.`]);
    const gl = since("gdp.usd", l, y0), gr = since("gdp.usd", r, y0);
    if (gl || gr) out.push([(gl?.d ?? 0) < 0 ? "b" : "w", "$", `GDP since ${y0}: ${esc(name(l))} ${gl ? `<b>${pctTxt(gl.d)}</b>` : "n/a"}, ${esc(name(r))} ${gr ? `<b>${pctTxt(gr.d)}</b>` : "n/a"} (current US$).`]);
    const ml = ser("mil.gdp", l).at(-1), mr = ser("mil.gdp", r).at(-1);
    if (ml && mr) out.push(["w", "⛨", `Defence burden: ${esc(name(l))} <b>${ml.value.toFixed(1)}%</b> of GDP vs ${esc(name(r))} <b>${mr.value.toFixed(1)}%</b> (${Math.min(ml.year, mr.year)}).`]);
    const a = activity(m.evs);
    out.push([a.level[1], "◷", `<b>${a.cur}</b> recorded events in the last 30 days${a.d != null ? ` (${a.d >= 0 ? "+" : ""}${a.d.toFixed(0)}% vs previous 30)` : ""}.`]);
    return out;
  }

  // ── знизу: що змінилося, події, хронологія
  function renderStrip(m) {
    const l = m.L.parties[0], r = m.R.parties[0], a = activity(m.evs);
    const ch = [];
    for (const id of [l, r]) for (const [s, lb, mode, good] of [["gdp.growth", "GDP growth", "pp", 1], ["cpi.inflation", "Inflation", "pp", -1], ["mil.gdp", "Defence / GDP", "pp", 0], ["pop.total", "Population", "rel", 0]]) {
      const p = ser(s, id); if (p.length < 2) continue;
      const x = p.at(-2), y = p.at(-1), d = mode === "rel" ? ((y.value - x.value) / x.value) * 100 : y.value - x.value;
      if (Math.abs(d) < 0.05) continue;
      ch.push({ id, lb, d, txt: mode === "rel" ? pctTxt(d) : `${d > 0 ? "+" : ""}${d.toFixed(1)} pp`, tone: good === 0 ? "c" : (d > 0) === (good > 0) ? "g" : "b", per: `${x.year}→${y.year}` });
    }
    ch.sort((p, q) => Math.abs(q.d) - Math.abs(p.d));
    const ev = m.evs.slice(0, 5);
    const months = a.months, x0 = 10, W = 380, X = (d) => { const t = new Date(d), i = (t.getFullYear() - months[0].getFullYear()) * 12 + t.getMonth() - months[0].getMonth() + (t.getDate() - 1) / 31; return x0 + (i / 12) * (W - 2 * x0); };
    const tl = m.evs.filter((e) => Date.parse(e.date) >= months[0].getTime());
    const stack = new Map();
    const dots = tl.map((e) => { const x = Math.round(X(e.date) / 6) * 6, k = stack.get(x) ?? 0; stack.set(x, k + 1); const [, , tone] = catOf(e);
      return `<circle class="${tone}" cx="${X(e.date).toFixed(1)}" cy="${44 - k * 9}" r="3.6" data-ev="${m.evs.indexOf(e)}"><title>${fmtDate(e.date)} · ${esc(e.title)}</title></circle>`; }).join("");
    const startX = Date.parse(m.since) >= months[0].getTime() ? X(m.since) : null;
    strip.innerHTML = `<div class="ci-mod ci-chg"><header class="ci-h"><span>What changed</span><em>latest year · 30d activity</em></header><ul>
        <li><i class="${a.d >= 0 ? "b" : "g"}">${a.d >= 0 ? "▲" : "▼"}</i><span>Recorded events · 30d</span><b class="${a.d >= 0 ? "b" : "g"}">${a.d != null ? pctTxt(a.d, 0) : a.cur}</b><em>vs prev 30d</em></li>
        ${ch.slice(0, 4).map((c) => `<li><i class="${c.tone}">${c.d > 0 ? "▲" : "▼"}</i><span>${flag(c.id, "xs")}${c.lb}</span><b class="${c.tone}">${c.txt}</b><em>${c.per}</em></li>`).join("")}</ul></div>
      <div class="ci-mod ci-ev"><header class="ci-h"><span>Recent events</span><em>${m.evs.length} since ${m.since.slice(0, 4)}</em></header><ol>
        ${ev.map((e) => { const [, lab, tone] = catOf(e); return `<li data-ev="${m.evs.indexOf(e)}" class="${e.lat != null ? "geo" : ""}"><time>${fmtDate(e.date).replace(/ \d{4}$/, "")}</time><i class="${tone}"></i>
          <span>${esc(e.title)}</span><b class="${tone}">${SEV[tone]}</b></li>`; }).join("")}</ol></div>
      <div class="ci-mod ci-tl"><header class="ci-h"><span>Timeline</span><em>12 months · click a point</em></header>
        <svg viewBox="0 0 ${W} 74" preserveAspectRatio="none"><line class="ax" x1="${x0}" x2="${W - x0}" y1="52" y2="52"/>
          ${months.map((d, i) => `<line class="tk" x1="${x0 + (i / 12) * (W - 2 * x0)}" x2="${x0 + (i / 12) * (W - 2 * x0)}" y1="50" y2="55"/><text x="${x0 + ((i + 0.5) / 12) * (W - 2 * x0)}" y="68">${d.toLocaleDateString("en-GB", { month: "short" })}</text>`).join("")}
          ${startX != null ? `<line class="st" x1="${startX}" x2="${startX}" y1="6" y2="52"/><text class="st" x="${startX + 3}" y="12">war begins</text>` : ""}
          ${dots}</svg>
        <p class="ci-key"><i class="b"></i>Military <i class="c"></i>Diplomatic <i class="w"></i>Economic <i class="g"></i>Humanitarian</p></div>`;
  }

  // ── легенда-перемикач шарів
  const LAYERS = [
    ["parties", "Parties & camps", ["cx-area", "cx-area-line"], "sw-camp"],
    ["aggressor", "Aggressor (hatched)", ["cx-enemy-hatch", "cx-enemy-edge"], "sw-hatch"],
    ["links", "Support lines", ["ci-arc", "ci-arc-x"], "sw-link"],
    ["events", "Recorded events", ["ci-ev", "ci-ev-glow"], "sw-ev"],
    ["volleys", "Attack vectors", ["cx-volley", "cx-trail", "cx-trail-glow", "cx-proj", "cx-proj-glow"], "sw-vol"],
  ];
  function renderLegend(m) {
    const occ = territory.some((t) => m.V.includes(t.id) && t.occupiedKm2);
    legend.innerHTML = `<header>Map layers</header>${LAYERS.map(([k, t, , sw]) => `<button data-layer="${k}" aria-pressed="${!hidden.has(k)}"><i class="${sw}"></i>${t}</button>`).join("")}
      ${occ ? `<button disabled title="Occupied-area polygons need a sourced dataset (DeepStateMap or ISW)"><i class="sw-occ"></i>Occupied area<em>source pending</em></button>` : ""}
      <p>Front lines &amp; impact sites are not shown</p>`;
  }
  function applyLayers() {
    for (const [k, , ids] of LAYERS) for (const id of ids) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", hidden.has(k) ? "none" : "visible");
  }

  // ── шари мапи: лінії підтримки від столиць табору до сторони, події з координатами
  const fc = (fs) => ({ type: "FeatureCollection", features: fs });
  function arc(a, b) {
    const [x0, y0] = a, [x1, y1] = b, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, cx = mx - dy * 0.2, cy = my + dx * 0.2;
    return Array.from({ length: 33 }, (_, i) => { const t = i / 32, u = 1 - t; return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]; });
  }
  function clearLayers() {
    for (const id of ["ci-dim", "ci-ev", "ci-ev-glow", "ci-arc", "ci-arc-x"]) if (map.getLayer(id)) map.removeLayer(id);
    // неон вибору країни повертається поза режимом
    for (const id of ["sel-halo", "sel-comet-glow"]) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "visible");
    for (const id of ["ci-ev", "ci-arc"]) if (map.getSource(id)) map.removeSource(id);
  }
  function drawLayers(m) {
    clearLayers();
    const links = [];
    for (const [S, rgb] of [[m.L, m.L.role === "defender" ? ALLY : ENEMY], [m.R, m.R.role === "defender" ? ALLY : ENEMY]]) {
      const to = capital(S.parties[0]);
      for (const e of S.side.filter((x) => x.s >= 2).slice(0, 8)) { const from = capital(e.id); if (from && to) links.push({ type: "Feature", properties: { side: rgb === ALLY ? "a" : "x", s: e.s }, geometry: { type: "LineString", coordinates: arc(from, to) } }); }
    }
    map.addSource("ci-arc", { type: "geojson", data: fc(links), lineMetrics: true });
    map.addSource("ci-ev", { type: "geojson", data: fc(m.evs.filter((e) => e.lat != null).map((e) => ({ type: "Feature",
      properties: { i: m.evs.indexOf(e), t: catOf(e)[2] }, geometry: { type: "Point", coordinates: [e.lon, e.lat] } }))) });
    const before = map.getLayer("sel-comet-glow") ? "sel-comet-glow" : undefined;
    const tone = ["match", ["get", "t"], "b", "#ff4a5c", "w", "#ffb347", "g", "#5fe0b0", "#3fc9ff"];
    // усе поза сторонами війни приглушене; неон вибраної країни в режимі вимкнено
    map.addLayer({ id: "ci-dim", type: "fill", source: "ne", filter: ["!", ["in", ["get", "a3"], ["literal", [...m.V, ...m.A]]]],
      paint: { "fill-color": "#02050a", "fill-opacity": 0.5 } }, map.getLayer("cx-area") ? "cx-area" : before);
    for (const id of ["sel-halo", "sel-comet-glow"]) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
    // лінія від союзника до сторони: прозора на виході, яскрава біля сторони (line-gradient не буває data-driven — два шари)
    for (const [id, side, rgb] of [["ci-arc", "a", ALLY], ["ci-arc-x", "x", ENEMY]]) map.addLayer({ id, type: "line", source: "ci-arc", filter: ["==", ["get", "side"], side],
      layout: { "line-cap": "round" }, paint: { "line-width": ["match", ["get", "s"], 3, 1, 0.6],
        "line-gradient": ["interpolate", ["linear"], ["line-progress"], 0, `rgba(${rgb},0)`, 1, `rgba(${rgb},0.5)`] } }, before);
    map.addLayer({ id: "ci-ev-glow", type: "circle", source: "ci-ev", paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 7, 7, 14], "circle-color": tone, "circle-opacity": 0, "circle-blur": 0.8 } }, before);
    map.addLayer({ id: "ci-ev", type: "circle", source: "ci-ev", paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, 2.2, 7, 3.6], "circle-color": "#04070b",
      "circle-stroke-color": tone, "circle-stroke-width": 1.1 } }, before);
    applyLayers();
  }
  function showEvent(i) {
    const e = M?.evs[i];
    if (!e) return;
    popup?.remove();
    if (e.lat == null) return;
    const src = e.sources?.[0], [, lab, tone] = catOf(e);
    popup = new maplibregl.Popup({ className: "ci-pop", closeButton: false, offset: 10, maxWidth: "260px" }).setLngLat([e.lon, e.lat])
      .setHTML(`<span class="${tone}">${lab} · ${fmtDate(e.date)}</span><b>${esc(e.title)}</b>${e.summary ? `<p>${esc(e.summary)}</p>` : ""}${src ? `<a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.publisher)} ↗</a>` : ""}`).addTo(map);
    map.easeTo({ center: [e.lon, e.lat], zoom: Math.max(map.getZoom(), 5.2), duration: 900, padding: pad(), essential: true });
  }
  map.on("click", "ci-ev", (ev) => { ev.preventDefault(); ev.originalEvent.ciHandled = true; showEvent(ev.features[0].properties.i); });
  map.on("mouseenter", "ci-ev", () => { map.getCanvas().style.cursor = "pointer"; });
  map.on("mouseleave", "ci-ev", () => { map.getCanvas().style.cursor = ""; });

  // ── камера й вкладки
  function pad() { const b = insetsBase(); return { top: b.top + 24, left: b.left + brief.offsetWidth + 36, right: b.right + 36, bottom: strip.offsetHeight + 30 }; }
  function bboxOf(ids, extra = []) {
    const pts = [...extra];
    for (const id of ids) { const f = features.find((x) => x.properties.a3 === id); if (!f) continue;
      const g = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates];
      pts.push(...g.reduce((a, b) => (b[0].length > a[0].length ? b : a))[0]); }
    if (pts.length < 2) return null;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
  }
  // регіон війни: жертва + столиці близьких нападників; далекий нападник (США для Ірану) кадр не розтягує — його показують лінії
  function region(m) {
    const c = capital(m.V[0]), near = m.A.map(capital).filter((p) => p && c && Math.abs(p[0] - c[0]) < 45 && Math.abs(p[1] - c[1]) < 30);
    return bboxOf(m.V, near);
  }
  // кадр не далі «світу на ширину»: ширша рамка — центр регіону на мінімальному зумі, без копій світу
  function fit(b, maxZoom) {
    const cam = map.cameraForBounds(b, { padding: pad(), maxZoom });
    if (!cam) return;
    if (cam.zoom < map.getMinZoom()) { cam.zoom = map.getMinZoom(); cam.center = [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2]; }
    const far = map.getZoom() - cam.zoom > 1.5 || cam.zoom - map.getZoom() > 1.5;
    // кадр пораховано без відступів мапи (див. cameraForBounds в index.html) — скидаємо «залиплі» відступи інших режимів
    if (far) map.flyTo({ center: cam.center, zoom: cam.zoom, padding: { top: 0, right: 0, bottom: 0, left: 0 }, speed: 1.2, curve: 1.3, maxDuration: 1800, essential: true });
    else map.easeTo({ center: cam.center, zoom: cam.zoom, padding: { top: 0, right: 0, bottom: 0, left: 0 }, duration: 1000, essential: true });
  }
  function frame(t) {
    const m = M; if (!m) return;
    const parties = [...m.V, ...m.A].filter((id) => capital(id));
    let b;
    if (t === "territory") b = bboxOf(m.V);
    else if (t === "events") b = bboxOf([], m.evs.filter((e) => e.lat != null).map((e) => [e.lon, e.lat])) ?? region(m);
    else if (t === "actors") b = bboxOf([], [...parties, ...[...m.L.side, ...m.R.side].filter((e) => e.s >= 2).slice(0, 12).map((e) => e.id)].map(capital).filter(Boolean));
    else b = VIEW[m.key] ?? region(m);
    if (b) fit(b, t === "events" ? 5.5 : 5);
  }
  function setTab(t) {
    tab = t;
    for (const el of [brief, actors, strip]) el.dataset.tab = t;
    if (t === "actors") hidden.delete("links");
    if (t === "events" || t === "timeline") hidden.delete("events");
    if (t === "territory") hidden.delete("aggressor");
    applyLayers();
    renderLegend(M);
    const focus = { actors: ".ci-cols2", analysis: ".ci-ana" }[t];
    if (focus) actors.querySelector(focus)?.scrollIntoView({ behavior: "smooth", block: "start" });
    board.conflict(context(M));
    frame(t);
  }
  function context(m) {
    return { title: [...m.L.parties, ...m.R.parties], left: m.L.parties, right: m.R.parties, sub: `Active conflict · ${m.since.slice(0, 4)} — present · ${m.label}`,
      tabs: TABS, active: tab, wars: m.all.map((w) => { const a = activity(world.chronicle.filter((e) => e.actors?.some((x) => [w.victim, ...w.aggressors].includes(x)) && Date.parse(e.date) >= Date.parse(w.since) - 864e5));
        return { key: w.key, victim: w.victim, aggressors: w.aggressors, label: `${name(w.victim)} vs ${w.aggressors.map(name).join(" & ")}`, dur: duration(w.since), tone: a.level[1], on: w.key === m.key }; }),
      onTab: setTab, onWar: (k) => { const w = m.all.find((x) => x.key === k); if (w && w.key !== m.key) onOpenConflict(w.victim); } };
  }

  // ── події панелей
  const peek = (e) => { const p = e.target.closest("[data-peek]"); if (p) onPeek(p.dataset.peek); return !!p; };
  brief.addEventListener("click", (e) => { if (peek(e)) return; const t = e.target.closest("[data-tab]"); if (t) setTab(t.dataset.tab); });
  actors.addEventListener("click", (e) => {
    const f = e.target.closest("[data-f]");
    if (f) { filter = f.dataset.f; renderActors(M); return; }
    peek(e);
  });
  strip.addEventListener("click", (e) => { const x = e.target.closest("[data-ev]"); if (x) showEvent(+x.dataset.ev); });
  legend.addEventListener("click", (e) => { const b = e.target.closest("[data-layer]"); if (!b) return;
    const k = b.dataset.layer; if (hidden.has(k)) hidden.delete(k); else hidden.add(k); b.setAttribute("aria-pressed", !hidden.has(k)); applyLayers(); });

  return {
    build,
    // огляд: усі війни з тривалістю й активністю; рамка для набору країн
    wars: () => WARS().map((w) => { const ps = [w.victim, ...w.aggressors];
      return { ...w, dur: duration(w.since), act: activity(world.chronicle.filter((e) => e.actors?.some((x) => ps.includes(x)) && Date.parse(e.date) >= Date.parse(w.since) - 864e5)) }; }),
    // показати режим для країни; fit=false — лише перемалювати шари (після зміни стилю мапи)
    show(id, fit = true) {
      const m = build(id), first = !M || M.key !== m?.key;
      M = m;
      if (!m) return null;
      // перший показ (або інша війна) — з чистого стану й з кадром, навіть якщо прийшов як перемальовування
      if (first) fit = true;
      if (fit) { tab = "overview"; filter = "all"; hidden.clear(); hidden.add("links"); }
      renderBrief(m); renderActors(m); renderStrip(m); renderLegend(m); drawLayers(m);
      for (const el of [brief, actors, strip, legend]) { el.classList.add("on"); el.dataset.tab = tab; }
      document.body.classList.add("conflict-mode");
      board.conflict(context(m));
      // камера ще летить до вибраної країни — кадр конфлікту після приземлення, щоб не перебило
      if (fit) { if (map.isMoving()) map.once("moveend", () => M === m && frame(tab)); else frame(tab); actors.scrollTop = brief.scrollTop = 0; }
      return m;
    },
    hide() {
      if (!M) return;
      M = null;
      popup?.remove();
      clearLayers();
      for (const el of [brief, actors, strip, legend]) el.classList.remove("on");
      document.body.classList.remove("conflict-mode");
      board.conflict(null);
    },
    focusIds: () => (M ? new Set([...M.V, ...M.A]) : null),
    insets: () => ({ left: brief.offsetWidth, bottom: strip.offsetHeight }),
  };
}
