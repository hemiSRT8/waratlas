// Режим Houses: доми як живі мережі впливу.
// Спокій — від голови кожного дому (USA, Сі) 3–4 тонкі лінії до ключових членів, по них біжать імпульси в напрямку впливу;
// між головами — ледь помітна вісь суперництва. Наведення (перемикач, портрет, країна-член) — члени заливаються кольором
// дому, усі його лінії спалахують і пришвидшуються, чужий дім притихає. Клік — кадр на дім, лінії прокреслюються від голови,
// з'являються вторинні осі, договори між членами й пунктиром рядові члени блоку, решта мапи притихає,
// праворуч відкривається панель дому (голова, сили, ключові члени, висновок). Тип зв'язку — у підказці на лінії.
import { esc } from "./sections.js";

const RGB = { eagle: [56, 150, 255], dragon: [255, 46, 67], neutral: [216, 224, 234] };
const KIND = { core: "Core alliance link", axis: "Regional axis", member: "Bloc member", alliance: "Alliance treaty", partnership: "Strategic partnership", agreement: "Agreement" };
const big = (n) => (n >= 1e12 ? (n / 1e12).toFixed(1) + "T" : n >= 1e9 ? (n / 1e9).toFixed(0) + "B" : n >= 1e6 ? (n / 1e6).toFixed(0) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "K" : String(n));

// імпульси вздовж лінії: n голів зі згасаючим хвостом, зсунуті на фазу p; a — загальна яскравість
function pulses(p, [r, g, b], a, n = 2, tail = 0.22, reveal = 1) {
  const stops = [];
  for (let i = 0; i <= 60; i++) {
    const x = i / 60;
    let v = 0.18;
    for (let k = 0; k < n; k++) { const d = ((p + k / n - x) % 1 + 1) % 1; if (d < tail) v = Math.max(v, 0.18 + 0.82 * (1 - d / tail) ** 2); }
    stops.push(x, `rgba(${r},${g},${b},${(x <= reveal ? v * a : 0).toFixed(3)})`);
  }
  return ["interpolate", ["linear"], ["line-progress"], ...stops];
}
function arc([x0, y0], [x1, y1], bend = 0.18) {
  if (x1 - x0 > 180) x1 -= 360; if (x0 - x1 > 180) x1 += 360;
  const cx = (x0 + x1) / 2 - (y1 - y0) * bend, cy = (y0 + y1) / 2 + (x1 - x0) * bend;
  return Array.from({ length: 41 }, (_, i) => { const t = i / 40, u = 1 - t; return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]; });
}

