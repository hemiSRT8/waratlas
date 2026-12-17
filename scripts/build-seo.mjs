// Генератор SEO-сторінок ATLAS: з API збирає статичні HTML-сторінки (країни, війни, блоки, розділи, корпорації),
// які пошуковик читає без JS, і sitemap.xml. Кожна сторінка — справжній текст і таблиці з бази з джерелами
// та кнопкою «Open on the live map», що відкриває мапу на тому ж об'єкті (?country=…, ?conflict=…).
// Запуск: node scripts/build-seo.mjs  (API за замовчуванням http://localhost:8080/api; ATLAS_API=… — інший)
import { mkdir, writeFile, rm, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = "https://atlaswatch.ai";
const API = process.env.ATLAS_API ?? "http://localhost:8080/api";
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "frontend");
const get = (p) => fetch(`${API}/${p}`).then((r) => { if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json(); });

const [world, alliances, profiles, nuclear, metrics, corps, cfg, flows, blocs] = await Promise.all(
  ["world", "alliances", "profiles", "nuclear", "conflict-metrics", "corporations", "map-config", "flows", "blocs"].map(get));
const geo = JSON.parse(await readFile(join(OUT, "data/countries.geojson"), "utf8"));

// ── назви й адреси — так само, як у застосунку (index.html countryName, sections.js slug)
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
// Канади немає в контурах мапи (і в її iso2) — код задаємо явно; ЄС — не країна, але сторона угод
const iso2 = { CAN: "CA", ...Object.fromEntries(geo.features.filter((f) => f.properties.iso2).map((f) => [f.properties.a3, f.properties.iso2])) };
const blocName = { EU: "European Union", ...Object.fromEntries(blocs.map((b) => [b.id, b.name])) };
const name = (id) => world.houses.find((h) => h.id === id)?.name ?? blocName[id] ?? (iso2[id] ? regionNames.of(iso2[id].toUpperCase()) : id);
export const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const nf = new Intl.NumberFormat("en-GB");
const longN = new Intl.NumberFormat("en-GB", { notation: "compact", compactDisplay: "long", maximumFractionDigits: 1 });
const shortN = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });
const usd = (n) => "$" + longN.format(n);
const date = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const year = (d) => d.slice(0, 4);
const AT = world.at;

// ── довідники
const prof = (id) => profiles.find((p) => p.id === id);
const nuke = (id) => nuclear.arsenals.find((a) => a.country === id);
const house = (id) => world.houses.find((h) => h.id === id);
const capital = (id) => cfg.countries.find((c) => c.id === id)?.capital;
const blocOf = (id) => alliances.find((a) => a.members.includes(id));
const HOUSE_SLUG = { eagle: "atlantic-accords", dragon: "dragon-pact", neutral: "non-aligned" };
const houseLabel = (a) => (a.id === "neutral" ? "Non-aligned" : a.label);
const CORP_HOUSE = { west: "Atlantic Accords", china: "Dragon Pact", energy: "Oil", neutral: "Neutral" };

// війни: жертва + дата початку → сторони; ключ як у застосунку ('UKR|2022-02-24')
const wars = Object.values(world.banners.filter((b) => b.kind === "war").reduce((m, b) => {
  const k = `${b.b}|${b.since}`;
  (m[k] ??= { key: k, victim: b.b, since: b.since, label: b.label, aggressors: [], source: b.source }).aggressors.push(b.a);
  return m;
}, {})).map((w) => ({ ...w, slug: slug([...w.aggressors, w.victim].map(name).join(" ") + " war"),
  title: `${w.aggressors.map(name).join(" & ")} vs ${name(w.victim)}` }));
const warsOf = (id) => wars.filter((w) => w.victim === id || w.aggressors.includes(id));

// сторінки країн — лише там, де є дані (герб або профіль), щоб не плодити порожні сторінки
const COUNTRY_IDS = [...new Set([...world.houses.filter((h) => h.type === "state").map((h) => h.id), ...profiles.map((p) => p.id)])]
  .filter((id) => iso2[id] || house(id)).sort((a, b) => name(a).localeCompare(name(b)));
const countryUrl = (id) => (COUNTRY_IDS.includes(id) ? `/country/${slug(name(id))}/` : null);
const countryLink = (id) => (countryUrl(id) ? `<a href="${countryUrl(id)}">${esc(name(id))}</a>` : esc(name(id)));

