// Гід-робот (прототип онбордингу): робот без фону завжди в лівому нижньому куті, клік по ньому — підказка,
// над ним — підказка-думка. «Show me around» — тур: робот злітає на соплах і літає до Layers і під кожен таб, пояснюючи його;
// «What is ATLAS?» — досьє про проєкт (друкується). Кадр — assets/guide-body.png + guide-arm.png (рука окремо, щоб показувати).
// тур: [селектор, текст, як показати]; таби зліва направо, далі Layers унизу праворуч — і додому ліворуч
const TOUR = [
  ['.sn-item[data-id="houses"]', "Houses — the power blocs: Atlantic Accords, Dragon Pact and the non-aligned, with the leaders who run them."],
  ['.sn-item[data-id="corporations"]', "Corporations — the companies behind state power: market cap, sectors and which bloc they sit in."],
  ['.sn-item[data-id="manpower"]', "Manpower — population and fighting power: who has more people and more soldiers."],
  ['.sn-item[data-id="conflicts"]', "Conflicts — active wars: who fights whom, who backs whom, and what it costs."],
  ['.sn-item[data-id="live"]', "Live events — what happened in the last 30 days."],
  ['.sn-item[data-id="doomsday"]', "Doomsday — the nuclear balance: warheads by state and by bloc."],
  [".lyr-btn", "Layers — down here. Switch the base map style; the data on top stays the same.", "above"],
];
const HELLO = "Hi, I'm Atlas. I'll help you navigate — want a quick tour? Or just click any country or leader on the map for its dossier.";
// підказки вкладок: при першому відкритті вкладки робот підлітає до головного елемента й питає, чи показати; раз на браузер
const TIPS = {
  "houses-mode": {
    key: "houses", ask: "First time in Houses? Want me to walk you through it?",
    steps: [
      [".hv-sw", "This is the bloc switcher — members and share of GDP for each house. Click a row to light up its members and open its panel."],
      ['.lord[title^="United States"]', "Each portrait is a head of state, sitting on their country. Click one for that country's dossier."],
    ],
  },
  "corp-mode": {
    key: "corporations", ask: "First time in Corporations? Want me to walk you through it?",
    steps: [
      [".co-bar", "Every company behind state power — market cap, revenue, sector and bloc. Filter by sector at the top; click a row for the full dossier."],
    ],
  },
  "manpower-mode": {
    key: "manpower", ask: "First time in Manpower? Want me to walk you through it?",
    steps: [
      [".mp-bar", "Totals for every bloc — active military, population, reserves and men of fighting age. Click a bloc to light up its members.", "above"],
      ['.lord[title^="United States"] .nk-hud', "Under each portrait: active military on top, population below. Click a country to compare it with its bloc."],
    ],
  },
  "conflict-mode": {
    key: "conflicts", ask: "First time in the war room? Want me to walk you through it?",
    steps: [
      [".ci-brief", "The brief compares both sides — forces, money, mobilisation and losses — each figure with its source.", "side"],
      [".ci-actors", "Who stands behind each side: allies, partners and external support.", "side"],
      [".ci-strip", "What is changing, the latest events and the timeline of the war.", "above"],
    ],
  },
  "doomsday-mode": {
    key: "doomsday", ask: "First time in Doomsday? Want me to walk you through it?",
    steps: [
      [".nd-sum", "The global arsenal at a glance. Switch the map between total inventory, military stockpile and deployed warheads here."],
      [".nk-bar:not(.mp-bar)", "The nuclear balance: compare groupings by total and deployed warheads. Expand it for country detail and the timeline since 1945.", "above"],
      ['.lord[title^="Russia"] .nk-hud', "Under each portrait: the selected figure on top, deployed below. Click a country for its assessment."],
    ],
  },
};
const BACK = "Welcome back. Need a hand — a quick tour, or a word about ATLAS?";
// досьє «про ATLAS»: сторінки → групи рядків (між групами — риска з засічками); друкується посимвольно
const ABOUT = [
  [["One map of power.", "Who holds it.", "Who stands with whom.", "Where pressure turns into conflict."], ["Houses. Forces. Money. Arsenals.", "The structure behind events."]],
  [["Every figure carries its source.", "SIPRI. IISS. World Bank. UNHCR."], ["Estimates are marked as estimates.", "Where data is missing — a dash, not a guess."]],
];

