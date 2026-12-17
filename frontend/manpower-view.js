// Режим Manpower — людський ресурс і військова сила домів і країн: хто має більше людей і хто може воювати довше.
// Знизу — зведення домів (населення, активні, резерв, чоловіки 15–64 — оцінка мобілізаційного потенціалу), клік по дому — фокус;
// під портретами — активні сили й населення; клік по країні — досьє з порівнянням із середнім по дому й по атласу.
// Дані: профілі країн (населення, активні, резерв) і вікова структура World Bank; чого немає — тире.
import { esc } from "./sections.js";

const RGB = { eagle: [56, 150, 255], dragon: [255, 46, 67], neutral: [216, 224, 234] };
const big = (n) => (n >= 1e9 ? (n / 1e9).toFixed(2) + "B" : n >= 1e6 ? (n / 1e6).toFixed(n >= 1e8 ? 0 : 1) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "K" : String(Math.round(n)));

export function createManpowerView({ map, alliances, leaders, lords, profiles, wb, countryName, insetsBase, onActive }) {
  const bar = document.createElement("section"), card = document.createElement("aside");
  bar.className = "nk-bar mp-bar"; card.className = "nk-card mp-card";
  document.body.append(bar, card);
  let on = false, focus = null, sel = null;

  const P = profiles.filter((p) => p.population);
  const prof = (id) => P.find((p) => p.id === id);
  const houseOf = (id) => alliances.find((a) => a.members.includes(id))?.id ?? "neutral";
  const lastWb = (s, id) => (wb[s]?.points ?? []).filter((p) => p.actor === id).sort((a, b) => a.year - b.year).at(-1)?.value;
  // оцінка мобілізаційного потенціалу: чоловіки 15–64 ≈ половина населення робочого віку (вікова структура World Bank)
  const men = (id) => { const p = prof(id), a0 = lastWb("age.0_14", id), a65 = lastWb("age.65", id);
    return p && a0 != null && a65 != null ? (p.population * (100 - a0 - a65)) / 100 / 2 : null; };
  const sum = (ids, f) => ids.reduce((s, id) => s + (f(id) ?? 0), 0);
  const per1k = (id) => { const p = prof(id); return p?.armyActive ? (p.armyActive / p.population) * 1000 : null; };

  function houses() {
    return ["eagle", "dragon", "neutral"].map((h) => { const ids = P.map((p) => p.id).filter((id) => houseOf(id) === h);
      return { h, label: alliances.find((a) => a.id === h)?.label.replace(/^House of the /, "") ?? "Neutral", ids,
        pop: sum(ids, (id) => prof(id).population), act: sum(ids, (id) => prof(id).armyActive), res: sum(ids, (id) => prof(id).armyReserve), men: sum(ids, men) }; });
  }

  // ── зведення: світ атласу · Eagle vs Dragon · три доми
  function renderBar() {
    const H = houses(), T = { pop: sum(H, (x) => x.pop), act: sum(H, (x) => x.act), res: sum(H, (x) => x.res), men: sum(H, (x) => x.men) };
    const [e, d] = H, pc = (v, t) => (t ? ((v / t) * 100).toFixed(0) : "0");
    const cell = (k, x) => `<div><dt>${{ pop: "Population", act: "Active military", res: "Reserve", men: "Men 15–64 · est." }[k]}</dt>
      <dd><b>${big(x[k])}</b><em>${pc(x[k], T[k])}%</em></dd><span class="mp-bar-s"><i style="width:${pc(x[k], T[k])}%"></i></span></div>`;
    bar.innerHTML = `<div class="nk-p mp-p">
        <section class="mp-sum"><small>ATLAS states · ${P.length}</small><b>${big(T.act)}</b><span class="nk-unit">active military</span>
          <dl><div><dt>Population</dt><dd>${big(T.pop)}</dd></div><div><dt>Reserve</dt><dd>${big(T.res)}</dd></div></dl>
          <p class="mp-ratio"><small>Atlantic : Dragon</small><span>Active <b>${(e.act / (d.act || 1)).toFixed(2)} : 1</b></span><span>People <b>${(e.pop / (d.pop || 1)).toFixed(2)} : 1</b></span></p></section>
        ${H.map((x) => `<button class="mp-h${focus === x.h ? " on" : ""}${focus && focus !== x.h ? " dim" : ""}" data-house="${x.h}" style="--h:rgb(${RGB[x.h]})">
          <header><i></i><b>${esc(x.label)}</b><em>${x.ids.length} states</em></header><dl>${["act", "pop", "res", "men"].map((k) => cell(k, x)).join("")}</dl></button>`).join("")}
      </div>
      <p class="nk-src"><b class="mp-key">Map: active military · <i>population</i></b> · population, active &amp; reserve forces — ATLAS country profiles (IISS / open sources) · men 15–64 — estimate from World Bank age structure</p>`;
  }

  // ── досьє країни: сили, мобілізаційний потенціал, щільність, порівняння з домом і атласом
  function renderCard(id) {
    const p = prof(id);
    if (!p) { card.classList.remove("on"); sel = null; return; }
    const h = houseOf(id), mates = P.map((x) => x.id).filter((x) => houseOf(x) === h), ld = leaders.find((l) => l.id === id);
    const avg = (ids) => { const a = sum(ids, (x) => prof(x).armyActive), q = sum(ids, (x) => prof(x).population); return q ? (a / q) * 1000 : null; };
    const me = per1k(id), hAvg = avg(mates), wAvg = avg(P.map((x) => x.id)), m = men(id);
    const cmp = (v, ref, label) => (v != null && ref ? `<li><span>${label}</span><b>${ref.toFixed(1)}</b><em class="${v >= ref ? "up" : "dn"}">${v >= ref ? "▲" : "▼"} ×${(v >= ref ? v / ref : ref / v).toFixed(1)}</em></li>` : "");
    card.style.setProperty("--h", `rgb(${RGB[h]})`);
    card.innerHTML = `<header>${ld ? `<img src="${esc(ld.image)}" alt="">` : ""}<div><small>Manpower</small><h3>${esc(countryName(id))}</h3></div>
        <button class="nk-x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
      <div class="nk-total"><b>${p.armyActive ? big(p.armyActive) : "—"}</b><span>active<br>military</span></div>
      <dl class="nk-dl"><div><dt>Population</dt><dd>${big(p.population)}</dd></div><div><dt>Reserve</dt><dd>${p.armyReserve ? big(p.armyReserve) : "—"}</dd></div>
        <div><dt>Men 15–64</dt><dd>${m ? big(m) : "—"}</dd></div></dl>
      <dl class="nk-dl two"><div><dt>Military / 1,000</dt><dd>${me != null ? me.toFixed(1) : "—"}</dd></div>
        <div><dt>Total in uniform</dt><dd>${p.armyActive ? big(p.armyActive + (p.armyReserve ?? 0)) : "—"}</dd></div></dl>
      ${me != null ? `<ul class="mp-cmp"><li class="h"><span>Military per 1,000 vs</span><span>avg</span><span>this state</span></li>${cmp(me, hAvg, `${h === "neutral" ? "Non-aligned" : esc(alliances.find((a) => a.id === h)?.label ?? h)} avg`)}${cmp(me, wAvg, "ATLAS avg")}</ul>` : ""}
      <p class="nk-src">≈ open-source estimates · men 15–64 estimated from World Bank age structure</p>`;
    card.classList.add("on");
  }

  // ── мапа: фокус дому — його члени підсвічені, решта притемнена
  const IDS = ["mp-dim", "mp-fill", "mp-edge"];
  function clearMap() { for (const id of IDS) if (map.getLayer(id)) map.removeLayer(id); }
  function draw() {
    clearMap();
    const b = map.getLayer("sel-comet-glow") ? "sel-comet-glow" : undefined, none = ["in", ["get", "a3"], ["literal", []]];
    map.addLayer({ id: "mp-dim", type: "fill", source: "ne", filter: none, paint: { "fill-color": "#02050a", "fill-opacity": 0.5 } }, b);
    map.addLayer({ id: "mp-fill", type: "fill", source: "ne", filter: none, paint: { "fill-color": "#fff", "fill-opacity": 0.07 } }, b);
    map.addLayer({ id: "mp-edge", type: "line", source: "ne", filter: none, paint: { "line-color": "#fff", "line-width": 0.8, "line-opacity": 0.7 } }, b);
    applyFocus();
  }
  function applyFocus() {
    const ids = focus ? alliances.find((a) => a.id === focus)?.members ?? [] : [];
    if (map.getLayer("mp-fill")) {
      const f = ["in", ["get", "a3"], ["literal", ids]];
      map.setFilter("mp-dim", focus ? ["!", f] : ["in", ["get", "a3"], ["literal", []]]);
      map.setFilter("mp-fill", f); map.setFilter("mp-edge", f);
      map.setPaintProperty("mp-fill", "fill-color", `rgb(${RGB[focus] ?? RGB.neutral})`); map.setPaintProperty("mp-edge", "line-color", `rgb(${RGB[focus] ?? RGB.neutral})`);
    }
    for (const l of lords) l.el.classList.toggle("hv-dim", !!focus && houseOf(l.id) !== focus);
  }
  // таблички під портретами: активні сили (головне) + населення
  function huds(show) {
    for (const l of lords) {
      l.el.querySelector(".nk-hud")?.remove();
      const p = prof(l.id); if (!show || !p) continue;
      const d = document.createElement("span");
      d.className = "nk-hud";
      d.title = `${countryName(l.id)} · active military ${p.armyActive ? big(p.armyActive) : "—"} · population ${big(p.population)}`;
      d.innerHTML = `<b>${p.armyActive ? big(p.armyActive) : "—"}</b><i>${big(p.population)}</i>`;
      l.el.append(d);
    }
  }

  bar.addEventListener("click", (e) => {
    const h = e.target.closest("[data-house]"); if (!h) return;
    focus = focus === h.dataset.house ? null : h.dataset.house; renderBar(); applyFocus();
    const ids = focus ? alliances.find((a) => a.id === focus).members.filter((x) => lords.some((l) => l.id === x)) : null;
    onActive(new Set(ids ?? P.map((p) => p.id)));
  });
  card.addEventListener("click", (e) => { if (e.target.closest(".nk-x")) { card.classList.remove("on"); sel = null; } });

  return {
    open() {
      if (on) return;
      on = true; focus = null; sel = null;
      document.body.classList.add("manpower-mode"); bar.classList.add("on");
      renderBar(); huds(true); onActive(new Set(P.map((p) => p.id)));
      const go = () => { try { draw(); } catch (err) { if (!/not done loading/.test(err.message)) throw err; setTimeout(() => on && go(), 150); } };
      go();
      const b = insetsBase();
      // кадр — над зведенням: від США до Японії, від Сахелю до Скандинавії
      // той самий кадр з нахилом (fitBounds в index.html рахує кадр на пласкій мапі й приймає pitch)
      map.fitBounds([[-105, 10], [145, 62]], { padding: { top: 30, left: b.left + 30, right: 40, bottom: bar.offsetHeight + 30 }, pitch: 45, duration: 1400, essential: true });
    },
    close() {
      if (!on) return;
      on = false; focus = null; clearMap(); huds(false);
      for (const l of lords) l.el.classList.remove("hv-dim");
      document.body.classList.remove("manpower-mode"); bar.classList.remove("on"); card.classList.remove("on"); onActive(null);
    },
    active: () => on,
    // клік по країні в режимі: є профіль — досьє; інакше — закрити досьє
    click(id) { sel = prof(id) ? id : null; renderCard(id); },
    escape() { if (sel) { card.classList.remove("on"); sel = null; } else if (focus) { focus = null; renderBar(); applyFocus(); onActive(new Set(P.map((p) => p.id))); } else this.close(); },
    restore() { if (on) draw(); },
  };
}
