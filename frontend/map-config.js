// Конфіг мапи — з бази через /api/map-config: годинники в шапці.
const API = "/api"; // той самий домен: nginx (web.conf) проксує /api у бекенд — локально й на проді однаково
const cfg = await fetch(`${API}/map-config`).then((r) => r.json());

export const WORLD_CLOCKS = cfg.clocks.map((c) => ({ city: c.city, tz: c.tz, flag: c.flag, hc: c.color }));
