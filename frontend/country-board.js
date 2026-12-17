// Верхня панель країни — контекстна командна смуга: «яку країну досліджую і що можу з нею зробити».
// Рядок 1 — ідентичність (назад, прапор, назва, дім, лідер, чотири ключові числа з річною зміною, герб дому).
// Рядок 2 — дії, згруповані за змістом (Security · Relations · Society): кожна малює свій шар на мапі;
// активна — підсвічена, повторний клік вимикає. Дії без даних для країни ховаються; модулі без даних — у More з позначкою.
// Аналітика й висновки — у правій панелі (country-detail.js), тут лише ідентичність і дії.
import { ICON, blocRgb, esc } from "./sections.js";

const fmtBig = (n) => (n >= 1e12 ? (n / 1e12).toFixed(2) + "T" : n >= 1e9 ? (n / 1e9).toFixed(1) + "B" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "K" : String(n));

// дії країни: section — розділ аналізу (country-menu.js), layer — шар мапи (населення), brief — розкрити блок довідки праворуч;
// avail — чи є дані саме для цієї країни. На смузі — до двох дій у групі; решта (і ті, що ще в роботі) — у More
const ACTIONS = [
  { id: "conflicts", group: "Security", label: "Conflicts", hint: "War room · fronts, backers, strikes", kind: "section", icon: "conflicts" },
  { id: "military", group: "Security", label: "Military", hint: "Force posture in the brief", kind: "brief", icon: "army" },
  { id: "allies", group: "Relations", label: "Allies", hint: "Bloc & command lines on the map", kind: "section", icon: "allies" },
  { id: "dependencies", group: "Relations", label: "Dependencies", hint: "Network & trade dependencies in the brief", kind: "brief", icon: "deps" },
  { id: "population", group: "Society", label: "Population", hint: "Key cities & population since 1991", kind: "layer", icon: "people" },
  { id: "demographics", group: "Society", label: "Demographics", hint: "Age structure & labour in the brief", kind: "brief", icon: "demo" },
  { id: "economy", group: "Modules", label: "Economy", hint: "GDP, growth & structure in the brief", kind: "brief", icon: "money" },
  { id: "infrastructure", group: "Modules", label: "Infrastructure", hint: "Energy, internet, ports & aviation in the brief", kind: "brief", icon: "infra" },
];
// модулі в роботі — лише в меню More, з позначкою
const PENDING = [["Security", "threats", "Threats"], ["Relations", "trade", "Trade"], ["Society", "elections", "Politics"], ["Modules", "resources", "Resources"], ["Modules", "history", "History"]];
const BRIEF = { military: "force", dependencies: "deps", demographics: "people", economy: "econ", infrastructure: "infra" };
const ICON2 = { ...ICON,
  deps: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.3 11 15.7 7M8.3 13l7.4 4"/>',
  demo: '<path d="M4 20V10M9 20V6M14 20v-8M19 20V4"/>',
  infra: '<path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-5h6v5M9 12h6"/>',
  threats: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 10v4M12 17v.5"/>',
  trade: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
  resources: '<path d="M12 3 4 9l8 12 8-12-8-6Z"/><path d="M4 9h16M12 3v18"/>' };