export function createHousesView({ map, world, alliances, blocs, leaders, lords, profiles, wb, features, countryName, insetsBase, onActive, onMembers = () => {}, onSelect }) {
  const sw = document.createElement("nav"), side = document.createElement("aside");
  sw.className = "hv-sw"; side.className = "hv-side";
  document.body.append(sw, side);
  const tip = new maplibregl.Popup({ className: "hv-tip", closeButton: false, closeOnClick: false, offset: 12, maxWidth: "260px" });
  let on = false, hover = null, open = null, focusEdge = null, raf = 0, t0 = 0;
  const HOUSES = alliances.filter((a) => a.id !== "neutral");

  const cap = (id) => { const l = leaders.find((x) => x.id === id); if (l) return [l.longitude, l.latitude];
    const f = features.find((x) => x.properties.a3 === id); if (!f) return null;
    const g = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates], r = g.reduce((a, b) => (b[0].length > a[0].length ? b : a))[0];
    return [(Math.min(...r.map((p) => p[0])) + Math.max(...r.map((p) => p[0]))) / 2, (Math.min(...r.map((p) => p[1])) + Math.max(...r.map((p) => p[1]))) / 2]; };
  const tier = (id) => leaders.find((l) => l.id === id)?.tier ?? 9;
  const houseOf = (id) => alliances.find((a) => a.members.includes(id));
  const banner = (a, b) => world.banners.find((x) => x.kind !== "war" && ((x.a === a && x.b === b) || (x.a === b && x.b === a)));

  // ребра дому: core (голова → член), axis (вторинні осі), member (рядові члени блоку — пунктир), договори між членами
  const EDGES = [];
  for (const h of HOUSES) {
    const core = h.links.filter((l) => !l.secondary).sort((x, y) => tier(x.b) - tier(y.b));
    core.forEach((l, i) => EDGES.push({ house: h.id, a: l.a, b: l.b, kind: "core", def: i < 4, label: banner(l.a, l.b)?.label }));
    for (const l of h.links.filter((x) => x.secondary)) EDGES.push({ house: h.id, a: l.a, b: l.b, kind: "axis", label: banner(l.a, l.b)?.label });
    const linked = new Set(h.links.flatMap((l) => [l.a, l.b]));
    const bloc = blocs.find((b) => b.hub === h.head);
    for (const m of h.members.filter((x) => !linked.has(x) && x !== h.head)) EDGES.push({ house: h.id, a: h.head, b: m, kind: "member", label: bloc ? `${bloc.name} member` : null });
    for (const b of world.banners.filter((x) => x.kind !== "war" && h.members.includes(x.a) && h.members.includes(x.b)))
      if (!EDGES.some((e) => (e.a === b.a && e.b === b.b) || (e.a === b.b && e.b === b.a))) EDGES.push({ house: h.id, a: b.a, b: b.b, kind: b.kind, label: b.label, since: b.since });
  }
  EDGES.forEach((e, i) => { e.i = i; const A = cap(e.a), B = cap(e.b); e.coords = A && B ? arc(A, B, e.kind === "core" || e.kind === "member" ? 0.16 : 0.24) : null; });
  const heads = HOUSES.map((h) => h.head);
  const rival = heads.length === 2 && cap(heads[0]) && cap(heads[1]) ? arc(cap(heads[0]), cap(heads[1]), -0.12) : null;

  // зони впливу: члени дому групуються за близькістю столиць; навколо кожної групи — опукла оболонка ядра території
  // (точки кордону в радіусі від столиці), відсунута назовні й згладжена — м'який заокруглений контур
  function zones(h) {
    const ms = h.members.map((m) => [m, cap(m)]).filter(([, c]) => c), groups = [];
    for (const [m, c] of ms) {
      const g = groups.filter((gr) => gr.some(([, d]) => Math.hypot(d[0] - c[0], d[1] - c[1]) < 26));
      const merged = [[m, c], ...g.flat()];
      for (const x of g) groups.splice(groups.indexOf(x), 1);
      groups.push(merged);
    }
    return groups.map((gr) => {
      const pts = [];
      for (const [m, c] of gr) {
        for (let k = 0; k < 10; k++) pts.push([c[0] + Math.cos((k / 10) * 2 * Math.PI) * 2.5, c[1] + Math.sin((k / 10) * 2 * Math.PI) * 2]);
        const f = features.find((x) => x.properties.a3 === m); if (!f) continue;
        const polys = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates];
        for (const poly of polys) poly[0].forEach((p, i) => { if (i % 3 === 0 && Math.hypot(p[0] - c[0], p[1] - c[1]) < 15) pts.push(p); });
      }
      // опукла оболонка (монотонний ланцюг)
      const P = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const lo = [], up = [];
      for (const p of P) { while (lo.length > 1 && cr(lo.at(-2), lo.at(-1), p) <= 0) lo.pop(); lo.push(p); }
      for (const p of [...P].reverse()) { while (up.length > 1 && cr(up.at(-2), up.at(-1), p) <= 0) up.pop(); up.push(p); }
      const hull = [...lo.slice(0, -1), ...up.slice(0, -1)];
      // м'яка «крапля» замість багатокутника: радіус оболонки за кутом від центру, згладжений по колу, + запас
      const cx = hull.reduce((a, p) => a + p[0], 0) / hull.length, cy = hull.reduce((a, p) => a + p[1], 0) / hull.length, N = 90;
      const R = new Array(N).fill(0);
      hull.forEach((p, i) => { const q = hull[(i + 1) % hull.length];
        for (let k = 0; k <= 20; k++) { const x = p[0] + (q[0] - p[0]) * (k / 20), y = p[1] + (q[1] - p[1]) * (k / 20);
          const bin = Math.floor((((Math.atan2(y - cy, x - cx) / (2 * Math.PI)) + 1) % 1) * N); R[bin] = Math.max(R[bin], Math.hypot(x - cx, y - cy)); } });
      for (let i = 0; i < N; i++) if (!R[i]) { let l = i, r = i; while (!R[(l + N) % N]) l--; while (!R[r % N]) r++; R[i] = (R[(l + N) % N] + R[r % N]) / 2; }
      let sm = R;
      for (let it = 0; it < 3; it++) sm = sm.map((_, i) => { let v = 0, w = 0; for (let k = -5; k <= 5; k++) { const g = Math.exp(-(k * k) / 10); v += Math.max(sm[(i + k + N) % N], R[(i + k + N) % N] * 0.92) * g; w += g; } return v / w; });
      const ring = sm.map((r, i) => { const t = (i / N) * 2 * Math.PI; return [cx + Math.cos(t) * (r + 2.2), cy + Math.sin(t) * (r + 1.8)]; });
      return [...ring, ring[0]];
    });
  }
  const ZONES = alliances.flatMap((h) => zones(h).map((ring) => ({ house: h.id, ring })));

  // ── перемикач домів (зліва вгорі) і бічна панель дому (праворуч)
  function stats(h) {
    const ps = h.members.map((m) => profiles.find((p) => p.id === m)).filter(Boolean);
    const gdp = h.members.reduce((a, m) => a + ((wb["gdp.usd"]?.points ?? []).filter((p) => p.actor === m).sort((x, y) => x.year - y.year).at(-1)?.value ?? 0), 0);
    return { pop: ps.reduce((a, p) => a + (p.population ?? 0), 0), army: ps.reduce((a, p) => a + (p.armyActive ?? 0), 0), gdp };
  }
  function edgesOfMember(h, m) { return EDGES.filter((e) => e.house === h.id && (e.a === m || e.b === m)); }
  function strength(h, m) { if (m === h.head) return 4; const es = edgesOfMember(h, m); return es.some((e) => e.kind === "core") ? 3 : es.some((e) => ["axis", "alliance", "partnership"].includes(e.kind)) ? 2 : 1; }
  // ключові члени: роль у домі (кураторський список), доповнені найсильніше пов'язаними до 7
  const KEY = {
    eagle: [["USA", "Head of House"], ["GBR", "Core alliance"], ["DEU", "Core alliance"], ["FRA", "Core alliance"], ["UKR", "Forward node · main front"], ["ISR", "Strategic partner"], ["POL", "Eastern flank"]],
    dragon: [["CHN", "Head of House"], ["RUS", "Core strategic partner"], ["IRN", "Regional axis"], ["PRK", "Military partner"], ["BLR", "Forward node"]],
  };
  const SUB = { eagle: "Led by Washington", dragon: "Led by Beijing", neutral: "Independent · non-aligned" };
  const flagOf = (id) => { const c = (leaders.find((l) => l.id === id)?.flag ?? features.find((f) => f.properties.a3 === id)?.properties.iso2)?.toLowerCase();
    return c ? `<img class="hv-fl" src="https://flagcdn.com/${c}.svg" alt="">` : `<i class="hv-fl"></i>`; };
  const restRole = (h, m) => { const e = edgesOfMember(h, m)[0]; return e?.label ?? KIND[e?.kind] ?? "Member"; };
  let showAll = false;
  // перемикач — компактна таблиця домів: голова, члени, частка ВВП серед домів атласу
  function renderSwitch() {
    const all = alliances.map(stats), G = all.reduce((a, x) => a + x.gdp, 0) || 1;
    sw.innerHTML = `<header><small>Houses</small><small>members · share of GDP</small></header>${alliances.map((h, i) => {
      const ld = leaders.find((l) => l.id === h.head), g = (all[i].gdp / G) * 100;
      return `<button data-house="${h.id}" style="--h:rgb(${RGB[h.id] ?? RGB.neutral})" aria-pressed="${open === h.id}">
        <i></i><span><b>${esc(h.label.replace(/^House of the /, ""))}</b><small>${ld ? esc(ld.leaderName) : "No head · non-aligned"}</small></span>
        <em>${h.members.length}</em><span class="hw-g"><u style="width:${g}%"></u></span><strong>${Math.round(g)}%</strong></button>`; }).join("")}`;
  }
  function renderSide() {
    const h = alliances.find((x) => x.id === open);
    side.classList.toggle("on", !!h);
    if (!h) return;
    const s = stats(h), ld = leaders.find((l) => l.id === h.head), rgb = RGB[h.id] ?? RGB.neutral;
    const all = alliances.map(stats), tot = (k) => all.reduce((a, x) => a + x[k], 0), sh = (k) => (tot(k) ? Math.round((s[k] / tot(k)) * 100) : 0);
    const gdpOf = (m) => (wb["gdp.usd"]?.points ?? []).filter((p) => p.actor === m).sort((x, y) => x.year - y.year).at(-1)?.value;
    const key = (KEY[h.id] ?? []).filter(([m]) => h.members.includes(m));
    const rest = h.members.filter((m) => !key.some(([k]) => k === m)).sort((a, b) => strength(h, b) - strength(h, a) || tier(a) - tier(b));
    const top = [...key, ...rest.slice(0, Math.max(0, 7 - key.length)).map((m) => [m, h.head ? restRole(h, m) : (leaders.find((l) => l.id === m)?.leaderName ?? "Member")])]
      .sort((a, b) => (h.head ? 0 : (gdpOf(b[0]) ?? 0) - (gdpOf(a[0]) ?? 0)));
    const others = rest.filter((m) => !top.some(([k]) => k === m));
    // нейтрали: замість сили зв'язку з головою (її немає) — лідер і ВВП країни
    const row = (m, role) => `<li data-m="${m}" data-e="${edgesOfMember(h, m).sort((x) => (x.kind === "core" ? -1 : 1))[0]?.i ?? ""}">${flagOf(m)}<span>${esc(countryName(m))}</span><em>${esc(role)}</em>
      ${h.head ? `<i class="hv-str">${[1, 2, 3, 4].map((k) => `<b class="${k <= strength(h, m) ? "on" : ""}"></b>`).join("")}</i>` : `<b class="hv-gdp">${gdpOf(m) ? "$" + big(gdpOf(m)) : "—"}</b>`}</li>`;
    // стислий висновок — лише з даних: частки серед домів атласу, ядро, передній край, суперник
    const core = key.filter(([m, r]) => /Core/.test(r)).map(([m]) => esc(countryName(m)));
    const fwd = key.filter(([, r]) => /Forward|flank/.test(r)).map(([m]) => esc(countryName(m)));
    const rivalH = h.head ? HOUSES.find((x) => x.id !== h.id) : null;
    // нейтрали: зв'язки з кожним із домів на записі — «на чиєму боці» хиткий баланс
    const ties = h.head ? [] : HOUSES.map((x) => [x, world.banners.filter((b) => b.kind !== "war" && ((h.members.includes(b.a) && x.members.includes(b.b)) || (h.members.includes(b.b) && x.members.includes(b.a)))).length]);
    const summary = !h.head ? `${h.members.map((m) => `<b>${esc(countryName(m))}</b>`).join(", ").replace(/, ([^,]*)$/, " and $1")} stay outside both houses, yet hold <b>${sh("pop")}%</b> of ATLAS-tracked population, <b>${sh("gdp")}%</b> of GDP and <b>${sh("army")}%</b> of active forces.`
      + (ties.some(([, n]) => n) ? ` Ties on record: ${ties.map(([x, n]) => `<b>${n}</b> with ${esc(x.label)}`).join(", ")} — the swing vote between the blocs.` : " No bloc commitments on record.")
      : `${h.head ? `Led by <b>${esc(countryName(h.head))}</b>, ` : "Without a head, "}the house holds <b>${sh("gdp")}%</b> of ATLAS-tracked GDP, <b>${sh("pop")}%</b> of population and <b>${sh("army")}%</b> of active forces.`
      + (core.length ? ` Core: ${core.join(", ")}.` : "") + (fwd.length ? ` Forward edge: ${fwd.join(", ")}.` : "")
      + (rivalH ? ` Primary rival: ${esc(rivalH.label)}.` : h.head ? "" : " No bloc commitments on record.");
    side.style.setProperty("--h", `rgb(${rgb})`); side.style.setProperty("--hr", rgb.join(","));
    side.innerHTML = `<header class="hs-hd">${ld ? `<img src="${esc(ld.image)}" alt="">` : `<span class="hs-globe"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg></span>`}
        <div><small>${h.head ? "Head of House" : "No head of house"}</small><h3>${ld ? esc(ld.leaderName) : "Non-aligned states"}</h3><p>${h.head ? `${esc(h.label)} · ${SUB[h.id] ?? ""}` : "Independent of both houses · no bloc commitments"}</p></div>
        <button class="hs-x" aria-label="Close house (Esc)"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
      <div class="hs-met">${[["Members", h.members.length, null, alliances.reduce((a, x) => a + x.members.length, 0), "states on record"],
        ["GDP", "$" + big(s.gdp), sh("gdp"), null, "of ATLAS houses"], ["Population", big(s.pop), sh("pop"), null, "of ATLAS houses"], ["Active forces", big(s.army), sh("army"), null, "of ATLAS houses"]]
        .map(([l, v, pc, of, sub]) => { const w = pc ?? Math.round((h.members.length / of) * 100);
          return `<div><small>${l}</small><b>${v}</b><span class="hs-bar"><i style="width:${w}%"></i></span><em><strong>${w}%</strong> ${sub}</em></div>`; }).join("")}</div>
      <section class="hs-sec"><h4>Strategic summary</h4><p class="hs-sum">${summary}</p></section>
      <section class="hs-sec"><h4>${h.head ? "Key members<em>role · link strength</em>" : "Members<em>leader · GDP</em>"}</h4><ol class="hv-key">${top.map(([m, r]) => row(m, r)).join("")}</ol>
        ${others.length ? `<button class="hv-all">${showAll ? "Hide other members" : `Show all ${h.members.length} members`}</button>
        ${showAll ? `<ol class="hv-key hv-rest">${others.map((m) => row(m, restRole(h, m))).join("")}</ol>` : ""}` : ""}</section>
      <p class="hs-src">Members, links and roles — ATLAS alliance data · population, forces — country profiles · GDP — World Bank</p>`;
  }
  function updatePanel() {
    for (const b of sw.querySelectorAll("[data-house]")) { b.setAttribute("aria-pressed", open === b.dataset.house); b.classList.toggle("lit", (hover ?? open) === b.dataset.house); }
  }

  // ── шари мапи
  const fc = (fs) => ({ type: "FeatureCollection", features: fs });
  const LAYERS = ["hv-dim", "hv-zone-fill", "hv-zone-base", "hv-fill", "hv-edge", "hv-rival", "hv-hit", ...alliances.map((h) => `hv-${h.id}-zone`),
    ...HOUSES.flatMap((h) => [`hv-${h.id}-glow`, `hv-${h.id}`, `hv-${h.id}-weak`, `hv-${h.id}-hl`])];
  function clearMap() { for (const id of LAYERS) if (map.getLayer(id)) map.removeLayer(id); for (const id of ["hv-lines", "hv-rival", "hv-zones", "hv-zone-poly"]) if (map.getSource(id)) map.removeSource(id); }
  function addLayers() {
    clearMap();
    map.addSource("hv-lines", { type: "geojson", lineMetrics: true, data: fc(EDGES.filter((e) => e.coords).map((e) => ({ type: "Feature",
      properties: { i: e.i, house: e.house, kind: e.kind, def: !!e.def, a: e.a, b: e.b }, geometry: { type: "LineString", coordinates: e.coords } }))) });
    map.addSource("hv-rival", { type: "geojson", data: fc(rival ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: rival } }] : []) });
    map.addSource("hv-zones", { type: "geojson", lineMetrics: true, data: fc(ZONES.map((z) => ({ type: "Feature", properties: { house: z.house }, geometry: { type: "LineString", coordinates: z.ring } }))) });
    map.addSource("hv-zone-poly", { type: "geojson", data: fc(ZONES.map((z) => ({ type: "Feature", properties: { house: z.house }, geometry: { type: "Polygon", coordinates: [z.ring] } }))) });
    const before = map.getLayer("sel-comet-glow") ? "sel-comet-glow" : undefined;
    const hc = ["match", ["get", "house"], ...alliances.flatMap((h) => [h.id, `rgb(${RGB[h.id] ?? RGB.neutral})`]), "#fff"];
    // зона впливу: ледь тонована площа, тонкий базовий контур і світло, що біжить по колу
    map.addLayer({ id: "hv-zone-fill", type: "fill", source: "hv-zone-poly", paint: { "fill-color": hc, "fill-opacity": 0, "fill-opacity-transition": { duration: 500 } } }, before);
    map.addLayer({ id: "hv-zone-base", type: "line", source: "hv-zones", paint: { "line-color": hc, "line-width": 0.8, "line-opacity": 0, "line-opacity-transition": { duration: 500 } } }, before);
    for (const h of alliances) map.addLayer({ id: `hv-${h.id}-zone`, type: "line", source: "hv-zones", filter: ["==", ["get", "house"], h.id], layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-width": 1.6, "line-blur": 0.6, "line-gradient": pulses(0, RGB[h.id] ?? RGB.neutral, 0) } }, before);
    map.addLayer({ id: "hv-dim", type: "fill", source: "ne", filter: ["in", ["get", "a3"], ["literal", []]], paint: { "fill-color": "#02050a", "fill-opacity": 0.5 } }, before);
    map.addLayer({ id: "hv-fill", type: "fill", source: "ne", filter: ["in", ["get", "a3"], ["literal", []]],
      paint: { "fill-color": "#fff", "fill-opacity": 0, "fill-opacity-transition": { duration: 500 } } }, before);
    map.addLayer({ id: "hv-edge", type: "line", source: "ne", filter: ["in", ["get", "a3"], ["literal", []]],
      paint: { "line-color": "#fff", "line-width": 1, "line-opacity": 0, "line-opacity-transition": { duration: 500 } } }, before);
    map.addLayer({ id: "hv-rival", type: "line", source: "hv-rival", layout: { "line-cap": "round" },
      paint: { "line-color": "#e9f2fa", "line-width": 0.8, "line-dasharray": [1, 3], "line-opacity": 0.22, "line-opacity-transition": { duration: 400 } } }, before);
    for (const h of HOUSES) {
      const c = `rgb(${RGB[h.id]})`;
      map.addLayer({ id: `hv-${h.id}-weak`, type: "line", source: "hv-lines", filter: ["==", ["get", "i"], -1], layout: { "line-cap": "round" },
        paint: { "line-color": c, "line-width": 0.7, "line-dasharray": [2, 3], "line-opacity": 0.45 } }, before);
      map.addLayer({ id: `hv-${h.id}-glow`, type: "line", source: "hv-lines", filter: ["==", ["get", "i"], -1], layout: { "line-cap": "round" },
        paint: { "line-width": 7, "line-blur": 6, "line-gradient": pulses(0, RGB[h.id], 0.3) } }, before);
      map.addLayer({ id: `hv-${h.id}`, type: "line", source: "hv-lines", filter: ["==", ["get", "i"], -1], layout: { "line-cap": "round" },
        paint: { "line-width": 1.4, "line-gradient": pulses(0, RGB[h.id], 0.8) } }, before);
      map.addLayer({ id: `hv-${h.id}-hl`, type: "line", source: "hv-lines", filter: ["==", ["get", "i"], -1], layout: { "line-cap": "round" },
        paint: { "line-color": "#fff", "line-width": 2.4, "line-opacity": 0.9 } }, before);
    }
    // невидимий широкий шар — щоб навести курсор на тонку лінію
    map.addLayer({ id: "hv-hit", type: "line", source: "hv-lines", filter: ["==", ["get", "i"], -1], paint: { "line-width": 14, "line-opacity": 0 } });
    applyState();
  }
  // які ребра видно: спокій — по 4 головних на дім; наведення — усі core дому; відкритий дім — усе його
  function visible(h) {
    if (open === h.id) return ["all", ["==", ["get", "house"], h.id], ["!=", ["get", "kind"], "member"]];
    if (hover === h.id) return ["all", ["==", ["get", "house"], h.id], ["==", ["get", "kind"], "core"]];
    if (open) return ["==", ["get", "i"], -1];
    return ["all", ["==", ["get", "house"], h.id], ["get", "def"]];
  }
  function applyState() {
    if (!map.getLayer("hv-fill")) return;
    const focus = alliances.find((h) => h.id === (hover ?? open));
    // зони: у спокої приховані; у фокусі — лише свій дім
    const zop = (k) => (focus ? ["case", ["==", ["get", "house"], focus.id], k, 0] : 0);
    map.setPaintProperty("hv-zone-fill", "fill-opacity", zop(0.05));
    map.setPaintProperty("hv-zone-base", "line-opacity", zop(0.5));
    const ids = focus ? focus.members : [];
    map.setFilter("hv-fill", ["in", ["get", "a3"], ["literal", ids]]);
    const oh = alliances.find((h) => h.id === open);
    map.setFilter("hv-dim", oh ? ["!", ["in", ["get", "a3"], ["literal", oh.members]]] : ["in", ["get", "a3"], ["literal", []]]);
    map.setFilter("hv-edge", ["in", ["get", "a3"], ["literal", ids]]);
    if (focus) {
      const c = `rgb(${RGB[focus.id]})`;
      map.setPaintProperty("hv-fill", "fill-color", c);
      map.setPaintProperty("hv-fill", "fill-opacity", ["case", ["==", ["get", "a3"], focus.head ?? ""], 0.12, 0.05]);
      map.setPaintProperty("hv-edge", "line-color", c);
      map.setPaintProperty("hv-edge", "line-opacity", 0.55);
    } else { map.setPaintProperty("hv-fill", "fill-opacity", 0); map.setPaintProperty("hv-edge", "line-opacity", 0); }
    map.setPaintProperty("hv-rival", "line-opacity", open ? 0 : focus ? 0.12 : 0.22);
    const hit = ["any"];
    for (const h of HOUSES) {
      const f = visible(h);
      map.setFilter(`hv-${h.id}`, f); map.setFilter(`hv-${h.id}-glow`, f);
      map.setFilter(`hv-${h.id}-weak`, open === h.id ? ["all", ["==", ["get", "house"], h.id], ["==", ["get", "kind"], "member"]] : ["==", ["get", "i"], -1]);
      map.setFilter(`hv-${h.id}-hl`, focusEdge != null ? ["==", ["get", "i"], focusEdge] : ["==", ["get", "i"], -1]);
      hit.push(f);
      if (open === h.id) hit.push(["all", ["==", ["get", "house"], h.id], ["==", ["get", "kind"], "member"]]);
    }
    map.setFilter("hv-hit", hit);
    // портрети: члени дому в фокусі світяться, решта притихає
    for (const l of lords) {
      const hh = houseOf(l.id)?.id;
      l.el.classList.toggle("hv-lit", !!focus && hh === focus.id);
      l.el.classList.toggle("hv-dim", !!focus && hh !== focus.id);
      l.el.classList.toggle("hv-headring", heads.includes(l.id));
    }
    updatePanel();
  }

  // ── анімація: фаза імпульсів (у фокусі — швидше) і світло, що оббігає контур зони
  let lastT = 0;
  function frame(t) {
    if (!on) return;
    // під час руху/зуму мапи — пауза (тайли й камера першими), у спокої ~25 кадрів/с
    if (map.isMoving() || t - lastT < 40) { raf = requestAnimationFrame(frame); return; }
    lastT = t;
    for (const h of HOUSES) {
      if (!map.getLayer(`hv-${h.id}`)) break;
      const focused = hover === h.id || open === h.id, dim = (hover || open) && !focused;
      const p = ((t - t0) / 2600) % 1; // швидкість імпульсів стала — і в спокої, і у фокусі
      const a = dim ? 0.25 : focused ? 1 : 0.7;
      map.setPaintProperty(`hv-${h.id}`, "line-gradient", pulses(p, RGB[h.id], a));
      map.setPaintProperty(`hv-${h.id}-glow`, "line-gradient", pulses(p, RGB[h.id], a * (focused ? 0.55 : 0.3)));
    }
    // світло по контуру зони: одна довга іскра оббігає коло; у фокусі — яскравіше
    const fz = hover ?? open;
    for (const h of alliances) {
      if (!map.getLayer(`hv-${h.id}-zone`)) break;
      const a = fz === h.id ? 0.95 : 0; // контур зони — лише в дому під курсором чи відкритого
      map.setPaintProperty(`hv-${h.id}-zone`, "line-gradient", pulses(((t - t0) / 9000) % 1, RGB[h.id] ?? RGB.neutral, a, 1, 0.45));
    }
    raf = requestAnimationFrame(frame);
  }

  // ── взаємодія
  function setHover(id) { if (hover === id) return; hover = id; applyState(); }
  function setOpen(id) {
    // наведення, що лишилося від попереднього дому, не перебиває вибраний
    open = open === id ? null : id; hover = null; focusEdge = null; showAll = false; renderSide(); applyState();
    onMembers(open ? alliances.find((h) => h.id === open).members : null); // портрети всіх членів відкритого дому — на будь-якому зумі
    // після наближення до члена (зум дає віньєтку й приглушує дальні портрети) — інший дім або закриття
    // повертають кадр на рівень огляду, щоб новий дім не стартував тьмяним
    // також якщо члени дому сховані під панеллю чи за краєм — тоді кадр піднімає їх над картками
    const H = alliances.find((h) => h.id === open), pts = (H ? H.members : heads).map(cap).filter(Boolean), b = insetsBase();
    // кадр — члени дому між перемикачем і бічною панеллю
    const R = open ? side.offsetWidth || 380 : 0;
    if (pts.length) map.fitBounds([[Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1]))], [Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))]],
      { padding: { top: sw.offsetHeight + 40, left: b.left + 60, right: R + 60, bottom: 60 }, maxZoom: 2.3, duration: 1000, essential: true });
  }
  sw.addEventListener("mouseover", (e) => { if (!open) setHover(e.target.closest("[data-house]")?.dataset.house ?? null); });
  sw.addEventListener("mouseleave", () => { if (!open) setHover(null); });
  sw.addEventListener("click", (e) => { const b = e.target.closest("[data-house]"); if (b) setOpen(b.dataset.house); });
  side.addEventListener("mouseover", (e) => { const li = e.target.closest("[data-e]"); const fe = li && li.dataset.e !== "" ? +li.dataset.e : null;
    if (fe !== focusEdge) { focusEdge = fe; applyStateLight(); } });
  side.addEventListener("mouseleave", () => { focusEdge = null; applyStateLight(); });
  side.addEventListener("click", (e) => {
    if (e.target.closest(".hs-x")) return setOpen(open);
    if (e.target.closest(".hv-all")) { showAll = !showAll; renderSide(); return; }
    const m = e.target.closest("[data-m]");
    if (m) { const c = cap(m.dataset.m); if (c) map.easeTo({ center: c, zoom: Math.max(map.getZoom(), 3.2), duration: 900, essential: true }); }
  });
  // лише підсвітка одного ребра (без перемальовування картки — щоб не збивати наведення)
  function applyStateLight() { for (const h of HOUSES) if (map.getLayer(`hv-${h.id}-hl`)) map.setFilter(`hv-${h.id}-hl`, focusEdge != null ? ["==", ["get", "i"], focusEdge] : ["==", ["get", "i"], -1]); }
  for (const l of lords) {
    l.el.addEventListener("mouseenter", () => { if (on && !open) setHover(houseOf(l.id)?.id ?? null); });
    l.el.addEventListener("mouseleave", () => { if (on && !open) setHover(null); });
  }
  // підказка над лінією: хто з ким і який тип зв'язку
  map.on("mousemove", "hv-hit", (e) => {
    if (!on) return;
    const p = e.features[0].properties, ed = EDGES[p.i];
    map.getCanvas().style.cursor = "pointer";
    tip.setLngLat(e.lngLat).setHTML(`<span style="--h:rgb(${RGB[ed.house]})">${esc(alliances.find((a) => a.id === ed.house)?.label ?? "")}</span>
      <b>${esc(countryName(ed.a))} → ${esc(countryName(ed.b))}</b><p>${esc(KIND[ed.kind] ?? ed.kind)}${ed.label ? ` · ${esc(ed.label)}` : ""}${ed.since ? ` · since ${ed.since.slice(0, 4)}` : ""}</p>`).addTo(map);
    if (focusEdge !== p.i) { focusEdge = p.i; applyStateLight(); }
  });
  map.on("mouseleave", "hv-hit", () => { map.getCanvas().style.cursor = ""; tip.remove(); focusEdge = null; applyStateLight(); });
  map.on("mouseenter", "hv-rival", () => {});
  // країна під курсором: член дому — світиться її дім (поки жоден не відкритий)
  map.on("mousemove", (e) => {
    if (!on || open || e.originalEvent.target.closest?.(".lord")) return;
    if (map.queryRenderedFeatures(e.point, { layers: ["hv-hit"] }).length) return;
    const a3 = map.queryRenderedFeatures(e.point, { layers: ["ne-hit"] })[0]?.properties.a3, h = houseOf(a3);
    setHover(h ? h.id : null);
  });

  return {
    open() {
      if (on) return;
      on = true; hover = null; open = null; focusEdge = null;
      showAll = false; renderSwitch(); renderSide(); updatePanel();
      document.body.classList.add("houses-mode"); sw.classList.add("on"); onActive(true);
      const go = () => { try { addLayers(); } catch (err) { if (!/not done loading/.test(err.message)) throw err; setTimeout(() => on && go(), 150); return; }
        t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };
      go();
      const b = insetsBase();
      map.fitBounds([[-108, 10], [152, 62]], { padding: { top: 70, left: b.left + 30, right: 30, bottom: 30 }, duration: 1200, essential: true });
    },
    // клік по країні в режимі: член дому — відкрити його дім; порожнє місце — згорнути
    click(a3) { const h = houseOf(a3); if (h) { if (open !== h.id) setOpen(h.id); } else if (open) setOpen(open); },
    close() {
      if (!on) return;
      on = false; hover = open = null; cancelAnimationFrame(raf); tip.remove(); clearMap();
      for (const l of lords) l.el.classList.remove("hv-lit", "hv-dim", "hv-headring");
      document.body.classList.remove("houses-mode"); sw.classList.remove("on"); side.classList.remove("on"); onActive(false); onMembers(null);
    },
    active: () => on,
    escape() { if (open) setOpen(open); else this.close(); },
    restore() { if (on) addLayers(); },
  };
}
