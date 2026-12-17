// Режим Doomsday — розвідувальна панель ядерного балансу. Мапа — головне робоче поле: світ поза ядерними державами притемнений,
// держави підфарбовані кольором вибраного групування; під портретами — компактні таблички вибраного показника.
// Зліва вгорі — компактне зведення світу (розгортається) і перемикач показника; праворуч — оцінка вибраної країни;
// знизу — баланс групувань (згортається), у розгорнутому вигляді — розбивка по країнах і шкала часу 1945–сьогодні.
// Дані: поточні — FAS «Status of World Nuclear Forces» (усі числа — оцінки); історія — військовий запас FAS через Our World in Data.
// Історичних даних про розгорнуті боєголовки немає — для минулих років доступний лише військовий запас.
import { esc, fmtDate } from "./sections.js";

const RGB = { eagle: [56, 150, 255], dragon: [255, 46, 67], neutral: [176, 188, 200] };
const TRIAD = { L: ["Land", '<path d="M12 3v13M8 16h8l-2 5h-4l-2-5ZM9 7l3-4 3 4"/>'], S: ["Sea", '<path d="M3 15h18l-2 4H5l-2-4ZM8 15V9h8v6M12 9V5"/>'],
  A: ["Air", '<path d="M3 13l18-6-3 7-6-1-3 5-1-4-5-1Z"/>'] };
const METRIC = { total: ["Total inventory", "incl. retired warheads awaiting dismantlement"], stockpile: ["Military stockpile", "active and inactive warheads in military custody"],
  deployed: ["Deployed", "on missiles or at bomber bases"] };
// визнані ядерні держави за ДНЯЗ (1968); решта ядерних держав — поза договором
const NPT_NWS = ["USA", "RUS", "CHN", "FRA", "GBR"];
const fmt = (n) => Math.round(n).toLocaleString("en-GB");
const pct = (v, t) => (t ? (v / t) * 100 : 0);

