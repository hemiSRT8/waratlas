// Права панель — розвідувальна довідка країни (Country Intelligence Brief): «мозок країни», а не простирадло статистики.
// Ієрархія: хто це (шапка, знімок ATLAS) → сила → зв'язки → стратегічні активи → що змінилося → сигнали ATLAS → ризики, джерела.
// Сирі показники (ВВП, населення, армія, інфраструктура) — всередині розділів, розкриваються на вимогу. Лише реальні дані: профілі, території, міста, банери/потоки
// і річні ряди World Bank (wb[series]); чого немає в даних — рядок/розділ не показується.
// Клік по зв'язку — підсвітка країни на мапі (onPeek), по місту чи події — політ камери (onFly), по населенню — шар міст.
import { esc, fmtDate } from "./sections.js";

const big = (n) => (n >= 1e12 ? (n / 1e12).toFixed(2) + "T" : n >= 1e9 ? (n / 1e9).toFixed(n >= 1e11 ? 0 : 1) + "B" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "K" : String(Math.round(n)));
const IMPORTANCE = { 1: "Critical", 2: "High", 3: "Elevated", 4: "Regional", 5: "Regional", 6: "Watch" };
const pct = (v, d = 1) => `${v.toFixed(d)}%`;
const clamp = (v) => Math.max(0, Math.min(100, v));

// розділ документа: мітка, лінія, мета праворуч; другорядні — <details>, можна згорнути
const sec = (label, meta, body, { lvl = 2, fold = false, cls = "" } = {}) => body ? (fold
  ? `<details class="ib-sec l${lvl} ${cls}" open><summary class="ib-h"><span>${label}</span><i></i><em>${meta}</em></summary>${body}</details>`
  : `<section class="ib-sec l${lvl} ${cls}"><header class="ib-h"><span>${label}</span><i></i><em>${meta}</em></header>${body}</section>`) : "";

