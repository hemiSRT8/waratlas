// Режим Corporate Intelligence: корпорація як глобальний актор.
// Список — щільна база (ранг, галузь, штаб, капіталізація, виручка, країни, штат, охоплення, значущість, експозиція)
// над мапою зі штабами; деталь — контекстна смуга згори, бриф ліворуч (профіль, продукти, слід, фінанси),
// праворуч — значущість, зв'язки, ланцюг постачання, ризики, аналіз, джерела; знизу — позиція на ринку, події, регіони,
// продукти. На мапі (шари MapLibre): присутність по країнах, об'єкти за типом, лінії від штабу до об'єктів і до партнерів.
// Усі оцінки — правила над даними з джерел (позначені як ATLAS composite / assessment), без вигаданих чисел.
import { esc, fmtDate } from "./sections.js";

const IND = { technology: "Technology", energy: "Energy", finance: "Finance", defense: "Defense", pharma: "Pharma", telecom: "Telecom",
  automotive: "Automotive", ai: "AI labs", semiconductors: "Semiconductors", food: "Food", logistics: "Logistics", media: "Media", mining: "Mining", industrial: "Industrial", consumer: "Consumer" };
const KIND = { hq: ["Headquarters", "#ffffff"], rnd: ["R&D centre", "#3fc9ff"], production: ["Production", "#ffb347"], refinery: ["Refinery", "#ff8a4c"],
  field: ["Field", "#f0cf8a"], terminal: ["Terminal", "#ffd27a"], datacenter: ["Data centre", "#9b8cff"], office: ["Office", "#5fe0b0"] };
const REL = { owner: "Owner", subsidiary: "Subsidiary", partner: "Partner", supplier: "Supplier", customer: "Customer", competitor: "Competitor", investee: "Investment", government: "Government" };
const REGION_C = { "North America": "#3fc9ff", Europe: "#2b8fd6", "Asia-Pacific": "#ffb347", "Middle East": "#f0cf8a", "South Asia": "#ff8a4c",
  "Russia & CIS": "#ff4a5c", Africa: "#5fe0b0", "Latin America": "#9b8cff" };
// потоки компанії (ручні дані): тип → колір і підпис
const FLOW = { lng: ["LNG", [255, 179, 71]], oil: ["Crude oil", [240, 207, 138]], fuel: ["Fuels", [255, 138, 76]], chips: ["Chips", [95, 224, 176]],
  memory: ["Memory", [155, 140, 255]], compute: ["AI compute", [63, 201, 255]], cloud: ["Cloud", [143, 220, 255]], restricted: ["Restricted", [255, 74, 92]] };
function flowPulse(p, [r, g, b], n = 2, tail = 0.25) {
  const stops = [];
  for (let i = 0; i <= 50; i++) { const x = i / 50; let v = 0.22;
    for (let k = 0; k < n; k++) { const d = ((p + k / n - x) % 1 + 1) % 1; if (d < tail) v = Math.max(v, 0.22 + 0.78 * (1 - d / tail) ** 2); }
    stops.push(x, `rgba(${r},${g},${b},${v.toFixed(3)})`); }
  return ["interpolate", ["linear"], ["line-progress"], ...stops];
}
// колір галузі — тонкий акцент у колонці Sector
const ICOL = { technology: "#9b8cff", ai: "#c9b8ff", semiconductors: "#5fe0b0", energy: "#ffb347", finance: "#3fc9ff", telecom: "#4fd1c5",
  automotive: "#ff8a4c", industrial: "#f0cf8a", consumer: "#ff7eb6" };
// дім корпорації (corp_house): колір — як у блоків на мапі
const HOUSE = { west: ["Atlantic Accords", "#3896ff"], china: ["Dragon Pact", "#ff2e43"], energy: ["Oil", "#e0c34a"], neutral: ["Neutral", "#d8e0ea"] };
const houseTag = (h) => `<span class="co-house" style="--h:${HOUSE[h]?.[1] ?? "#8fa6bd"}"><i></i>${HOUSE[h]?.[0] ?? "—"}</span>`;
const TABS = [["overview", "Overview"], ["operations", "Operations"], ["relations", "Relations"], ["products", "Products"], ["news", "News"], ["analysis", "Analysis"]];
const bn = (v) => (v == null ? "—" : v >= 1000 ? `$${(v / 1000).toFixed(2)}T` : `$${v >= 100 ? v.toFixed(0) : v.toFixed(1)}B`);
const num = (n) => (n == null ? "—" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "K" : String(n));
const logo = (c) => `<img class="co-logo" src="https://icons.duckduckgo.com/ip3/${esc(c.domain)}.ico" alt="" loading="lazy">`;

