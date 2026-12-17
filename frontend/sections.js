// Спільне для дошки й бічного меню: іконки (24×24, лише контур), розділи аналітики, типи зв'язків, утиліти.
export const ICON = {
  alliances: '<circle cx="8.5" cy="12" r="5"/><circle cx="15.5" cy="12" r="5"/>',
  allies: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="M12 7v4m0 0-5.6 5.4M12 11l5.6 5.4"/>',
  founded: '<path d="M6 21V4M6 4h11l-2 3.5L17 11H6"/>',
  money: '<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6M5 10v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-4M5 14v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-4"/>',
  conflicts: '<path d="m4 4 9.5 9.5M4 4h3.2L18 14.8M4 4v3.2l10.8 10.8M20 4l-9.5 9.5M20 4h-3.2L6 14.8M20 4v3.2L9.2 18M14 17l3 3M10 17l-3 3"/>',
  people: '<circle cx="12" cy="8" r="3"/><circle cx="5.5" cy="9.5" r="2.3"/><circle cx="18.5" cy="9.5" r="2.3"/><path d="M6.5 19c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2M2 18.5c0-2.2 1.6-3.9 3.6-3.9M22 18.5c0-2.2-1.6-3.9-3.6-3.9"/>',
  army: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6L12 3Z"/>',
  history: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5M12 6.5C14 5 17 4.5 20.5 5v13c-3.5-.5-6.5 0-8.5 1.5M12 6.5v13"/>',
  conspiracy: '<path d="M12 3.5 21 19.5H3L12 3.5Z"/><path d="M8.2 14c1-1.4 2.3-2.1 3.8-2.1s2.8.7 3.8 2.1c-1 1.4-2.3 2.1-3.8 2.1S9.2 15.4 8.2 14Z"/><circle cx="12" cy="14" r=".9"/>',
  elections: '<path d="M4 11h16v9H4zM8 11V5.5l6.5-1.5 1.5 7M9 15h6"/>',
};
export const TABS = [
  ["money", "Money", "Financial flows"],
  ["conflicts", "Conflicts", "Active conflicts"],
  ["allies", "Allies", "Blocs & command lines"],
  ["people", "People", "Leaders & society"],
  ["army", "Army", "Military assets"],
  ["history", "History", "Event chronicle"],
  ["conspiracy", "Conspirology", "Hidden agendas"],
  ["elections", "Elections", "Political cycles"],
];
export const KIND = { war: "War", alliance: "Alliance", partnership: "Partnership", agreement: "Agreement" };
// адреса для URL (так само в scripts/build-seo.mjs): «Türkiye» → «turkiye», «United States» → «united-states»
export const slug = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const fmtDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
// колір виділення країни за блоком: Dragon — червоний, Atlantic (Eagle) — синій, нейтрали й поза блоками — білий
export const BLOC_RGB = { dragon: [255, 46, 67], eagle: [56, 150, 255], neutral: [235, 240, 245] };
export const blocRgb = (alliances, id) => BLOC_RGB[alliances.find((a) => a.members.includes(id))?.id] ?? BLOC_RGB.neutral;
