// Шапка ATLAS для нової мапи: годинники Домів (WORLD_CLOCKS з бази) і ринок (/api/market).
import { WORLD_CLOCKS } from "./map-config.js";
const API = "/api"; // той самий домен: nginx (web.conf) проксує /api у бекенд — локально й на проді однаково
const $ = (id) => document.getElementById(id);

// годинники — сегменти «прапор + час», міста за місцевим часом; ніч (20–6) приглушена
function tickClock() {
  const now = new Date();
  const list = WORLD_CLOCKS.map((c) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: c.tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now).map((x) => [x.type, +x.value]));
    return { ...c, h: p.hour, m: p.minute, t: p.hour * 60 + p.minute };
  }).sort((a, b) => a.t - b.t);
  $("clocks").innerHTML = list.map((c) => `<span class="tseg${c.h < 6 || c.h >= 20 ? " night" : ""}" title="${c.city}">
    <img src="https://flagcdn.com/${c.flag}.svg" alt="${c.city}"><span class="tv">${String(c.h).padStart(2, "0")}:${String(c.m).padStart(2, "0")}</span></span>`).join("");
}
tickClock();
setInterval(tickClock, 1000);

// ринок: BTC, Brent, USD/UAH, USD/RUB — бекенд ходить до CoinGecko / Yahoo / ExchangeRate-API
const fmtMoney = (v, d) => "$" + v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
function fmtChange(chip, el, pct) {
  chip.classList.remove("up", "down");
  if (pct == null) { el.textContent = ""; el.className = "tc fx-chg"; return; }
  const up = pct >= 0;
  el.textContent = (up ? "▲ +" : "▼ −") + Math.abs(pct).toFixed(1) + "%";
  el.className = "tc fx-chg " + (up ? "up" : "down");
  chip.classList.add(up ? "up" : "down");
}
const FX = [["btcUsd", "fxBtc", (v) => fmtMoney(v, 0)], ["brentUsd", "fxBrent", (v) => fmtMoney(v, 2)],
  ["usdUah", "fxUah", (v) => v.toFixed(2)], ["usdRub", "fxRub", (v) => v.toFixed(2)]];
async function refreshMarket() {
  try {
    const m = await fetch(`${API}/market`).then((r) => r.json());
    for (const [key, id, fmt] of FX) {
      if (!m[key]) continue;
      $(`${id}Val`).textContent = fmt(m[key].value);
      fmtChange($(id), $(`${id}Chg`), m[key].change24h);
    }
  } catch { /* лишаємо «···» — не критично для мапи */ }
}
refreshMarket();
setInterval(refreshMarket, 60000);