export function createCountryBoard({ world, alliances, flows, cities, series, wb, leaders, profiles, features, countryName, onClose, onSection, onStat, onBrief = () => {} }) {
  const el = document.createElement("section");
  el.className = "cboard";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<div class="cb-frame">
      <header class="cb-id">
        <button class="cb-back" aria-label="Back to world map (Esc)" title="Back to world map (Esc)"><svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>
        <span class="cb-flagr"><img class="cb-flag" alt=""></span>
        <div class="cb-title"><h2></h2><p></p></div>
        <div class="cb-leader"></div>
        <dl class="cb-figs"></dl>
        <div class="cb-house"></div>
      </header>
      <nav class="cb-acts" aria-label="Country actions"></nav>
    </div>`;
  document.body.append(el);

  const $ = (s) => el.querySelector(s);
  let country = null, active = null, cx = null;
  const ser = (s, id) => (s?.points ?? []).filter((p) => p.actor === id).sort((a, b) => a.year - b.year);
  const yoy = (pts) => (pts.length > 1 ? (pts.at(-1).value - pts.at(-2).value) / pts.at(-2).value : null);
  const delta = (d) => (d == null ? "" : Math.abs(d) < 5e-4 ? `<i>▬ flat YoY</i>` : `<i class="${d < 0 ? "dn" : "up"}">${d < 0 ? "▼" : "▲"} ${Math.abs(d * 100).toFixed(1)}% YoY</i>`);

  // що є для країни: війни, союзи, міста — від цього залежить набір дій і лічильники
  function context(id) {
    const wars = world.banners.filter((b) => b.kind === "war" && (b.a === id || b.b === id)).length;
    const aid = flows.filter((f) => f.to === id || f.from === id).length;
    const bloc = alliances.find((a) => a.members.includes(id));
    const ties = world.banners.filter((b) => b.kind !== "war" && (b.a === id || b.b === id)).length;
    const cs = cities.filter((c) => c.country === id).length, p = profiles.find((x) => x.id === id) ?? {};
    return {
      conflicts: wars || aid ? { n: wars || null, hot: !!wars } : null,
      allies: bloc || ties ? { n: (bloc?.members.length ?? 1) - 1 + ties || null } : null,
      population: cs || ser(series, id).length ? { n: cs || null } : null,
      military: p.armyActive || ser(wb["mil.gdp"], id).length ? {} : null,
      dependencies: ties || ["import.fuel", "import.food", "export.fuel", "export.hitech"].some((s) => ser(wb[s], id).length) ? {} : null,
      demographics: ser(series, id).length ? {} : null,
      economy: ser(wb["gdp.usd"], id).length ? {} : null,
      infrastructure: ["electricity.access", "internet.users", "air.passengers", "port.teu"].some((s) => ser(wb[s], id).length) ? {} : null,
    };
  }

  // чотири числа: населення, ВВП, армія, союзники — з річною зміною, де є ряд
  function figures(id) {
    const p = profiles.find((x) => x.id === id) ?? {};
    const pop = ser(series, id), gdp = ser(wb["gdp.usd"], id), g = gdp.at(-1);
    const bloc = alliances.find((a) => a.members.includes(id));
    const fig = (label, value, sub) => `<div><dt>${label}</dt><dd><b>${value ?? "—"}</b>${sub ?? ""}</dd></div>`;
    return [
      fig("Population", p.population && fmtBig(p.population), delta(yoy(pop))),
      fig("GDP", g ? "$" + fmtBig(g.value) : p.gdpUsdBn && "$" + fmtBig(p.gdpUsdBn * 1e9), delta(yoy(gdp))),
      fig("Army", p.armyActive && fmtBig(p.armyActive), p.armyReserve ? `<i>+${fmtBig(p.armyReserve)} reserve</i>` : ""),
      fig("Bloc", bloc ? esc(bloc.label.replace(/^House of the /, "")) : "Non-aligned", bloc ? `<i>${bloc.members.length} members</i>` : ""),
    ].join("");
  }

  function actions(id) {
    const ctx = context(id), avail = ACTIONS.filter((a) => ctx[a.id]);
    const G = ["Security", "Relations", "Society", "Modules"];
    // на смузі — перші дві доступні дії групи (у Modules — одна, поруч More); решта — у меню More, згруповано
    const shown = new Set(G.flatMap((g) => avail.filter((a) => a.group === g).slice(0, g === "Modules" ? 1 : 2).map((a) => a.id)));
    const btn = (a) => `<button class="cb-act" data-act="${a.id}" aria-pressed="false" title="${a.hint}"><svg viewBox="0 0 24 24">${ICON2[a.icon]}</svg><span>${a.label}</span>
          ${ctx[a.id].n ? `<i class="${ctx[a.id].hot ? "hot" : ""}">${ctx[a.id].n}</i>` : ""}</button>`;
    const extra = G.map((g) => [g, avail.filter((a) => a.group === g && !shown.has(a.id)), PENDING.filter(([pg]) => pg === g)]).filter(([, a, p]) => a.length || p.length);
    return G.filter((g) => g !== "Modules" && avail.some((a) => a.group === g && shown.has(a.id))).map((g) => `<div class="cb-grp"><small>${g}</small><div>${avail.filter((a) => a.group === g && shown.has(a.id)).map(btn).join("")}</div></div>`).join("")
      + `<div class="cb-grp cb-more"><small>Modules</small><div>${avail.filter((a) => a.group === "Modules" && shown.has(a.id)).map(btn).join("")}
        <button class="cb-act cb-more-btn" aria-expanded="false" aria-haspopup="true"><svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg><span>More</span></button>
        <ul class="cb-menu" hidden>${extra.map(([g, a, p]) => `<li class="h">${g}</li>${a.map((x) => `<li><button data-act="${x.id}" title="${x.hint}"><svg viewBox="0 0 24 24">${ICON2[x.icon]}</svg>${x.label}</button></li>`).join("")}
          ${p.map(([, k, t]) => `<li class="off"><svg viewBox="0 0 24 24">${ICON2[k]}</svg>${t}<em>soon</em></li>`).join("")}`).join("")}</ul></div></div>
      <p class="cb-hint"></p>`;
  }

  // одна активна дія: розділ аналізу або шар мапи
  function setActive(id) {
    // дія-довідка: нічого не вмикає на мапі — розкриває потрібний блок у правій панелі
    const br = ACTIONS.find((a) => a.id === id && a.kind === "brief");
    if (br) { if (active) setActive(null); const m = $(".cb-menu"); if (m) m.hidden = true; return onBrief(BRIEF[id]); }
    const prev = ACTIONS.find((a) => a.id === active), next = ACTIONS.find((a) => a.id === id);
    if (prev?.kind === "section" && next?.kind !== "section") onSection(null);
    if (prev?.kind === "layer" && prev.id !== id) onStat(prev.id, false);
    active = id;
    if (next?.kind === "section") onSection(id);
    if (next?.kind === "layer") onStat(id, true);
    paint();
  }
  function paint() {
    for (const b of el.querySelectorAll(".cb-act[data-act]")) b.setAttribute("aria-pressed", b.dataset.act === active);
    const a = ACTIONS.find((x) => x.id === active);
    if ($(".cb-hint")) $(".cb-hint").innerHTML = a ? `<b>${a.label}</b> ${a.hint}<kbd>click again to exit</kbd>` : "Select an action to explore it on the map";
    el.classList.toggle("acting", !!a);
  }
  // висота панелі — у CSS-змінну: під нею стають кімнати Conflicts і кнопки зуму
  function syncHeight() {
    requestAnimationFrame(() => document.body.style.setProperty("--board-h", `${country ? el.offsetHeight + 12 : 0}px`));
  }
  el.addEventListener("click", (e) => {
    if (e.target.closest(".cb-back")) return cx ? setActive(null) : onClose();
    if (cx) {
      const t = e.target.closest("[data-ctab]"), w = e.target.closest("[data-war]");
      if (t) cx.onTab(t.dataset.ctab);
      if (w) cx.onWar(w.dataset.war);
      if (e.target.closest(".cb-exit")) setActive(null);
      return;
    }
    const more = e.target.closest(".cb-more-btn"), menu = $(".cb-menu");
    if (more) { menu.hidden = !menu.hidden; more.setAttribute("aria-expanded", !menu.hidden); return; }
    const b = e.target.closest(".cb-act[data-act],.cb-menu [data-act]");
    if (b) setActive(active === b.dataset.act ? null : b.dataset.act);
  });
  addEventListener("click", (e) => { const m = el.querySelector(".cb-menu"); if (m && !m.hidden && !e.target.closest(".cb-more")) m.hidden = true; });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && country) { if (cx) setActive(null); else onClose(); } });

  function open(id) {
    const wasOpen = !!country;
    if (active && id !== country) setActive(null); // нова країна — без дії попередньої
    country = id;
    const house = world.houses.find((h) => h.id === id), lead = leaders.find((l) => l.id === id);
    const flag = (house?.code ?? lead?.flag ?? features.find((f) => f.properties.a3 === id)?.properties.iso2)?.toLowerCase();
    const bloc = alliances.find((a) => a.members.includes(id));
    const head = $(".cb-id");
    head.classList.remove("in");
    void head.offsetWidth;
    $(".cb-flag").src = flag ? `https://flagcdn.com/${flag}.svg` : "";
    $(".cb-flag").hidden = !flag;
    $(".cb-title h2").textContent = countryName(id, flag);
    $(".cb-title h2").title = countryName(id, flag);
    $(".cb-title p").textContent = bloc?.label ?? "Non-aligned";
    el.style.setProperty("--sel", `rgb(${blocRgb(alliances, id).join(",")})`);
    $(".cb-leader").innerHTML = lead ? `<img src="${esc(lead.image)}" alt=""><span><small>${esc(lead.role || "Leader")}</small><b>${esc(lead.leaderName)}</b></span>` : "";
    $(".cb-figs").innerHTML = figures(id);
    const crest = { eagle: "assets/houses/eagle.webp", dragon: "assets/houses/dragon.webp" }[bloc?.id];
    $(".cb-house").innerHTML = crest ? `<img src="${crest}" alt="" title="${esc(bloc.label)}">` : "";
    $(".cb-acts").innerHTML = actions(id);
    paint();
    head.classList.add("in");
    syncHeight();
    if (!wasOpen) {
      el.classList.add("open");
      el.setAttribute("aria-hidden", "false");
      document.body.classList.add("board-open");
    }
  }
  function close() {
    if (!country) return;
    if (active) setActive(null);
    country = null;
    syncHeight();
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
    document.body.classList.remove("board-open");
  }
  // режим конфлікту: шапка стає контекстом конфлікту (сторони, статус, роки), рядок дій — розділи конфлікту й перемикач війн
  function conflict(ctx) {
    cx = ctx;
    el.classList.toggle("cx", !!ctx);
    if (!country) return;
    const flagOf = (id) => (world.houses.find((h) => h.id === id)?.code ?? leaders.find((l) => l.id === id)?.flag ?? features.find((f) => f.properties.a3 === id)?.properties.iso2)?.toLowerCase();
    if (!ctx) {
      $(".cb-cx")?.remove();
      $(".cb-acts").innerHTML = actions(country);
      paint();
      syncHeight();
      return;
    }
    const side = (ids, cls) => `<span class="cb-side ${cls}">${ids.map((id) => `<img src="https://flagcdn.com/${flagOf(id)}.svg" alt="">`).join("")}<b>${ids.map((id) => esc(countryName(id))).join(" &amp; ")}</b></span>`;
    let box = $(".cb-cx");
    if (!box) { box = document.createElement("div"); box.className = "cb-cx"; $(".cb-id").insertBefore(box, $(".cb-flagr")); }
    box.innerHTML = `${side(ctx.left, "l")}<i class="cb-vs">vs</i>${side(ctx.right, "r")}<span class="cb-cxsub"><i class="cb-live"></i>${esc(ctx.sub)}</span>`;
    // перемикач конфліктів — першим і помітним: вкладки-картки з прапорами, статусом і тривалістю
    $(".cb-acts").innerHTML = `${ctx.wars.length > 1 ? `<div class="cb-grp cb-theatre"><small><svg viewBox="0 0 24 24"><path d="M4 8h14l-4-4M20 16H6l4 4"/></svg>Active conflicts · ${ctx.wars.length}</small><div role="tablist">${ctx.wars.map((w, i) => `<button class="cb-war" role="tab" data-war="${w.key}" aria-selected="${w.on}" title="${w.on ? "" : `Switch to ${esc(w.label)} · key ${i + 1}`}">
        <span class="cb-wf">${[w.victim, ...w.aggressors].map((id) => `<img src="https://flagcdn.com/${flagOf(id)}.svg" alt="">`).join("")}</span>
        <span class="cb-wt"><b>${esc(countryName(w.victim))} <s>vs</s> ${esc(countryName(w.aggressors[0]))}${w.aggressors.length > 1 ? ` +${w.aggressors.length - 1}` : ""}</b><em><i class="cb-wd ${w.tone}"></i>${w.dur}</em></span><kbd>${i + 1}</kbd></button>`).join("")}</div></div>` : ""}
      <div class="cb-grp"><small>Conflict intelligence</small><div>${ctx.tabs.map(([id, t, ready]) => `<button class="cb-act" data-ctab="${id}" aria-pressed="${id === ctx.active}"${ready ? "" : ` disabled title="Coming soon"`}>${t}</button>`).join("")}</div></div>
      <button class="cb-exit" title="Back to country intelligence">Exit conflict mode<kbd>Esc</kbd></button>`;
    syncHeight();
  }
  // шар увімкнули ззовні (клік по населенню в правій панелі) — позначити дію активною
  function markLayer(id, on) {
    if (on && active !== id) { if (ACTIONS.find((a) => a.id === active)?.kind === "section") onSection(null); active = id; }
    if (!on && active === id) active = null;
    if (country) paint();
  }
  // скільки місця згори займає відкрита панель (для кадру камери); чи відкритий розділ аналізу
  return { open, close, markLayer, conflict, act: (id) => setActive(id), height: () => (country ? el.offsetHeight + 12 : 0), contains: (node) => el.contains(node),
    busy: () => ACTIONS.find((a) => a.id === active)?.kind === "section" };
}
