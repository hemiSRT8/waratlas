// Розділи аналізу країни на справжній мапі. Кнопки розділів — у досьє (country-board.js), сюди приходить лише setTab;
// власна панель модуля (легенди) прихована — досьє тепер єдине меню. Натискання змінює дані на мапі. Conflicts: союзники й супротивник зафарбовані, від столиці — дуги до союзників
// і до ворога, гарячі точки з хроніки пульсують. Allies: мережа блоку без ударів — увесь блок підсвічено, від центру
// рішень (для NATO — США) до кожного члена біжать імпульси; війна — штрихований агресор, червоний потік до країни.
// Решта розділів поки чесно кажуть, що модуль готується.
import { ICON, TABS, esc, fmtDate } from "./sections.js";

const ALLY = "#3fc9ff", ENEMY = "#ff2e43", GOLD = "#f0cf8a";

// імпульси вздовж лінії (line-progress): n голів зі згасаючим хвостом, усі зсунуті на p — так «тече» від початку до кінця
function pulses(p, [r, g, b], n = 3, tail = 0.12) {
  const stops = [];
  for (let i = 0; i <= 80; i++) {
    const x = i / 80;
    let a = 0;
    for (let k = 0; k < n; k++) {
      const d = ((p + k / n - x) % 1 + 1) % 1;
      if (d < tail) a = Math.max(a, (1 - d / tail) ** 2);
    }
    stops.push(x, `rgba(${r},${g},${b},${a.toFixed(3)})`);
  }
  return ["interpolate", ["linear"], ["line-progress"], ...stops];
}
// цілі ударів — мініатюри за типом об'єкта
const TARGET_ICON = {
  refinery: '<path d="M4 20V10h3v10M9 20V6h3v14M14 20v-5a3 3 0 0 1 6 0v5M2.5 20h19M10.5 6V3.5"/><path d="M10.5 3.5c.8.6 1 1.3.6 2"/>',
  plant: '<path d="M3 20V11l5 3v-3l5 3v-3l5 3V5h3v15H3Z"/>',
  terminal: '<path d="M4 15v-4a3 3 0 0 1 6 0v4M12 15v-3a2.5 2.5 0 0 1 5 0v3M2.5 15h19M2 19c2 1.3 4 1.3 6 0s4-1.3 6 0 4 1.3 6 0"/>',
};
const KIND_LABEL = { refinery: "Refinery strike", plant: "Plant strike", terminal: "Oil terminal" };
const merc = (lat) => (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
// снаряди для залпів: ракета (корпус зі стабілізаторами) і дрон (дельта-крило); носом угору — кут задає шар
function projectile(kind) {
  const c = document.createElement("canvas");
  c.width = c.height = 40;
  const x = c.getContext("2d");
  x.translate(20, 20);
  const g = x.createLinearGradient(0, -16, 0, 16);
  g.addColorStop(0, "#fff4e0"); g.addColorStop(0.35, kind === "drone" ? "#ff9a4a" : "#ff5a48"); g.addColorStop(1, "rgba(255,46,67,.2)");
  x.fillStyle = g;
  x.beginPath();
  if (kind === "drone") {
    x.moveTo(0, -12); x.lineTo(13, 9); x.lineTo(3, 6); x.lineTo(0, 12); x.lineTo(-3, 6); x.lineTo(-13, 9);
  } else {
    x.moveTo(0, -16); x.quadraticCurveTo(3.5, -10, 3, 8); x.lineTo(7, 14); x.lineTo(2, 12); x.lineTo(0, 16);
    x.lineTo(-2, 12); x.lineTo(-7, 14); x.lineTo(-3, 8); x.quadraticCurveTo(-3.5, -10, 0, -16);
  }
  x.closePath();
  x.fill();
  return x.getImageData(0, 0, 40, 40);
}
// штрихування агресора: діагональні червоні лінії 10×10
function hatch() {
  const c = document.createElement("canvas");
  c.width = c.height = 10;
  const x = c.getContext("2d");
  x.strokeStyle = "rgba(255,46,67,.75)";
  x.lineWidth = 1.4;
  x.beginPath();
  x.moveTo(-2, 12); x.lineTo(12, -2); x.moveTo(-2, 2); x.lineTo(2, -2); x.moveTo(8, 12); x.lineTo(12, 8);
  x.stroke();
  return x.getImageData(0, 0, 10, 10);
}
const EMPTY = { type: "FeatureCollection", features: [] };
const rings = (g) => (g.type === "MultiPolygon" ? g.coordinates : [g.coordinates]);

// дуга між двома точками: квадратична крива Безьє з вигином 18% довжини, 40 відрізків
function arc([x0, y0], [x1, y1]) {
  if (x1 - x0 > 180) x1 -= 360;
  if (x0 - x1 > 180) x1 += 360;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0;
  const cx = mx - dy * 0.18, cy = my + dx * 0.18;
  return Array.from({ length: 41 }, (_, i) => {
    const t = i / 40, u = 1 - t;
    return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
  });
}

export function createCountryMenu({ map, world, alliances, blocs, flows, leaders, features, countryName, intel, onClose, onFocus = () => {},
  topInset = () => 110 }) {
  const el = document.createElement("aside");
  el.className = "cmenu";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<header class="cm-head"><img class="cm-flag" alt=""><h2></h2>
      <button class="cm-close" aria-label="Close (Esc)"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
    <nav class="cm-nav">${TABS.map(([id, t]) => `<button class="cm-item" data-tab="${id}" aria-pressed="false" title="${t}">
      <svg viewBox="0 0 24 24">${ICON[id]}</svg><span>${t}</span></button>`).join("")}</nav>
    <div class="cm-content" aria-live="polite"></div>`;
  document.body.append(el);
  const $ = (s) => el.querySelector(s);

  let country = null, tab = null, markers = [], flowRaf = 0;
  const capitalOf = (id) => {
    const l = leaders.find((x) => x.id === id);
    if (l) return [l.longitude, l.latitude];
    const f = features.find((x) => x.properties.a3 === id);
    if (!f) return null; // блоки (NATO, EU) і країни поза Natural Earth — без точки на мапі
    const main = rings(f.geometry).reduce((a, b) => (b[0].length > a[0].length ? b : a))[0];
    const xs = main.map((p) => p[0]), ys = main.map((p) => p[1]);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  };
  const nameOf = (id) => world.houses.find((h) => h.id === id)?.name ?? id;

  // театр війни: хто напав, кого підтримує блок, куди країна б'є у відповідь. Удари по самій країні не показуємо.
  function conflicts(id) {
    const ties = world.banners.filter((b) => b.a === id || b.b === id);
    const other = (b) => (b.a === id ? b.b : b.a);
    // у знамені війни перша сторона (a) — нападник, друга (b) — жертва
    const war = ties.filter((b) => b.kind === "war").map((b) => ({ id: other(b), label: b.label, since: b.since, aggressor: b.a, victim: b.b }));
    const enemies = war.map((e) => e.id);
    // блоки, де країна член або партнер (Україна — партнер NATO)
    const support = blocs.filter((bl) => bl.members.some((m) => m.id === id) || ties.some((b) => other(b) === bl.id && b.kind !== "war"))
      .map((bl) => ({ ...bl, member: bl.members.some((m) => m.id === id), tie: ties.find((b) => other(b) === bl.id) }));
    const backers = [...new Set(enemies.flatMap((e) => world.banners.filter((b) => (b.a === e || b.b === e) && b.kind !== "war")
      .map((b) => (b.a === e ? b.b : b.a))))].filter((x) => x !== id && !enemies.includes(x) && !blocs.some((bl) => bl.id === x));
    // удари у відповідь — події-удари з обома сторонами війни, з координатами й типом цілі (б'є жертва по нападнику)
    const strikes = world.chronicle.filter((c) => c.type === "strike" && c.lat != null && c.actors?.includes(id)
      && c.actors.some((a) => enemies.includes(a))).sort((p, q) => q.date.localeCompare(p.date));
    return { war, enemies, support, backers, strikes };
  }

  // сторона війни, яку малюємо: країна-учасник — сама, донор — та, кого підтримує
  const focalOf = (id) => { const m = intel.build(id); return !m || m.V.includes(id) || m.A.includes(id) ? id : m.V[0]; };

  function clearMap() {
    for (const m of markers) m.remove();
    markers = [];
    cancelAnimationFrame(flowRaf);
    flowRaf = 0;
    hideTip(true);
    onFocus(null);
    intel.hide();
    for (const id of ["cx-proj", "cx-proj-glow", "cx-trail", "cx-trail-glow", "cx-volley", "cx-enemy-edge", "cx-enemy-hatch", "cx-area-line", "cx-area",
      "al-war-core", "al-war-glow", "al-axis", "al-flow-core", "al-flow-glow", "al-flow-base", "al-war-edge", "al-war-hatch",
      "al-line", "al-fill"]) if (map.getLayer(id)) map.removeLayer(id);
    for (const id of ["cx-area", "cx-enemy", "cx-volley", "cx-proj", "cx-trail", "al-area", "al-war-area", "al-flows", "al-war", "al-axis"]) if (map.getSource(id)) map.removeSource(id);
  }

  // Allies: блоки, де країна член або партнер; центр рішень блоку; війна і хто підтримує агресора
  function alliesOf(id) {
    const ties = world.banners.filter((b) => b.a === id || b.b === id);
    const other = (b) => (b.a === id ? b.b : b.a);
    const war = ties.filter((b) => b.kind === "war");
    const tieTo = (x) => ties.find((b) => other(b) === x && b.kind !== "war");
    const myBlocs = blocs.filter((bl) => bl.members.some((m) => m.id === id) || tieTo(bl.id))
      .map((bl) => ({ ...bl, member: bl.members.some((m) => m.id === id), tie: tieTo(bl.id) }));
    const partners = ties.filter((b) => b.kind !== "war" && !blocs.some((bl) => bl.id === other(b))).map(other);
    const enemies = war.map((b) => ({ id: other(b), label: b.label, since: b.since }));
    const backers = [...new Set(enemies.flatMap((e) => world.banners
      .filter((b) => (b.a === e.id || b.b === e.id) && b.kind !== "war")
      .map((b) => (b.a === e.id ? b.b : b.a))))].filter((x) => x !== id && !blocs.some((bl) => bl.id === x));
    return { myBlocs, partners, enemies, backers };
  }

  function drawAllies(a, fit = true) {
    clearMap();
    const me = capitalOf(country);
    const members = new Set(a.myBlocs.flatMap((bl) => bl.members.map((m) => m.id)));
    const hubs = a.myBlocs.map((bl) => bl.hub).filter(Boolean);
    const enemyIds = a.enemies.map((e) => e.id);
    const role = (x) => (x === country ? "me" : enemyIds.includes(x) ? null : hubs.includes(x) ? "hub" : members.has(x) ? "member"
      : a.partners.includes(x) ? "partner" : a.backers.includes(x) ? "backer" : null);
    const area = features.filter((f) => role(f.properties.a3)).map((f) => ({ ...f, properties: { role: role(f.properties.a3) } }));
    const line = (from, to, props) => from && to && ({ type: "Feature", properties: props, geometry: { type: "LineString", coordinates: arc(from, to) } });
    // лінії команди: від центру блоку до кожного члена; до країни-партнера блоку — золотом
    const flows = a.myBlocs.flatMap((bl) => [...bl.members.filter((m) => m.id !== bl.hub).map((m) => line(capitalOf(bl.hub), capitalOf(m.id), { kind: "member" })),
      !bl.member ? line(capitalOf(bl.hub), me, { kind: "partner" }) : null]);
    flows.push(...a.partners.map((x) => line(me, capitalOf(x), { kind: "partner" })));
    const war = a.enemies.map((e) => line(capitalOf(e.id), me, { kind: "war" }));
    const axis = a.enemies.flatMap((e) => a.backers.map((x) => line(capitalOf(x), capitalOf(e.id), { kind: "axis" })));
    const fc = (fs) => ({ type: "FeatureCollection", features: fs.filter(Boolean) });
    if (!map.hasImage("war-hatch")) map.addImage("war-hatch", hatch());
    map.addSource("al-area", { type: "geojson", data: fc(area) });
    map.addSource("al-war-area", { type: "geojson", data: fc(features.filter((f) => enemyIds.includes(f.properties.a3))) });
    map.addSource("al-flows", { type: "geojson", lineMetrics: true, data: fc(flows) });
    map.addSource("al-war", { type: "geojson", lineMetrics: true, data: fc(war) });
    map.addSource("al-axis", { type: "geojson", data: fc(axis) });
    const before = map.getLayer("sel-comet-glow") ? "sel-comet-glow" : undefined;
    const add = (layer) => map.addLayer(layer, before);
    const tone = ["match", ["get", "role"], "me", GOLD, "backer", ENEMY, ALLY];
    add({ id: "al-fill", type: "fill", source: "al-area", paint: { "fill-color": tone,
      "fill-opacity": ["match", ["get", "role"], "hub", 0.26, "me", 0.2, "backer", 0.07, 0.12] } });
    add({ id: "al-line", type: "line", source: "al-area", paint: { "line-color": tone, "line-width": ["match", ["get", "role"], "hub", 1.4, 0.7],
      "line-opacity": ["match", ["get", "role"], "backer", 0.3, 0.75] } });
    // агресор: штрих + червона кромка зі світінням
    add({ id: "al-war-hatch", type: "fill", source: "al-war-area", paint: { "fill-pattern": "war-hatch", "fill-opacity": 0.55 } });
    add({ id: "al-war-edge", type: "line", source: "al-war-area", paint: { "line-color": ENEMY, "line-width": 1.2, "line-blur": 0.4 } });
    add({ id: "al-axis", type: "line", source: "al-axis", paint: { "line-color": ENEMY, "line-width": 0.8, "line-opacity": 0.45, "line-dasharray": [1.5, 2.5] } });
    // маршрути команди: тьмяна основа + біжучі імпульси (світіння й серцевина)
    add({ id: "al-flow-base", type: "line", source: "al-flows", layout: { "line-cap": "round" },
      paint: { "line-color": ["match", ["get", "kind"], "partner", GOLD, ALLY], "line-width": 0.8, "line-opacity": 0.28 } });
    add({ id: "al-flow-glow", type: "line", source: "al-flows", layout: { "line-cap": "round" }, paint: { "line-width": 5, "line-blur": 4, "line-gradient": pulses(0, [63, 201, 255]) } });
    add({ id: "al-flow-core", type: "line", source: "al-flows", layout: { "line-cap": "round" }, paint: { "line-width": 1.6, "line-gradient": pulses(0, [190, 240, 255]) } });
    add({ id: "al-war-glow", type: "line", source: "al-war", layout: { "line-cap": "round" }, paint: { "line-width": 9, "line-blur": 6, "line-gradient": pulses(0, [255, 46, 67], 4, 0.2) } });
    add({ id: "al-war-core", type: "line", source: "al-war", layout: { "line-cap": "round" }, paint: { "line-width": 2.4, "line-gradient": pulses(0, [255, 140, 150], 4, 0.2) } });
    // підписи: центр блоку й війна — скляні мітки на мапі
    for (const bl of a.myBlocs) {
      const hub = capitalOf(bl.hub);
      if (!hub) continue;
      const m = document.createElement("div");
      // transform маркера — його позиція (керує MapLibre), тож анімація появи — на внутрішньому блоці
      m.innerHTML = `<div class="al-tag"><b>${esc(bl.name)}</b><span>${bl.members.length} members · command hub</span></div>`;
      markers.push(new maplibregl.Marker({ element: m, anchor: "bottom-left", offset: [10, -16] }).setLngLat(hub).addTo(map));
    }
    for (const e of a.enemies) {
      const from = capitalOf(e.id);
      if (!from || !me) continue;
      const mid = arc(from, me)[20];
      const m = document.createElement("div");
      m.innerHTML = `<div class="al-tag war"><b>War · ${esc(nameOf(e.id))}</b><span>${esc(e.label)}${e.since ? ` · since ${fmtDate(e.since)}` : ""}</span></div>`;
      markers.push(new maplibregl.Marker({ element: m, anchor: "bottom", offset: [0, -10] }).setLngLat(mid).addTo(map));
    }
    // імпульси біжать безперервно, поки відкрито цей розділ
    const t0 = performance.now();
    const step = (t) => {
      if (!map.getLayer("al-flow-core")) return;
      const p = ((t - t0) / 2600) % 1, q = ((t - t0) / 1700) % 1;
      map.setPaintProperty("al-flow-glow", "line-gradient", pulses(p, [63, 201, 255]));
      map.setPaintProperty("al-flow-core", "line-gradient", pulses(p, [190, 240, 255]));
      map.setPaintProperty("al-war-glow", "line-gradient", pulses(q, [255, 46, 67], 4, 0.2));
      map.setPaintProperty("al-war-core", "line-gradient", pulses(q, [255, 140, 150], 4, 0.2));
      flowRaf = requestAnimationFrame(step);
    };
    flowRaf = requestAnimationFrame(step);
    if (fit) {
      const pts = [me, ...hubs.map(capitalOf), ...[...members].map(capitalOf), ...enemyIds.map(capitalOf)].filter(Boolean);
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      if (pts.length > 1) map.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]],
        { padding: { top: topInset() + 20, bottom: 60, left: width() + 60, right: 150 }, maxZoom: 5, duration: 1100, essential: true });
    }
  }

  function legendAllies(a) {
    const chips = (ids, cls) => ids.map((x) => `<span class="cm-chip ${cls}">${esc(nameOf(x))}</span>`).join("");
    const blocsHtml = a.myBlocs.map((bl) => {
      const newest = bl.members.slice(-2).map((m) => `${esc(m.id)} ${m.joined.slice(0, 4)}`).join(" · ");
      return `<h3><i class="dot ally"></i>${esc(bl.name)}</h3>
        <p class="cm-lead"><b>${bl.members.length}</b> members since ${bl.members[0].joined.slice(0, 4)}; command hub — <b>${esc(nameOf(bl.hub))}</b>.
        Newest: ${newest}.${bl.member ? "" : ` ${esc(countryName(country))} is a partner${bl.tie ? `: ${esc(bl.tie.label)}` : ""}.`}
        ${bl.source ? ` <a href="${esc(bl.source.url)}" target="_blank" rel="noopener">${esc(bl.source.publisher)} ↗</a>` : ""}</p>`;
    }).join("");
    return `<p class="cm-lead">Who leads, who stands with ${esc(countryName(country))}, and who it fights.</p>
      ${blocsHtml}
      ${a.partners.length ? `<h3><i class="dot gold"></i>Direct partners</h3><div class="cm-chips">${chips(a.partners, "gold")}</div>` : ""}
      ${a.enemies.length ? `<h3><i class="dot enemy"></i>At war with</h3>${a.enemies.map((e) => `<p class="cm-lead"><b>${esc(nameOf(e.id))}</b> — ${esc(e.label)}${e.since ? `, since ${fmtDate(e.since)}` : ""}</p>`).join("")}` : ""}
      ${a.backers.length ? `<h3><i class="dot bloc"></i>Backing the aggressor</h3><div class="cm-chips">${chips(a.backers, "bloc")}</div>` : ""}
      ${!a.myBlocs.length && !a.partners.length && !a.enemies.length ? `<p class="cm-empty">No blocs or alliances on record yet</p>` : ""}`;
  }

  // підказка над ціллю: тип, назва, дата, суть, джерело; клік — закріпити
  const tip = document.createElement("div");
  tip.className = "tgt-tip";
  map.getContainer().append(tip);
  let tipPinned = null, tipTimer = 0;
  tip.addEventListener("mouseenter", () => clearTimeout(tipTimer));
  tip.addEventListener("mouseleave", () => { if (!tipPinned) hideTip(); });
  function showTip(e, m) {
    clearTimeout(tipTimer);
    const src = e.sources?.[0];
    tip.innerHTML = `<span class="tgt-kind">${KIND_LABEL[e.targetKind] ?? "Strike"} · ${fmtDate(e.date)}</span>
      <b>${esc(e.title)}</b>${e.summary ? `<p>${esc(e.summary)}</p>` : ""}
      ${src ? `<a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.publisher)} ↗</a>` : ""}`;
    const r = m.getElement().getBoundingClientRect(), box = map.getContainer().getBoundingClientRect();
    tip.style.left = `${r.left - box.left + r.width / 2}px`;
    tip.style.top = `${r.top - box.top}px`;
    tip.classList.add("on");
  }
  function hideTip(now) {
    clearTimeout(tipTimer);
    const go = () => { tip.classList.remove("on"); tipPinned = null; };
    if (now) go(); else tipTimer = setTimeout(go, 220);
  }
  map.on("movestart", () => { if (!tipPinned) hideTip(true); });
  // закріплена картка цілі закривається кліком по мапі (клік по самій цілі сюди не доходить)
  map.on("click", () => { if (tipPinned) hideTip(true); });

  // залпи агресора: кілька траєкторій з глибини його території в бік країни. Кінець — на кордоні країни, звернутому
  // до ворога: показуємо сам факт обстрілу, але не місця влучань (правило проєкту)
  function volleys(aggressor, victim) {
    const from = capitalOf(aggressor), tf = features.find((x) => x.properties.a3 === victim), me = capitalOf(victim);
    // далекий нападник (через океан) — без траєкторій: дуги через пів світу лише шумлять
    if (!from || !tf || !me || Math.hypot(from[0] - me[0], from[1] - me[1]) > 35) return [];
    const ring = rings(tf.geometry).reduce((a, b) => (b[0].length > a[0].length ? b : a))[0];
    const d = (p) => Math.hypot(p[0] - from[0], p[1] - from[1]);
    const facing = [...ring].sort((p, q) => d(p) - d(q)).slice(0, Math.max(7, Math.floor(ring.length * 0.35)))
      .sort((p, q) => Math.atan2(p[1] - me[1], p[0] - me[0]) - Math.atan2(q[1] - me[1], q[0] - me[0]));
    const N = 12, depth = [0, 0.45, 0.25, 0.6, 0.15, 0.5, 0.35, 0.05, 0.4, 0.2, 0.55, 0.3];
    return Array.from({ length: N }, (_, i) => {
      const end = facing[Math.round((i * (facing.length - 1)) / (N - 1))], t = depth[i];
      const o = [from[0] + (end[0] - from[0]) * t, from[1] + (end[1] - from[1]) * t];
      return { kind: i % 3 === 1 ? "missile" : "drone", coords: arc(o, end) };
    });
  }

  // модель кімнат: блок (глава, члени, потоки підтримки з сумами) і агресор (лідер, хто підтримує)
  function roomModel(c, me) {
    const w = c.war[0];
    // блок країни; якщо блоку (як NATO) немає — її «дім» з наших альянсів, щоб у кімнаті був і власний табір
    const house = alliances.find((a) => a.members.includes(country));
    const bl = c.support[0] ?? (house && { name: house.label, members: house.members.map((id) => ({ id })), hub: house.head, member: true });
    const fl = flows.filter((f) => f.to === country);
    const span = fl.length ? [fl.map((f) => f.periodStart).sort()[0], fl.map((f) => f.periodEnd).sort().at(-1)] : null;
    const mon = (d) => new Date(d).toLocaleDateString("en-GB", { month: "short" });
    const proc = bl && flows.find((f) => f.kind === "procurement" && f.to === bl.hub);
    const lead = (id) => leaders.find((l) => l.id === id);
    const tieOf = (a, b) => world.banners.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a))?.label ?? "";
    return {
      name: countryName(country), me, enemyAt: w && capitalOf(w.id),
      strikes: w && c.strikes.length ? { by: nameOf(w.victim), at: nameOf(w.aggressor), n: c.strikes.length } : null,
      ally: bl && {
        name: bl.name, count: bl.members.length, hq: bl.hq?.city, tie: bl.member ? "" : bl.tie?.label,
        lead: lead(bl.hub), leadNote: `${nameOf(bl.hub)} · lead power`,
        crew: bl.members.map((m) => lead(m.id)).filter((l) => l && l.id !== bl.hub),
        flows: fl, period: span ? `${mon(span[0])}–${mon(span[1])} ${span[1].slice(0, 4)}` : "",
        note: proc ? `${proc.label}.` : "", source: fl[0]?.source,
      },
      enemy: w && {
        name: nameOf(w.id), label: w.label, since: w.since, lead: lead(w.id), role: w.aggressor === w.id ? "aggressor" : "defender",
        backers: c.backers.map((b) => ({ name: nameOf(b), leader: lead(b), tie: tieOf(w.id, b) })),
        note: `${nameOf(w.aggressor)} launches missiles and drones at ${nameOf(w.victim)}. Impact sites are not shown.`,
      },
    };
  }

  // focal — сторона війни: сама країна або (для країни-донора) та, кого вона підтримує
  function drawConflicts(c, fit = true, focal = country) {
    clearMap();
    const fc = (fs) => ({ type: "FeatureCollection", features: fs.filter(Boolean) });
    const members = new Set(c.support.flatMap((bl) => bl.members.map((m) => m.id)));
    const role = (x) => (x === focal ? "me" : c.enemies.includes(x) ? null : members.has(x) ? "support" : c.backers.includes(x) ? "backer" : null);
    const area = features.filter((f) => role(f.properties.a3)).map((f) => ({ ...f, properties: { role: role(f.properties.a3) } }));
    const shots = c.war.flatMap((w) => volleys(w.aggressor, w.victim));

    if (!map.hasImage("war-hatch")) map.addImage("war-hatch", hatch());
    for (const [k, img] of [["missile", projectile("missile")], ["drone", projectile("drone")]]) if (!map.hasImage(k)) map.addImage(k, img);
    map.addSource("cx-area", { type: "geojson", data: fc(area) });
    // штрихування — лише нападник (хоч би й сама вибрана країна)
    const aggressors = c.war.map((w) => w.aggressor);
    map.addSource("cx-enemy", { type: "geojson", data: fc(features.filter((f) => aggressors.includes(f.properties.a3))) });
    map.addSource("cx-volley", { type: "geojson", data: fc(shots.map((v) => ({ type: "Feature", properties: { kind: v.kind },
      geometry: { type: "LineString", coordinates: v.coords } }))) });
    map.addSource("cx-proj", { type: "geojson", data: fc([]) });
    map.addSource("cx-trail", { type: "geojson", data: fc([]), lineMetrics: true });
    const before = map.getLayer("sel-comet-glow") ? "sel-comet-glow" : undefined;
    const add = (layer) => map.addLayer(layer, before);
    const tone = ["match", ["get", "role"], "me", GOLD, "backer", ENEMY, ALLY];
    // стримано: сторона — тонкий контур і ледь помітна заливка; табори підтримки — лише слабкий контур
    add({ id: "cx-area", type: "fill", source: "cx-area", paint: { "fill-color": tone,
      "fill-opacity": ["match", ["get", "role"], "me", 0.06, 0] } });
    add({ id: "cx-area-line", type: "line", source: "cx-area", paint: { "line-color": tone, "line-width": ["match", ["get", "role"], "me", 0.9, 0.5],
      "line-opacity": ["match", ["get", "role"], "me", 0.75, 0.18] } });
    add({ id: "cx-enemy-hatch", type: "fill", source: "cx-enemy", paint: { "fill-pattern": "war-hatch", "fill-opacity": 0.07 } });
    add({ id: "cx-enemy-edge", type: "line", source: "cx-enemy", paint: { "line-color": ENEMY, "line-width": 0.9, "line-opacity": 0.6 } });
    // траєкторії залпів — тонкий червоний пунктир; по них летять ракети й дрони зі світінням
    // вектор атаки — ледь помітний пунктир; живе — шлейфи, що летять ним і гаснуть на кордоні
    add({ id: "cx-volley", type: "line", source: "cx-volley", layout: { "line-cap": "round" },
      paint: { "line-color": ENEMY, "line-width": 0.8, "line-opacity": 0.14, "line-dasharray": [2, 4] } });
    add({ id: "cx-trail-glow", type: "line", source: "cx-trail", layout: { "line-cap": "round" },
      paint: { "line-width": ["match", ["get", "kind"], "missile", 9, 6], "line-blur": 6, "line-opacity": 0,
        "line-gradient": ["interpolate", ["linear"], ["line-progress"], 0, "rgba(255,46,67,0)", 0.7, "rgba(255,60,50,.35)", 1, "rgba(255,120,60,.9)"] } });
    add({ id: "cx-trail", type: "line", source: "cx-trail", layout: { "line-cap": "round" },
      paint: { "line-width": ["match", ["get", "kind"], "missile", 1.2, 0.9], "line-opacity": ["*", 0.55, ["get", "a"]],
        "line-gradient": ["interpolate", ["linear"], ["line-progress"], 0, "rgba(255,46,67,0)", 0.55, "rgba(255,46,67,.55)", 0.9, "rgba(255,150,90,.95)", 1, "rgba(255,240,220,1)"] } });
    add({ id: "cx-proj-glow", type: "circle", source: "cx-proj", paint: { "circle-radius": ["coalesce", ["get", "r"], 14], "circle-blur": 1,
      "circle-color": ["match", ["get", "kind"], "flare", "#ffb347", ENEMY], "circle-opacity": 0 } });
    add({ id: "cx-proj", type: "symbol", source: "cx-proj", filter: ["!=", ["get", "kind"], "flare"], layout: { "icon-image": ["get", "kind"], "icon-size": 0.5,
      "icon-rotate": ["get", "rot"], "icon-rotation-alignment": "map", "icon-allow-overlap": true, "icon-ignore-placement": true },
      paint: { "icon-opacity": ["*", 0.7, ["get", "a"]] } });

    const t0 = performance.now();
    // кадр анімації: кожен снаряд — своя фаза й швидкість (ракети швидші за дрони), з'являється й гасне на кінцях
    const step = (t) => {
      const src = map.getSource("cx-proj");
      if (!src) return;
      // кожен снаряд: своя фаза й швидкість (ракети швидші й з довшим шлейфом); старт — спалах у глибині, біля кордону — згасання
      const heads = [], trails = [];
      shots.filter((v) => v.coords.every(Boolean)).forEach((v, i) => {
        const missile = v.kind === "missile", u = (((t - t0) / (missile ? 3400 : 7600)) + i * 0.618) % 1, cs = v.coords, n = cs.length - 1;
        const at = (q) => { const k = Math.max(0, Math.min(1, q)) * n, j = Math.min(n - 1, Math.floor(k)), f = k - j;
          return [cs[j][0] + (cs[j + 1][0] - cs[j][0]) * f, cs[j][1] + (cs[j + 1][1] - cs[j][1]) * f]; };
        const head = at(u), prev = at(u - 0.01), alpha = Math.min(1, u / 0.06, (1 - u) / 0.2);
        const rot = (Math.atan2(head[0] - prev[0], merc(head[1]) - merc(prev[1])) * 180) / Math.PI;
        heads.push({ type: "Feature", properties: { kind: v.kind, rot, a: alpha }, geometry: { type: "Point", coordinates: head } });
        const u0 = Math.max(0, u - (missile ? 0.32 : 0.16)), path = [at(u0)];
        for (let j = Math.ceil(u0 * n); j < u * n; j++) path.push(cs[j]);
        path.push(head);
        if (path.length > 1) trails.push({ type: "Feature", properties: { kind: v.kind, a: alpha }, geometry: { type: "LineString", coordinates: path } });
        if (u < 0.08) heads.push({ type: "Feature", properties: { kind: "flare", a: 1 - u / 0.08, r: 8 + u * 160 }, geometry: { type: "Point", coordinates: cs[0] } });
      });
      map.getSource("cx-trail")?.setData(fc(trails));
      src.setData(fc(heads));
      flowRaf = requestAnimationFrame(step);
    };
    flowRaf = requestAnimationFrame(step);
    // панелі режиму Conflict Intelligence, лінії підтримки й події; кадр — теж там
    intel.show(country, fit);
    onFocus(intel.focusIds());
  }
  // фокус на цілі: камера лише наближається/зсувається, ніколи не віддаляє
  function focusStrike(e, m) {
    tipPinned = e;
    map.easeTo({ center: [e.lon, e.lat], zoom: Math.max(map.getZoom(), 5.5), duration: 900, essential: true,
      padding: { left: width(), top: 0, right: 0, bottom: 0 } });
    map.once("moveend", () => showTip(e, m));
  }
  function legend(c) {
    const chips = (ids, cls) => ids.map((x) => `<span class="cm-chip ${cls}">${esc(nameOf(x))}</span>`).join("");
    const me = esc(countryName(country));
    return `${c.war.map((w) => `<div class="cm-war"><span>${esc(nameOf(w.id))}</span><i>⟶</i><span class="me">${me}</span>
        <small>${esc(w.label)}${w.since ? ` · since ${fmtDate(w.since)}` : ""}</small></div>`).join("")}
      ${c.support.map((bl) => `<h3><i class="dot ally"></i>Supported by</h3><p class="cm-lead"><b>${esc(bl.name)}</b> · ${bl.members.length} members,
        ${esc(nameOf(bl.hub))}-led${bl.member ? "" : bl.tie ? ` · ${esc(bl.tie.label)}` : ""}</p>`).join("")}
      ${c.backers.length ? `<h3><i class="dot bloc"></i>Backing ${esc(nameOf(c.enemies[0]))}</h3><div class="cm-chips">${chips(c.backers, "bloc")}</div>` : ""}
      ${c.strikes.length ? `<h3><i class="dot hot"></i>${me} strikes back · ${c.strikes.length}</h3><ol class="cm-hot">${c.strikes.map((e, i) => `<li data-i="${i}">
        <svg viewBox="0 0 24 24">${TARGET_ICON[e.targetKind] ?? TARGET_ICON.plant}</svg><span><time>${fmtDate(e.date)}</time>${esc(e.title.replace(/^Strike on (the )?/, ""))}</span></li>`).join("")}</ol>` : ""}
      ${!c.war.length && !c.support.length ? `<p class="cm-empty">No conflict on record yet</p>` : ""}`;
  }

  function paint() {
    for (const b of el.querySelectorAll(".cm-item")) b.setAttribute("aria-pressed", b.dataset.tab === tab);
    // у Conflicts меню стискається до рейки з іконками — місце для кімнат
    el.classList.toggle("compact", tab === "conflicts");
    const box = $(".cm-content");
    box.classList.remove("in");
    void box.offsetWidth;
    if (tab === "conflicts") {
      const focal = focalOf(country), c = conflicts(focal);
      box.innerHTML = legend(c);
      // стиль мапи ще вантажиться (старт, зміна фону) — повтор, щойно буде готовий
      try { drawConflicts(c, true, focal); } catch (err) { if (!/not done loading/.test(err.message)) throw err; setTimeout(() => { if (tab === "conflicts") paint(); }, 150); }
      box.querySelectorAll(".cm-hot li").forEach((li) => {
        const e = c.strikes[+li.dataset.i];
        li.addEventListener("mouseenter", () => e._marker?.getElement().classList.add("hl"));
        li.addEventListener("mouseleave", () => e._marker?.getElement().classList.remove("hl"));
        li.addEventListener("click", () => e._marker && focusStrike(e, e._marker));
      });
    } else if (tab === "allies") {
      const a = alliesOf(country);
      box.innerHTML = legendAllies(a);
      drawAllies(a);
    } else {
      clearMap();
      box.innerHTML = tab ? `<p class="cm-empty">Module in preparation — data not connected yet</p>` : "";
    }
    box.classList.toggle("in", !!tab);
  }

  el.addEventListener("click", (e) => {
    const b = e.target.closest(".cm-item");
    if (b) { tab = tab === b.dataset.tab ? null : b.dataset.tab; paint(); }
    if (e.target.closest(".cm-close")) onClose();
  });

  function open(id) {
    const changed = id !== country;
    country = id;
    if (changed) {
      const house = world.houses.find((h) => h.id === id);
      const flag = (house?.code ?? leaders.find((l) => l.id === id)?.flag ?? features.find((f) => f.properties.a3 === id)?.properties.iso2)?.toLowerCase();
      $(".cm-flag").src = flag ? `https://flagcdn.com/${flag}.svg` : "";
      $(".cm-flag").hidden = !flag;
      $(".cm-head h2").textContent = countryName(id, flag);
      tab = null;
      paint();
    }
  }
  // розділ із досьє: малює його дані на мапі (null — прибрати)
  function setTab(t) {
    if (!country) return;
    tab = t;
    paint();
  }
  function close() {
    if (!country) return;
    country = null;
    tab = null;
    el.classList.remove("compact");
    clearMap();
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
  }
  // власна панель прихована — місця зліва не займає
  const width = () => 0;
  // після зміни базової мапи (setStyle) шари зникають — малюємо знову
  function restore() {
    if (country && tab === "conflicts") { const f = focalOf(country); drawConflicts(conflicts(f), false, f); }
    if (country && tab === "allies") drawAllies(alliesOf(country), false);
  }
  // відкрито розділ аналізу — мапа в режимі дослідження: кліки по ній нічого не скидають
  const busy = () => !!(country && tab);
  return { open, close, width, restore, busy, setTab };
}