export function createCorpIntel({ map, world, corps, alliances, leaders, features, countryName, insetsBase, onActive, stocksUrl }) {
  const bar = document.createElement("header"), list = document.createElement("section"), brief = document.createElement("aside"),
    right = document.createElement("aside"), strip = document.createElement("section"), legend = document.createElement("div");
  bar.className = "co-bar"; list.className = "co-list"; brief.className = "ci-brief co-brief"; right.className = "ci-actors co-right";
  strip.className = "ci-strip co-strip"; legend.className = "ci-legend co-legend";
  document.body.append(list, brief, right, strip, legend, bar);
  let mode = null, C = null, tab = "overview", q = "", ind = "all", hs = "all", folded = false, popup = null, hover = null;
  const hidden = new Set();

  // ── похідні метрики
  const byId = (id) => corps.find((c) => c.id === id);
  const countries = (c) => [...new Set(c.sites.map((s) => s.country))];
  const flag = (a3) => { const iso = (world.houses.find((h) => h.id === a3)?.code ?? leaders.find((l) => l.id === a3)?.flag ?? features.find((f) => f.properties.a3 === a3)?.properties.iso2)?.toLowerCase();
    return iso ? `<img class="ci-flag xs" src="https://flagcdn.com/${iso}.svg" alt="">` : ""; };
  const capOf = (a3) => { const l = leaders.find((x) => x.id === a3); if (l) return [l.longitude, l.latitude];
    const f = features.find((x) => x.properties.a3 === a3); if (!f) return null;
    const g = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates], r = g.reduce((a, b) => (b[0].length > a[0].length ? b : a))[0];
    return [(Math.min(...r.map((p) => p[0])) + Math.max(...r.map((p) => p[0]))) / 2, (Math.min(...r.map((p) => p[1])) + Math.max(...r.map((p) => p[1]))) / 2]; };
  const lg = (v, all) => { const xs = all.filter((x) => x > 0); if (!(v > 0) || xs.length < 2) return null;
    const lo = Math.log10(Math.min(...xs)), hi = Math.log10(Math.max(...xs)); return Math.max(0, Math.min(10, ((Math.log10(v) - lo) / (hi - lo || 1)) * 10)); };
  // значущість ATLAS: капітал, масштаб виручки, географія, мережа — кожне 0…10 у межах бази, загальне — середнє наявних
  function score(c) {
    const axes = {
      capital: lg(c.marketCapBn, corps.map((x) => x.marketCapBn)),
      scale: lg(c.revenueBn, corps.map((x) => x.revenueBn)),
      footprint: lg(countries(c).length, corps.map((x) => countries(x).length)),
      network: lg(c.links.length, corps.map((x) => x.links.length)),
    };
    const v = Object.values(axes).filter((x) => x != null);
    return { axes, total: v.length ? v.reduce((a, b) => a + b, 0) / v.length : null };
  }
  const ranked = () => [...corps].sort((a, b) => (b.revenueBn ?? -1) - (a.revenueBn ?? -1));
  const rank = (c) => ranked().indexOf(c) + 1;
  const indRank = (c) => ranked().filter((x) => x.industry === c.industry).indexOf(c) + 1;
  const atWar = (a3) => world.banners.some((b) => b.kind === "war" && (b.a === a3 || b.b === a3));
  const sanctioned = (id) => !!byId(id)?.sanctions;
  // конкурент: з якого він дому — та сама країна, союзний дім, блок-суперник (Орел ↔ Дракон) чи поза блоками
  const HOUSE_OF = { eagle: "west", dragon: "china", neutral: "neutral" };
  const linkHouse = (l) => (l.targetId && byId(l.targetId)?.house) ?? HOUSE_OF[alliances.find((a) => a.members.includes(l.targetCountry))?.id] ?? null;
  function rivalry(c, l) {
    if (l.targetCountry && l.targetCountry === c.countryId) return ["Domestic", "n"];
    const h = linkHouse(l);
    if (!h) return ["Unaligned", "w"];
    if (h === c.house) return ["Allied", "g"];
    if ((h === "west" && c.house === "china") || (h === "china" && c.house === "west")) return ["Rival bloc", "b"];
    return ["Other bloc", "w"];
  }
  // кадр навколо штабу: кожну точку беремо з найближчої «копії світу» — мапа не рветься на краях
  const wrap = (p) => (C && p ? [p[0] + 360 * Math.round((C.lon - p[0]) / 360), p[1]] : p);
  const linkPoint = (c, l) => { const t = l.targetId ? byId(l.targetId) : null;
    return wrap(t?.lat != null ? [t.lon, t.lat] : l.targetCountry && l.targetCountry !== c.countryId ? capOf(l.targetCountry) : null); };
  // акції: ціна, зміна за день і за рік, тижневий ряд за рік (Yahoo Finance через бекенд)
  const quotes = new Map();
  let quotesLoaded = false;
  function loadQuotes() {
    if (quotesLoaded || !stocksUrl) return;
    quotesLoaded = true;
    const syms = corps.map((c) => c.stockSymbol).filter(Boolean);
    fetch(`${stocksUrl}?symbols=${encodeURIComponent(syms.join(","))}`).then((r) => r.json()).then((xs) => {
      for (const x of xs) quotes.set(x.symbol, x);
      if (mode === "list") renderList(); else if (mode === "detail") { renderBarDetail(C); renderBrief(C); }
    }).catch(() => { quotesLoaded = false; });
  }
  const quote = (c) => (c.stockSymbol ? quotes.get(c.stockSymbol) : null);
  const money = (q) => { const v = q.price, cur = q.currency === "USD" ? "$" : q.currency === "GBp" ? "" : "";
    const t = v >= 1000 ? Math.round(v).toLocaleString("en-GB") : v.toFixed(2); return q.currency === "USD" ? `$${t}` : q.currency === "GBp" ? `${t}p` : `${t} ${q.currency ?? ""}`.trim() + cur; };
  const chg = (v) => (v == null ? "" : `<i class="${v >= 0 ? "g" : "b"}">${v >= 0 ? "▲" : "▼"} ${Math.abs(v).toFixed(1)}%</i>`);
  function spark(q, w = 64, h = 18) {
    const cs = q?.closes ?? []; if (cs.length < 3) return "";
    const lo = Math.min(...cs), hi = Math.max(...cs), up = cs.at(-1) >= cs[0];
    const d = cs.map((v, i) => `${i ? "L" : "M"}${((i / (cs.length - 1)) * w).toFixed(1)},${(2 + (1 - (v - lo) / (hi - lo || 1)) * (h - 4)).toFixed(1)}`).join("");
    return `<svg class="co-spark ${up ? "g" : "b"}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path class="a" d="${d}L${w},${h}L0,${h}Z"/><path d="${d}"/></svg>`;
  }
  // ризики: правило + підстава (видно в підказці)
  function risks(c) {
    const out = [];
    const govNeg = c.links.find((l) => l.relation === "government" && l.strength <= -2);
    const sCp = c.links.find((l) => l.targetId && sanctioned(l.targetId) && l.strength > 0);
    out.push(["Sanctions exposure", c.sanctions ? ["High", "b", c.sanctions] : govNeg ? ["Medium", "w", govNeg.note] : sCp ? ["Medium", "w", `Counterparty ${sCp.targetName} is sanctioned`] : ["Low", "g", "No sanctions on record"]]);
    const warSites = c.sites.filter((s) => atWar(s.country) && s.country !== c.countryId);
    out.push(["Geopolitical risk", atWar(c.countryId) ? ["High", "b", `${countryName(c.countryId)} is at war`] : warSites.length ? ["Medium", "w", `Assets in ${countryName(warSites[0].country)}, a country at war`]
      : c.house === "china" ? ["Medium", "w", "HQ in the rival bloc to the Atlantic Accords"] : ["Low", "g", "No conflict exposure on record"]]);
    const home = c.sites.length ? c.sites.filter((s) => s.country === c.countryId).length / c.sites.length : 0;
    out.push(["Footprint concentration", home >= 0.75 ? ["High", "w", `${Math.round(home * 100)}% of mapped facilities in ${countryName(c.countryId)}`] : home >= 0.5 ? ["Medium", "w", `${Math.round(home * 100)}% at home`] : ["Low", "g", `${Math.round(home * 100)}% at home`]]);
    out.push(["State influence", /state/i.test(c.ownership ?? "") ? ["High", "w", c.ownership] : c.links.some((l) => l.relation === "owner" && /government/i.test(l.targetName)) ? ["Medium", "w", "Government shareholder"] : ["Low", "g", c.ownership ?? "Private / public"]]);
    return out;
  }
  // глобальний вплив за галуззю (класифікація ATLAS) + зайнятість за штатом
  function impact(c) {
    const D = { technology: { Technology: 3, Infrastructure: 2, Trade: 1 }, telecom: { Infrastructure: 3, Technology: 2, Security: 2 },
      energy: { Energy: 3, Trade: 2, Security: 1 }, finance: { Finance: 3, Trade: 1 }, automotive: { Trade: 2, Technology: 1 },
      industrial: { Infrastructure: 3, Technology: 2, Trade: 1 }, consumer: { Trade: 2 } }[c.industry] ?? {};
    const e = c.employees ? (c.employees >= 300000 ? 3 : c.employees >= 100000 ? 2 : 1) : 0;
    return Object.entries({ ...D, ...(e ? { Employment: e } : {}) }).sort((a, b) => b[1] - a[1]);
  }
  const developments = (c) => c.keywords.length ? world.chronicle.filter((e) => c.keywords.some((k) => `${e.title} ${e.summary ?? ""}`.toLowerCase().includes(k.toLowerCase())))
    .sort((a, b) => b.date.localeCompare(a.date)) : [];

  // ── СПИСОК
  function renderBarList() {
    const counts = Object.fromEntries(Object.keys(IND).map((k) => [k, corps.filter((c) => c.industry === k).length]));
    bar.innerHTML = `<div class="co-row1"><span class="co-k">Corporations</span><b class="co-t">Global corporate power</b>
        <span class="co-sum">${corps.length} corporations · ${new Set(corps.flatMap(countries)).size} countries · ${corps.reduce((a, c) => a + c.sites.length, 0)} mapped facilities</span>
        <label class="co-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg><input type="search" placeholder="Search companies, industries, countries…" value="${esc(q)}"></label>
        <button class="co-fold" aria-expanded="${!folded}">${folded ? "Show table ▾" : "Hide table ▴"}</button>
        <button class="co-x" aria-label="Close corporations (Esc)"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
      ${houseBalance()}
      <nav class="co-filters"><button data-ind="all" aria-pressed="${ind === "all"}">All <i>${corps.length}</i></button>
        <button class="co-aif" data-ind="ai-eco" aria-pressed="${ind === "ai-eco"}">◆ AI ecosystem <i>${corps.filter((c) => c.aiRole).length}</i></button>${Object.entries(IND).map(([k, t]) =>
        `<button data-ind="${k}" aria-pressed="${ind === k}" ${counts[k] ? "" : "disabled"}>${t}${counts[k] ? ` <i>${counts[k]}</i>` : ""}</button>`).join("")}</nav>`;
  }
  // дім проти дому: кількість, сумарні капіталізація, виручка, штат, країни; частки капіталу й виручки — однією смугою
  function houseBalance() {
    const hs0 = Object.keys(HOUSE).filter((h) => corps.some((c) => c.house === h));
    const sum = (h, k) => corps.filter((c) => c.house === h).reduce((a, c) => a + (c[k] ?? 0), 0);
    const tot = (k) => hs0.reduce((a, h) => a + sum(h, k), 0) || 1;
    const share = (k) => `<div class="co-share"><small>${k === "marketCapBn" ? "Market cap" : "Revenue"} share</small><span>${hs0.map((h) => { const v = (sum(h, k) / tot(k)) * 100;
      return v ? `<i style="width:${v}%;background:${HOUSE[h][1]}" title="${HOUSE[h][0]}: ${v.toFixed(0)}%">${v >= 9 ? `${v.toFixed(0)}%` : ""}</i>` : ""; }).join("")}</span></div>`;
    return `<div class="co-houses"><span class="co-hk">House vs house</span>
      ${hs0.map((h) => { const cs = corps.filter((c) => c.house === h);
        return `<button class="co-hb" data-house="${h}" aria-pressed="${hs === h}" style="--h:${HOUSE[h][1]}"><b>${HOUSE[h][0]}</b><em>${cs.length} corp.</em>
          <span><small>Cap</small>${bn(sum(h, "marketCapBn"))}</span><span><small>Revenue</small>${bn(sum(h, "revenueBn"))}</span>
          <span><small>Staff</small>${num(sum(h, "employees"))}</span><span><small>Countries</small>${new Set(cs.flatMap(countries)).size}</span></button>`; }).join("")}
      <div class="co-shares">${share("marketCapBn")}${share("revenueBn")}</div></div>`;
  }
  function renderList() {
    const rows = ranked().filter((c) => (ind === "all" || (ind === "ai-eco" ? !!c.aiRole : c.industry === ind)) && (hs === "all" || c.house === hs) && (!q || `${c.name} ${c.sector} ${c.country} ${c.hqCity} ${IND[c.industry]} ${c.ticker}`.toLowerCase().includes(q.toLowerCase())));
    // рядок: компанія (лого, назва, штаб) · дім · сектор (галузь, підгалузь, роль в AI) · гроші · акція · штат · значущість
    list.innerHTML = `<table><thead><tr><th>#</th><th>Corporation</th><th>House</th><th>Sector</th><th class="r">Market cap</th><th class="r">Revenue</th><th>Share · 1Y</th>
        <th class="r">Employees</th><th>Importance</th></tr></thead><tbody>
      ${rows.map((c) => { const s = score(c), qq = quote(c);
        return `<tr data-corp="${c.id}"><td class="n">${String(rank(c)).padStart(2, "0")}</td>
          <td><span class="co-nm">${logo(c)}<span><b>${esc(c.name)}</b><small>${flag(c.countryId)}${esc(c.hqCity ?? c.country ?? "")}</small></span></span></td>
          <td>${houseTag(c.house)}</td>
          <td><span class="co-sec" style="--ic:${ICOL[c.industry] ?? "#8fa6bd"}"><b><i></i>${esc(IND[c.industry] ?? "")}</b><small>${esc(c.sector ?? "")}${c.aiRole ? `<em class="co-ai">AI · ${esc(c.aiRole)}</em>` : ""}</small></span></td>
          <td class="r v">${bn(c.marketCapBn)}</td><td class="r v">${bn(c.revenueBn)}<small>${esc(c.fiscalYear ?? "")}</small></td>
          <td>${qq ? `<span class="co-q"><em>${esc(c.ticker ?? c.stockSymbol)}</em><b>${money(qq)}</b>${chg(qq.changeDay)}${spark(qq, 72, 22)}</span>` : `<span class="co-q n">${c.stockSymbol ? "loading…" : "Private"}</span>`}</td>
          <td class="r v">${num(c.employees)}</td>
          <td><span class="co-sc"><span class="ci-m"><i style="width:${(s.total ?? 0) * 10}%"></i></span><b>${s.total != null ? s.total.toFixed(1) : "—"}</b></span></td></tr>`; }).join("") || `<tr><td colspan="9" class="co-empty">No corporations match</td></tr>`}</tbody></table>
      <p class="co-foot">Ranked by revenue · importance = ATLAS composite of capital, revenue, footprint and network · share prices: Yahoo Finance</p>`;
    draw(() => drawList(rows));
  }

  // ── ДЕТАЛЬ
  function renderBarDetail(c) {
    const s = score(c);
    bar.innerHTML = `<div class="co-row1"><button class="co-back" aria-label="Back to corporations list"><svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>
        ${logo(c)}<div class="co-id"><h2>${esc(c.name)}</h2><p>${houseTag(c.house)} · ${esc(c.sector ?? "")} · ${esc(IND[c.industry] ?? "")}${c.sanctions ? ` · <b class="b">Sanctioned</b>` : ""}</p></div>
        <div class="co-rk"><small>Global rank</small><b>#${rank(c)}</b></div><div class="co-rk"><small>Industry rank</small><b>#${indRank(c)}</b></div>
        <div class="co-rk"><small>Importance</small><b>${s.total != null ? s.total.toFixed(1) : "—"}<i>/10</i></b></div>
        <dl class="co-met">
          ${quote(c) ? `<div><dt>Share · ${esc(c.stockSymbol)}</dt><dd>${money(quote(c))}${chg(quote(c).changeDay)}</dd></div>` : ""}
          <div><dt>Market cap</dt><dd>${bn(c.marketCapBn)}</dd></div><div><dt>Revenue</dt><dd>${bn(c.revenueBn)}<i>${esc(c.fiscalYear ?? "")}</i></dd></div>
          <div><dt>Employees</dt><dd>${num(c.employees)}</dd></div><div><dt>Global reach</dt><dd>${countries(c).length}<i>countries</i></dd></div>
          ${c.ceo ? `<div class="ceo"><dt>${esc(c.ceoTitle ?? "Leader")}</dt><dd>${esc(c.ceo)}${c.ceoSince ? `<i>since ${c.ceoSince}</i>` : ""}</dd></div>` : ""}</dl>
        <button class="co-x" aria-label="Close corporations (Esc)"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
      <nav class="co-tabs">${TABS.map(([id, t]) => `<button data-tab="${id}" aria-pressed="${id === tab}">${t}</button>`).join("")}</nav>`;
  }
  function miniMap(c) {
    const P = (lon, lat) => [((lon + 180) / 360) * 200, ((90 - lat) / 180) * 100];
    return `<svg class="co-mini" viewBox="0 0 200 100"><rect width="200" height="100"/>${[-60, -30, 0, 30, 60].map((l) => `<line x1="0" x2="200" y1="${P(0, l)[1]}" y2="${P(0, l)[1]}"/>`).join("")}
      ${c.sites.map((s) => { const [x, y] = P(s.lon, s.lat); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.kind === "hq" ? 3 : 2}" style="fill:${KIND[s.kind][1]}"/>`; }).join("")}</svg>`;
  }
  function renderBrief(c) {
    const peers = ranked().filter((x) => x.industry === c.industry);
    const mx = (k) => Math.max(...peers.map((x) => x[k] ?? 0), 1);
    const rnd = c.sites.filter((s) => s.kind === "rnd").length;
    brief.innerHTML = `<header class="ci-h"><span>Corporation intelligence</span><i class="ci-pill ${c.sanctions ? "b" : "g"}">● ${c.sanctions ? "Sanctioned" : "Active"}</i></header>
      <div class="co-g3"><div><small>Industry</small><b>${esc(IND[c.industry] ?? "")}</b><em>${esc(c.sector ?? "")}</em></div>
        <div><small>Headquarters</small><b>${flag(c.countryId)}${esc(c.country ?? "")}</b><em>${esc(c.hqCity ?? "")}</em></div>
        <div><small>Founded</small><b>${c.founded ?? "—"}</b><em>${c.founded ? `${new Date(world.at).getFullYear() - c.founded} years` : ""}</em></div></div>
      <div class="ci-sec"><small>Ownership</small><p class="co-p">${esc(c.ownership ?? "—")}</p><p class="co-fact">${esc(c.fact ?? "")}</p></div>
      ${c.products.length ? `<div class="ci-sec" data-sec="products"><small>Key products</small><ul class="co-prod">${c.products.map((p, i) => `<li><i>${String(i + 1).padStart(2, "0")}</i><b>${esc(p.name)}</b><em>${esc(p.category)}</em></li>`).join("")}</ul></div>` : ""}
      <div class="ci-sec" data-sec="operations"><small>Global footprint <em>mapped facilities</em></small>${miniMap(c)}
        <div class="co-fp"><span><b>${countries(c).length}</b>countries</span><span><b>${c.sites.length}</b>facilities</span><span><b>${rnd}</b>R&amp;D centres</span></div></div>
      ${quote(c) ? `<div class="ci-sec"><small>Share price <em>${esc(c.stockSymbol)} · 1 year · Yahoo Finance</em></small>
        <div class="co-share1"><b>${money(quote(c))}</b>${chg(quote(c).changeDay)}<span>1Y ${chg(quote(c).changeYear)}</span></div>${spark(quote(c), 280, 54)}</div>` : ""}
      <div class="ci-sec"><small>Financial power <em>vs ${esc(IND[c.industry] ?? "")} peers</em></small>
        <ul class="co-fin">${[["Revenue", "revenueBn"], ["Market cap", "marketCapBn"]].map(([l, k]) => `<li><span>${l}</span><span class="ci-m"><i style="width:${((c[k] ?? 0) / mx(k)) * 100}%"></i></span><b>${bn(c[k])}</b></li>`).join("")}</ul>
        <ol class="co-peers">${peers.slice(0, 5).map((x) => `<li class="${x === c ? "me" : ""}" data-corp="${x.id}"><span>${esc(x.name)}</span><i style="width:${((x.revenueBn ?? 0) / mx("revenueBn")) * 100}%"></i><b>${bn(x.revenueBn)}</b></li>`).join("")}</ol></div>`;
  }
  function renderRight(c) {
    const s = score(c), AX = [["capital", "Capital"], ["scale", "Revenue scale"], ["footprint", "Global footprint"], ["network", "Network reach"]];
    const R = risks(c), dep = c.links.filter((l) => ["supplier", "owner"].includes(l.relation) && l.strength > 0), on = c.links.filter((l) => ["customer", "subsidiary", "investee"].includes(l.relation) && l.strength > 0);
    const lvl = (l) => (l.strength >= 3 ? "Critical" : l.strength === 2 ? "High" : "Medium");
    const cnt = (r) => c.links.filter((l) => l.relation === r).length;
    // мінімережа: компанія в центрі, зв'язки по колу; товщина — сила, червоний — негативні
    const L = c.links.slice(0, 10), cx = 170, cy = 70;
    const net = `<svg class="co-net" viewBox="0 0 340 140">${L.map((l, i) => { const a = (i / L.length) * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * 120, y = cy + Math.sin(a) * 52;
      const cls = l.strength < 0 ? "neg" : l.strength >= 3 ? "s3" : l.strength === 2 ? "s2" : "s1";
      return `<g data-link="${i}"><line class="${cls}" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/><circle class="${cls}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5"/>
        <text x="${x.toFixed(1)}" y="${(y + (y < cy ? -6 : 11)).toFixed(1)}">${esc(l.targetName.length > 16 ? l.targetName.slice(0, 15) + "…" : l.targetName)}</text></g>`; }).join("")}
      <circle class="me" cx="${cx}" cy="${cy}" r="9"/></svg>`;
    const src = [c.source, c.sanctionsSource, ...developments(c).flatMap((e) => e.sources ?? [])].filter(Boolean);
    const uniq = [...new Map(src.map((x) => [x.url, x])).values()], t1 = uniq.filter((x) => x.tier === 1).length;
    const conf = Math.round(((t1 + uniq.filter((x) => x.tier !== 1).length * 0.6) / Math.max(uniq.length, 1)) * 100 * 0.9);
    right.innerHTML = `<header class="ci-h"><span>Corporate intelligence</span></header>
      <div class="co-imp"><svg class="ib-gauge" viewBox="0 0 80 80"><circle r="34" cx="40" cy="40"/><circle class="v" r="34" cx="40" cy="40" stroke-dasharray="${(((s.total ?? 0) / 10) * 213.6).toFixed(1)} 214"/>
          <text x="40" y="45">${s.total != null ? s.total.toFixed(1) : "—"}</text></svg>
        <ul class="ib-ax">${AX.filter(([k]) => s.axes[k] != null).map(([k, l]) => `<li><span>${l}</span><span class="m"><i style="width:${s.axes[k] * 10}%"></i></span><b>${s.axes[k].toFixed(1)}</b></li>`).join("")}</ul></div>
      <p class="ci-note">Strategic importance — ATLAS composite (0–10) of sourced inputs, relative to ${corps.length} tracked corporations</p>
      ${c.flows.length ? `<div class="ci-sub"><span>Product flows</span><em>${c.flows.length} on the map</em></div>${c.view?.note ? `<p class="ci-note">${esc(c.view.note)}</p>` : ""}
        <ul class="co-flows">${c.flows.map((f, i) => `<li data-flow="${i}" style="--fc:rgb(${(FLOW[f.kind] ?? FLOW.cloud)[1]})"><i></i><span><b>${esc(f.fromName)} → ${esc(f.toName)}</b><small>${esc(f.label)}</small></span>
          <em>${(FLOW[f.kind] ?? FLOW.cloud)[0]}</em></li>`).join("")}</ul>` : ""}
      <div class="ci-sub co-rel" data-sec="relations"><span>Key relationships</span><em>${c.links.length} on record</em></div>
      <ul class="co-links">${c.links.slice(0, 8).map((l, i) => `<li data-link="${i}" class="${l.strength < 0 ? "neg" : ""}">${flag(l.targetCountry)}<span>${esc(l.targetName)}</span><em>${REL[l.relation]}${l.relation === "competitor" ? ` · <span class="co-rv ${rivalry(c, l)[1]}">${rivalry(c, l)[0]}</span>` : ""}</em>
        <b>${l.strength < 0 ? "−".repeat(-l.strength) : "+".repeat(l.strength)}</b></li>`).join("")}</ul>
      ${net}
      ${(() => { const comp = c.links.map((l, i) => [l, i]).filter(([l]) => l.relation === "competitor"); if (!comp.length) return "";
        const n = (k) => comp.filter(([l]) => rivalry(c, l)[0] === k).length;
        return `<div class="ci-sub"><span>Competitive landscape</span><em>${comp.length} competitors${n("Rival bloc") ? ` · <b class="b">${n("Rival bloc")} rival bloc</b>` : ""}</em></div>
        <div class="co-cl">${["Domestic", "Allied", "Rival bloc", "Other bloc", "Unaligned"].filter((k) => n(k)).map((k) => `<span class="${k === "Rival bloc" ? "b" : ""}"><b>${n(k)}</b>${k}</span>`).join("")}</div>
        <ul class="co-comp">${comp.map(([l, i]) => { const [r, t] = rivalry(c, l), h = linkHouse(l);
          return `<li data-link="${i}" class="${t}">${flag(l.targetCountry)}<span>${esc(l.targetName)}</span>${h ? houseTag(h) : "<em>—</em>"}<b class="co-rv ${t}">${r}</b></li>`; }).join("")}</ul>`; })()}
      <div class="ci-sub"><span>Supply chain &amp; dependencies</span><em>relationships on record</em></div>
      <div class="co-sc4">${[["Suppliers", cnt("supplier")], ["Customers", cnt("customer")], ["Partners", cnt("partner") + cnt("investee")], ["Competitors", cnt("competitor")]].map(([l, n]) => `<span><b>${n}</b>${l}</span>`).join("")}</div>
      <div class="co-dep"><div><small>Depends on</small>${dep.length ? dep.map((l) => `<p><i class="${l.strength >= 3 ? "b" : "w"}">${lvl(l)}</i>${esc(l.targetName)}</p>`).join("") : `<p class="n">none on record</p>`}</div>
        <div><small>Depended on by</small>${on.length ? on.map((l) => `<p><i class="${l.strength >= 3 ? "b" : "w"}">${lvl(l)}</i>${esc(l.targetName)}</p>`).join("") : `<p class="n">none on record</p>`}</div></div>
      <div class="ci-sub"><span>Risk &amp; exposure</span><em>ATLAS assessment</em></div>
      <ul class="co-risk">${R.map(([k, [v, t, why]]) => `<li title="${esc(why)}"><span>${k}</span><em>${esc(why)}</em><b class="${t}">${v}</b></li>`).join("")}</ul>
      <div class="ci-sub"><span>Global impact</span><em>ATLAS classification</em></div>
      <ul class="co-gi">${impact(c).map(([k, v]) => `<li><span>${k}</span><span class="co-dots">${[1, 2, 3].map((i) => `<i class="${i <= v ? "on" : ""}"></i>`).join("")}</span></li>`).join("")}</ul>
      <div class="ci-sub ci-ana" data-sec="analysis"><span>ATLAS analysis</span><em>derived from data</em></div>
      <ul class="ci-ins">${analysis(c).map(([t, ic, txt]) => `<li class="${t}"><i>${ic}</i><span>${txt}</span></li>`).join("")}</ul>
      <div class="ci-sub"><span>Sources &amp; confidence</span><em>${uniq.length + 1} sources</em></div>
      <ul class="ci-src"><li><span>Company reports</span><b class="w">Medium</b><em>${uniq.filter((x) => x.tier !== 1).length}</em></li>
        <li><span>Official registers & news</span><b class="g">High</b><em>${t1}</em></li><li><span>Facility geodata</span><b class="w">Medium</b><em>city-level</em></li></ul>
      <div class="ci-conf"><small>Overall confidence <em>tier-weighted</em></small><span class="ci-m"><i style="width:${conf}%"></i></span><b>${conf}%</b></div>`;
  }
  function analysis(c) {
    const out = [], R = risks(c), k = countries(c).length, home = c.sites.filter((s) => s.country === c.countryId).length;
    out.push(["c", "◆", `<b>${esc(c.name)}</b> ranks <b>#${rank(c)}</b> of ${corps.length} tracked corporations by revenue and <b>#${indRank(c)}</b> in ${esc(IND[c.industry] ?? "its industry")}.`]);
    out.push([home / Math.max(c.sites.length, 1) >= 0.75 ? "w" : "g", "⌖", `Mapped operations span <b>${k}</b> ${k === 1 ? "country" : "countries"}; ${home} of ${c.sites.length} facilities are in ${esc(countryName(c.countryId))}.`]);
    const crit = c.links.filter((l) => l.strength >= 3 && l.relation !== "competitor");
    if (crit.length) out.push(["w", "⛓", `Critical ties: ${crit.map((l) => `<b>${esc(l.targetName)}</b> (${REL[l.relation].toLowerCase()})`).join(", ")}.`]);
    const neg = c.links.filter((l) => l.strength < 0 && l.relation !== "competitor");
    if (neg.length) out.push(["b", "▲", `Adverse relationships: ${neg.map((l) => `${esc(l.targetName)} — ${esc(l.note ?? "")}`).join("; ")}.`]);
    if (R[0][1][1] === "b") out.push(["b", "⚑", `Sanctions on record: ${esc(c.sanctions)}.`]);
    const dv = developments(c);
    if (dv.length) out.push(["w", "◷", `<b>${dv.length}</b> related events in the ATLAS chronicle, latest ${fmtDate(dv[0].date)}.`]);
    return out;
  }
  function renderStrip(c) {
    const peers = ranked().filter((x) => x.industry === c.industry), tot = peers.reduce((a, x) => a + (x.revenueBn ?? 0), 0);
    const dv = developments(c).slice(0, 4);
    const reg = Object.entries(c.sites.reduce((a, s) => ({ ...a, [s.region]: (a[s.region] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
    let off = 0;
    const R = 30, L = 2 * Math.PI * R;
    const donut = reg.map(([r, n]) => { const len = (n / c.sites.length) * L, s = `<circle r="${R}" cx="40" cy="40" stroke="${REGION_C[r] ?? "#8fa6bd"}" stroke-dasharray="${Math.max(len - 1.5, 0.5)} ${L}" stroke-dashoffset="${-off}"/>`; off += len; return s; }).join("");
    strip.innerHTML = `<div class="ci-mod"><header class="ci-h"><span>Market position</span><em>tracked corporations</em></header>
        <div class="co-mp"><b>#${rank(c)}</b><span>global rank<br>by revenue</span><b>#${indRank(c)}</b><span>${esc(IND[c.industry] ?? "")}<br>rank</span></div>
        <div class="co-mp2"><span><small>Share of tracked ${esc(IND[c.industry] ?? "")} revenue</small><b>${tot && c.revenueBn ? ((c.revenueBn / tot) * 100).toFixed(1) + "%" : "—"}</b></span>
          <span><small>Peers tracked</small><b>${peers.length - 1}</b></span></div></div>
      <div class="ci-mod ci-ev" data-sec="news"><header class="ci-h"><span>Recent developments</span><em>ATLAS chronicle</em></header>
        ${dv.length ? `<ol>${dv.map((e) => `<li data-ev="${esc(e.id)}" class="${e.lat != null ? "geo" : ""}"><time>${fmtDate(e.date).replace(/ \d{4}$/, "")}</time><i class="${e.type === "strike" ? "b" : "w"}"></i><span>${esc(e.title)}</span><b class="${e.type === "strike" ? "b" : "w"}">${esc(e.category ?? e.type)}</b></li>`).join("")}</ol>`
          : `<p class="co-none">No related events in the chronicle yet</p>`}</div>
      <div class="ci-mod" data-sec="operations"><header class="ci-h"><span>Footprint by region</span><em>share of facilities</em></header>
        <div class="co-reg"><svg viewBox="0 0 80 80"><circle r="${R}" cx="40" cy="40" stroke="rgba(143,220,255,.08)"/>${donut}<text x="40" y="44">${c.sites.length}</text></svg>
          <ul>${reg.map(([r, n]) => `<li><i style="background:${REGION_C[r] ?? "#8fa6bd"}"></i><span>${esc(r)}</span><b>${Math.round((n / c.sites.length) * 100)}%</b></li>`).join("")}</ul></div></div>
      <div class="ci-mod" data-sec="products"><header class="ci-h"><span>Key products</span><em>${c.products.length}</em></header>
        <ul class="co-prod2">${c.products.map((p) => `<li><b>${esc(p.name)}</b><em>${esc(p.category)}</em></li>`).join("")}</ul></div>`;
  }

  // ── МАПА
  const fc = (fs) => ({ type: "FeatureCollection", features: fs });
  const IDS = ["co-flow-hit", "co-flow-pts", ...Object.keys(FLOW).flatMap((k) => [`co-flow-${k}`, `co-flow-${k}-glow`]),
    "co-pres", "co-pres-line", "co-arc", "co-arc-neg", "co-arc-rival", "co-arc-rival-glow", "co-site-glow", "co-site", "co-hq-glow", "co-hq"];
  function clearMap() {
    popup?.remove();
    for (const id of IDS) if (map.getLayer(id)) map.removeLayer(id);
    for (const id of ["co-pres", "co-arc", "co-site", "co-hq", "co-flow", "co-flow-pts"]) if (map.getSource(id)) map.removeSource(id);
    cancelAnimationFrame(flowRaf);
  }
  function arc(a, b, bend = 0.2) {
    // без переходу через антимеридіан: лінії лишаються в тому ж кадрі, що й fitBounds
    const [x0, y0] = a, [x1, y1] = b;
    const cx = (x0 + x1) / 2 - (y1 - y0) * bend, cy = (y0 + y1) / 2 + (x1 - x0) * bend;
    return Array.from({ length: 33 }, (_, i) => { const t = i / 32, u = 1 - t; return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]; });
  }
  // стиль мапи ще вантажиться (старт, зміна фону) — повтор, щойно буде готовий
  function draw(fn) {
    try { fn(); } catch (err) { if (!/not done loading/.test(err.message)) throw err; const m = mode, c = C; setTimeout(() => { if (mode === m && C === c) draw(fn); }, 150); }
  }
  const before = () => (map.getLayer("sel-comet-glow") ? "sel-comet-glow" : undefined);
  function drawList(rows) {
    clearMap();
    const mx = Math.max(...corps.map((c) => c.revenueBn ?? 0));
    map.addSource("co-hq", { type: "geojson", data: fc(rows.filter((c) => c.lat != null).map((c) => ({ type: "Feature", properties: { id: c.id, r: c.revenueBn ? 5 + Math.sqrt(c.revenueBn / mx) * 16 : 5,
      c: HOUSE[c.house]?.[1] ?? "#8fa6bd" },
      geometry: { type: "Point", coordinates: [c.lon, c.lat] } }))) });
    map.addLayer({ id: "co-hq-glow", type: "circle", source: "co-hq", paint: { "circle-radius": ["*", ["get", "r"], 1.8], "circle-color": ["get", "c"], "circle-opacity": 0.12, "circle-blur": 0.9 } }, before());
    map.addLayer({ id: "co-hq", type: "circle", source: "co-hq", paint: { "circle-radius": ["get", "r"], "circle-color": "rgba(5,11,19,.6)", "circle-stroke-color": ["get", "c"], "circle-stroke-width": 1.6 } }, before());
  }
  function drawDetail(c) {
    clearMap();
    const ks = countries(c), hq = [c.lon, c.lat];
    const P = (s) => wrap([s.lon, s.lat]);
    map.addSource("co-pres", { type: "geojson", data: fc(features.filter((f) => ks.includes(f.properties.a3)).map((f) => ({ ...f, properties: { home: f.properties.a3 === c.countryId } }))) });
    const arcs = c.sites.filter((s) => s.kind !== "hq" && c.lat != null).map((s) => ({ type: "Feature", properties: { k: "site", s: 2 }, geometry: { type: "LineString", coordinates: arc(hq, P(s), 0.15) } }));
    c.links.forEach((l, i) => { const to = linkPoint(c, l);
      const k = l.relation === "competitor" && rivalry(c, l)[0] === "Rival bloc" ? "rival" : l.strength < 0 ? "neg" : "link";
      if (to && c.lat != null) arcs.push({ type: "Feature", properties: { k, s: Math.abs(l.strength), i }, geometry: { type: "LineString", coordinates: arc(hq, to, 0.25) } }); });
    map.addSource("co-arc", { type: "geojson", data: fc(arcs), lineMetrics: true });
    map.addSource("co-site", { type: "geojson", data: fc(c.sites.map((s, i) => ({ type: "Feature", properties: { i, k: s.kind, c: KIND[s.kind][1] }, geometry: { type: "Point", coordinates: P(s) } }))) });
    const b = before();
    map.addLayer({ id: "co-pres", type: "fill", source: "co-pres", paint: { "fill-color": "#3fc9ff", "fill-opacity": ["case", ["get", "home"], 0.14, 0.06] } }, b);
    map.addLayer({ id: "co-pres-line", type: "line", source: "co-pres", paint: { "line-color": "#3fc9ff", "line-width": ["case", ["get", "home"], 1.2, 0.6], "line-opacity": 0.45 } }, b);
    // сила зв'язку: сильний — яскравий, середній — тонкий, слабкий — пунктир; негативний — стриманий червоний
    map.addLayer({ id: "co-arc", type: "line", source: "co-arc", filter: ["!", ["in", ["get", "k"], ["literal", ["neg", "rival"]]]], layout: { "line-cap": "round" },
      paint: { "line-width": ["case", ["==", ["get", "k"], "site"], 1, ["match", ["get", "s"], 3, 2, 2, 1.3, 0.9]],
        "line-dasharray": ["case", ["all", ["==", ["get", "k"], "link"], ["<=", ["get", "s"], 1]], ["literal", [2, 2]], ["literal", [1, 0]]],
        "line-gradient": ["interpolate", ["linear"], ["line-progress"], 0, "rgba(63,201,255,.9)", 1, "rgba(63,201,255,.12)"] } }, b);
    map.addLayer({ id: "co-arc-neg", type: "line", source: "co-arc", filter: ["==", ["get", "k"], "neg"], layout: { "line-cap": "round" },
      paint: { "line-width": 1.1, "line-dasharray": [3, 2], "line-gradient": ["interpolate", ["linear"], ["line-progress"], 0, "rgba(255,74,92,.85)", 1, "rgba(255,74,92,.15)"] } }, b);
    // конкурент із блоку-суперника — яскрава червона лінія зі світінням
    map.addLayer({ id: "co-arc-rival-glow", type: "line", source: "co-arc", filter: ["==", ["get", "k"], "rival"], layout: { "line-cap": "round" },
      paint: { "line-width": 7, "line-blur": 6, "line-gradient": ["interpolate", ["linear"], ["line-progress"], 0, "rgba(255,46,67,.6)", 1, "rgba(255,46,67,.1)"] } }, b);
    map.addLayer({ id: "co-arc-rival", type: "line", source: "co-arc", filter: ["==", ["get", "k"], "rival"], layout: { "line-cap": "round" },
      paint: { "line-width": 1.8, "line-gradient": ["interpolate", ["linear"], ["line-progress"], 0, "rgba(255,90,100,1)", 1, "rgba(255,46,67,.3)"] } }, b);
    map.addLayer({ id: "co-site-glow", type: "circle", source: "co-site", paint: { "circle-radius": ["case", ["==", ["get", "k"], "hq"], 18, 10], "circle-color": ["get", "c"], "circle-opacity": 0.16, "circle-blur": 0.9 } }, b);
    map.addLayer({ id: "co-site", type: "circle", source: "co-site", paint: { "circle-radius": ["case", ["==", ["get", "k"], "hq"], 7, 4.2], "circle-color": "#07101b",
      "circle-stroke-color": ["get", "c"], "circle-stroke-width": ["case", ["==", ["get", "k"], "hq"], 2.4, 1.6] } }, b);
    drawFlows(c, b);
    applyLayers();
  }
  // потоки: дуги між точками з найближчої до кадру «копії світу», імпульси біжать у напрямку руху продукту
  let flowRaf = 0;
  const near = (p, ref) => [p[0] + 360 * Math.round((ref - p[0]) / 360), p[1]];
  function drawFlows(c, b) {
    if (!c.flows.length) return;
    const ref = c.view?.lon ?? c.lon;
    const fs = c.flows.map((f, i) => { const A = near([f.fromLon, f.fromLat], ref), B = near([f.toLon, f.toLat], ref);
      return { type: "Feature", properties: { i, kind: f.kind, w: f.weight }, geometry: { type: "LineString", coordinates: arc(A, B, 0.18) } }; });
    map.addSource("co-flow", { type: "geojson", lineMetrics: true, data: fc(fs) });
    const pts = c.flows.flatMap((f, i) => [[near([f.fromLon, f.fromLat], ref), f.kind, "from", i], [near([f.toLon, f.toLat], ref), f.kind, "to", i]])
      .map(([p, kind, end, i]) => ({ type: "Feature", properties: { kind, end, i, c: `rgb(${(FLOW[kind] ?? FLOW.cloud)[1]})` }, geometry: { type: "Point", coordinates: p } }));
    map.addSource("co-flow-pts", { type: "geojson", data: fc(pts) });
    for (const k of new Set(c.flows.map((f) => f.kind))) {
      const rgb = (FLOW[k] ?? FLOW.cloud)[1], dash = k === "restricted";
      map.addLayer({ id: `co-flow-${k}-glow`, type: "line", source: "co-flow", filter: ["==", ["get", "kind"], k], layout: { "line-cap": "round" },
        paint: { "line-width": ["match", ["get", "w"], 3, 9, 2, 6, 4], "line-blur": 6, "line-color": `rgba(${rgb},.25)` } }, b);
      map.addLayer({ id: `co-flow-${k}`, type: "line", source: "co-flow", filter: ["==", ["get", "kind"], k], layout: { "line-cap": "round" },
        paint: dash ? { "line-width": 1.4, "line-color": `rgba(${rgb},.85)`, "line-dasharray": [2, 2] }
          : { "line-width": ["match", ["get", "w"], 3, 2.4, 2, 1.7, 1.1], "line-gradient": flowPulse(0, rgb) } }, b);
    }
    map.addLayer({ id: "co-flow-pts", type: "circle", source: "co-flow-pts", paint: { "circle-radius": ["case", ["==", ["get", "end"], "from"], 4.5, 3.5],
      "circle-color": ["case", ["==", ["get", "end"], "from"], ["get", "c"], "#07101b"], "circle-stroke-color": ["get", "c"], "circle-stroke-width": 1.6 } }, b);
    map.addLayer({ id: "co-flow-hit", type: "line", source: "co-flow", paint: { "line-width": 14, "line-opacity": 0 } });
    const t0 = performance.now(), kinds = [...new Set(c.flows.map((f) => f.kind))].filter((k) => k !== "restricted");
    let last = 0;
    const step = (t) => {
      if (C !== c || !map.getLayer(`co-flow-${kinds[0]}`)) return;
      flowRaf = requestAnimationFrame(step);
      // поки мапу рухають/зумлять — імпульси стоять: головний потік віддає тайлам і камері, мапа не «тоне» під шаром;
      // у спокої — ~25 кадрів/с, цього досить для плавного руху
      if (map.isMoving() || t - last < 40) return;
      last = t;
      for (const k of kinds) map.setPaintProperty(`co-flow-${k}`, "line-gradient", flowPulse(((t - t0) / 3200) % 1, (FLOW[k] ?? FLOW.cloud)[1]));
    };
    if (kinds.length) flowRaf = requestAnimationFrame(step);
  }
  const flowTip = new maplibregl.Popup({ className: "ci-pop", closeButton: false, closeOnClick: false, offset: 12, maxWidth: "260px" });
  map.on("mousemove", "co-flow-hit", (e) => {
    const f = C?.flows[e.features[0].properties.i]; if (!f) return;
    map.getCanvas().style.cursor = "pointer";
    flowTip.setLngLat(e.lngLat).setHTML(`<span style="color:rgb(${(FLOW[f.kind] ?? FLOW.cloud)[1]})">${(FLOW[f.kind] ?? FLOW.cloud)[0]} flow</span><b>${esc(f.fromName)} → ${esc(f.toName)}</b><p>${esc(f.label)}</p>`).addTo(map);
  });
  map.on("mouseleave", "co-flow-hit", () => { map.getCanvas().style.cursor = ""; flowTip.remove(); });
  const LAYERS = [["flows", "Product flows", ["co-flow-hit", "co-flow-pts", ...Object.keys(FLOW).flatMap((k) => [`co-flow-${k}`, `co-flow-${k}-glow`])]],
    ["facilities", "Facilities", ["co-site", "co-site-glow"]], ["links", "Relationship lines", ["co-arc", "co-arc-neg", "co-arc-rival", "co-arc-rival-glow"]], ["presence", "Country presence", ["co-pres", "co-pres-line"]]];
  function applyLayers() { for (const [k, , ids] of LAYERS) for (const id of ids) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", hidden.has(k) ? "none" : "visible"); }
  function renderLegend(c) {
    const kinds = [...new Set(c.sites.map((s) => s.kind))];
    legend.innerHTML = `<header>Map layers</header>${LAYERS.map(([k, t]) => `<button data-layer="${k}" aria-pressed="${!hidden.has(k)}"><i class="${k === "facilities" ? "sw-ev" : k === "links" || k === "flows" ? "sw-link" : "sw-camp"}"></i>${t}</button>`).join("")}
      ${c.flows.length ? `<div class="co-kinds">${[...new Set(c.flows.map((f) => f.kind))].map((k) => `<span><b style="background:rgb(${(FLOW[k] ?? FLOW.cloud)[1]})"></b>${(FLOW[k] ?? FLOW.cloud)[0]}</span>`).join("")}</div>` : ""}
      <div class="co-kinds">${kinds.map((k) => `<span><i style="border-color:${KIND[k][1]}"></i>${KIND[k][0]}</span>`).join("")}</div>
      <p>Strong ━ · medium ─ · weak ┄ · <span class="b">adverse ┄ · rival-bloc competitor ━</span></p>`;
  }
  function pad() { const b = insetsBase(); return { top: b.top + 30, left: b.left + (mode === "detail" ? brief.offsetWidth : 0) + 40, right: (mode === "detail" ? right.offsetWidth : 0) + 40,
    bottom: (mode === "detail" ? strip.offsetHeight : 0) + 40 }; }
  function fit(pts, maxZoom = 5) {
    if (!pts.length) return;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    map.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: pad(), maxZoom, duration: 1100, essential: true });
  }
  function frame(t) {
    const c = C; if (!c) return;
    // огляд: об'єкти + сильні зв'язки й конкуренти з блоку-суперника; операції — лише об'єкти; зв'язки — усі партнери
    const sites = c.sites.map((s) => wrap([s.lon, s.lat]));
    const key = c.links.filter((l) => Math.abs(l.strength) >= 2 || rivalry(c, l)[0] === "Rival bloc").map((l) => linkPoint(c, l)).filter(Boolean);
    const all = c.links.map((l) => linkPoint(c, l)).filter(Boolean);
    if (t === "news") { const ev = developments(c).filter((e) => e.lat != null).map((e) => wrap([e.lon, e.lat])); fit(ev.length ? ev : sites, 6); }
    else if (t === "relations") fit([...sites.slice(0, 1), ...all], 4.5);
    else if (t === "operations" || t === "products") fit(sites, sites.length > 1 ? 6 : 5);
    // ручний кадр (corp_view) — головний для огляду; без нього — рамка по об'єктах і ключових зв'язках
    else if (c.view) map.flyTo({ center: [c.view.lon, c.view.lat], zoom: c.view.zoom, padding: pad(), duration: 1600, curve: 1.3, essential: true });
    else fit([...sites, ...key], sites.length + key.length > 1 ? 5.5 : 4.5);
  }
  function setTab(t) {
    tab = t;
    for (const el of [bar, brief, right, strip]) el.dataset.tab = t;
    for (const b of bar.querySelectorAll("[data-tab]")) b.setAttribute("aria-pressed", b.dataset.tab === t);
    if (t === "relations") hidden.delete("links");
    if (t === "operations") hidden.delete("facilities");
    applyLayers(); renderLegend(C);
    const sec = right.querySelector(`[data-sec="${t}"]`);
    if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    frame(t);
  }
  function showSite(i) {
    const s = C?.sites[i]; if (!s) return;
    popup?.remove();
    popup = new maplibregl.Popup({ className: "ci-pop", closeButton: false, offset: 10, maxWidth: "240px" }).setLngLat(wrap([s.lon, s.lat]))
      .setHTML(`<span class="c">${KIND[s.kind][0]} · ${esc(countryName(s.country))}</span><b>${esc(s.name)}</b>${s.note ? `<p>${esc(s.note)}</p>` : ""}<p>${esc(C.name)} · ${esc(s.region)}</p>`).addTo(map);
  }
  function showLink(i) {
    const l = C?.links[i]; if (!l) return;
    const t = l.targetId ? byId(l.targetId) : null, to = linkPoint(C, l);
    if (map.getLayer("co-arc")) { // підсвітити саму лінію, решту приглушити
      for (const id of ["co-arc", "co-arc-neg", "co-arc-rival"]) map.setPaintProperty(id, "line-opacity", ["case", ["==", ["get", "i"], i], 1, ["==", ["get", "k"], "site"], 0.15, 0.2]);
      clearTimeout(showLink.t); showLink.t = setTimeout(() => { for (const id of ["co-arc", "co-arc-neg", "co-arc-rival"]) if (map.getLayer(id)) map.setPaintProperty(id, "line-opacity", 1); }, 5000);
    }
    if (to && C.lat != null) fit([[C.lon, C.lat], to], 5);
    popup?.remove();
    // зв'язок без окремої точки (та сама країна) — картка біля штабу
    const at = to ?? (C.lat != null ? [C.lon, C.lat] : null);
    if (at) popup = new maplibregl.Popup({ className: "ci-pop", closeButton: false, offset: 10, maxWidth: "240px" }).setLngLat(at)
      .setHTML(`<span class="${l.strength < 0 ? "b" : "c"}">${REL[l.relation]}${l.relation === "competitor" ? ` · ${rivalry(C, l)[0]}` : ""} · ${l.strength < 0 ? "adverse" : ["weak", "weak", "medium", "strong"][l.strength]}</span><b>${esc(l.targetName)}</b>${l.note ? `<p>${esc(l.note)}</p>` : ""}${t ? `<p><u data-open="${t.id}">Open ${esc(t.name)} ↗</u></p>` : ""}`).addTo(map);
  }
  map.on("click", "co-site", (e) => { e.originalEvent.coHandled = true; showSite(e.features[0].properties.i); });
  map.on("click", "co-hq", (e) => { e.originalEvent.coHandled = true; openCorp(e.features[0].properties.id); });
  // наведення на штаб у списку: назва, дім, виручка — щоб обирати прямо на мапі
  map.on("mousemove", "co-hq", (e) => {
    const c = byId(e.features[0].properties.id); if (!c || hover === c) return;
    hover = c; popup?.remove();
    popup = new maplibregl.Popup({ className: "ci-pop", closeButton: false, closeOnClick: false, offset: 12, maxWidth: "240px" }).setLngLat([c.lon, c.lat])
      .setHTML(`<span class="c">${HOUSE[c.house]?.[0] ?? ""} · ${esc(IND[c.industry] ?? "")} · #${rank(c)}</span><b>${esc(c.name)}</b><p>Revenue ${bn(c.revenueBn)} · cap ${bn(c.marketCapBn)} · ${countries(c).length} countries</p><p>Click to open</p>`).addTo(map);
  });
  map.on("mouseleave", "co-hq", () => { hover = null; if (mode === "list") popup?.remove(); });
  for (const id of ["co-site", "co-hq"]) { map.on("mouseenter", id, () => { map.getCanvas().style.cursor = "pointer"; }); map.on("mouseleave", id, () => { map.getCanvas().style.cursor = ""; }); }
  map.getContainer().addEventListener("click", (e) => { const u = e.target.closest("[data-open]"); if (u) openCorp(u.dataset.open); });

  // ── режими
  function syncTop() { requestAnimationFrame(() => document.body.style.setProperty("--board-h", mode ? `${bar.offsetHeight + 12}px` : "0px")); }
  function show(els) { for (const el of [list, brief, right, strip, legend]) el.classList.toggle("on", els.includes(el)); }
  function openList() {
    mode = "list"; C = null; popup?.remove();
    document.body.classList.add("corp-mode"); document.body.classList.remove("corp-detail");
    bar.classList.add("on"); renderBarList(); renderList(); show([list]); syncTop(); onActive(true); loadQuotes();
    list.classList.toggle("folded", folded);
    frameList();
  }
  // світ — у смузі мапи під таблицею (або під смугою, якщо таблицю згорнуто)
  function frameList() {
    setTimeout(() => mode === "list" && map.easeTo({ center: [15, 28], zoom: folded ? 1.6 : 1.3, duration: 900, essential: true,
      padding: { top: Math.max(0, (folded ? bar : list).getBoundingClientRect().bottom - 60), left: insetsBase().left, right: 0, bottom: 0 } }), 380);
  }
  function openCorp(id) {
    const c = byId(id); if (!c) return;
    mode = "detail"; C = c; tab = "overview"; hidden.clear();
    if (c.flows.length) hidden.add("links"); // історія потоків — головна; лінії зв'язків вмикаються в легенді чи на вкладці Relations
    document.body.classList.add("corp-mode", "corp-detail");
    bar.classList.add("on"); renderBarDetail(c); renderBrief(c); renderRight(c); renderStrip(c); renderLegend(c); draw(() => { drawDetail(c); setTimeout(() => C === c && frame(tab), 60); }); // кадр — після шарів і розкладки панелей
    show([brief, right, strip, legend]); syncTop(); onActive(true); loadQuotes();
    for (const el of [bar, brief, right, strip]) el.dataset.tab = tab;
    right.scrollTop = brief.scrollTop = 0;
  }
  function close() {
    if (!mode) return;
    mode = null; C = null; clearMap();
    document.body.classList.remove("corp-mode", "corp-detail");
    bar.classList.remove("on"); show([]); syncTop(); onActive(false);
  }

  bar.addEventListener("click", (e) => {
    if (e.target.closest(".co-x")) return close();
    if (e.target.closest(".co-back")) return openList();
    const f = e.target.closest("[data-ind]"); if (f && !f.disabled) { ind = f.dataset.ind; renderBarList(); renderList(); return; }
    const h = e.target.closest("[data-house]"); if (h) { hs = hs === h.dataset.house ? "all" : h.dataset.house; renderBarList(); renderList(); return; }
    if (e.target.closest(".co-fold")) { folded = !folded; list.classList.toggle("folded", folded); renderBarList(); syncTop(); frameList(); return; }
    const t = e.target.closest("[data-tab]"); if (t) setTab(t.dataset.tab);
  });
  bar.addEventListener("input", (e) => { if (e.target.matches("input[type=search]")) { q = e.target.value; renderList(); } });
  list.addEventListener("click", (e) => { const r = e.target.closest("[data-corp]"); if (r) openCorp(r.dataset.corp); });
  list.addEventListener("mouseover", (e) => { const r = e.target.closest("[data-corp]");
    if (map.getLayer("co-hq")) map.setPaintProperty("co-hq", "circle-stroke-width", r ? ["case", ["==", ["get", "id"], r.dataset.corp], 3.5, 1.2] : 1.6); });
  brief.addEventListener("click", (e) => { const r = e.target.closest("[data-corp]"); if (r && r.dataset.corp !== C?.id) openCorp(r.dataset.corp); });
  right.addEventListener("click", (e) => {
    const fl = e.target.closest("[data-flow]");
    if (fl && C) { const f = C.flows[+fl.dataset.flow], ref = C.view?.lon ?? C.lon; fit([near([f.fromLon, f.fromLat], ref), near([f.toLon, f.toLat], ref)], 5); return; }
    const l = e.target.closest("[data-link]"); if (l) showLink(+l.dataset.link); });
  strip.addEventListener("click", (e) => { const x = e.target.closest("[data-ev]"); if (!x) return; const ev = world.chronicle.find((v) => String(v.id) === x.dataset.ev);
    if (ev?.lat != null) { popup?.remove(); popup = new maplibregl.Popup({ className: "ci-pop", closeButton: false, offset: 10, maxWidth: "260px" }).setLngLat([ev.lon, ev.lat])
      .setHTML(`<span class="b">${esc(ev.category ?? ev.type)} · ${fmtDate(ev.date)}</span><b>${esc(ev.title)}</b>${ev.summary ? `<p>${esc(ev.summary)}</p>` : ""}`).addTo(map); fit([[ev.lon, ev.lat]], 6); } });
  legend.addEventListener("click", (e) => { const b = e.target.closest("[data-layer]"); if (!b) return; const k = b.dataset.layer;
    if (hidden.has(k)) hidden.delete(k); else hidden.add(k); b.setAttribute("aria-pressed", !hidden.has(k)); applyLayers(); });
  addEventListener("keydown", (e) => { if (e.key !== "Escape" || !mode) return; if (mode === "detail") openList(); else close(); });

  return { openList, openCorp, close, active: () => !!mode, restore: () => { if (mode === "detail") draw(() => drawDetail(C)); else if (mode === "list") renderList(); } };
}