export function createDoomsdayView({ map, data, alliances, blocs, leaders, lords, features, countryName, insetsBase, onActive, onProfile }) {
  const sum = document.createElement("section"), bar = document.createElement("section"), card = document.createElement("aside");
  sum.className = "nd-sum"; bar.className = "nk-bar nd-bar"; card.className = "nd-card";
  sum.setAttribute("aria-label", "Global nuclear arsenal"); bar.setAttribute("aria-label", "Global nuclear balance"); card.setAttribute("aria-label", "Country assessment");
  document.body.append(sum, bar, card);
  const tip = new maplibregl.Popup({ className: "nk-pop", closeButton: false, closeOnClick: false, offset: 14, maxWidth: "230px" });
  // стан: вибрана країна, групування, фокус групи, показник, рік (null — поточна оцінка), розгорнуті панелі
  let on = false, sel = null, grouping = "blocs", focus = null, metric = "total", year = null, wide = false, more = false, tipFor = null;

  const A = data.arsenals, IDS = A.map((a) => a.country), byC = (id) => A.find((a) => a.country === id);
  const H = new Map(data.history.map((h) => [`${h.country}|${h.year}`, h.warheads]));
  const YEARS = [...new Set(data.history.map((h) => h.year))].sort((a, b) => a - b), Y0 = YEARS[0], NOW = YEARS.at(-1);
  const houseOf = (id) => alliances.find((a) => a.members.includes(id))?.id ?? "neutral";
  const nato = new Set(blocs.find((b) => b.id === "NATO")?.members.map((m) => m.id) ?? []);
  const leader = (id) => leaders.find((l) => l.id === id);
  const cap = (id) => { const l = leader(id); if (l) return [l.longitude, l.latitude]; return mid(id); };
  // центр найбільшого контуру країни — там стоїть 3D-колона (портрет лишається на столиці, тож колона його не перекриває)
  const mid = (id) => {
    const f = features.find((x) => x.properties.a3 === id); if (!f) return null;
    const g = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates], r = g.reduce((a, b) => (b[0].length > a[0].length ? b : a))[0];
    return [(Math.min(...r.map((p) => p[0])) + Math.max(...r.map((p) => p[0]))) / 2, (Math.min(...r.map((p) => p[1])) + Math.max(...r.map((p) => p[1]))) / 2]; };

  // показник: для минулих років — лише військовий запас (інших історичних рядів у джерелі немає)
  const eff = () => (year ? "stockpile" : metric);
  const val = (id, m = eff()) => (year ? H.get(`${id}|${year}`) ?? 0 : byC(id)?.[m] ?? 0);
  const world = (m = eff()) => IDS.reduce((s, id) => s + val(id, m), 0);
  const armed = () => IDS.filter((id) => val(id, year ? "stockpile" : "total") > 0);

  // групування: кожна держава — рівно в одній групі (без подвійного рахунку)
  const GROUPINGS = {
    blocs: { label: "ATLAS blocs", kind: "Analytical grouping",
      note: "ATLAS’s own grouping of states by alignment. The Atlantic Accords, Dragon Pact and non-aligned are analytical categories, not treaties or formal alliances.",
      groups: () => alliances.map((a) => ({ key: a.id, label: a.id === "neutral" ? "Non-aligned" : a.label, rgb: RGB[a.id] ?? RGB.neutral, ids: IDS.filter((id) => houseOf(id) === a.id) })) },
    npt: { label: "NPT status", kind: "Treaty status",
      note: "Nuclear-weapon states recognised by the 1968 Non-Proliferation Treaty, versus nuclear-armed states outside it: India, Pakistan and Israel never joined; North Korea announced its withdrawal in 2003.",
      groups: () => [{ key: "nws", label: "NPT nuclear-weapon states", rgb: [63, 201, 255], ids: IDS.filter((id) => NPT_NWS.includes(id)) },
        { key: "out", label: "Outside the NPT", rgb: [255, 179, 71], ids: IDS.filter((id) => !NPT_NWS.includes(id)) }] },
    nato: { label: "NATO", kind: "Alliance membership",
      note: "Nuclear-armed NATO members versus all other nuclear-armed states, from ATLAS bloc membership data. Weapons hosted on allies’ territory are counted with the owning state.",
      groups: () => [{ key: "nato", label: "NATO members", rgb: [56, 150, 255], ids: IDS.filter((id) => nato.has(id)) },
        { key: "other", label: "Non-NATO", rgb: [176, 188, 200], ids: IDS.filter((id) => !nato.has(id)) }] },
  };
  const groups = () => GROUPINGS[grouping].groups();
  const groupOf = (id) => groups().find((g) => g.ids.includes(id));
  const rgbOf = (id) => groupOf(id)?.rgb ?? RGB.neutral;
  const stamp = () => (year ? `Historical estimate · ${year}` : `Current estimate · FAS ${fmtDate(data.updated).split(" ").at(-1)}`);
  const src = (list) => list.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.publisher)}</a>`).join(" · ");

  // ── зведення світу (зліва вгорі): число, розгорнуті, держави; розгортається в повний розклад і джерело
  function renderSum() {
    const m = eff(), W = world(m);
    sum.classList.toggle("hist", !!year);
    sum.innerHTML = `<header><small>${esc(stamp())}</small>
        <button class="nd-more" aria-expanded="${more}" aria-label="${more ? "Collapse" : "Expand"} global summary"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button></header>
      <div class="nd-big"><b>≈${fmt(W)}</b><span>${esc(METRIC[m][0])}<br>warheads · est.</span></div>
      <dl class="nd-kv"><div><dt>Deployed</dt><dd>${year ? '<span class="na" title="No historical estimates of deployed warheads in the source">n/a</span>' : fmt(world("deployed"))}</dd></div>
        <div><dt>Nuclear-armed states</dt><dd>${armed().length}</dd></div></dl>
      ${more ? (year ? `<p class="nd-note">Military stockpile only: the historical series has no inventory or deployed breakdown. Before 1992 Russia’s figure is the Soviet Union’s.</p>
          <p class="nd-src">${src(data.historySources)} · updated ${fmtDate(data.historyUpdated)}</p>`
        : `<dl class="nd-kv three"><div><dt>Inventory</dt><dd>${fmt(world("total"))}</dd></div><div><dt>Stockpile</dt><dd>${fmt(world("stockpile"))}</dd></div>
            <div><dt>Retired</dt><dd>${fmt(world("total") - world("stockpile"))}</dd></div></dl>
          <p class="nd-note">World figures are the sum of country estimates; the source rounds its own totals.</p>
          <p class="nd-src">${src(data.sources)} · updated ${fmtDate(data.updated)}</p>`) : ""}
      <p class="nd-legend">${(year ? [["d", "Military stockpile"]] : [["d", "Deployed"], ["s", "Reserve"], ["r", "Retired"]].slice(0, m === "deployed" ? 1 : m === "stockpile" ? 2 : 3))
        .map(([c, t]) => `<i class="${c}"></i>${t}`).join("")}<span>column height ∝ warheads</span></p>
      <div class="nd-seg" role="group" aria-label="Map metric">${Object.entries(METRIC).map(([k, [t, d]]) => {
        const dis = year && k !== "stockpile";
        return `<button data-m="${k}" aria-pressed="${eff() === k}" ${dis ? 'disabled title="Not available for historical years"' : `title="${esc(t)}: ${esc(d)}"`}>${k === "total" ? "Inventory" : k === "stockpile" ? "Stockpile" : "Deployed"}</button>`; }).join("")}</div>`;
  }

  // ── баланс групувань (знизу): згорнутий — дві пропорційні смуги; розгорнутий — розбивка по країнах, методика й шкала часу
  function renderBar() {
    const G = groups(), m = eff(), W = world(m), D = world("deployed");
    const strip = (key, label, total, f) => `<div class="nd-row"><span class="nd-rl">${esc(label)}<b>≈${fmt(total)}</b></span>
      <div class="nd-strip">${G.map((g) => { const v = g.ids.reduce((s, id) => s + f(id), 0);
        return `<button data-g="${g.key}" class="${focus && focus !== g.key ? "dim" : ""}" style="--g:rgb(${g.rgb});flex:${Math.max(v, total * 0.004)}" title="${esc(g.label)} · ${fmt(v)} · ${pct(v, total).toFixed(1)}%">
          <i></i><span>${esc(g.label)} <em>${fmt(v)} · ${pct(v, total).toFixed(0)}%</em></span></button>`; }).join("")}</div></div>`;
    bar.classList.toggle("wide", wide);
    bar.innerHTML = `<div class="nd-p">
      <div class="nd-head"><small>Nuclear balance</small>
        <div class="nd-tabs" role="group" aria-label="Grouping">${Object.entries(GROUPINGS).map(([k, x]) => `<button data-grp="${k}" aria-pressed="${grouping === k}">${esc(x.label)}</button>`).join("")}</div>
        <span class="nd-kind">${esc(GROUPINGS[grouping].kind)}</span><span class="nd-stamp${year ? " hist" : ""}">${esc(stamp())}</span>
        <button class="nd-exp" aria-expanded="${wide}">${wide ? "Less" : "Details · timeline"}<svg viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg></button></div>
      ${strip("m", METRIC[m][0], W, (id) => val(id, m))}
      ${year ? `<div class="nd-row"><span class="nd-rl">Deployed</span><p class="nd-na">No historical estimates of deployed warheads in the source — switch to <button data-now>current</button> to compare.</p></div>`
        : m === "deployed" ? "" : strip("d", "Deployed", D, (id) => val(id, "deployed"))}
      ${wide ? `<div class="nd-cols" style="--n:${G.length}">${G.map((g) => { const t = g.ids.reduce((s, id) => s + val(id, m), 0);
          return `<section class="${focus && focus !== g.key ? "dim" : ""}" style="--g:rgb(${g.rgb})"><header data-g="${g.key}"><i></i>${esc(g.label)}<b>≈${fmt(t)}</b></header>
            <ol><li class="h"><span>State</span><span>${m === "total" ? "Total" : m === "stockpile" ? "Stockpile" : "Deployed"}</span><span>${year || m === "deployed" ? "" : "Deployed"}</span><span>Share</span></li>
            ${[...g.ids].sort((p, q) => val(q, m) - val(p, m)).map((id) => `<li data-c="${id}" class="${val(id, m) ? "" : "zero"}${sel === id ? " sel" : ""}"><span>${esc(countryName(id))}</span>
              <b>${val(id, m) ? fmt(val(id, m)) : "—"}</b><em>${year || m === "deployed" ? "" : fmt(val(id, "deployed"))}</em><em>${pct(val(id, m), W).toFixed(1)}%</em></li>`).join("")}</ol></section>`; }).join("")}</div>
        <p class="nd-method"><b>${esc(GROUPINGS[grouping].kind)}.</b> ${esc(GROUPINGS[grouping].note)}</p>
        ${timeline()}` : ""}
      </div>
      <p class="nk-src"><b class="mp-key">Map: ${esc(METRIC[m][0].toLowerCase())}${year || m === "deployed" ? "" : " · <i>deployed</i>"}</b> · ≈ open-source estimates ·
        current: ${src(data.sources)} (${fmtDate(data.updated)}) · history: ${src(data.historySources)}</p>`;
  }

  // шкала часу: військовий запас світу за роками, складений по групах; повзунок року й «Now»
  function timeline() {
    const G = groups(), Wx = 1000, Hx = 64, x = (y) => ((y - Y0) / (NOW - Y0)) * Wx;
    const tot = (y, ids) => ids.reduce((s, id) => s + (H.get(`${id}|${y}`) ?? 0), 0);
    const max = Math.max(...YEARS.map((y) => tot(y, IDS)));
    let base = YEARS.map(() => 0);
    const areas = G.map((g) => {
      const top = YEARS.map((y, i) => base[i] + tot(y, g.ids));
      const pts = YEARS.map((y, i) => `${x(y).toFixed(1)},${(Hx - (top[i] / max) * Hx).toFixed(1)}`);
      const back = [...YEARS].reverse().map((y, j) => { const i = YEARS.length - 1 - j; return `${x(y).toFixed(1)},${(Hx - (base[i] / max) * Hx).toFixed(1)}`; });
      base = top;
      return `<polygon points="${pts.join(" ")} ${back.join(" ")}" style="fill:rgb(${g.rgb})" class="${focus && focus !== g.key ? "dim" : ""}"/>`;
    }).join("");
    const y = year ?? NOW, peak = YEARS.reduce((a, b) => (tot(b, IDS) > tot(a, IDS) ? b : a));
    return `<div class="nd-tl"><div class="nd-tl-h"><small>Timeline · military stockpile ${Y0}–${NOW}</small><span>grouped by today’s membership</span>
        <span>Peak ≈${fmt(tot(peak, IDS))} in ${peak}</span><span class="nd-tl-y${year ? " hist" : ""}">${year ? `${year} · ≈${fmt(tot(year, IDS))} · historical estimate` : `${NOW} · current estimate`}</span>
        <button data-now ${year ? "" : "disabled"}>Now</button></div>
      <div class="nd-tl-c"><svg viewBox="0 0 ${Wx} ${Hx}" preserveAspectRatio="none" aria-hidden="true">${areas}<line x1="${x(y)}" x2="${x(y)}" y1="0" y2="${Hx}"/></svg>
        <input type="range" min="${Y0}" max="${NOW}" step="1" value="${y}" aria-label="Year of the estimate" aria-valuetext="${y}"></div>
      <div class="nd-tl-a">${[Y0, 1960, 1970, 1980, 1990, 2000, 2010, NOW].map((t) => `<span style="left:${(x(t) / Wx) * 100}%">${t}</span>`).join("")}</div></div>`;
  }

  // ── оцінка країни (праворуч): розклад FAS, частка світу, історія, джерело; для країн-господарів — чия зброя
  function renderCard(id) {
    const a = byC(id), host = data.hosts.find((x) => x.country === id), abroad = data.hosts.filter((x) => x.owner === id);
    if (!a && !host) { card.classList.remove("on"); sel = null; return; }
    const ld = leader(id), g = groupOf(id), rgb = g?.rgb ?? RGB.neutral;
    card.style.setProperty("--h", `rgb(${rgb})`);
    const row = (k, v, cls = "") => `<div><dt>${cls ? `<i class="${cls}"></i>` : ""}${k}</dt><dd>${v}</dd></div>`;
    const spark = () => { const ys = YEARS.filter((y) => H.has(`${id}|${y}`)); if (ys.length < 2) return "";
      const mx = Math.max(...ys.map((y) => H.get(`${id}|${y}`))), X = (y) => ((y - Y0) / (NOW - Y0)) * 260, Yy = (v) => 34 - (v / mx) * 32;
      const first = ys.find((y) => H.get(`${id}|${y}`) > 0), peak = ys.reduce((p, q) => (H.get(`${id}|${q}`) > H.get(`${id}|${p}`) ? q : p));
      return `<div class="nd-spark"><small>Military stockpile ${Y0}–${NOW}</small><svg viewBox="0 0 260 36" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="${ys.map((y) => `${X(y).toFixed(1)},${Yy(H.get(`${id}|${y}`)).toFixed(1)}`).join(" ")}"/>${year ? `<line x1="${X(year)}" x2="${X(year)}" y1="0" y2="36"/>` : ""}</svg>
        <p>First warheads ${first} · peak ≈${fmt(H.get(`${id}|${peak}`))} in ${peak}${year ? ` · ${year}: ≈${fmt(H.get(`${id}|${year}`) ?? 0)}` : ""}</p></div>`; };
    card.innerHTML = `<header>${ld?.flag ? `<img class="nd-flag" src="https://flagcdn.com/${ld.flag}.svg" alt="">` : ""}
        <div><small>${a ? `Nuclear-armed state · ${a.status === "declared" ? "declared programme" : "undeclared programme"}` : "Hosts foreign nuclear weapons"}</small><h3>${esc(countryName(id))}</h3></div>
        <button class="nk-x" aria-label="Close country assessment"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
      ${a ? `<div class="nd-total"><b>≈${fmt(a.total)}</b><span>total inventory · est.<br>${pct(a.total, world("total")).toFixed(1)}% of global</span></div>
        <div class="nk-stack" aria-hidden="true"><i class="d" style="width:${pct(a.deployed, a.total)}%"></i><i class="s" style="width:${pct(a.stockpile - a.deployed, a.total)}%"></i><i class="r" style="width:${pct(a.total - a.stockpile, a.total)}%"></i></div>
        <dl class="nd-dl">${row("Deployed", fmt(a.deployed), "d")}${row("Reserve", fmt(a.stockpile - a.deployed), "s")}${row("Retired", fmt(a.total - a.stockpile), "r")}</dl>
        <dl class="nd-dl two">${row("Deployed strategic", a.deployedStrategic != null ? fmt(a.deployedStrategic) : "—")}
          ${row("Deployed non-strategic", a.deployedNonstrategic != null ? fmt(a.deployedNonstrategic) : '<span class="na" title="Not estimated by the source">n/a</span>')}
          ${row("Military stockpile", fmt(a.stockpile))}${row("Share of deployed", `${pct(a.deployed, world("deployed")).toFixed(1)}%`)}</dl>
        <div class="nk-triad"><small>Delivery legs</small><div>${"LSA".split("").map((k) => `<span class="${a.triad.includes(k) ? "on" : ""}"><svg viewBox="0 0 24 24">${TRIAD[k][1]}</svg>${TRIAD[k][0]}</span>`).join("")}</div></div>
        <dl class="nd-dl two">${row("First test", a.testYear ?? "—")}${row("Group", g ? esc(g.label) : "—")}</dl>
        ${spark()}` : ""}
      ${host ? `<p class="nk-host">◇ ${esc(host.note)}</p>` : ""}
      ${abroad.length ? `<p class="nk-host">Weapons hosted in ${abroad.map((x) => esc(countryName(x.country))).join(", ")}</p>` : ""}
      <p class="nd-src">Source: ${src(data.sources)} · published ${fmtDate(data.updated)}${a ? ` · history: ${src(data.historySources)}` : ""}. All figures are estimates.</p>
      ${onProfile ? `<button class="nd-profile" data-profile="${id}">Open full country profile <span aria-hidden="true">→</span></button>` : ""}`;
    card.classList.add("on");
  }

  // ── мапа: притемнення неядерних, держави кольором групи, фокус групи
  const LAYERS = ["nd-col", "nk-dim", "nk-fill", "nk-edge"];
  function clearMap() { for (const id of LAYERS) if (map.getLayer(id)) map.removeLayer(id); if (map.getSource("nd-cols")) map.removeSource("nd-cols"); }
  // 3D-колони над державами: висота ∝ боєголовкам (найвища — найбільший арсенал у поточному виді), сегменти знизу вгору —
  // розгорнуті / резерв / утилізовані (для минулих років — лише запас); колір — група, тьмяніший сегмент — менш «готовий»
  // Меркатор розтягує висоту з широтою (у Росії вдвічі проти екватора) — множимо на cos(широти), щоб колони були чесно порівнянні
  const COL_MAX = 6000000, COL_R = 240;
  function columns() {
    // висота в метрах росте з наближенням — компенсуємо зум, щоб колони на екрані лишались тієї ж висоти, що й в огляді
    const m = eff(), live = IDS.filter((id) => val(id, m) > 0), mx = Math.max(1, ...live.map((id) => val(id, m))), k = (COL_MAX / mx) * 2 ** (1.75 - map.getZoom());
    const ring = ([lon, lat]) => { const pts = []; for (let i = 0; i <= 24; i++) { const t = (i / 24) * Math.PI * 2;
      pts.push([lon + (Math.cos(t) * COL_R) / (111.32 * Math.cos((lat * Math.PI) / 180)), lat + (Math.sin(t) * COL_R) / 110.57]); } return [pts]; };
    const shade = (rgb, f, dim) => `rgb(${rgb.map((v) => Math.min(255, Math.round(v * f * (dim ? 0.3 : 1) + 6))).join(",")})`;
    return { type: "FeatureCollection", features: live.flatMap((id) => {
      const a = byC(id), c = mid(id) ?? cap(id); if (!c) return [];
      const segs = year ? [[val(id), 1]] : m === "deployed" ? [[a.deployed, 1]] : m === "stockpile" ? [[a.deployed, 1], [a.stockpile - a.deployed, 0.55]]
        : [[a.deployed, 1], [a.stockpile - a.deployed, 0.55], [a.total - a.stockpile, 0.3]];
      const rgb = rgbOf(id), dim = !!focus && groupOf(id)?.key !== focus, kk = k * Math.cos((c[1] * Math.PI) / 180);
      let base = 0;
      return segs.filter(([v]) => v > 0).map(([v, f]) => { const top = base + v * kk, out = { type: "Feature", properties: { base, top, c: shade(rgb, f, dim) }, geometry: { type: "Polygon", coordinates: ring(c) } }; base = top; return out; });
    }) };
  }
  function draw() {
    clearMap();
    const b = map.getLayer("sel-comet-glow") ? "sel-comet-glow" : undefined, all = ["in", ["get", "a3"], ["literal", IDS]];
    map.addLayer({ id: "nk-dim", type: "fill", source: "ne", filter: ["!", all], paint: { "fill-color": "#02050a", "fill-opacity": 0.55 } }, b);
    map.addLayer({ id: "nk-fill", type: "fill", source: "ne", filter: all, paint: { "fill-color": "#fff", "fill-opacity": 0.06, "fill-opacity-transition": { duration: 400 } } }, b);
    map.addLayer({ id: "nk-edge", type: "line", source: "ne", filter: all, paint: { "line-color": "#fff", "line-width": 0.8, "line-opacity": 0.6 } }, b);
    map.addSource("nd-cols", { type: "geojson", data: columns() });
    map.addLayer({ id: "nd-col", type: "fill-extrusion", source: "nd-cols", paint: { "fill-extrusion-color": ["get", "c"], "fill-extrusion-base": ["get", "base"],
      "fill-extrusion-height": ["get", "top"], "fill-extrusion-opacity": 0.88, "fill-extrusion-vertical-gradient": true } });
    paint();
  }
  function paint() {
    if (map.getLayer("nk-fill")) {
      const color = ["match", ["get", "a3"], ...IDS.flatMap((c) => [c, `rgb(${rgbOf(c)})`]), "#fff"];
      const live = IDS.filter((id) => val(id) > 0 && (!focus || groupOf(id)?.key === focus)), inL = ["in", ["get", "a3"], ["literal", live]];
      map.setPaintProperty("nk-fill", "fill-color", color); map.setPaintProperty("nk-edge", "line-color", color);
      map.setPaintProperty("nk-fill", "fill-opacity", ["case", inL, focus ? 0.12 : 0.07, 0.01]);
      map.setPaintProperty("nk-edge", "line-opacity", ["case", inL, 0.8, 0.12]);
    }
    map.getSource("nd-cols")?.setData(columns());
    for (const l of lords) l.el.classList.toggle("hv-dim", !!focus && IDS.includes(l.id) && groupOf(l.id)?.key !== focus);
  }
  // таблички під портретами: вибраний показник; другим рядком — розгорнуті (лише для поточної оцінки)
  function huds(show) {
    const m = eff();
    for (const l of lords) {
      l.el.querySelector(".nk-hud")?.remove();
      const a = byC(l.id), v = a ? val(l.id, m) : 0; if (!show || !a || !v) continue;
      const second = !year && m !== "deployed";
      const d = document.createElement("span");
      d.className = "nk-hud";
      d.title = `${countryName(l.id)} · ${METRIC[m][0].toLowerCase()} ≈${fmt(v)}${second ? ` · deployed ${fmt(a.deployed)}` : ""}${year ? ` · ${year}, historical estimate` : ""}`;
      d.innerHTML = `<b>${fmt(v)}</b>${second ? `<i>${fmt(a.deployed)}</i>` : ""}`;
      l.el.append(d);
    }
  }
  let zoomRaf = 0;
  map.on("zoom", () => { if (!on || zoomRaf) return; zoomRaf = requestAnimationFrame(() => { zoomRaf = 0; map.getSource("nd-cols")?.setData(columns()); }); });
  const refresh = () => { renderSum(); renderBar(); huds(true); paint(); if (sel) renderCard(sel); };

  // ── взаємодія
  sum.addEventListener("click", (e) => {
    if (e.target.closest(".nd-more")) { more = !more; return renderSum(); }
    const m = e.target.closest("[data-m]"); if (m && !m.disabled) { metric = m.dataset.m; refresh(); }
  });
  bar.addEventListener("click", (e) => {
    const c = e.target.closest("[data-c]"); if (c) { e.stopPropagation(); return select(c.dataset.c); }
    if (e.target.closest("[data-now]")) { year = null; return refresh(); }
    if (e.target.closest(".nd-exp")) { wide = !wide; return renderBar(); }
    const grp = e.target.closest("[data-grp]"); if (grp) { grouping = grp.dataset.grp; focus = null; return refresh(); }
    const g = e.target.closest("[data-g]"); if (g) { focus = focus === g.dataset.g ? null : g.dataset.g; renderBar(); paint(); }
  });
  // повзунок року: перемальовує зведення, смуги, таблички й мапу; шкала не перебудовується, поки тягнуть
  bar.addEventListener("input", (e) => {
    if (e.target.type !== "range") return;
    const y = +e.target.value; year = y === NOW ? null : y;
    renderSum(); huds(true); paint(); if (sel) renderCard(sel);
    const ln = bar.querySelector(".nd-tl-c line"); if (ln) { const xx = ((y - Y0) / (NOW - Y0)) * 1000; ln.setAttribute("x1", xx); ln.setAttribute("x2", xx); }
    e.target.setAttribute("aria-valuetext", y);
  });
  bar.addEventListener("change", (e) => { if (e.target.type === "range") renderBar(); });
  card.addEventListener("click", (e) => {
    if (e.target.closest(".nk-x")) { card.classList.remove("on"); sel = null; return renderBar(); }
    const p = e.target.closest("[data-profile]"); if (p) onProfile?.(p.dataset.profile);
  });
  // наведення на ядерну державу: коротке досьє вибраного показника
  map.on("mousemove", (e) => {
    if (!on) return;
    const a = byC(map.queryRenderedFeatures(e.point, { layers: ["ne-hit"] })[0]?.properties.a3);
    if (!a) { if (tipFor) { tip.remove(); tipFor = null; } return; }
    const key = `${a.country}|${year}|${metric}`; if (tipFor === key) return;
    tipFor = key;
    const ld = leader(a.country);
    tip.setLngLat(cap(a.country)).setHTML(`<header style="--h:rgb(${rgbOf(a.country)})"><b>${esc(countryName(a.country))}</b>${ld ? `<span>${esc(ld.leaderName)}</span>` : ""}</header>
      ${year ? `<div class="nk-pt"><b>≈${fmt(val(a.country))}</b><small>military stockpile<br>${year} · historical</small></div>`
        : `<div class="nk-pt"><b>≈${fmt(a.total)}</b><small>warheads · est.<br>${a.status === "declared" ? "declared" : "undeclared"}</small></div>
      <dl>${[["Deployed", a.deployed], ["Stockpile", a.stockpile], ["Retired", a.total - a.stockpile]].map(([k, v]) => `<div><dt>${k}</dt><dd>${fmt(v)}</dd></div>`).join("")}</dl>`}`).addTo(map);
  });

  function select(id) {
    sel = id; renderCard(id); renderBar();
    const c = cap(id); if (c && sel) map.easeTo({ center: c, zoom: Math.max(map.getZoom(), 2.6), duration: 900, essential: true,
      padding: { left: insetsBase().left + sum.offsetWidth + 24, right: card.offsetWidth + 24, top: 0, bottom: bar.offsetHeight } });
  }

  return {
    open() {
      if (on) return;
      on = true; focus = null; sel = null; year = null; wide = false; more = false;
      document.body.classList.add("doomsday-mode"); bar.classList.add("on"); sum.classList.add("on");
      refresh();
      onActive(new Set(IDS));
      const go = () => { try { draw(); } catch (err) { if (!/not done loading/.test(err.message)) throw err; setTimeout(() => on && go(), 150); } };
      go();
      const b = insetsBase();
      // кадр з нахилом — щоб колони читались об'ємно (fitBounds в index.html рахує кадр на пласкій мапі й приймає pitch)
      map.fitBounds([[-105, 10], [138, 62]], { padding: { top: 30, left: b.left + sum.offsetWidth + 30, right: 40, bottom: bar.offsetHeight + 30 }, pitch: 45, duration: 1400, essential: true });
    },
    close() {
      if (!on) return;
      on = false; focus = null; year = null; tip.remove(); tipFor = null; clearMap(); huds(false);
      for (const l of lords) l.el.classList.remove("hv-dim");
      document.body.classList.remove("doomsday-mode"); bar.classList.remove("on"); sum.classList.remove("on"); card.classList.remove("on"); onActive(null);
    },
    active: () => on,
    // клік по країні в режимі: ядерна держава чи господар — оцінка; інакше — закрити оцінку
    click(id) { if (byC(id) || data.hosts.some((x) => x.country === id)) select(id); else { card.classList.remove("on"); sel = null; renderBar(); } },
    escape() { if (sel) { card.classList.remove("on"); sel = null; renderBar(); } else if (year) { year = null; refresh(); } else this.close(); },
    restore() { if (on) draw(); },
  };
}