export function createGuide() {
  const el = document.createElement("aside");
  el.className = "guide";
  el.innerHTML = `<div class="gd-think"><button class="gd-x" aria-label="Hide Atlas"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      <p></p><footer></footer><i></i><i></i></div>
    <section class="gd-about" role="dialog" aria-label="About ATLAS">
      <button class="gd-x gd-ax" aria-label="Close"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      <h2>ATLAS</h2><small>Artificial Intelligence Tracking &amp; Analysis System</small>
      <div class="gd-type" aria-live="polite"></div>
      <footer><button data-a="next">Next <svg viewBox="0 0 10 10"><path d="M2 1.5v7l6-3.5z"/></svg></button><button data-a="ok">Got it</button></footer></section>
    <span class="gd-beam"></span><div class="gd-lean"><div class="gd-float"><div class="gd-sprite"><picture><source srcset="assets/guide-body.avif" type="image/avif"><img class="gd-bot" src="assets/guide-body.png" alt="Atlas, your guide" title="Atlas — click for help"></picture><picture><source srcset="assets/guide-arm.avif" type="image/avif"><img class="gd-arm" src="assets/guide-arm.png" alt=""></picture></div><span class="gd-jet"></span><span class="gd-jet"></span></div></div>`;
  document.body.append(el);


  const text = el.querySelector("p"), foot = el.querySelector("footer"), lean = el.querySelector(".gd-lean"), beam = el.querySelector(".gd-beam");
  const OFF = -260; // за лівим краєм екрана
  let greeting = HELLO, seq = TOUR, step = -1, pos = [OFF, 0], run = 0, anims = [], air = false, puffing = false;
  el.style.transform = `translate(${OFF}px, 0px)`;

  // рух: по землі — гусениці; до табів — зліт на соплах (присід, вертикальний підйом), далі політ дугою з креном,
  // між табами — дугою в повітрі; додому — дугою вниз і вертикальна посадка
  const E = "cubic-bezier(.45,0,.35,1)";
  const fx = (node, kf, o) => { const a = node.animate(kf, { fill: "forwards", ...o }); anims.push(a); return a.finished.catch(() => {}); };
  const tr = ([x, y]) => ({ transform: `translate(${x}px, ${y}px)` });
  const ok = (id) => id === run;
  function move(to, ms, easing) { const from = pos; pos = to; return fx(el, [tr(from), tr(to)], { duration: ms, easing }); }
  async function drive(x) {
    const dx = x - pos[0], ms = Math.min(2000, Math.max(600, Math.abs(dx) / 0.8)), d = Math.sign(dx);
    el.classList.add("driving");
    fx(lean, [{ transform: "rotate(0)" }, { transform: `rotate(${4 * d}deg)`, offset: 0.18 }, { transform: `rotate(${2 * d}deg)`, offset: 0.8 }, { transform: `rotate(${-3 * d}deg)`, offset: 0.92 }, { transform: "rotate(0)" }], { duration: ms });
    await move([x, pos[1]], ms, "cubic-bezier(.5,0,.25,1)");
    el.classList.remove("driving");
  }
  // вихлоп: іскри з сопел, що тануть позаду
  function puff() {
    if (!air) { puffing = false; return; }
    for (const j of el.querySelectorAll(".gd-jet")) {
      const r = j.getBoundingClientRect(), p = document.createElement("i");
      p.className = "gd-puff"; p.style.left = `${r.left + r.width / 2}px`; p.style.top = `${r.top + r.height * 0.55}px`;
      document.body.append(p);
      p.animate([{ opacity: 0.75, transform: "translate(-50%,-50%) scale(1)" }, { opacity: 0, transform: `translate(-50%,-50%) translate(${Math.random() * 8 - 4}px, 16px) scale(.2)` }],
        { duration: 700, easing: "ease-out" }).finished.then(() => p.remove());
    }
    setTimeout(puff, 60);
  }
  async function takeoff() {
    air = true; el.classList.add("air");
    if (!puffing) { puffing = true; puff(); }
    await fx(lean, [{ transform: "scale(1,1)" }, { transform: "scale(1.05,.92)" }, { transform: "scale(1,1)" }], { duration: 600, easing: "ease-in-out" });
    const h = 90, ms = 1500, E2 = "cubic-bezier(.55,0,.3,1)";
    fx(beam, [{ height: "0px", opacity: 1 }, { height: `${h}px`, opacity: 1 }], { duration: ms, easing: E2 });
    await move([pos[0], pos[1] - h], ms, E2);
    fx(beam, [{ height: `${h}px`, opacity: 1 }, { height: `${h}px`, opacity: 0 }], { duration: 350 });
  }
  function fly(to) {
    const [x0, y0] = pos, [x1, y1] = to, dx = x1 - x0, dy = y1 - y0, N = 32;
    // контрольна точка: угору — спершу вгору; униз — спершу вбік; на одному рівні — дуга-підскок
    const c = dy < -40 ? [x0 + dx * 0.1, y1] : dy > 40 ? [x1 - dx * 0.1, y0 - 30] : [(x0 + x1) / 2, Math.min(y0, y1) - 55];
    const P = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, u = 1 - t; return [u * u * x0 + 2 * u * t * c[0] + t * t * x1, u * u * y0 + 2 * u * t * c[1] + t * t * y1]; });
    const R = P.map((_, i) => (i === 0 || i === N ? 0 : Math.max(-14, Math.min(14, (P[i + 1][0] - P[i - 1][0]) * 0.22))));
    const len = P.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
    const ms = Math.min(3600, Math.max(1500, len * 3.4));
    pos = to;
    fx(lean, R.map((r) => ({ transform: `rotate(${r}deg)` })), { duration: ms, easing: E });
    return fx(el, P.map(tr), { duration: ms, easing: E });
  }
  async function descend() {
    const h = -pos[1], ms = 1400, E3 = "cubic-bezier(.3,0,.25,1)";
    fx(beam, [{ height: `${h}px`, opacity: 0 }, { height: `${h * 0.6}px`, opacity: 0.9, offset: 0.3 }, { height: "0px", opacity: 1 }], { duration: ms, easing: E3 });
    await move([pos[0], 0], ms, E3);
    air = false; el.classList.remove("air");
    await fx(lean, [{ transform: "scale(1,1)" }, { transform: "scale(1.07,.9)", offset: 0.35 }, { transform: "scale(1,1)" }], { duration: 420, easing: "ease-out" });
  }
  // рука (від плеча) обертається навколо плечового суглоба: показати на таб — підняти й двічі «тапнути»; помахати
  const arm = el.querySelector(".gd-arm"); let armA = null;
  function armTo(kf, ms) {
    const r = new DOMMatrix(getComputedStyle(arm).transform), from = Math.atan2(r.b, r.a) * 180 / Math.PI;
    armA?.cancel();
    armA = arm.animate([{ transform: `rotate(${from}deg)` }, ...kf.map(([d, o]) => ({ transform: `rotate(${d}deg)`, ...(o != null ? { offset: o } : {}) }))], { duration: ms, easing: "ease-in-out", fill: "forwards" });
  }
  const point = () => armTo([[-48, 0.35], [-34, 0.55], [-48, 0.75], [-42]], 1400);
  const wave = () => armTo([[-18, 0.25], [4, 0.5], [-14, 0.75], [0]], 1400);
  async function path(x, y) {
    const id = ++run, m = new DOMMatrix(getComputedStyle(el).transform);
    anims.forEach((a) => a.cancel()); anims = [];
    pos = [m.m41, m.m42]; el.style.transform = tr(pos).transform;
    el.classList.add("moving"); armTo([[0]], 400);
    if (y < -2) {
      if (!air) await takeoff();
      if (ok(id)) await fly([x, y]);
    } else {
      if (air) { await fly([x, -80]); if (ok(id)) await descend(); }
      if (ok(id) && Math.abs(x - pos[0]) > 2) await drive(x);
    }
    if (ok(id)) { el.classList.remove("moving"); if (step >= 0) (seq[step][2] === "above" ? wave : point)(); else wave(); }
    return ok(id);
  }
  function say(msg, buttons) {
    text.textContent = msg;
    foot.innerHTML = buttons.map(([k, t]) => `<button data-k="${k}">${t}</button>`).join("");
  }
  const hello = () => say(greeting, [["tour", "Show me around"], ["about", "What is ATLAS?"]]);
  // вийти в кут: привітання — лише раз за візит (перший візит — знайомство, далі — «welcome back»); потім тільки кнопки
  function home() {
    step = -1; mark(null); el.classList.remove("tour", "left", "quiet", "about"); typing++;
    hello(); greeting = ""; return path(0, 0);
  }
  function mark(node) { document.querySelectorAll(".gd-hl").forEach((b) => b.classList.remove("gd-hl")); node?.classList.add("gd-hl"); }
  function go(i, ask) {
    step = i;
    const [sel, msg, how] = seq[i], node = document.querySelector(sel), tip = seq !== TOUR;
    if (!node) return tip ? park() : home();
    // offset* — без трансформацій, тож рахуємо від «дому» навіть посеред переїзду
    const t = node.getBoundingClientRect(), baseX = el.offsetLeft, baseY = el.offsetTop + lean.offsetTop;
    let x, y;
    const w = el.offsetWidth, h = lean.offsetHeight;
    if (how === "above") {
      // робот зависає над елементом по його центру (не виходячи за краї екрана), сопла не дістають до елемента
      x = Math.max(8, Math.min(innerWidth - 8 - w, t.left + t.width / 2 - w / 2)) - baseX; y = t.top - 44 - (baseY + h);
    } else if (how === "side") {
      // висока панель: робот збоку від неї, з боку центру екрана, посередині її висоти (не налазить на шапку)
      const right = t.left + t.width / 2 > innerWidth / 2;
      x = (right ? t.left - w - 12 : t.right + 12) - baseX; y = t.top + t.height / 2 - h / 2 - baseY;
    } else {
      // робот стає під табом, піднята вгору кисть (≈84% ширини кадру) — під його центром
      x = t.left + t.width / 2 - (baseX + el.offsetWidth * 0.84); y = t.bottom + 8 - baseY;
    }
    el.classList.add("tour"); el.classList.toggle("left", t.left + t.width / 2 > innerWidth / 2);
    mark(node); path(x, y);
    if (ask) return say(ask, [["tip-yes", "Show me"], ["end", "Not now"], ["tip-off", "Don't show tips"]]);
    say(msg, [...(i ? [["back", "Back"]] : []), ["next", i < seq.length - 1 ? `Next · ${i + 2}/${seq.length}` : "Done"], ["end", tip ? "Close" : "End tour"]]);
  }
  foot.addEventListener("click", (e) => {
    const k = e.target.closest("[data-k]")?.dataset.k;
    const done = () => (seq === TOUR ? home() : park());
    if (k === "tour") { seq = TOUR; go(0); }
    else if (k === "next") step < seq.length - 1 ? go(step + 1) : done();
    else if (k === "back") go(step - 1);
    else if (k === "end") done();
    else if (k === "tip-yes") go(0);
    else if (k === "tip-off") { try { localStorage.setItem("atlas.guide.tips", "off"); } catch { /* лише на цей візит */ } tipsOff = true; park(); }
    else if (k === "hello") hello();
    else if (k === "about") openAbout();
  });
  // робот завжди поруч: у спокої мовчки стоїть у правому нижньому куті; будь-яка дія користувача (таб, мапа, панелі) — повертається туди ж
  // досьє: робот у куті, поруч — скляна панель; текст друкується; клік по тексту — допечатати одразу
  const box = el.querySelector(".gd-about"), typeEl = box.querySelector(".gd-type"), nextB = box.querySelector('[data-a="next"]');
  let page = 0, typing = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  async function type(i) {
    const id = ++typing, wait = (ms) => new Promise((r) => setTimeout(r, ms)), caret = document.createElement("b");
    caret.className = "gd-caret"; typeEl.innerHTML = "";
    nextB.firstChild.textContent = i < ABOUT.length - 1 ? "Next " : "Tour ";
    for (const [g, lines] of ABOUT[i].entries()) {
      if (g) typeEl.append(Object.assign(document.createElement("i"), { className: "gd-rule" }));
      const p = typeEl.appendChild(document.createElement("p"));
      for (const line of lines) {
        const span = p.appendChild(document.createElement("span"));
        span.append(caret);
        for (const ch of line) {
          if (id !== typing) return;
          caret.before(ch);
          if (typing === id && !still) await wait(ch === "." || ch === "—" ? 90 : 17);
        }
        if (!still) await wait(140);
      }
      if (!still) await wait(200);
    }
    if (id === typing) typeEl.querySelector("p:last-child span:last-child")?.append(caret);
  }
  // допечатати миттєво: зупинити друк і вивести сторінку цілком
  function finish() {
    typing++;
    typeEl.innerHTML = ABOUT[page].map((g) => `<p>${g.map((l) => `<span>${l}</span>`).join("")}</p>`).join('<i class="gd-rule"></i>');
    typeEl.querySelector("p:last-child span:last-child").insertAdjacentHTML("beforeend", '<b class="gd-caret"></b>');
  }
  function openAbout() {
    step = -1; mark(null); el.classList.add("on", "about"); el.classList.remove("quiet", "tour", "left");
    page = 0; type(0); path(0, 0);
  }
  typeEl.addEventListener("click", finish);
  box.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "next") { if (page < ABOUT.length - 1) type(++page); else { typing++; el.classList.remove("about"); seq = TOUR; go(0); } }
    else if (a === "ok" || e.target.closest(".gd-ax")) park();
  });
  function park() {
    step = -1; mark(null); typing++; el.classList.add("on", "quiet"); el.classList.remove("tour", "left", "about");
    return path(0, 0);
  }
  document.addEventListener("pointerdown", (e) => {
    if (!el.classList.contains("on") || el.contains(e.target)) return;
    if (!el.classList.contains("quiet") || step >= 0) park();
  }, true);
  // клік по мовчазному роботу — показує підказку
  el.querySelector(".gd-bot").addEventListener("click", () => { if (el.classList.contains("quiet")) home(); });
  el.querySelector(".gd-x").addEventListener("click", park);
  // перший візит — виїжджає з досьє «про ATLAS»; далі — виїжджає мовчки (позначка — у браузері відвідувача)
  function welcome() {
    let seen = false;
    try { seen = !!localStorage.getItem("atlas.guide.seen"); localStorage.setItem("atlas.guide.seen", "1"); } catch { /* без сховища — як перший візит */ }
    if (!seen) openAbout(); else { greeting = BACK; park(); }
  }
  // стежимо за режимом вкладки (клас на body); підказка — через паузу, коли кадр мапи вже встановився
  let tipsOff = false;
  try { tipsOff = localStorage.getItem("atlas.guide.tips") === "off"; } catch { /* немає сховища — підказки лишаються */ }
  function tip(cls, t) {
    if (!document.body.classList.contains(cls)) { t.armed = false; return; }
    if (tipsOff || step >= 0) return;
    try { if (localStorage.getItem("atlas.guide.tip." + t.key)) return; localStorage.setItem("atlas.guide.tip." + t.key, "1"); } catch { /* без сховища — показати */ }
    el.classList.add("on"); el.classList.remove("quiet");
    seq = t.steps; go(0, t.ask);
  }
  new MutationObserver(() => {
    for (const [cls, t] of Object.entries(TIPS)) if (document.body.classList.contains(cls) && !t.armed) { t.armed = true; setTimeout(() => tip(cls, t), 1600); }
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  return { welcome };
}
