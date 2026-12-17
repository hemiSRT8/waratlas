// Лідери другого ряду: країни без лорда в базі. Окремо від основних лордів —
// свої дані (data/click-leaders.json), свої фото (assets/portraits/on-click/), свій скрипт завантаження.
// Показуються лише на глибокому зумі (tier 6), розміщує їх той самий розв'язувач, що й основних.
export const EXTRA_TIER = 6;

export async function loadExtraLeaders() {
  const rows = await fetch("data/click-leaders.json", { cache: "no-cache" }).then((r) => r.json());
  return rows.map((l) => ({
    id: l.id, countryCode: l.id, leaderName: l.name, role: l.title, flag: l.flag, image: l.image,
    latitude: l.lat, longitude: l.lon, capital: l.capital, tier: l.tier ?? EXTRA_TIER, // tier у даних — якщо країну треба показати раніше
  }));
}