// sparkline: площа + лінія, під нею — роки початку й кінця
function spark(pts, h = 34) {
  if (pts.length < 3) return "";
  const ys = pts.map((p) => p.value), lo = Math.min(...ys), hi = Math.max(...ys), W = 300;
  const d = pts.map((p, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * W).toFixed(1)},${(3 + (1 - (p.value - lo) / (hi - lo || 1)) * (h - 6)).toFixed(1)}`).join("");
  return `<svg class="ib-spark" viewBox="0 0 ${W} ${h}" preserveAspectRatio="none"><path class="a" d="${d}L${W},${h}L0,${h}Z"/><path d="${d}"/></svg>
    <div class="ib-axis"><span>${pts[0].year}</span><span>${pts.at(-1).year}</span></div>`;
}
// мікро-стовпчики за останні роки (зростання, інфляція…): від'ємні — червоним
function bars(pts, n = 12) {
  const v = pts.slice(-n);
  if (v.length < 3) return "<span></span>";
  const m = Math.max(...v.map((p) => Math.abs(p.value))) || 1;
  return `<span class="ib-bars" title="${v[0].year}–${v.at(-1).year}">${v.map((p) =>
    `<i class="${p.value < 0 ? "n" : ""}" style="height:${Math.max(8, (Math.abs(p.value) / m) * 100)}%"></i>`).join("")}</span>`;
}

export function createCountryDetail({ world, alliances, flows, leaders, profiles, territory, cities, series, wb, features, countryName,
  onClose, onPeek, onFly, onPopulation, onRelations = () => {} }) {
  const el = document.createElement("aside");
  el.className = "cdet";
  el.setAttribute("aria-hidden", "true");
  document.body.append(el);
  let country = null, lastRel = null;
  el.addEventListener("click", (e) => {
    if (e.target.closest(".cd-close")) return onClose();
    if (e.target.closest("[data-rel]")) return onRelations(lastRel);
    const t = e.target.closest("[data-peek],[data-fly],[data-pop]");
    if (!t) return;
    if (t.dataset.peek) onPeek(t.dataset.peek);
    if (t.dataset.fly) onFly(t.dataset.fly.split(",").map(Number), +t.dataset.z || 6);
    if (t.dataset.pop) onPopulation();
  });

  const S = (name) => (name === "pop.total" ? series : wb[name]);
  const ser = (name, id) => (S(name)?.points ?? []).filter((p) => p.actor === id).sort((a, b) => a.year - b.year);
  const last = (name, id) => ser(name, id).at(-1);
  const ATLAS = [...new Set(series.points.map((p) => p.actor))];

  // союзники: члени дому + союзні банери
  function allies(id) {
    const house = alliances.find((a) => a.members.includes(id));
    return [...new Set([...(house?.members ?? []), ...world.banners.filter((b) => b.kind === "alliance" && (b.a === id || b.b === id)).map((b) => (b.a === id ? b.b : b.a))])].filter((x) => x !== id);
  }

  // індекс сили ATLAS: кожна вісь — місце між мін і макс серед країн атласу (лог-шкала), загальний — зважене середнє
  function power(id) {
    const avg = (...a) => { const x = a.filter((v) => v != null); return x.length ? x.reduce((s, v) => s + v, 0) / x.length : null; };
    const score = (fn, c, log = true) => {
      const vs = ATLAS.map(fn).filter((x) => x > 0), v = fn(c);
      if (!(v > 0) || vs.length < 2) return null;
      const f = log ? Math.log10 : (x) => x, lo = f(Math.min(...vs)), hi = f(Math.max(...vs));
      return clamp(((f(v) - lo) / (hi - lo || 1)) * 100);
    };
    const axes = (c) => ({
      econ: score((x) => last("gdp.usd", x)?.value, c),
      mil: avg(score((x) => last("mil.usd", x)?.value, c), score((x) => profiles.find((p) => p.id === x)?.armyActive, c)),
      demo: score((x) => last("pop.total", x)?.value, c),
      tech: score((x) => last("internet.users", x)?.value, c, false),
      reach: score((x) => allies(x).length, c),
    });
    const W = { econ: 0.3, mil: 0.3, demo: 0.15, tech: 0.15, reach: 0.1 };
    const total = (a) => { let s = 0, w = 0; for (const k in W) if (a[k] != null) { s += a[k] * W[k]; w += W[k]; } return w ? s / w : null; };
    const all = ATLAS.map((c) => { const a = axes(c); return [c, a, total(a)]; }).filter(([, , t]) => t != null).sort((a, b) => b[2] - a[2]);
    const me = all.find(([c]) => c === id);
    const rankOf = (k) => all.filter(([, a]) => a[k] != null).sort((a, b) => b[1][k] - a[1][k]).findIndex(([c]) => c === id) + 1;
    return me && { score: me[2], rank: all.indexOf(me) + 1, of: all.length, axes: me[1], rankOf };
  }

  // зв'язки: союзники (дім, союзні банери), партнери (угоди, допомога), противники (війна, голова дому-суперника)
  function relations(id) {
    const house = alliances.find((a) => a.members.includes(id));
    const tier = (x) => leaders.find((l) => l.id === x)?.tier ?? 9;
    const mine = world.banners.filter((b) => b.a === id || b.b === id), other = (b) => (b.a === id ? b.b : b.a);
    const uniq = (l) => [...new Map(l.filter(([x]) => x && x !== id).map((r) => [r[0], r])).values()];
    const adverse = uniq([...mine.filter((b) => b.kind === "war").map((b) => [other(b), 3, "war"]),
      ...(house && house.id !== "neutral" ? alliances.filter((a) => a !== house && a.id !== "neutral").map((a) => [a.head, 2, "rival house head"]) : [])]);
    const not = (l) => (r) => !l.some(([y]) => y === r[0]);
    const ally = uniq(allies(id).map((x) => { const b = mine.find((b) => b.kind === "alliance" && other(b) === x);
      return [x, b ? 3 : 2, b?.label ?? house?.label ?? ""]; })).filter(not(adverse)).sort((p, q) => q[1] - p[1] || tier(p[0]) - tier(q[0]));
    const partner = uniq([...mine.filter((b) => b.kind === "agreement" || b.kind === "partnership").map((b) => [other(b), 1, b.label ?? b.kind]),
      ...flows.filter((f) => f.to === id).map((f) => [f.from, 1, `${f.kind} aid`])]).filter(not(adverse)).filter(not(ally));
    return { ally, partner, adverse };
  }

  // що змінилося: остання точка ряду проти попередньої; good — напрям, що вважається покращенням (0 — нейтрально)
  function changes(id) {
    return [
      ["pop.total", "Population", "rel", 0], ["gdp.usd", "GDP (US$)", "rel", 1], ["gdp.growth", "GDP growth", "pp", 1],
      ["cpi.inflation", "Inflation", "pp", -1], ["unemployment", "Unemployment", "pp", -1], ["mil.gdp", "Military spend / GDP", "pp", 0],
      ["exports.gdp", "Exports / GDP", "pp", 1], ["internet.users", "Internet users", "pp", 1], ["life.expectancy", "Life expectancy", "abs", 1],
    ].map(([s, label, mode, good]) => {
      const p = ser(s, id);
      if (p.length < 2) return null;
      const a = p.at(-2), b = p.at(-1), v = mode === "rel" ? ((b.value - a.value) / a.value) * 100 : b.value - a.value;
      if (Math.abs(v) < 0.05) return null;
      const sign = v > 0 ? "+" : "";
      return { label, up: v > 0, period: `${a.year}→${b.year}`, pop: s === "pop.total",
        txt: mode === "rel" ? `${sign}${v.toFixed(1)}%` : mode === "pp" ? `${sign}${v.toFixed(1)} pp` : `${sign}${v.toFixed(1)} y`,
        tone: good === 0 ? "n" : (v > 0) === (good > 0) ? "g" : "b", w: Math.min(100, Math.abs(mode === "rel" ? v * 8 : v * 12)) };
    }).filter(Boolean).sort((x, y) => y.w - x.w).slice(0, 4);
  }

  function render(id) {
    const p = profiles.find((x) => x.id === id) ?? {}, t = territory.find((x) => x.id === id) ?? {};
    const lead = leaders.find((l) => l.id === id), house = alliances.find((a) => a.members.includes(id));
    const flag = (world.houses.find((h) => h.id === id)?.code ?? lead?.flag ?? features.find((f) => f.properties.a3 === id)?.properties.iso2)?.toLowerCase();
    const cs = cities.filter((c) => c.country === id);
    const war = world.banners.find((b) => b.kind === "war" && (b.a === id || b.b === id));
    const foe = war && (war.a === id ? war.b : war.a), fp = foe && profiles.find((x) => x.id === foe);
    const evAll = world.chronicle.filter((c) => c.actors?.includes(id)).sort((a, b) => b.date.localeCompare(a.date));
    const pop = p.population ?? last("pop.total", id)?.value, gdp = last("gdp.usd", id);
    const pw = power(id), rel = relations(id), ch = changes(id);
    const used = new Map(), cite = (s) => { if (s) used.set(s.url, s.publisher); };
    const src = (name) => { if (ser(name, id).length) cite(S(name)?.source); return ""; };
    const name = (x) => esc(countryName(x));

    // ── L1: хто це · наскільки важлива · головний сигнал
    const segs = 6 - Math.min(5, lead?.tier ?? 6);
    const signal = war ? `<b>At war</b> with ${name(foe)} <small>since ${war.since.slice(0, 4)}</small>`
      : evAll[0] ? `<b>Latest</b> ${esc(evAll[0].title)} <small>${fmtDate(evAll[0].date)}</small>` : `<b>No active conflict</b>`;
    const head = `<header class="ib-id">
        ${flag ? `<img src="https://flagcdn.com/${flag}.svg" alt="">` : ""}
        <div class="ib-name"><h2>${esc(countryName(id, flag))}</h2><p>${esc(house?.label ?? "Non-aligned")}${p.founded ? ` · est. ${p.founded.slice(0, 4)}` : ""}</p></div>
        <button class="cd-close" aria-label="Close (Esc)"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      </header>
      <div class="ib-l1">
        ${pw ? `<div class="ib-rank"><small>ATLAS power</small><b>#${pw.rank}</b><span>of ${pw.of}</span></div>` : ""}
        <div class="ib-imp"><small>Strategic importance</small><b>${IMPORTANCE[lead?.tier] ?? "—"}</b>
          <span class="ib-seg">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= segs ? "on" : ""}"></i>`).join("")}</span></div>
      </div>
      <p class="ib-signal${war ? " war" : ""}"${war ? ` data-peek="${foe}"` : ""}><span class="dot"></span>${signal}</p>`;

    // ── What changed
    const changed = ch.length ? `<ul class="ib-chg">${ch.map((c) => `<li class="${c.tone}"${c.pop ? ` data-pop="1" title="Show population layer"` : ""}>
        <b class="arr">${c.up ? "▲" : "▼"}</b><span>${c.label}</span><span class="m"><i style="width:${c.w}%"></i></span><strong>${c.txt}</strong><em>${c.period}</em></li>`).join("")}</ul>` : "";

    // ── Power
    const AX = [["econ", "Economic"], ["mil", "Military"], ["demo", "Demographic"], ["tech", "Digital"], ["reach", "Alliance reach"]];
    const powerB = pw ? `<div class="ib-power">
        <svg class="ib-gauge" viewBox="0 0 80 80"><circle r="34" cx="40" cy="40"/><circle class="v" r="34" cx="40" cy="40" stroke-dasharray="${((pw.score / 100) * 213.6).toFixed(1)} 214"/>
          <text x="40" y="45">${Math.round(pw.score)}</text></svg>
        <ul class="ib-ax">${AX.filter(([k]) => pw.axes[k] != null).map(([k, l]) => `<li><span>${l}</span><span class="m"><i style="width:${pw.axes[k]}%"></i></span><b>#${pw.rankOf(k)}</b></li>`).join("")}</ul>
      </div>${src("gdp.usd")}${src("mil.usd")}${src("internet.users")}` : "";

    // ── Population: число + динаміка + вікова структура + якість
    const a0 = last("age.0_14", id)?.value, a65 = last("age.65", id)?.value, le = last("life.expectancy", id), lf = last("labor.force", id);
    const pts = ser("pop.total", id), d0 = pts.length > 1 ? (pts.at(-1).value - pts[0].value) / pts[0].value : null;
    const popB = pop ? `<div class="ib-big ib-act-row" data-pop="1" title="Show cities on the map"><b>${big(pop)}</b>
        ${d0 != null ? `<i class="${d0 < 0 ? "b" : "g"}">${d0 > 0 ? "▲ +" : "▼ "}${(d0 * 100).toFixed(1)}% <small>since ${pts[0].year}</small></i>` : ""}<u>map ↗</u></div>
      ${spark(pts)}${src("pop.total")}
      ${a0 && a65 ? `<div class="ib-lbl">Age structure</div><div class="ib-stack"><span style="width:${a0}%" class="c1">0–14 · ${pct(a0, 0)}</span><span style="width:${100 - a0 - a65}%" class="c2">15–64 · ${pct(100 - a0 - a65, 0)}</span><span style="width:${a65}%" class="c3">65+ · ${pct(a65, 0)}</span></div>${src("age.65")}` : ""}
      <dl class="ib-kv">
        ${le ? `<div><dt>Life exp.</dt><dd>${le.value.toFixed(1)}<small>y</small></dd></div>${src("life.expectancy")}` : ""}
        ${p.urbanPct ? `<div><dt>Urban</dt><dd>${p.urbanPct}<small>%</small></dd></div>` : ""}
        ${lf ? `<div><dt>Labour force</dt><dd>${big(lf.value)}</dd></div>${src("labor.force")}` : ""}
        ${pop && t.areaKm2 ? `<div><dt>Density</dt><dd>${Math.round(pop / t.areaKm2)}<small>/km²</small></dd></div>` : ""}
        ${p.displaced ? `<div class="b"><dt>Displaced</dt><dd>${big(p.displaced)}</dd></div>` : ""}
      </dl>` : "";

    // ── Economy
    const gr = ser("gdp.growth", id), inf = ser("cpi.inflation", id), un = ser("unemployment", id);
    const ag = last("sector.agri", id)?.value, ind = last("sector.industry", id)?.value, sv = last("sector.services", id)?.value;
    const ex = last("exports.gdp", id), im = last("imports.gdp", id);
    const trendRow = (l, s, tone) => { const v = ser(s, id); if (!v.length) return ""; src(s);
      return `<li><span>${l}</span>${bars(v)}<b class="${tone(v.at(-1).value)}">${v.at(-1).value.toFixed(1)}%</b><em>${v.at(-1).year}</em></li>`; };
    const econB = gdp ? `<div class="ib-big"><b>$${big(gdp.value)}</b><i>GDP <small>${gdp.year}</small></i>
        ${pop ? `<i class="r"><strong>$${Math.round(gdp.value / pop).toLocaleString("en-GB")}</strong> <small>per capita</small></i>` : ""}</div>
      ${spark(ser("gdp.usd", id))}${src("gdp.usd")}
      <ul class="ib-trend">
        ${trendRow("Growth", "gdp.growth", (v) => (v < 0 ? "b" : "g"))}
        ${trendRow("Inflation", "cpi.inflation", (v) => (v > 8 ? "b" : v > 4 ? "w" : ""))}
        ${trendRow("Unemployment", "unemployment", (v) => (v > 10 ? "b" : v > 6 ? "w" : ""))}
      </ul>
      ${ag != null && ind != null && sv != null ? `<div class="ib-lbl">Structure of GDP</div><div class="ib-stack">
        <span class="c3" style="width:${ag}%">Agri ${pct(ag, 0)}</span><span class="c2" style="width:${ind}%">Industry ${pct(ind, 0)}</span><span class="c1" style="width:${sv}%">Services ${pct(sv, 0)}</span></div>${src("sector.services")}` : ""}
      ${ex && im ? `<div class="ib-lbl">Trade, % of GDP <em>${ex.year}</em></div><div class="ib-mirror">
        <b>${ex.value.toFixed(0)}</b><span class="l"><i style="width:${clamp(ex.value)}%"></i></span><small>exp · imp</small><span class="r"><i style="width:${clamp(im.value)}%"></i></span><b>${im.value.toFixed(0)}</b></div>
        <p class="ib-bal ${ex.value >= im.value ? "g" : "b"}">Trade balance <b>${ex.value >= im.value ? "+" : ""}${(ex.value - im.value).toFixed(1)} pp of GDP</b></p>${src("exports.gdp")}` : ""}` : "";

    // ── Territory + key cities
    const occ = t.occupiedKm2 && t.areaKm2 ? (t.occupiedKm2 / t.areaKm2) * 100 : 0;
    cite(t.areaSource); cite(t.occupiedSource); cite(cs[0]?.source);
    const terrB = t.areaKm2 ? `<div class="ib-big"><b>${Math.round(t.areaKm2).toLocaleString("en-GB")}</b><i>km² <small>total area</small></i>
          ${occ ? `<i class="r occ"><strong>${occ.toFixed(1)}%</strong> <small>occupied${t.occupiedBy ? ` by ${name(t.occupiedBy)}` : ""}</small></i>` : ""}</div>
        ${occ ? `<span class="ib-occ"><i style="width:${occ}%"></i></span>
        <div class="ib-occl"><span>Occupied ${Math.round(t.occupiedKm2).toLocaleString("en-GB")} km²</span><span>Controlled ${pct(100 - occ)}</span></div>
        ${t.occupiedNote ? `<p class="ib-note">${esc(t.occupiedNote)}${t.occupiedAsOf ? ` · as of ${fmtDate(t.occupiedAsOf)}` : ""}</p>` : ""}` : ""}
      ${cs.length ? `<div class="ib-lbl">Key cities <em>click to fly · share of population</em></div><ul class="ib-cities">${cs.map((c) => `<li data-fly="${c.lon},${c.lat}" data-z="8" title="${esc(c.role ?? "")}">
        <span>${c.capital ? "★ " : ""}${esc(c.name)}</span><span class="m${c.capital ? " cap" : ""}"><i style="width:${(c.population / cs[0].population) * 100}%"></i></span><b>${big(c.population)}</b>
        <em>${pop ? pct((c.population / pop) * 100) : ""}</em></li>`).join("")}</ul>` : ""}` : "";

    // ── Force posture
    const mg = ser("mil.gdp", id), mu = last("mil.usd", id);
    const tot = (p.armyActive ?? 0) + (p.armyReserve ?? 0);
    const vs = fp ? [["Active", p.armyActive, fp.armyActive], ["Reserve", p.armyReserve, fp.armyReserve],
      ["Population", pop, last("pop.total", foe)?.value ?? fp.population], ["GDP", gdp?.value, last("gdp.usd", foe)?.value, "$"],
      ["Mil. spend", mu?.value, last("mil.usd", foe)?.value, "$"]].filter(([, a, b]) => a && b) : [];
    const forceB = p.armyActive || mu ? `<div class="ib-f3">
        <div><small>Active</small><b>${p.armyActive ? big(p.armyActive) : "—"}</b></div>
        <div><small>Reserve</small><b>${p.armyReserve ? big(p.armyReserve) : "—"}</b></div>
        <div class="t"><small>Total</small><b>${tot ? big(tot) : "—"}</b></div></div>
      ${pop && tot ? `<p class="ib-per"><b>1</b> in uniform per <b>${Math.round(pop / tot)}</b> citizens <span>${pct((tot / pop) * 100)} of population</span></p>` : ""}
      ${mg.length ? `<ul class="ib-trend"><li><span>Spend / GDP</span>${bars(mg)}<b class="${mg.at(-1).value > 4 ? "w" : ""}">${mg.at(-1).value.toFixed(1)}%</b><em>${mg.at(-1).year}</em></li>
        ${mu ? `<li><span>Spend, US$</span><span></span><b>$${big(mu.value)}</b><em>${mu.year}</em></li>` : ""}</ul>${src("mil.gdp")}` : ""}
      ${vs.length ? `<div class="ib-vs"><header><span data-peek="${id}">${name(id)}</span><em>vs</em><span data-peek="${foe}">${name(foe)}</span></header>
        ${vs.map(([k, a, b, cur = ""]) => { const m = Math.max(a, b); return `<div class="ib-vrow"><b>${cur}${big(a)}</b><span class="l"><i style="width:${(a / m) * 100}%"></i></span>
          <small>${k}</small><span class="r"><i style="width:${(b / m) * 100}%"></i></span><b>${cur}${big(b)}</b></div>`; }).join("")}
        ${fp.armyActive && p.armyActive ? `<footer>Active force ratio <b>1 : ${(fp.armyActive / p.armyActive).toFixed(2)}</b></footer>` : ""}</div>` : ""}` : "";

    // ── Dependencies: структура торгівлі (World Bank); рівень — за порогами
    const deps = [
      ["Energy imports", "import.fuel", "fuel · % of goods imports", 20, 10],
      ["Food imports", "import.food", "food · % of goods imports", 15, 8],
      ["Hydrocarbon exports", "export.fuel", "fuel · % of goods exports", 40, 15],
      ["High-tech exports", "export.hitech", "% of manufactured exports", 25, 10, true],
    ].map(([l, s, sub, hi, md, inv]) => { const v = last(s, id); if (!v) return ""; src(s);
      const [lv, tone] = inv ? (v.value >= hi ? ["Strong", "g"] : v.value >= md ? ["Mid", "w"] : ["Weak", "n"])
        : v.value >= hi ? ["High", "b"] : v.value >= md ? ["Med", "w"] : ["Low", "g"];
      return `<li><span>${l}<small>${sub} · ${v.year}</small></span><span class="m ${tone}"><i style="width:${clamp(v.value)}%"></i></span><b>${v.value.toFixed(0)}%</b><em class="${tone}">${lv}</em></li>`; }).join("");

    // ── Infrastructure: рівень + напрям за 5 років
    const trend = (s) => { const v = ser(s, id); if (v.length < 2) return "<em></em>"; const a = v.at(-1), b = v.find((x) => x.year >= a.year - 5) ?? v[0];
      const d = (a.value - b.value) / (Math.abs(b.value) || 1);
      return Math.abs(d) < 0.02 ? `<em class="n">▬ flat</em>` : `<em class="${d > 0 ? "g" : "b"}">${d > 0 ? "▲" : "▼"} ${Math.abs(d * 100).toFixed(0)}%</em>`; };
    const infra = [
      ["Electricity access", "electricity.access", (v) => pct(v, 0), '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>'],
      ["Internet users", "internet.users", (v) => pct(v, 0), '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>'],
      ["Air passengers", "air.passengers", big, '<path d="M3 13l18-6-3 7-6-1-3 5-1-4-5-1Z"/>'],
      ["Container ports", "port.teu", (v) => `${big(v)} TEU`, '<path d="M3 15h18l-2 5H5l-2-5ZM6 15V9h5v6M13 15V6h5v9"/>'],
    ].map(([l, s, f, ic]) => { const v = last(s, id); if (!v) return ""; src(s);
      return `<li><svg viewBox="0 0 24 24">${ic}</svg><span>${l}</span><b>${f(v.value)}</b>${trend(s)}<small>${v.year}</small></li>`; }).join("");

    // ── Relations: мінімережа (союзники ліворуч, противники праворуч, партнери знизу) + списки
    const L = rel.ally.slice(0, 7).map(([x], i, a) => [x, 40, 44 + (i - (a.length - 1) / 2) * 11, "a"]);
    const R = rel.adverse.slice(0, 5).map(([x], i, a) => [x, 260, 44 + (i - (a.length - 1) / 2) * 14, "x"]);
    const P = rel.partner.slice(0, 5).map(([x], i, a) => [x, 150 + (i - (a.length - 1) / 2) * 36, 80, "p"]);
    const nodes = [...L, ...R, ...P];
    const relRow = (list, cls, sign) => list.slice(0, 6).map(([x, w, why]) => `<li class="${cls}" data-peek="${x}"><span>${name(x)}</span><em>${esc(why ?? "")}</em><b>${sign.repeat(w)}</b></li>`).join("")
      + (list.length > 6 ? `<li class="more">+${list.length - 6} more</li>` : "");
    const relB = nodes.length ? `<svg class="ib-net" viewBox="0 0 300 92">
        ${nodes.map(([x, nx, ny, c]) => `<g data-peek="${x}" class="${c}"><path d="M150,40 Q${(150 + nx) / 2},${c === "p" ? 66 : 40} ${nx},${ny}"/><circle cx="${nx}" cy="${ny}" r="3"/>
          <text x="${c === "a" ? nx - 6 : c === "x" ? nx + 6 : nx}" y="${c === "p" ? ny + 11 : ny + 3}" text-anchor="${c === "a" ? "end" : c === "x" ? "start" : "middle"}">${esc(x)}</text></g>`).join("")}
        <circle class="me" cx="150" cy="40" r="6"/><text class="me" x="150" y="26" text-anchor="middle">${esc(id)}</text></svg>
      <ul class="ib-rel">${relRow(rel.ally, "a", "+")}${relRow(rel.partner, "p", "+")}${relRow(rel.adverse, "x", "−")}</ul>` : "";

    // ── Live pulse: події за 30 днів проти попередніх 30
    const now = Date.parse(world.at), D = 30 * 864e5, age = (e) => now - Date.parse(e.date);
    const cur = evAll.filter((e) => age(e) <= D).length, prev = evAll.filter((e) => age(e) > D && age(e) <= 2 * D).length;
    const sev = (e) => (e.type === "strike" || e.category === "military" ? "b" : e.category === "infrastructure" || e.category === "economy" ? "w" : "n");
    const shown = evAll.slice(0, 6);
    for (const e of shown) for (const s of e.sources ?? []) cite(s);
    const pulse = evAll.length ? `<div class="ib-pulse"><b>${cur}</b><span>events · 30d</span><span class="m"><i style="width:${clamp((cur / Math.max(cur, prev, 1)) * 100)}%"></i></span>
        ${prev ? `<em class="${cur >= prev ? "w" : "g"}">${cur >= prev ? "+" : ""}${Math.round(((cur - prev) / prev) * 100)}% vs prev 30d</em>` : ""}</div>
      <ol class="ib-tl">${shown.map((e) => `<li class="${sev(e)}"${e.lat != null ? ` data-fly="${e.lon},${e.lat}" data-z="6.5" title="View on map"` : ""}>
        <time>${fmtDate(e.date)}</time><i></i><span><small>${esc(e.category ?? e.type ?? "")}</small>${esc(e.title)}</span>${e.lat != null ? "<u>map ↗</u>" : ""}</li>`).join("")}</ol>` : "";

    // ── ATLAS-синтез: лише з наявних рядів; чого немає — пункт не з'являється
    const yr = (s) => last(s, id)?.year;
    const diff = (s, years) => { const v = ser(s, id); if (v.length < 2) return null; const b = v.at(-1), a = v.find((x) => x.year >= b.year - years) ?? v[0];
      return a.year < b.year ? { a, b, abs: b.value - a.value, rel: a.value ? (b.value - a.value) / Math.abs(a.value) : null } : null; };
    const fresh = (s) => (yr(s) ?? 0) >= +world.at.slice(0, 4) - 3 ? "High" : "Medium";
    const AXN = { econ: "economic scale", mil: "military power", demo: "population", tech: "digital reach", reach: "alliance reach" };
    const axr = pw ? Object.keys(AXN).filter((k) => pw.axes[k] != null).map((k) => [k, pw.rankOf(k)]).sort((a, b) => a[1] - b[1]) : [];
    const a65v = last("age.65", id)?.value, a0v = last("age.0_14", id)?.value, fuelIm = last("import.fuel", id), fuelEx = last("export.fuel", id);
    const popD = diff("pop.total", 10);

    // ── сильні сторони: місце серед держав атласу за абсолютним значенням → рівень
    const rankBy = (fn) => { const vs = ATLAS.map((c) => [c, fn(c)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]); const i = vs.findIndex(([c]) => c === id); return i < 0 ? null : { r: i + 1, of: vs.length }; };
    const share = (s, c, base = "gdp.usd") => { const a = last(s, c)?.value, g = last(base, c)?.value; return a != null && g ? (a / 100) * g : null; };
    const LV = [[3, "Very high", 5], [6, "High", 4], [10, "Medium", 3], [15, "Low", 2], [99, "Minimal", 1]];
    const lvl = (x) => LV.find(([n]) => x.r <= n);
    const assets = [
      ["Industry", rankBy((c) => share("sector.industry", c)), "industry value added", "sector.industry"],
      ["Agriculture", rankBy((c) => share("sector.agri", c)), "agriculture value added", "sector.agri"],
      ["Hydrocarbons", rankBy((c) => { const e = share("exports.gdp", c), f = last("export.fuel", c)?.value; return e && f != null ? e * f / 100 : null; }), "fuel export value", "export.fuel"],
      ["Technology", rankBy((c) => last("export.hitech", c)?.value), "high-tech share of exports", "export.hitech"],
      ["Military", rankBy((c) => last("mil.usd", c)?.value), "military spend", "mil.usd"],
      ["Ports", rankBy((c) => last("port.teu", c)?.value), "container throughput", "port.teu"],
      ["Aviation", rankBy((c) => last("air.passengers", c)?.value), "air passengers", "air.passengers"],
    ].filter(([, x]) => x).map(([l, x, basis, s]) => { src(s); const [, txt, seg] = lvl(x); return { l, x, basis, txt, seg }; }).sort((a, b) => a.x.r - b.x.r);

    // ── ключові сигнали напрямку (стрілки) — найбільші зрушення за 5–10 років
    const ks = [
      (() => { const d = diff("gdp.usd", 5); return d?.rel != null && { l: "Economic output", v: d.rel * 100, txt: `${d.rel > 0 ? "+" : ""}${(d.rel * 100).toFixed(0)}%`, per: `${d.a.year}–${d.b.year}`, good: 1, w: Math.abs(d.rel) * 100 }; })(),
      (() => { const d = diff("mil.gdp", 5); return d && { l: "Defence burden", v: d.abs, txt: `${d.abs > 0 ? "+" : ""}${d.abs.toFixed(1)} pp`, per: `${d.a.year}–${d.b.year}`, good: 0, w: Math.abs(d.abs) * 20 }; })(),
      (() => popD?.rel != null && { l: "Population", v: popD.rel, txt: `${popD.rel > 0 ? "+" : ""}${(popD.rel * 100).toFixed(1)}%`, per: `${popD.a.year}–${popD.b.year}`, good: 0, w: Math.abs(popD.rel) * 200 })(),
      (() => { const d = diff("import.fuel", 5); return d && { l: "Energy import reliance", v: d.abs, txt: `${d.abs > 0 ? "+" : ""}${d.abs.toFixed(1)} pp`, per: `${d.a.year}–${d.b.year}`, good: -1, w: Math.abs(d.abs) * 4 }; })(),
      (() => { const d = diff("exports.gdp", 5); return d && { l: "Export exposure", v: d.abs, txt: `${d.abs > 0 ? "+" : ""}${d.abs.toFixed(1)} pp`, per: `${d.a.year}–${d.b.year}`, good: 0, w: Math.abs(d.abs) * 3 }; })(),
      (() => { const d = diff("age.65", 10); return d && { l: "Aged 65+", v: d.abs, txt: `${d.abs > 0 ? "+" : ""}${d.abs.toFixed(1)} pp`, per: `${d.a.year}–${d.b.year}`, good: -1, w: Math.abs(d.abs) * 10 }; })(),
    ].filter((x) => x && Math.abs(x.v) > 0.001).sort((a, b) => b.w - a.w).slice(0, 4);
    const arrow = (k) => (Math.abs(k.w) < 2 ? "→" : k.v > 0 ? "↑" : "↓");
    const tone = (k) => (!k.good || Math.abs(k.w) < 2 ? "n" : (k.v > 0) === (k.good > 0) ? "g" : "b");

    // ── знімок: три речення з даних
    const nAllies = rel.ally.length;
    const s1 = pw ? `Ranks <b>#${pw.rank} of ${pw.of}</b> on ATLAS power${axr.length ? `, strongest in ${axr.slice(0, 2).map(([k, r]) => `${AXN[k]} (#${r})`).join(" and ")}` : ""}.` : "";
    const s2 = house && house.id !== "neutral" ? `${/^[AEIOU]/.test(house.label) ? "An" : "A"} ${esc(house.label)} member with <b>${nAllies}</b> allied states on record${war ? `, at war with <b>${name(foe)}</b> since ${war.since.slice(0, 4)}` : ""}.`
      : `Non-aligned${war ? `, at war with <b>${name(foe)}</b> since ${war.since.slice(0, 4)}` : ""}.`;
    const exposure = occ ? `${occ.toFixed(1)}% of territory under occupation`
      : fuelIm?.value >= 15 ? `energy imports at ${fuelIm.value.toFixed(0)}% of goods imports`
      : fuelEx?.value >= 40 ? `exports ${fuelEx.value.toFixed(0)}% hydrocarbons`
      : a65v >= 18 ? `an ageing population (${a65v.toFixed(0)}% aged 65+)`
      : popD?.rel < -0.03 ? `a shrinking population (${(popD.rel * 100).toFixed(1)}% in ${popD.b.year - popD.a.year}y)`
      : axr.length > 2 ? `weakest in ${AXN[axr.at(-1)[0]]} (#${axr.at(-1)[1]})` : "";
    const s3 = exposure ? `Main exposure: ${exposure}.` : "";
    const snap = `<p class="ib-snap">${[s1, s2, s3].filter(Boolean).join(" ")}</p>
      ${ks.length ? `<ul class="ib-ks">${ks.map((k) => `<li class="${tone(k)}"><b>${arrow(k)}</b><span>${k.l}</span><strong>${k.txt}</strong><em>${k.per}</em></li>`).join("")}</ul>` : ""}`;

    // ── сигнали ATLAS: інтерпретація з порогами; дія на мапі — лише де є географія
    const sig = [];
    if (war) sig.push(["Security", `At war with ${name(foe)}`, "High", `data-peek="${foe}"`, 100]);
    if (occ) sig.push(["Territory", `${occ.toFixed(1)}% under occupation`, "High", `data-peek="${t.occupiedBy ?? foe ?? id}"`, 95]);
    { const d = diff("mil.gdp", 5); if (d && Math.abs(d.abs) >= 0.4) sig.push(["Defence", `Spending ${d.abs > 0 ? "rising" : "falling"} · ${d.b.value.toFixed(1)}% of GDP`, fresh("mil.gdp"), "", 60 + Math.abs(d.abs) * 5]); }
    { const d = diff("import.fuel", 5); if (d && Math.abs(d.abs) >= 3) sig.push(["Energy", `Import dependency ${d.abs < 0 ? "falling" : "rising"} · ${d.b.value.toFixed(0)}% of imports`, fresh("import.fuel"), "", 50 + Math.abs(d.abs)]); }
    if (fuelEx?.value >= 40) sig.push(["Energy", `Hydrocarbon-dependent exports · ${fuelEx.value.toFixed(0)}%`, fresh("export.fuel"), "", 70]);
    { const d = diff("age.65", 10); if (a65v >= 15 && d?.abs > 0.5) sig.push(["Demographics", `Ageing pressure increasing · ${a65v.toFixed(0)}% aged 65+`, fresh("age.65"), `data-pop="1"`, 45 + a65v]); }
    if (popD?.rel < -0.03) sig.push(["Demographics", `Population declining · ${(popD.rel * 100).toFixed(1)}% since ${popD.a.year}`, fresh("pop.total"), `data-pop="1"`, 60]);
    if (a0v >= 30) sig.push(["Demographics", `Young, growing workforce · ${a0v.toFixed(0)}% under 15`, fresh("age.0_14"), `data-pop="1"`, 40]);
    { const g = last("gdp.growth", id); if (g && g.value < 0) sig.push(["Economy", `Contraction · ${g.value.toFixed(1)}% in ${g.year}`, fresh("gdp.growth"), "", 65]); }
    { const c = last("cpi.inflation", id); if (c && c.value >= 8) sig.push(["Prices", `High inflation · ${c.value.toFixed(1)}% in ${c.year}`, fresh("cpi.inflation"), "", 55]); }
    { const d = diff("exports.gdp", 5); if (d && Math.abs(d.abs) >= 5) sig.push(["Trade", `Export exposure ${d.abs > 0 ? "rising" : "falling"} · ${d.b.value.toFixed(0)}% of GDP`, fresh("exports.gdp"), "", 40 + Math.abs(d.abs)]); }
    sig.sort((a, b) => b[4] - a[4]);
    const sigB = sig.length ? `<ol class="ib-sig">${sig.slice(0, 5).map(([dom, txt, conf, act], i) => `<li${act ? ` ${act} class="act" title="Show on map"` : ""}>
        <i>${String(i + 1).padStart(2, "0")}</i><span><small>${dom}</small>${txt}</span><em class="${conf === "High" ? "g" : "w"}">${conf}</em>${act ? "<u>map ↗</u>" : ""}</li>`).join("")}</ol>` : "";

    // ── ризики: рівні з порогів; без вигаданого «індексу стійкості»
    const g0 = last("gdp.growth", id)?.value, c0 = last("cpi.inflation", id)?.value, u0 = last("unemployment", id)?.value;
    const risk = [
      ["Geopolitical", war ? 3 : house && house.id !== "neutral" ? 2 : 1],
      ["Economic", g0 == null && c0 == null ? null : (g0 < 0 || c0 >= 8) ? 3 : (c0 >= 4 || u0 >= 8) ? 2 : 1],
      ["Energy", fuelIm ? (fuelIm.value >= 20 ? 3 : fuelIm.value >= 10 ? 2 : 1) : null],
      ["Demographic", a65v == null ? null : (a65v >= 20 || popD?.rel < -0.03) ? 3 : a65v >= 14 ? 2 : 1],
    ].filter(([, v]) => v);
    const RL = ["", "Low", "Medium", "High"], RT = ["", "g", "w", "b"];
    const riskB = risk.length ? `<ul class="ib-risk">${risk.map(([l, v]) => `<li><small>${l}</small><b class="${RT[v]}">${RL[v]}</b></li>`).join("")}</ul>` : "";

    // ── зв'язки: 5–8 головних, тип і сила; кнопка — показати табори на мапі
    // до 8 рядків: союзники, партнери й противники — кожна група представлена
    const X = rel.adverse.slice(0, 2), Pp = rel.partner.slice(0, 2), A = rel.ally.slice(0, 8 - X.length - Pp.length);
    const relTop = [...A.map((r) => [...r, "a", "Ally"]), ...Pp.map((r) => [...r, "p", "Partner"]), ...X.map((r) => [...r, "x", r[2] === "war" ? "At war" : "Rival"])];
    const relList = relTop.length ? `<ul class="ib-rel2">${relTop.map(([x, w, why, c, type]) => `<li class="${c}" data-peek="${x}"><span>${name(x)}</span><em>${type}${why && why !== "war" ? ` · ${esc(why)}` : ""}</em><b>${(c === "x" ? "−" : "+").repeat(w)}</b></li>`).join("")}</ul>
      <button class="ib-mapbtn" data-rel="1">Show allies &amp; rivals on map ↗</button>` : "";

    // ── люди: одне речення-висновок
    const peopleSig = a65v >= 18 ? `Ageing is a structural constraint on labour supply: ${a65v.toFixed(0)}% of people are 65+.`
      : a0v >= 30 ? `A young population (${a0v.toFixed(0)}% under 15) points to a growing labour force.`
      : popD?.rel < -0.03 ? `Population fell ${(Math.abs(popD.rel) * 100).toFixed(1)}% in ${popD.b.year - popD.a.year} years.` : "";

    const more = (label, body, key = "") => (body ? `<details class="ib-more" data-more="${key}"><summary>${label}</summary><div>${body}</div></details>` : "");
    const assetsB = assets.length ? `<ul class="ib-as">${assets.map((a) => `<li><span>${a.l}</span><span class="ib-seg">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= a.seg ? "on" : ""}"></i>`).join("")}</span><b>${a.txt}</b><em>#${a.x.r} of ${a.x.of} · ${a.basis}</em></li>`).join("")}</ul>` : "";
    const depsB = deps ? `<ul class="ib-dep">${deps}</ul>` : "";

    cite(p.gdpSource); cite(p.foundedSource);
    // документ: знімок → 5 головних розділів (вторинні дані — розкриваються всередині) → ризики → джерела
    el.innerHTML = head
      + `<section class="ib-sec ib-snapsec"><header class="ib-h"><span>ATLAS snapshot</span><i></i><em>synthesis of sourced data</em></header>${snap}</section>`
      + sec("Power &amp; influence", "ATLAS composite", powerB + more("Economy · GDP, growth, structure", econB, "econ")
        + more("People · population, age, labour", (peopleSig ? `<p class="ib-psig"><small>ATLAS signal</small>${peopleSig}</p>` : "") + popB, "people") + more("Force posture", forceB, "force"), { lvl: 1 })
      + sec("Strategic relationships", `${rel.ally.length} allied · ${rel.adverse.length} adverse`, relList + more("Network &amp; dependencies", relB + depsB, "deps"), { lvl: 1 })
      + sec("Strategic assets", "rank among ATLAS states", assetsB + more("Territory &amp; key cities", terrB, "terr") + more("Infrastructure", infra && `<ul class="ib-inf">${infra}</ul>`, "infra"), { lvl: 1, cls: occ ? "hot" : "" })
      + sec("What changed", "latest vs previous year", changed + more("Event timeline · 30d", pulse), { lvl: 1, cls: "chg" })
      + sec("ATLAS signals", "what to watch", sigB, { lvl: 1 })
      + sec("Risk", "where it is exposed", riskB, { lvl: 3 })
      + sec("Sources", `${used.size}`, `<p class="ib-src">${[...Map.groupBy([...used], ([, pub]) => pub)].map(([pub, l]) => `<a href="${esc(l[0][0])}" target="_blank" rel="noopener" title="${esc(l.map(([u]) => u).join("\n"))}">${esc(pub)}${l.length > 1 ? ` <small>×${l.length}</small>` : ""}</a>`).join("")}</p>
        <p class="ib-meta">Data as of ${fmtDate(world.at)} · ATLAS power = weighted composite of sourced inputs (GDP, military spend &amp; manpower, population, internet use, alliance reach) · signals and levels are rule-based readings of the same data</p>`, { lvl: 4, fold: true });
    // розгорнуті за замовчуванням лише головні розділи; вторинні блоки — згорнуті
    for (const d of el.querySelectorAll("details.ib-sec")) d.open = false;
    lastRel = { ally: rel.ally.map(([x]) => x), adverse: rel.adverse.map(([x]) => x) };
  }

  return {
    open(id) {
      if (id !== country) { render(id); el.scrollTop = 0; }
      country = id;
      el.classList.add("open");
      el.setAttribute("aria-hidden", "false");
    },
    close() {
      country = null;
      el.classList.remove("open");
      el.setAttribute("aria-hidden", "true");
    },
    // розділ аналізу займає праве місце кімнатами — панель ховається, не закриваючи вибір
    hide(on) { el.classList.toggle("away", on); },
    // дія з верхньої панелі: розкрити блок довідки й прокрутити до нього
    reveal(key) {
      const d = el.querySelector(`[data-more="${key}"]`);
      if (!d) return;
      d.open = true;
      d.scrollIntoView({ behavior: "smooth", block: "start" });
      d.classList.remove("flash"); void d.offsetWidth; d.classList.add("flash");
    },
    width: () => (country && !el.classList.contains("away") && innerWidth > 900 ? el.offsetWidth : 0),
  };
}
