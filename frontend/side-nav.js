// Меню розділів — смуга під шапкою: пошук (країни й лідери) і розділи атласу з лічильниками.
// Лічильники — лише з того, що реально є в даних; де даних ще немає, замість числа тире.
import { esc, fmtDate } from "./sections.js";

const I = {
  houses: '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>',
  corporations: '<path d="M4 21V5h8v16M12 9h8v12M7 9h2M7 13h2M7 17h2M15 13h2M15 17h2"/>',
  manpower: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M14.5 14.6c3 .1 5.5 2.4 5.5 5.4"/>',
  conflicts: '<path d="m4 4 9.5 9.5M4 4h3.2L18 14.8M4 4v3.2l10.8 10.8M20 4l-9.5 9.5M20 4h-3.2L6 14.8M20 4v3.2L9.2 18"/>',
  live: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  signals: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  doomsday: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 10v4M12 17v.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
};

export function createSideNav({ world, profiles, summary, leaders, features, countryName, onSelect, onSection = () => {} }) {
  const wars = world.banners.filter((b) => b.kind === "war").length;
  const since = Date.parse(world.at) - 30 * 864e5;
  const recent = world.chronicle.filter((c) => Date.parse(c.date) >= since).length;
  const ITEMS = [
    ["houses", "Houses", "World leaders", world.houses.length],
    ["corporations", "Corporations", "Shadow power", summary.corporations],
    ["manpower", "Manpower", "Population & fighting power", profiles.filter((p) => p.population).length],
    ["conflicts", "Conflicts", "Active wars", wars, "hot"],
    ["live", "Live events", "Last 30 days", recent, "hot"],
    ["signals", "AI signals", "Detected anomalies", null],
    ["doomsday", "Doomsday", "Nuclear balance of power", summary.nuclearStates],
  ];
  // розділи — справжні посилання на свої сторінки (їх бачить пошуковик), а клік у застосунку відкриває режим на мапі
  const PAGE = { houses: "/houses/", corporations: "/corporations/", manpower: "/manpower/", conflicts: "/conflicts/", live: "/live-events/", doomsday: "/doomsday/" };
  const el = document.createElement("nav");
  el.className = "snav";
  el.innerHTML = `<label class="sn-search"><svg viewBox="0 0 24 24">${I.search}</svg>
      <input type="search" placeholder="Search countries, leaders…" aria-label="Search countries and leaders"></label>
    <ul class="sn-results" hidden></ul>
    <ul class="sn-items">${ITEMS.map(([id, t, sub, n, hot]) => `<li><${PAGE[id] ? `a href="${PAGE[id]}"` : "button"} class="sn-item" data-id="${id}">
      <svg viewBox="0 0 24 24">${I[id]}</svg><span><b>${t}</b><small>${sub}</small></span>
      <i class="${hot && n ? "hot" : ""}">${n ?? "—"}</i></${PAGE[id] ? "a" : "button"}></li>`).join("")}</ul>
    <footer class="sn-foot"><span><small>Data</small>${summary.sources} sources</span><span><small>As of</small>${fmtDate(world.at)}</span></footer>`;
  document.body.append(el);

  // пошук: країни з мапи (назви англійською) і лідери; Enter — перший збіг
  const pool = [...new Map([
    ...features.map((f) => [f.properties.a3, { id: f.properties.a3, label: countryName(f.properties.a3), sub: "" }]),
    ...leaders.map((l) => [l.id, { id: l.id, label: countryName(l.id), sub: l.leaderName }]),
  ]).values()];
  const input = el.querySelector("input"), list = el.querySelector(".sn-results");
  const matches = (q) => pool.filter((x) => `${x.label} ${x.sub}`.toLowerCase().includes(q)).slice(0, 6);
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase(), m = q ? matches(q) : [];
    list.hidden = !m.length;
    list.innerHTML = m.map((x) => `<li><button data-id="${x.id}">${esc(x.label)}${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</button></li>`).join("");
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const x = matches(input.value.trim().toLowerCase())[0]; if (x) pick(x.id); }
    if (e.key === "Escape") { input.value = ""; list.hidden = true; }
  });
  const pick = (id) => { input.value = ""; list.hidden = true; input.blur(); onSelect(id); };
  list.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(b.dataset.id); });
  // розділи атласу: Conflicts і Corporations відкривають свої режими (позначку активного дає клас режиму на body);
  // решта — поки лише позначка активного (вміст розділів — наступні кроки)
  el.querySelector(".sn-items").addEventListener("click", (e) => {
    const b = e.target.closest(".sn-item");
    if (!b) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // відкрити сторінку розділу в новій вкладці
    e.preventDefault();
    if (["conflicts", "corporations", "houses", "doomsday", "manpower"].includes(b.dataset.id)) { for (const x of el.querySelectorAll(".sn-item")) x.classList.remove("on"); return onSection(b.dataset.id); }
    for (const x of el.querySelectorAll(".sn-item")) x.classList.toggle("on", x === b && !b.classList.contains("on"));
  });
  return { width: () => 0 };
}
