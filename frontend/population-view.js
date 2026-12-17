// Шар «Населення» (клік по плитці Population у досьє): ключові міста країни на мапі — пульсуючі «маяки» за чисельністю з підписами,
// (динаміка населення — у бічній панелі). Закриття досьє чи інша країна — шар зникає з мапи.
import { esc } from "./sections.js";

const big = (n) => (n >= 1e9 ? (n / 1e9).toFixed(2) + "B" : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 1 : 2) + "M" : Math.round(n / 1e3) + "K");

// insets() — місце, зайняте панелями ({top,left,right}); boundsOf(id) — рамка країни
export function createPopulationView({ map, cities, insets, boundsOf }) {
  let markers = [], current = null;
  // маяки зменшуються при віддаленні: --pk від 0.4 (огляд) до 1 (zoom 5.5+)
  const scale = () => map.getContainer().style.setProperty("--pk", Math.min(1, Math.max(0.4, (map.getZoom() - 1.5) / 4)).toFixed(3));

  // підписи не накладаються ні між собою, ні з портретами лідерів: від найбільшого міста до найменшого шукаємо найближче вільне місце —
  // над променем, праворуч чи ліворуч від нього (як прапорець), і лише потім вище. Позиції рахуємо від одного виміру, без повторних reflow
  const hit = (r, o) => r.left < o.right + 3 && r.right > o.left - 3 && r.top < o.bottom + 3 && r.bottom > o.top - 3;
  function dodge() {
    const placed = [...document.querySelectorAll(".lord")].filter((l) => l.style.display !== "none").map((l) => l.getBoundingClientRect());
    const beams = markers.filter((m) => m._pop).sort((a, b) => b._pop - a._pop).map((m) => m.getElement());
    for (const el of beams) el.style.setProperty("--up", "0px"), (el.firstChild.style.translate = "");
    const base = beams.map((el) => el.firstChild.getBoundingClientRect());
    beams.forEach((el, i) => {
      const b = base[i], side = b.width / 2 + 5;
      let best = { up: 0, dx: 0 };
      search: for (let up = 0; up <= 240; up += 14) for (const dx of [0, side, -side]) {
        const r = { left: b.left + dx, right: b.right + dx, top: b.top - up, bottom: b.bottom - up };
        if (!placed.some((o) => hit(r, o))) { best = { up, dx, r }; break search; }
      }
      placed.push(best.r ?? b);
      el.style.setProperty("--up", `${best.up}px`);
      el.firstChild.style.translate = best.dx ? `${best.dx}px 0` : "";
    });
  }

  function clear() {
    for (const m of markers) m.remove();
    markers = [];
    map.off("zoom", scale);
    map.off("render", dodge);
  }

  function show(id) {
    clear();
    current = id;
    const cs = cities.filter((c) => c.country === id);
    // міста: «маяк» на кожне місто — пульсуючі кільця, що лежать на мапі (нахил разом з нею), і промінь з підписом;
    // розмір кілець і висота променя ∝ √населення
    if (cs.length) scale(), map.on("zoom", scale), map.on("render", dodge);
    for (const [n, c] of cs.entries()) {
      const s = Math.sqrt(c.population / 1e6), delay = `${-(n * 0.37) % 2.4}s`;
      const ground = document.createElement("div");
      ground.className = "pop-ring";
      ground.style.cssText = `--d:${Math.min(130, 26 + 24 * s).toFixed(0)}px;--dl:${delay}`;
      ground.innerHTML = "<i></i><i></i><b></b>";
      const el = document.createElement("div");
      el.className = "pop-beam";
      el.style.cssText = `--h:${Math.min(90, 18 + 18 * s).toFixed(0)}px;--dl:${delay}`;
      el.innerHTML = `<div class="pop-lbl"><b>${esc(c.name)}</b><span>${big(c.population)}</span></div><em></em>`;
      const beam = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([c.lon, c.lat]).addTo(map);
      beam._pop = c.population;
      markers.push(new maplibregl.Marker({ element: ground, pitchAlignment: "map", rotationAlignment: "map" }).setLngLat([c.lon, c.lat]).addTo(map), beam);
    }
    dodge();
    const b = boundsOf(id), i = insets();
    if (b) map.fitBounds(b, { padding: { top: i.top + 20, left: i.left + 30, right: i.right + 30, bottom: 60 },
      maxZoom: 6, duration: 900, essential: true });
  }
  function hide() {
    if (!current) return;
    current = null;
    clear();
  }
  return { show, hide, isOn: (id) => current === id, restore: () => { if (current) show(current); } };
}