// ── каркас сторінки
const NAV = [["/houses/", "Houses"], ["/corporations/", "Corporations"], ["/manpower/", "Manpower"], ["/conflicts/", "Conflicts"], ["/live-events/", "Live events"], ["/doomsday/", "Doomsday"]];
const pages = [];
function page({ path, title, description, h1, lead, crumbs = [], body, cta, about }) {
  const url = SITE + path;
  const trail = [["/", "ATLAS"], ...crumbs];
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "WebPage", "@id": url, url, name: title, description, inLanguage: "en-GB", dateModified: AT, isPartOf: { "@id": `${SITE}/#website` }, ...(about ? { about } : {}) },
    { "@type": "BreadcrumbList", itemListElement: trail.map(([p, n], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: SITE + p })) },
  ] };
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#03060c">
  <meta name="color-scheme" content="dark">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="ATLAS">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${SITE}/assets/og-image.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="en_GB">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${SITE}/assets/og-image.jpg">
  <link rel="icon" type="image/png" href="/assets/favicon.png">
  <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap" media="print" onload="this.media='all'">
  <link rel="stylesheet" href="/assets/page.css">
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<header class="pg-top">
  <a class="pg-logo" href="/"><img src="/assets/atlas-logo-624.png" alt="ATLAS — Artificial Intelligence Tracking &amp; Analysis System" width="160" height="39"></a>
  <nav aria-label="Sections">${NAV.map(([p, n]) => `<a href="${p}"${path.startsWith(p) ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav>
</header>
<main class="pg">
  <nav class="pg-crumbs" aria-label="Breadcrumb">${trail.map(([p, n], i) => (i < trail.length - 1 ? `<a href="${p}">${esc(n)}</a>` : `<span>${esc(n)}</span>`)).join("<i>/</i>")}</nav>
  <h1>${esc(h1)}</h1>
  <p class="pg-lead">${lead}</p>
  ${cta ? `<a class="pg-cta" href="${cta}">Open on the live map <span aria-hidden="true">→</span></a>` : ""}
  ${body}
</main>
<footer class="pg-foot">
  <nav aria-label="Site">${NAV.map(([p, n]) => `<a href="${p}">${n}</a>`).join("")}<a href="/">Live map</a></nav>
  <nav class="pg-legal" aria-label="Legal"><a href="/credits/">Credits</a><a href="/disclaimer/">Disclaimer</a><a href="/privacy/">Privacy</a></nav>
  <p>ATLAS — Artificial Intelligence Tracking &amp; Analysis System. Data as of ${date(AT)}. Figures come from open sources and are marked as estimates where they are estimates; where data is missing, ATLAS shows a dash rather than a guess.</p>
</footer>
</body>
</html>
`;
  pages.push({ path, html });
}

// ── дрібні блоки розмітки
const figs = (rows) => `<dl class="pg-figs">${rows.filter(([, v]) => v != null && v !== "").map(([k, v, note]) => `<div><dt>${esc(k)}</dt><dd>${v}${note ? `<small>${note}</small>` : ""}</dd></div>`).join("")}</dl>`;
const table = (head, rows, cls = "") => (rows.length ? `<div class="pg-scroll"><table class="${cls}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c ?? "—"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "");
const section = (h, html) => (html ? `<section><h2>${esc(h)}</h2>${html}</section>` : "");
const srcLink = (s) => (s?.url ? `<a href="${esc(s.url)}" rel="nofollow noopener" target="_blank">${esc(s.publisher)}</a>` : esc(s?.publisher ?? ""));
const sources = (list) => {
  const u = [...new Map(list.filter((s) => s?.url).map((s) => [s.url, s])).values()];
  return u.length ? section("Sources", `<ul class="pg-src">${u.map((s) => `<li>${srcLink(s)}${s.title ? ` — ${esc(s.title)}` : ""}</li>`).join("")}</ul>`) : "";
};
const links = (items) => `<ul class="pg-links">${items.join("")}</ul>`;
const per1k = (p) => (p?.armyActive && p.population ? (p.armyActive / p.population) * 1000 : null);
const events = (ids) => world.chronicle.filter((c) => c.actors.some((a) => ids.includes(a))).sort((a, b) => b.date.localeCompare(a.date));
const eventList = (list) => (list.length ? `<ol class="pg-events">${list.map((c) => `<li><time datetime="${c.date}">${date(c.date)}</time><b>${esc(c.title)}</b>${c.summary ? `<p>${esc(c.summary)}</p>` : ""}${c.sources?.length ? `<small>Source: ${c.sources.map(srcLink).join(", ")}</small>` : ""}</li>`).join("")}</ol>` : "");

// ── показники війни
// порядок рядків у таблиці: спершу людська ціна, далі гроші
const METRIC = {
  "losses.total": "Casualties (killed, wounded, missing)", "losses.killed": "Killed", refugees: "Refugees abroad", idp: "Internally displaced",
  "milex.usd": "Military spending", "milex.gdp": "Military spending, share of GDP", "damage.usd": "Direct damage", "recovery.usd": "Recovery needs",
  "manpower.fit": "Fit for military service", "occupied.pct": "Territory occupied",
};
const ORDER = Object.keys(METRIC);
const fmtMetric = (m) => {
  const one = (v) => (m.unit === "USD" ? usd(v) : m.unit === "percent" ? `${nf.format(v)}%` : nf.format(v));
  return m.valueHi != null ? `${one(m.value)}–${one(m.valueHi)}` : one(m.value);
};

// ═══ сторінки країн
for (const id of COUNTRY_IDS) {
  const n = name(id), p = prof(id), h = house(id), a = blocOf(id), nk = nuke(id), ws = warsOf(id);
  const ties = world.banners.filter((b) => b.kind !== "war" && (b.a === id || b.b === id));
  const lord = h?.lord;
  const head = a && a.head && a.head !== id ? name(a.head) : null;
  const lead = [
    lord ? `${esc(n)} is led by <b>${esc(lord.name)}</b>${lord.role ? ` (${esc(lord.role)})` : ""}.` : "",
    a ? (a.id === "neutral" ? `ATLAS counts it among the <a href="/houses/non-aligned/">non-aligned</a> states, outside both power blocs.`
      : a.head === id ? `It heads the <a href="/houses/${HOUSE_SLUG[a.id]}/">${esc(a.label)}</a>, one of the two power blocs ATLAS tracks.`
      : `It belongs to the <a href="/houses/${HOUSE_SLUG[a.id]}/">${esc(a.label)}</a>${head ? `, the bloc led by ${countryLink(a.head)}` : ""}.`) : "",
    ws.map((w) => (w.victim === id ? `Since ${date(w.since)} it has been at war with ${w.aggressors.map(countryLink).join(" and ")} — <a href="/conflict/${w.slug}/">see the war</a>.`
      : `Since ${date(w.since)} it has been at war with ${countryLink(w.victim)} — <a href="/conflict/${w.slug}/">see the war</a>.`)).join(" "),
    nk ? `It holds an estimated <b>${nf.format(nk.total)}</b> nuclear warheads.` : "",
  ].filter(Boolean).join(" ");
  const desc = [`${n} on the ATLAS power map`, lord ? `${lord.name} (${lord.role})` : null, a ? (a.id === "neutral" ? "non-aligned" : `${a.label} member`) : null,
    p?.armyActive ? `${shortN.format(p.armyActive)} active military` : null, p?.population ? `population ${shortN.format(p.population)}` : null,
    nk ? `${nf.format(nk.total)} nuclear warheads` : null, ws.length ? `at war since ${year(ws[0].since)}` : null].filter(Boolean).join(" · ") + ".";
  const body = [
    figs([["Leader", lord ? `${esc(lord.name)}<small>${esc(lord.role)}</small>` : null], ["Capital", capital(id) ? esc(capital(id)) : null],
      ["Bloc", a ? `<a href="/houses/${HOUSE_SLUG[a.id]}/">${esc(houseLabel(a))}</a>` : "—"],
      ["Population", p?.population ? longN.format(p.population) : null], ["Active military", p?.armyActive ? longN.format(p.armyActive) : null],
      ["Reserves", p?.armyReserve ? longN.format(p.armyReserve) : null], ["Military per 1,000 people", per1k(p) != null ? per1k(p).toFixed(1) : null],
      ["GDP", p?.gdpUsdBn ? `${usd(p.gdpUsdBn * 1e9)}${p.gdpYear ? `<small>${p.gdpYear}</small>` : ""}` : null],
      ["Nuclear warheads", nk ? `≈${nf.format(nk.total)}<small>estimate</small>` : null]]),
    section("Wars", ws.length ? links(ws.map((w) => `<li><a href="/conflict/${w.slug}/">${esc(w.title)}</a> — ${esc(w.label)}, since ${date(w.since)}</li>`)) : ""),
    section("Alliances and agreements", table(["Partner", "Relationship", "Since"],
      ties.map((b) => { const o = b.a === id ? b.b : b.a; return [countryLink(o), esc(b.label), date(b.since)]; }))),
    nk ? section("Nuclear arsenal", figs([["Total", `≈${nf.format(nk.total)}`], ["Stockpile", nf.format(nk.stockpile)], ["Deployed", nf.format(nk.deployed)], ["First test", nk.testYear]]) +
      `<p class="pg-note">Estimates by the Federation of American Scientists and SIPRI. <a href="/doomsday/">Compare all nuclear states →</a></p>`) : "",
    section("Recent events", eventList(events([id]).slice(0, 8))),
    a ? section(a.id === "neutral" ? "Other non-aligned states" : `Other ${a.label} members`,
      links(a.members.filter((m) => m !== id && countryUrl(m)).map((m) => `<li>${countryLink(m)}</li>`))) : "",
    sources([...(nk ? nuclear.sources : []), p?.gdpSource, ...ws.map((w) => w.source), ...events([id]).slice(0, 8).flatMap((c) => c.sources ?? [])]),
  ].join("\n");
  page({ path: countryUrl(id), title: `${n}: Leader, Alliances, Military & Wars | ATLAS`, description: desc, h1: n, lead,
    crumbs: [["/houses/", "Houses"], [countryUrl(id), n]], body, cta: `/?country=${slug(n)}`, about: { "@type": "Country", name: n } });
}

// ═══ сторінки воєн
for (const w of wars) {
  const sides = [w.victim, ...w.aggressors], ms = metrics.filter((m) => m.conflict === w.key);
  const days = Math.round((Date.parse(AT) - Date.parse(w.since)) / 864e5);
  const keys = [...new Set(ms.filter((m) => m.metric !== "occupied.pct").map((m) => m.metric))].sort((x, y) => (ORDER.indexOf(x) + 1 || 99) - (ORDER.indexOf(y) + 1 || 99));
  const cell = (actor, k) => { const m = ms.filter((x) => x.actor === actor && x.metric === k).sort((a, b) => b.asOf.localeCompare(a.asOf))[0];
    return m ? `${fmtMetric(m)}${m.note ? `<small>${esc(m.note)}</small>` : ""}` : null; };
  const actors = [...new Set(ms.map((m) => m.actor))];
  const occ = ms.filter((m) => m.metric === "occupied.pct").sort((a, b) => a.asOf.localeCompare(b.asOf));
  const backers = flows.filter((f) => sides.includes(f.to) && ["military", "financial"].includes(f.kind));
  const lead = `${w.aggressors.map(countryLink).join(" and ")} ${w.aggressors.length > 1 ? "have been" : "has been"} at war with ${countryLink(w.victim)} since <b>${date(w.since)}</b> (${esc(w.label.toLowerCase())}) — ${nf.format(days)} days as of ${date(AT)}.`;
  const kill = ms.filter((m) => m.metric === "losses.total");
  const desc = `${w.title}: ${w.label} since ${date(w.since)}.` + (kill.length ? ` Casualties: ${kill.map((m) => `${name(m.actor)} ${shortN.format(m.value)}${m.valueHi ? "–" + shortN.format(m.valueHi) : ""}`).join(", ")}.` : "") +
    (ms.some((m) => m.metric === "refugees") ? " Refugees, military spending, damage and backers — all sourced." : " Sides, forces and timeline — all sourced.");
  const body = [
    section("Sides", table(["Side", "Population", "Active military", "Nuclear warheads"], sides.map((id) => [countryLink(id),
      prof(id)?.population ? longN.format(prof(id).population) : null, prof(id)?.armyActive ? longN.format(prof(id).armyActive) : null, nuke(id) ? `≈${nf.format(nuke(id).total)}` : "None"]))),
    keys.length ? section("Key figures", table(["Measure", ...actors.map((x) => esc(name(x)))], keys.map((k) => [esc(METRIC[k] ?? k), ...actors.map((x) => cell(x, k))]), "pg-cmp")) : "",
    occ.length ? section(`Share of ${name(w.victim)} occupied`, table(["Date", "Occupied", "Note"], occ.map((m) => [date(m.asOf), `${nf.format(m.value)}%`, esc(m.note ?? "")]))) : "",
    backers.length ? section("Support", table(["From", "To", "Kind", "Amount", "Period"], backers.map((f) => [countryLink(f.from), countryLink(f.to), esc(f.kind), `€${nf.format(f.amountEurBn)} billion`, `${date(f.periodStart)} – ${date(f.periodEnd)}`]))) : "",
    section("Latest events", eventList(events(sides).slice(0, 12))),
    sources([w.source, ...ms.map((m) => m.source), ...backers.map((f) => f.source), ...events(sides).slice(0, 12).flatMap((c) => c.sources ?? [])]),
  ].join("\n");
  page({ path: `/conflict/${w.slug}/`, title: `${w.title}: ${keys.length ? "Losses, Costs & Timeline" : "Sides & Timeline"} since ${year(w.since)} | ATLAS`, description: desc,
    h1: `${w.title}`, lead, crumbs: [["/conflicts/", "Conflicts"], [`/conflict/${w.slug}/`, w.title]], body, cta: `/?conflict=${w.slug}`,
    about: { "@type": "Event", name: `${w.title} — ${w.label}`, startDate: w.since } });
}

// ═══ блоки
const totals = (ids) => { const ps = ids.map(prof).filter(Boolean);
  return { n: ps.length, pop: ps.reduce((s, p) => s + (p.population ?? 0), 0), act: ps.reduce((s, p) => s + (p.armyActive ?? 0), 0),
    nukes: ids.reduce((s, id) => s + (nuke(id)?.total ?? 0), 0) }; };
for (const a of alliances) {
  const t = totals(a.members), path = `/houses/${HOUSE_SLUG[a.id]}/`, label = houseLabel(a);
  const bw = wars.filter((w) => [w.victim, ...w.aggressors].some((x) => a.members.includes(x)));
  const lead = a.id === "neutral" ? `The non-aligned states ATLAS tracks stand outside both the Atlantic Accords and the Dragon Pact: ${a.members.map(countryLink).join(", ")}.`
    : `The ${esc(a.label)} is ${a.head ? `led by ${countryLink(a.head)}${house(a.head)?.lord ? ` (${esc(house(a.head).lord.name)})` : ""} and ` : ""}has <b>${a.members.length}</b> member states on record${a.id === "eagle" ? ", including every NATO member" : ""}.`;
  const body = [
    figs([["Member states", nf.format(a.members.length)], ["Population", t.pop ? longN.format(t.pop) : null, `across ${t.n} states with data`],
      ["Active military", t.act ? longN.format(t.act) : null, `across ${t.n} states with data`], ["Nuclear warheads", t.nukes ? `≈${nf.format(t.nukes)}` : "None"]]),
    section("Members", table(["State", "Population", "Active military", "Nuclear warheads"], [...a.members].sort((x, y) => name(x).localeCompare(name(y))).map((id) =>
      [countryLink(id) + (id === a.head ? " <small>head</small>" : ""), prof(id)?.population ? shortN.format(prof(id).population) : null, prof(id)?.armyActive ? shortN.format(prof(id).armyActive) : null, nuke(id) ? `≈${nf.format(nuke(id).total)}` : null]))),
    section("Wars involving members", bw.length ? links(bw.map((w) => `<li><a href="/conflict/${w.slug}/">${esc(w.title)}</a> — since ${date(w.since)}</li>`)) : ""),
    section("Other blocs", links(alliances.filter((x) => x !== a).map((x) => `<li><a href="/houses/${HOUSE_SLUG[x.id]}/">${esc(houseLabel(x))}</a></li>`))),
  ].join("\n");
  page({ path, title: a.id === "neutral" ? "Non-aligned States: Who Stays Outside the Power Blocs | ATLAS" : `${a.label}: Members, Military & Nuclear Power | ATLAS`,
    description: a.id === "neutral" ? `The non-aligned states outside the Atlantic Accords and Dragon Pact: ${a.members.map(name).join(", ")} — population, forces and arsenals.`
      : `${a.label}: ${a.members.length} member states${a.head ? ` led by ${name(a.head)}` : ""} — population ${shortN.format(t.pop)}, ${shortN.format(t.act)} active military, ≈${nf.format(t.nukes)} nuclear warheads.`,
    h1: label, lead, crumbs: [["/houses/", "Houses"], [path, label]], body, cta: `/?house=${HOUSE_SLUG[a.id]}`, about: { "@type": "Thing", name: label } });
}

// ═══ розділи
page({ path: "/houses/", title: "Houses: The World's Power Blocs — Atlantic Accords vs Dragon Pact | ATLAS",
  description: "The two power blocs that shape the world map — the Atlantic Accords and the Dragon Pact — and the non-aligned states between them, with their leaders and members.",
  h1: "Houses — the power blocs", lead: "ATLAS splits the world into two blocs — the Atlantic Accords and the Dragon Pact — with the non-aligned in between. Each bloc has a head, members and a share of the world's people, armies and warheads.",
  crumbs: [["/houses/", "Houses"]], cta: "/?view=houses",
  body: [section("Blocs", table(["Bloc", "Head", "Members", "Population", "Active military", "Nuclear warheads"], alliances.map((a) => { const t = totals(a.members);
    return [`<a href="/houses/${HOUSE_SLUG[a.id]}/">${esc(houseLabel(a))}</a>`, a.head ? countryLink(a.head) : "—", nf.format(a.members.length), shortN.format(t.pop), shortN.format(t.act), t.nukes ? `≈${nf.format(t.nukes)}` : "None"]; }))),
    section("Leaders on the map", table(["State", "Leader", "Role", "Bloc"], COUNTRY_IDS.filter((id) => house(id)?.lord).map((id) => [countryLink(id), esc(house(id).lord.name), esc(house(id).lord.role), blocOf(id) ? esc(houseLabel(blocOf(id))) : "—"])))].join("\n") });

const ranked = [...profiles].filter((p) => p.armyActive).sort((a, b) => b.armyActive - a.armyActive);
page({ path: "/manpower/", title: "Manpower: Largest Armies & Population by Country and Bloc | ATLAS",
  description: `Active military, reserves and population for ${profiles.length} key states and both power blocs — ${name(ranked[0].id)} leads with ${shortN.format(ranked[0].armyActive)} active personnel.`,
  h1: "Manpower — people and fighting power", lead: "Who has more people and more soldiers: active military, reserves and population for the states ATLAS tracks, by country and by bloc.",
  crumbs: [["/manpower/", "Manpower"]], cta: "/?view=manpower",
  body: [section("By bloc", table(["Bloc", "Population", "Active military"], alliances.map((a) => { const t = totals(a.members); return [`<a href="/houses/${HOUSE_SLUG[a.id]}/">${esc(houseLabel(a))}</a>`, longN.format(t.pop), longN.format(t.act)]; }))),
    section("Largest active militaries", table(["#", "State", "Active military", "Reserves", "Population", "Military per 1,000"], ranked.map((p, i) =>
      [i + 1, countryLink(p.id), nf.format(p.armyActive), p.armyReserve ? nf.format(p.armyReserve) : null, nf.format(p.population), per1k(p).toFixed(1)]))),
    `<p class="pg-note">Population, active and reserve forces — ATLAS country profiles (IISS / open sources).</p>`].join("\n") });

const ars = [...nuclear.arsenals].sort((a, b) => b.total - a.total);
page({ path: "/doomsday/", title: "Nuclear Warheads by Country: World Nuclear Arsenals | ATLAS",
  description: `World nuclear arsenals: ≈${nf.format(nuclear.worldTotal)} warheads across ${ars.length} states — ${ars.slice(0, 2).map((a) => `${name(a.country)} ≈${nf.format(a.total)}`).join(", ")}. Deployed, stockpiled and by bloc.`,
  h1: "Doomsday — the nuclear balance", lead: `The world holds an estimated <b>${nf.format(nuclear.worldTotal)}</b> nuclear warheads across ${ars.length} states, of which about ${nf.format(nuclear.worldDeployed)} are deployed. Estimates as of ${date(nuclear.updated)}.`,
  crumbs: [["/doomsday/", "Doomsday"]], cta: "/?view=doomsday",
  body: [figs([["World total", `≈${nf.format(nuclear.worldTotal)}`], ["Military stockpile", nf.format(nuclear.worldStockpile)], ["Deployed", nf.format(nuclear.worldDeployed)], ["Nuclear states", ars.length]]),
    section("Warheads by state", table(["#", "State", "Total", "Stockpile", "Deployed", "First test", "Bloc"], ars.map((a, i) =>
      [i + 1, countryLink(a.country), nf.format(a.total), nf.format(a.stockpile), nf.format(a.deployed), a.testYear, blocOf(a.country) ? esc(houseLabel(blocOf(a.country))) : "—"]))),
    section("By bloc", table(["Bloc", "Warheads"], alliances.map((a) => [`<a href="/houses/${HOUSE_SLUG[a.id]}/">${esc(houseLabel(a))}</a>`, `≈${nf.format(totals(a.members).nukes)}`]))),
    sources(nuclear.sources)].join("\n") });

page({ path: "/conflicts/", title: "Active Wars: Who Fights Whom, Who Backs Whom | ATLAS",
  description: `Active wars on the ATLAS map: ${wars.map((w) => w.title).join("; ")} — sides, losses, costs and the latest events.`,
  h1: "Conflicts — active wars", lead: "Who fights whom, who backs whom, and what it costs — every war ATLAS tracks, with sourced figures.",
  crumbs: [["/conflicts/", "Conflicts"]], cta: "/?view=conflicts",
  body: section("Wars", table(["War", "Since", "Days"], wars.map((w) => [`<a href="/conflict/${w.slug}/">${esc(w.title)}</a><small>${esc(w.label)}</small>`, date(w.since), nf.format(Math.round((Date.parse(AT) - Date.parse(w.since)) / 864e5))]))) });

const recent = [...world.chronicle].sort((a, b) => b.date.localeCompare(a.date));
page({ path: "/live-events/", title: "Live Events: Strikes, Sanctions & Politics in the Last 30 Days | ATLAS",
  description: `The latest events on the ATLAS map — ${recent.slice(0, 2).map((c) => c.title).join("; ")} — with dates and sources.`,
  h1: "Live events", lead: `The latest strikes, sanctions, economic and political events ATLAS has on record, newest first. Updated ${date(AT)}.`,
  crumbs: [["/live-events/", "Live events"]], cta: "/",
  body: section("Events", eventList(recent)) });

const cr = [...corps].sort((a, b) => (b.marketCapBn ?? 0) - (a.marketCapBn ?? 0));
page({ path: "/corporations/", title: "Corporations Behind State Power: Market Cap by Bloc | ATLAS",
  description: `${corps.length} companies behind state power — ${cr.slice(0, 3).map((c) => c.name).join(", ")} and more — by market cap, sector and bloc alignment.`,
  h1: "Corporations — shadow power", lead: "The companies behind state power: market capitalisation, revenue, sector and which bloc they sit in.",
  crumbs: [["/corporations/", "Corporations"]], cta: "/?view=corporations",
  body: section("Companies", table(["#", "Company", "Country", "Sector", "Market cap", "Revenue", "Bloc"], cr.map((c, i) =>
    [i + 1, `<a href="/corporation/${c.id}/">${esc(c.name)}</a>`, c.countryId ? countryLink(c.countryId) : esc(c.country), esc(c.sector), c.marketCapBn ? usd(c.marketCapBn * 1e9) : null, c.revenueBn ? usd(c.revenueBn * 1e9) : null, esc(CORP_HOUSE[c.house] ?? "—")]))) });

for (const c of corps) {
  const path = `/corporation/${c.id}/`;
  const desc = `${c.name}: ${c.sector}, headquartered in ${c.hqCity ? `${c.hqCity}, ` : ""}${c.country}${c.marketCapBn ? ` — market cap ${usd(c.marketCapBn * 1e9)}` : ""}${c.ceo ? `, ${c.ceoTitle ?? "CEO"} ${c.ceo}` : ""}. Bloc alignment and links on ATLAS.`;
  const body = [
    figs([["Sector", esc(c.sector)], ["Headquarters", [c.hqCity, c.countryId ? countryLink(c.countryId) : esc(c.country)].filter(Boolean).join(", ")], ["Bloc", esc(CORP_HOUSE[c.house] ?? "—")],
      ["Market cap", c.marketCapBn ? usd(c.marketCapBn * 1e9) : null], ["Revenue", c.revenueBn ? `${usd(c.revenueBn * 1e9)}${c.fiscalYear ? `<small>FY ${esc(c.fiscalYear)}</small>` : ""}` : null],
      ["Employees", c.employees ? nf.format(c.employees) : null], [c.ceoTitle ?? "CEO", c.ceo ? `${esc(c.ceo)}${c.ceoSince ? `<small>since ${c.ceoSince}</small>` : ""}` : null],
      ["Founded", c.founded], ["Ownership", c.ownership ? esc(c.ownership) : null], ["AI role", c.aiRole ? esc(c.aiRole) : null]]),
    c.sanctions ? section("Sanctions", `<p>${esc(c.sanctions)}</p>`) : "",
    c.products?.length ? section("Key products", links(c.products.map((x) => `<li>${esc(x.name)} <small>${esc(x.category)}</small></li>`))) : "",
    c.links?.length ? section("Links to other companies", table(["Company", "Relation", "Note"], c.links.map((l) =>
      [corps.some((x) => x.id === l.targetId) ? `<a href="/corporation/${l.targetId}/">${esc(l.targetName)}</a>` : esc(l.targetName), esc(l.relation), esc(l.note ?? "")]))) : "",
    sources([c.source, c.sanctionsSource]),
  ].join("\n");
  page({ path, title: `${c.name}: Market Cap, Sector & Bloc Alignment | ATLAS`, description: desc, h1: c.name,
    lead: esc(c.fact ?? `${c.name} — ${c.sector}.`), crumbs: [["/corporations/", "Corporations"], [path, c.name]], body, cta: `/?corp=${c.id}`,
    about: { "@type": "Corporation", name: c.name, ...(c.ticker ? { tickerSymbol: c.ticker } : {}) } });
}

// ═══ правові сторінки: автори й ліцензії (вимога CC BY / CC BY-SA — показати на сайті), застереження, приватність
const clickLeaders = JSON.parse(await readFile(join(OUT, "data/click-leaders.json"), "utf8"));
const clickCredits = JSON.parse(await readFile(join(OUT, "assets/portraits/on-click/credits.json"), "utf8"));
// портрети з архіву (колишні лорди) — лише в CREDITS.md: «- **id**: Автор. Ліцензія (url). Змінено. Оригінал: url»
const archive = (await readFile(join(OUT, "..", "CREDITS.md"), "utf8")).split("\n").map((l) => l.match(/^- \*\*(\w+)\*\*: (.+?)\. (.+?)(?: \((https?:[^)]+)\))?\. Змінено\. Оригінал: (\S+)/)).filter(Boolean)
  .map(([, id, author, license, licenseUrl, sourceUrl]) => ({ id, author, license, licenseUrl, sourceUrl }));
const credit = (who, c) => [esc(who), esc(String(c.author ?? "").replace(/&amp;/g, "&")), c.licenseUrl ? `<a href="${esc(c.licenseUrl)}" rel="license nofollow noopener" target="_blank">${esc(c.license)}</a>` : esc(c.license),
  c.sourceUrl ? `<a href="${esc(c.sourceUrl)}" rel="nofollow noopener" target="_blank">Wikimedia Commons</a>` : "—"];
const lordRows = world.houses.filter((h) => h.lord?.credit).map((h) => credit(`${h.lord.name} (${name(h.id)})`, h.lord.credit));
// колишні лорди (мапа в минулому, ?at=) — їхні ліцензії в базі; проходимо світ на 1-ше число кожного місяця з 2014-го
const past = new Map();
for (let y = 2014; y <= +AT.slice(0, 4); y++) for (let m = 1; m <= 12; m++) {
  const d = `${y}-${String(m).padStart(2, "0")}-01`; if (d > AT) break;
  for (const h of (await get(`world?at=${d}`)).houses) if (h.lord?.credit) past.set(h.lord.id, [`${h.lord.name} (${name(h.id)})`, h.lord.credit]);
}
const seen = new Set(world.houses.map((h) => h.lord?.id));
const archiveRows = [...[...past].filter(([id]) => !seen.has(id)).map(([, [who, c]]) => credit(who, c)),
  ...archive.filter((c) => !seen.has(c.id) && !past.has(c.id)).map((c) => credit({ vonderleyen: "Ursula von der Leyen (EU)" }[c.id] ?? c.id[0].toUpperCase() + c.id.slice(1), c))];
const clickRows = clickLeaders.filter((l) => clickCredits[l.id.toLowerCase()]).map((l) => { const c = clickCredits[l.id.toLowerCase()];
  return credit(`${l.name} (${name(l.id)})`, { author: c.author, license: c.license, licenseUrl: c.license_url, sourceUrl: c.page }); });
const publishers = [...new Map([...nuclear.sources, ...metrics.map((m) => m.source), ...flows.map((f) => f.source), ...world.chronicle.flatMap((c) => c.sources ?? []),
  ...corps.map((c) => c.source)].filter((x) => x?.publisher).map((x) => [x.publisher, x])).values()].sort((a, b) => a.publisher.localeCompare(b.publisher));
page({ path: "/credits/", title: "Credits & Licences | ATLAS", description: "Who made the images, maps and data behind ATLAS: portrait authors and licences, map and imagery providers, fonts, software and data sources.",
  h1: "Credits & licences", lead: "ATLAS is built on the work of photographers, mapmakers and researchers. Portraits are used under their free licences and have been modified (cropped, colour-graded and framed); each links to its original.",
  crumbs: [["/credits/", "Credits"]],
  body: [section("Portraits — heads of state on the map", table(["Person", "Author", "Licence", "Original"], lordRows)),
    section("Portraits — leaders shown on click", table(["Person", "Author", "Licence", "Original"], clickRows)),
    archiveRows.length ? section("Portraits — archive", table(["Portrait", "Author", "Licence", "Original"], archiveRows)) : "",
    section("Maps and imagery", links([
      '<li>Base map tiles — <a href="https://openfreemap.org" rel="nofollow noopener" target="_blank">OpenFreeMap</a>, © <a href="https://openmaptiles.org" rel="nofollow noopener" target="_blank">OpenMapTiles</a>, data © <a href="https://www.openstreetmap.org/copyright" rel="nofollow noopener" target="_blank">OpenStreetMap contributors</a> (ODbL)</li>',
      '<li>Satellite and night imagery — <a href="https://earthdata.nasa.gov/gibs" rel="nofollow noopener" target="_blank">NASA EOSDIS GIBS</a></li>',
      '<li>Country boundaries — <a href="https://www.naturalearthdata.com" rel="nofollow noopener" target="_blank">Natural Earth</a> (public domain)</li>',
      '<li>Flags — <a href="https://flagpedia.net" rel="nofollow noopener" target="_blank">flagcdn.com / Flagpedia</a></li>',
      '<li>City populations — <a href="https://www.wikidata.org" rel="nofollow noopener" target="_blank">Wikidata</a> (CC0) and <a href="https://www.geonames.org" rel="nofollow noopener" target="_blank">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/" rel="license nofollow noopener" target="_blank">CC BY 4.0</a>); each city links to its record on the map</li>'])),
    section("Software and fonts", links([
      '<li><a href="https://maplibre.org" rel="nofollow noopener" target="_blank">MapLibre GL JS</a> (BSD-3-Clause)</li>',
      '<li><a href="https://www.ibm.com/plex/" rel="nofollow noopener" target="_blank">IBM Plex</a> (SIL Open Font License), served by Google Fonts</li>'])),
    section("Data sources", `<p>Every figure on ATLAS links to its source. Publishers cited across the site include:</p>${links(publishers.map((x) => `<li>${srcLink(x)}</li>`))}`),
    section("Company names and logos", "<p>Company names, logos and trademarks belong to their owners and are shown only to identify the companies. Logos are fetched from public favicon services.</p>"),
  ].join("\n") });

page({ path: "/disclaimer/", title: "Disclaimer | ATLAS", description: "ATLAS is an independent information project: figures are estimates from open sources, and its bloc framing is analytical, not official.",
  h1: "Disclaimer", lead: "ATLAS is an independent information and analysis project. It is not affiliated with, endorsed by or acting for any government, armed force, alliance, international organisation or company.",
  crumbs: [["/disclaimer/", "Disclaimer"]],
  body: [section("Figures are estimates", "<p>All figures come from open sources — research institutes, international organisations, official statistics and the press — and are linked to them. Many are estimates, especially for military strength, casualties and nuclear arsenals; they are marked as such, and sources can disagree or change. Where data is missing, ATLAS shows a dash rather than a guess.</p>"),
    section("The bloc framing is analytical", "<p>“Atlantic Accords”, “Dragon Pact” and “Non-aligned” are ATLAS’s own analytical grouping of states by alignment. They are not official treaties or alliances, and membership in them is not a legal or political statement about any country.</p>"),
    section("No advice, no operational data", "<p>Nothing on ATLAS is military, financial, investment or legal advice. Market prices are indicative and may be delayed. ATLAS does not publish information on troop positions, strike locations or air-defence activity.</p>"),
    section("Images and trademarks", '<p>Portraits are used under free licences — see <a href="/credits/">Credits</a>. Company names and logos belong to their owners.</p>'),
  ].join("\n") });

page({ path: "/privacy/", title: "Privacy | ATLAS", description: "ATLAS does not collect personal data or set cookies. What is stored in your browser, which third-party services load content, and what the server logs.",
  h1: "Privacy", lead: "ATLAS does not ask for, collect or sell personal data, and it does not set cookies or use advertising or tracking.",
  crumbs: [["/privacy/", "Privacy"]],
  body: [section("Stored in your browser", `<p>The guide robot remembers, in your browser’s local storage only, whether it has already introduced itself and shown each tab’s tips (keys starting with <code>atlas.guide</code>). This never leaves your device; clearing site data resets it.</p>`),
    section("Third-party services", "<p>To draw the map and the interface, your browser loads content directly from these services, which therefore receive your IP address and standard browser information:</p>" + links([
      "<li>OpenFreeMap — base map tiles and map fonts</li>", "<li>NASA EOSDIS GIBS — satellite and night imagery</li>", "<li>Google Fonts — the IBM Plex typefaces</li>",
      "<li>jsDelivr — the MapLibre map library</li>", "<li>flagcdn.com — country flags</li>", "<li>DuckDuckGo — company logos</li>"])),
    section("Server logs", "<p>Like any website, the ATLAS server keeps standard technical logs (IP address, time, requested page, browser) to keep the service secure and working. They are not used to identify or profile visitors and are deleted periodically.</p>"),
    section("Changes", `<p>If ATLAS adds analytics or any feature that processes personal data, this page will be updated first. Last updated ${date(AT)}.</p>`),
  ].join("\n") });

// ═══ запис: старі згенеровані теки прибираються, щоб видалене з бази не лишалось у пошуку
for (const d of ["country", "conflict", "corporation", "houses", "manpower", "doomsday", "conflicts", "live-events", "corporations", "credits", "disclaimer", "privacy"]) await rm(join(OUT, d), { recursive: true, force: true });
for (const p of pages) { const f = join(OUT, p.path, "index.html"); await mkdir(dirname(f), { recursive: true }); await writeFile(f, p.html); }
const urls = ["/", ...pages.map((p) => p.path)];
await writeFile(join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${AT}</lastmod></url>`).join("\n")}
</urlset>
`);
console.log(`${pages.length} pages + sitemap (${urls.length} URLs), data as of ${AT}`);
