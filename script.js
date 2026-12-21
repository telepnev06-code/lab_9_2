/* =========================================================
   script.js — интерактив сайта
   Без внешних библиотек и без CDN.
   Разделы: утилиты → звук → модалки → фоны (hero, достижения, стек)
            → мини-игра → инопланетянин → запуск
   ========================================================= */
(() => {
  "use strict";

  /* ---------- Утилиты ---------- */
  const $ = (id) => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const show = (el) => el.classList.remove("hidden");
  const hide = (el) => el.classList.add("hidden");
  const isOpen = (el) => !el.classList.contains("hidden");

  /* Какие секции сейчас видны — фоновые анимации работают только для них */
  const visible = { hero: true, ach: true, tech: true };

  /* =========================================================
     1. ЗВУК (Web Audio API, без файлов)
     ========================================================= */
  const audio = {
    ctx: null,
    sound: true,
    music: false,
    timer: null,
    next: 0,
    step: 0,
  };

  function getCtx() {
    if (!audio.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audio.ctx = new AC();
    }
    return audio.ctx;
  }

  function beep(freq = 440, type = "square", dur = 0.08) {
    if (!audio.sound) return;
    try {
      const ctx = getCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
    } catch (e) {
      /* звук не критичен для сайта */
    }
  }

  function playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      setTimeout(() => beep(f, "square", 0.12), i * 90),
    );
  }

  function setSound(on) {
    audio.sound = on;
    $("sound-icon").textContent = on ? "🔊" : "🔇";
    $("sound-text").textContent = on ? "ЗВУК: ВКЛ" : "ЗВУК: ВЫКЛ";
    if (on) beep(600, "square", 0.1);
  }

  /* Фоновая мелодия: чиптюн-арпеджио */
  const CHORDS = [
    [220, 261.63, 329.63, 392], // Am7
    [174.61, 220, 261.63, 329.63], // Fmaj7
    [261.63, 329.63, 392, 493.88], // Cmaj7
    [196, 246.94, 293.66, 392], // G
  ];
  const PATTERN = [0, 2, 1, 3, 2, 1, 3, 2];
  const STEP = 60 / 84 / 2; // 84 BPM

  function tone(freq, type, time, dur, vol) {
    const ctx = audio.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  function scheduleMusic() {
    const ctx = audio.ctx;
    while (audio.next < ctx.currentTime + 0.1) {
      const chord = CHORDS[Math.floor(audio.step / 8) % CHORDS.length];
      const pos = audio.step % 8;
      tone(chord[PATTERN[pos]] * 2, "triangle", audio.next, STEP * 1.6, 0.05);
      if (pos === 0 || pos === 4) {
        tone(chord[0] / 2, "sine", audio.next, STEP * 3, 0.1);
      }
      audio.next += STEP;
      audio.step++;
    }
  }

  function setMusic(on) {
    const ctx = getCtx();
    if (!ctx) return;
    clearInterval(audio.timer);
    if (on) {
      if (ctx.state === "suspended") ctx.resume();
      audio.next = ctx.currentTime + 0.05;
      audio.step = 0;
      audio.timer = setInterval(scheduleMusic, 25);
    }
    audio.music = on;
    $("music-text").textContent = on ? "МУЗЫКА: ВКЛ" : "МУЗЫКА: ВЫКЛ";
    $("music-btn").classList.toggle("is-on", on);
  }

  /* =========================================================
     2. МОДАЛКИ: контакты и кейсы
     ========================================================= */
  const contactModal = $("contact-modal");
  const contactForm = $("contact-form");
  const contactSuccess = $("modal-success");
  const caseModal = $("achievement-modal");

  const CASES = [
    {
      badge: "КЕЙС #01 // RETENTION & LTV",
      title: "Рост клиентской базы и LTV на 42%",
      desc: "Провел глубокий когортный анализ и разработал модель машинного обучения (CatBoost) для прогнозирования вероятности оттока клиентов за 14 дней до ухода. Интегрировал скоринг в CRM, что позволило запускать персонализированные триггерные кампании и окупить разработку за 1.5 месяца.",
      stack: ["Python", "CatBoost", "SQL", "Airflow", "RFM-анализ"],
    },
    {
      badge: "КЕЙС #02 // BI & DATA WAREHOUSE",
      title: "Единая система сквозной BI-аналитики",
      desc: "Объединил разрозненные источники данных (рекламные кабинеты, CRM, платежные шлюзы) в единое хранилище на базе PostgreSQL. Создал 18 интерактивных дашбордов для топ-менеджмента и отделов маркетинга с автоматическим обновлением каждые 30 минут.",
      stack: ["PostgreSQL", "dbt", "Tableau", "ETL", "ClickHouse"],
    },
    {
      badge: "КЕЙС #03 // PRODUCT ANALYTICS & A/B",
      title: "Платформа A/B-тестов и рост конверсии",
      desc: "Разработал методологию проведения продуктовых экспериментов, внедрил автоматический расчет размера выборки, проверку сплитования (SRM) и снижение дисперсии методом CUPED. По результатам 35+ тестов конверсия ключевой воронки выросла на 18%.",
      stack: ["SciPy", "CUPED", "A/B Testing", "Pandas", "Amplitude"],
    },
  ];

  function openContact() {
    beep(600, "square", 0.1);
    show(contactModal);
  }

  function closeContact() {
    if (!isOpen(contactModal)) return;
    beep(300, "square", 0.08);
    hide(contactModal);
    contactForm.reset();
    show(contactForm);
    hide(contactSuccess);
  }

  function openCase(index) {
    const item = CASES[index];
    if (!item) return;
    playVictory();
    $("ach-modal-badge").textContent = item.badge;
    $("ach-modal-title").textContent = item.title;
    $("ach-modal-desc").textContent = item.desc;

    const list = $("ach-modal-stack");
    list.innerHTML = "";
    item.stack.forEach((tag) => {
      const span = document.createElement("span");
      span.className = "stack-tag";
      span.textContent = tag;
      list.appendChild(span);
    });

    show(caseModal);
  }

  function closeCase() {
    if (!isOpen(caseModal)) return;
    beep(300, "square", 0.08);
    hide(caseModal);
  }

  /* =========================================================
     3. ФОН HERO (пиксельный космос)
     Считается один раз при изменении размера, в кадре только мерцание
     ========================================================= */
  const hero = {
    canvas: $("hero-space"),
    ctx: null,
    cache: null,
    stars: [],
    p: 4,
  };

  const hsnap = (v) => Math.round(v / hero.p) * hero.p;
  function hpx(c, x, y, color) {
    c.fillStyle = color;
    c.fillRect(hsnap(x), hsnap(y), hero.p, hero.p);
  }

  function hPlanet(c, cx, cy, r, pal) {
    cx = hsnap(cx);
    cy = hsnap(cy);
    const p = hero.p;
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y > r * r) continue;
        const nx = x / r;
        const ny = y / r;
        const light = -nx * 0.55 - ny * 0.75; // свет сверху слева
        let col = light > 0.45 ? pal.light : light < -0.2 ? pal.dark : pal.base;
        if (pal.bands && Math.sin(ny * pal.bands) > 0.75 && light > -0.2) {
          col = pal.dark;
        }
        hpx(c, cx + x * p, cy + y * p, col);
      }
    }
    (pal.craters || []).forEach(([dx, dy, cr]) => {
      for (let y = -cr; y <= cr; y++) {
        for (let x = -cr; x <= cr; x++) {
          if (x * x + y * y <= cr * cr)
            hpx(c, cx + (dx + x) * p, cy + (dy + y) * p, pal.dark);
        }
      }
    });
  }

  function hRing(c, cx, cy, r, color, front) {
    cx = hsnap(cx);
    cy = hsnap(cy);
    const p = hero.p;
    for (let a = 0; a < Math.PI * 2; a += 0.012) {
      if (Math.sin(a) > 0 !== front) continue;
      hpx(
        c,
        cx + Math.cos(a) * r * p * 1.7,
        cy + Math.sin(a) * r * p * 0.42,
        color,
      );
    }
  }

  function hGalaxy(c, cx, cy, r) {
    const cols = ["#c4b5fd", "#818cf8", "#f0abfc", "#4338ca", "#e0e7ff"];
    for (let i = 0; i < 1500; i++) {
      const t = Math.random();
      const ang = t * 14;
      const rad = t * r * (0.9 + Math.random() * 0.15);
      hpx(
        c,
        cx + Math.cos(ang) * rad,
        cy + Math.sin(ang) * rad * 0.55,
        pick(cols),
      );
    }
    for (let y = -2; y <= 2; y++) {
      for (let x = -2; x <= 2; x++) {
        if (x * x + y * y <= 4)
          hpx(c, cx + x * hero.p, cy + y * hero.p, "#ffffff");
      }
    }
  }

  function hMoon(c, w, h) {
    const p = hero.p;
    const top = h * 0.8;
    for (let x = 0; x < w; x += p) {
      const yTop = top + Math.sin(x * 0.012) * p * 2;
      c.fillStyle = "#cbd5e1";
      c.fillRect(x, yTop, p, p);
      c.fillStyle = "#64748b";
      c.fillRect(x, yTop + p, p, h - yTop);
    }
    for (let i = 0; i < 14; i++) {
      const cx = rnd(0, w);
      const cy = rnd(top + p * 6, h);
      const cr = rnd(p * 3, p * 7);
      c.fillStyle = "#94a3b8";
      c.beginPath();
      c.ellipse(cx, cy + p, cr, cr * 0.45, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#475569";
      c.beginPath();
      c.ellipse(cx, cy, cr, cr * 0.45, 0, 0, Math.PI * 2);
      c.fill();
    }
  }

  function buildHeroCache() {
    const w = hero.canvas.width;
    const h = hero.canvas.height;
    const p = hero.p;

    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const c = off.getContext("2d");
    c.imageSmoothingEnabled = false;

    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#0b0820");
    sky.addColorStop(0.6, "#1e1b4b");
    sky.addColorStop(1, "#4c1d95");
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);

    hero.stars = Array.from({ length: 170 }, () => ({
      x: rnd(0, w),
      y: rnd(0, h * 0.8),
      s: Math.max(2, Math.round(p * 0.5)),
      ph: rnd(0, 6.28),
    }));
    c.fillStyle = "#e0e7ff";
    hero.stars.forEach((s) => c.fillRect(s.x, s.y, s.s, s.s));

    const pR = Math.max(4, Math.round(Math.min(w, h) / (p * 14)));

    hGalaxy(c, w * 0.07, h * 0.14, p * pR * 1.1);
    hRing(c, w * 0.9, h * 0.62, pR * 1.1, "#7dd3fc", false);
    hPlanet(c, w * 0.9, h * 0.62, Math.round(pR * 1.1), {
      base: "#0284c7",
      light: "#38bdf8",
      dark: "#075985",
      bands: 5,
    });
    hRing(c, w * 0.9, h * 0.62, pR * 1.1, "#bae6fd", true);
    hPlanet(c, w * 0.55, h * 0.18, Math.round(pR * 1.2), {
      base: "#f97316",
      light: "#fdba74",
      dark: "#9a3412",
      craters: [
        [-3, -2, 2],
        [4, 3, 3],
        [-1, 5, 1],
      ],
    });
    hMoon(c, w, h);

    hero.cache = off;
  }

  function sizeHero() {
    const el = $("hero");
    hero.canvas.width = el.clientWidth;
    hero.canvas.height = el.clientHeight;
    hero.ctx = hero.ctx || hero.canvas.getContext("2d");
    hero.p = Math.max(
      3,
      Math.round(Math.min(hero.canvas.width, hero.canvas.height) / 170),
    );
    buildHeroCache();
  }

  function drawHero(t) {
    if (!visible.hero || !hero.cache || !hero.ctx) return;
    const c = hero.ctx;
    c.imageSmoothingEnabled = false;
    c.drawImage(hero.cache, 0, 0);
    hero.stars.forEach((s, i) => {
      if (i % 4) return; // мерцает только часть звёзд
      c.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t / 600 + s.ph));
      c.fillStyle = "#ffffff";
      c.fillRect(s.x, s.y, s.s * 1.5, s.s * 1.5);
    });
    c.globalAlpha = 1;
  }

  /* =========================================================
     4. ФОН «ДОСТИЖЕНИЯ»: интерактивные узлы и сетка
     ========================================================= */
  const ach = {
    section: $("achievements"),
    canvas: $("achievements-bg"),
    ctx: null,
    w: 0,
    h: 0,
    nodes: [],
    icons: [],
    pulses: [],
    mouse: { x: -9999, y: -9999, on: false },
    grid: 0,
  };
  const ACH_COLORS = ["#fbbf24", "#00ffcc", "#d946ef", "#38bdf8"];
  const ACH_TEXT = ["+42%", "SQL", "AI", "KPI", "LTV", "A/B", "ROI", "BI", "∑"];

  function sizeAch() {
    ach.ctx = ach.ctx || ach.canvas.getContext("2d");
    const r = ach.section.getBoundingClientRect();
    ach.w = ach.canvas.width = r.width;
    ach.h = ach.canvas.height = r.height;

    const count = Math.min(
      55,
      Math.max(24, Math.floor((ach.w * ach.h) / 24000)),
    );
    ach.nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * ach.w,
      y: Math.random() * ach.h,
      vx: (Math.random() - 0.5) * 0.7,
      vy: (Math.random() - 0.5) * 0.7,
      size: Math.random() > 0.7 ? 6 : 4,
      color: ACH_COLORS[i % ACH_COLORS.length],
    }));

    ach.icons = Array.from({ length: 14 }, (_, i) => ({
      x: Math.random() * ach.w,
      y: Math.random() * ach.h,
      vy: -0.25 - Math.random() * 0.35,
      text: ACH_TEXT[i % ACH_TEXT.length],
      color: ACH_COLORS[i % ACH_COLORS.length],
      alpha: 0.18 + Math.random() * 0.25,
    }));
  }

  function drawAch() {
    if (!visible.ach || !ach.ctx) return;
    const c = ach.ctx;
    const { w, h, nodes, mouse } = ach;

    c.fillStyle = "#070f22";
    c.fillRect(0, 0, w, h);

    /* Движущаяся сетка (одним путём — быстрее) */
    ach.grid = (ach.grid + 0.35) % 48;
    c.strokeStyle = "rgba(0, 255, 204, 0.07)";
    c.lineWidth = 1;
    c.beginPath();
    for (let x = ach.grid; x < w; x += 48) {
      c.moveTo(Math.round(x), 0);
      c.lineTo(Math.round(x), h);
    }
    for (let y = ach.grid; y < h; y += 48) {
      c.moveTo(0, Math.round(y));
      c.lineTo(w, Math.round(y));
    }
    c.stroke();

    /* Плавающие подписи (KPI, SQL, LTV…) */
    c.font = 'bold 11px "Unbounded", monospace';
    for (const it of ach.icons) {
      it.y += it.vy;
      if (it.y < -20) {
        it.y = h + 20;
        it.x = Math.random() * w;
      }
      c.globalAlpha = it.alpha;
      c.fillStyle = it.color;
      c.fillText(it.text, Math.round(it.x), Math.round(it.y));
    }
    c.globalAlpha = 1;

    /* Узлы и связи */
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];

      a.vx *= 0.985;
      a.vy *= 0.985;
      if (Math.abs(a.vx) < 0.25) a.vx += (Math.random() - 0.5) * 0.08;
      if (Math.abs(a.vy) < 0.25) a.vy += (Math.random() - 0.5) * 0.08;
      a.x += a.vx;
      a.y += a.vy;
      if (a.x < 0 || a.x > w) a.vx *= -1;
      if (a.y < 0 || a.y > h) a.vy *= -1;

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 130) {
          c.strokeStyle = `rgba(251, 191, 36, ${(1 - d / 130) * 0.28})`;
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(Math.round(a.x), Math.round(a.y));
          c.lineTo(Math.round(b.x), Math.round(b.y));
          c.stroke();
        }
      }

      if (mouse.on) {
        const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (md < 190) {
          c.strokeStyle = `rgba(0, 255, 204, ${(1 - md / 190) * 0.75})`;
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(Math.round(a.x), Math.round(a.y));
          c.lineTo(Math.round(mouse.x), Math.round(mouse.y));
          c.stroke();
          /* лёгкое притяжение к курсору */
          a.x += (mouse.x - a.x) * 0.008;
          a.y += (mouse.y - a.y) * 0.008;
        }
      }

      c.fillStyle = a.color;
      const half = a.size / 2;
      c.fillRect(
        Math.round(a.x - half),
        Math.round(a.y - half),
        a.size,
        a.size,
      );
    }

    /* Прицел курсора */
    if (mouse.on) {
      c.strokeStyle = "rgba(251, 191, 36, 0.45)";
      c.lineWidth = 2;
      c.strokeRect(Math.round(mouse.x - 14), Math.round(mouse.y - 14), 28, 28);
    }

    /* Ударные волны от кликов */
    ach.pulses = ach.pulses.filter((p) => {
      p.r += 6;
      p.alpha = 1 - p.r / p.max;
      if (p.alpha <= 0) return false;
      const r = Math.round(p.r);
      c.globalAlpha = p.alpha;
      c.strokeStyle = "#00ffcc";
      c.lineWidth = 3;
      c.strokeRect(Math.round(p.x - r), Math.round(p.y - r), r * 2, r * 2);
      return true;
    });
    c.globalAlpha = 1;
  }

  /* =========================================================
     5. ФОН «ТЕХНОЛОГИИ»: падающий код и лазеры
     ========================================================= */
  const tech = {
    section: $("tech-skills"),
    canvas: $("stack-bg"),
    ctx: null,
    w: 0,
    h: 0,
    cols: [],
    beams: [],
    mouse: { x: -9999, y: -9999, on: false },
  };
  const TECH_TOKENS = [
    "0",
    "1",
    "SELECT",
    "JOIN",
    "df[]",
    "FIT()",
    "SUM()",
    "01",
    "10",
    "λ",
    "SQL",
    "PY",
    "{ }",
  ];
  const TECH_COLORS = ["#00ffcc", "#fbbf24", "#d946ef", "#38bdf8"];

  function sizeTech() {
    tech.ctx = tech.ctx || tech.canvas.getContext("2d");
    const r = tech.section.getBoundingClientRect();
    tech.w = tech.canvas.width = r.width;
    tech.h = tech.canvas.height = r.height;

    const count = Math.ceil(tech.w / 36);
    tech.cols = Array.from({ length: count }, (_, i) => ({
      x: i * 36 + 14,
      y: Math.random() * tech.h,
      speed: 0.6 + Math.random() * 1.1,
      token: pick(TECH_TOKENS),
      color: TECH_COLORS[i % TECH_COLORS.length],
      trail: 4 + Math.floor(Math.random() * 5),
    }));
  }

  function drawTech() {
    if (!visible.tech || !tech.ctx) return;
    const c = tech.ctx;
    const { w, h, mouse } = tech;

    c.fillStyle = "#030712";
    c.fillRect(0, 0, w, h);

    /* Сканлайны */
    c.fillStyle = "rgba(255, 255, 255, 0.025)";
    for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2);

    /* Падающий код */
    c.font = 'bold 10px "Unbounded", monospace';
    for (const col of tech.cols) {
      let speedMult = 1;
      let hot = false;
      if (mouse.on && Math.abs(col.x - mouse.x) < 90) {
        speedMult = 2.4;
        hot = true;
      }

      col.y += col.speed * speedMult;
      if (col.y - col.trail * 18 > h) {
        col.y = -10;
        col.token = pick(TECH_TOKENS);
      }

      for (let t = 0; t < col.trail; t++) {
        const y = Math.round(col.y - t * 18);
        if (y < -20 || y > h + 20) continue;
        const fade = 1 - t / col.trail;
        c.globalAlpha = hot ? Math.min(1, fade * 0.95) : fade * 0.75;
        c.fillStyle = hot && t === 0 ? "#ffffff" : col.color;
        c.fillText(
          t === 0 ? col.token : t % 2 === 0 ? "1" : "0",
          Math.round(col.x),
          y,
        );
      }
    }
    c.globalAlpha = 1;

    /* Рамка-прицел под курсором */
    if (mouse.on) {
      c.strokeStyle = "rgba(0, 255, 204, 0.35)";
      c.lineWidth = 2;
      c.strokeRect(Math.round(mouse.x - 45), Math.round(mouse.y - 25), 90, 50);
    }

    /* Лазерные лучи от кликов */
    tech.beams = tech.beams.filter((b) => {
      b.xl -= 18;
      b.xr += 18;
      b.a -= 0.025;
      if (b.a <= 0) return false;
      const left = Math.max(0, b.xl);
      c.globalAlpha = b.a;
      c.fillStyle = b.color;
      c.fillRect(left, Math.round(b.y - 2), Math.min(w, b.xr) - left, 4);
      return true;
    });
    c.globalAlpha = 1;
  }

  /* =========================================================
     6. МИНИ-ИГРА: SQL INVASION
     ========================================================= */
  const game = {
    canvas: $("game-canvas"),
    ctx: null,
    running: false,
    score: 0,
    lives: 3,
    x: 0,
    bullets: [],
    enemies: [],
    spawn: 0,
    left: false,
    right: false,
  };
  const LEFT_KEYS = ["ArrowLeft", "a", "A"];
  const RIGHT_KEYS = ["ArrowRight", "d", "D"];

  function sizeGame() {
    const c = game.canvas;
    game.ctx = game.ctx || c.getContext("2d");
    c.width = c.parentElement.clientWidth;
    c.height = c.parentElement.clientHeight;
    if (!game.running) game.x = c.width / 2 - 16;
  }

  function updateHUD() {
    $("game-score").textContent = game.score;
    $("game-lives").textContent = "❤️".repeat(Math.max(0, game.lives));
  }

  function shoot() {
    if (!game.running) return;
    beep(900, "square", 0.05);
    game.bullets.push({ x: game.x + 14, y: game.canvas.height - 45, vy: -7 });
  }

  function loseLife() {
    game.lives--;
    beep(150, "sawtooth", 0.2);
    updateHUD();
    if (game.lives <= 0) {
      game.running = false;
      $("final-score").textContent = game.score;
      show($("game-over"));
    }
  }

  function startGame() {
    getCtx();
    playVictory();
    Object.assign(game, {
      running: true,
      score: 0,
      lives: 3,
      bullets: [],
      enemies: [],
      spawn: 0,
      left: false,
      right: false,
      x: game.canvas.width / 2 - 16,
    });
    hide($("game-overlay"));
    hide($("game-over"));
    updateHUD();
    requestAnimationFrame(gameFrame);
  }

  function gameFrame() {
    if (!game.running) return;
    const c = game.ctx;
    const W = game.canvas.width;
    const H = game.canvas.height;

    c.fillStyle = "#020617";
    c.fillRect(0, 0, W, H);

    /* Движение игрока */
    if (game.left) game.x -= 9;
    if (game.right) game.x += 9;
    game.x = Math.min(Math.max(game.x, 10), W - 42);

    /* Игрок-сервер */
    const px = Math.round(game.x);
    const py = H - 35;
    c.fillStyle = "#00ffcc";
    c.fillRect(px, py, 32, 20);
    c.fillStyle = "#fbbf24";
    c.fillRect(px + 6, py - 7, 20, 7);
    c.fillStyle =
      Math.floor(Date.now() / 200) % 2 === 0 ? "#ef4444" : "#22c55e";
    c.fillRect(px + 12, py + 5, 8, 4);

    /* Пули */
    game.bullets = game.bullets.filter((b) => {
      b.y += b.vy;
      return b.y >= 0;
    });
    c.fillStyle = "#fbbf24";
    for (const b of game.bullets)
      c.fillRect(Math.round(b.x), Math.round(b.y), 4, 10);

    /* Появление багов */
    if (++game.spawn > 45) {
      game.spawn = 0;
      game.enemies.push({
        x: Math.random() * (W - 40),
        y: -20,
        speed: 1.2 + Math.random() * 1.5,
      });
    }

    /* Баги: столкновения и отрисовка */
    for (let i = game.enemies.length - 1; i >= 0; i--) {
      const en = game.enemies[i];
      en.y += en.speed;

      // столкновение с игроком
      if (en.y + 20 >= py && en.x + 28 >= game.x && en.x <= game.x + 32) {
        game.enemies.splice(i, 1);
        loseLife();
        if (!game.running) return;
        continue;
      }

      // попадание пули
      const bi = game.bullets.findIndex(
        (b) =>
          b.x >= en.x - 4 &&
          b.x <= en.x + 32 &&
          b.y >= en.y &&
          b.y <= en.y + 20,
      );
      if (bi >= 0) {
        game.bullets.splice(bi, 1);
        game.enemies.splice(i, 1);
        game.score += 100;
        beep(520, "square", 0.08);
        updateHUD();
        continue;
      }

      // баг прорвался вниз
      if (en.y > H) {
        game.enemies.splice(i, 1);
        loseLife();
        if (!game.running) return;
        continue;
      }

      c.fillStyle = "#d946ef";
      c.fillRect(Math.round(en.x), Math.round(en.y), 28, 16);
      c.font = '8px "Unbounded", monospace';
      c.fillStyle = "#ffffff";
      c.fillText("🐞", Math.round(en.x + 6), Math.round(en.y + 12));
    }

    requestAnimationFrame(gameFrame);
  }

  /* Прицеливание мышью / пальцем по полю */
  function aimAt(e) {
    if (!game.running) return;
    const r = game.canvas.getBoundingClientRect();
    game.x = (e.clientX - r.left) * (game.canvas.width / r.width) - 16;
  }

  /* Зажатие кнопки = непрерывное действие (движение / огонь) */
  function hold(el, onDown, onUp) {
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      onDown();
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) =>
      el.addEventListener(ev, onUp),
    );
  }

  /* Клавиши игры не должны срабатывать, когда человек печатает в форме */
  function isTyping(e) {
    const t = e.target;
    return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA");
  }

  function onKeyDown(e) {
    if (!game.running || isTyping(e)) return;
    if (LEFT_KEYS.includes(e.key)) game.left = true;
    if (RIGHT_KEYS.includes(e.key)) game.right = true;
    if (e.key === " ") {
      e.preventDefault();
      shoot();
    }
    if (e.key.startsWith("Arrow")) e.preventDefault();
  }

  function onKeyUp(e) {
    if (LEFT_KEYS.includes(e.key)) game.left = false;
    if (RIGHT_KEYS.includes(e.key)) game.right = false;
  }

  /* =========================================================
     7. ИНОПЛАНЕТЯНИН (появляется, кликаешь — он взрывается)
     ========================================================= */
  function initAlien() {
    const alien = $("alien");
    const COLORS = ["#84cc16", "#fde047", "#f472b6", "#67e8f9", "#ffffff"];
    let busy = false;

    function place() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      alien.style.left = rnd(10, Math.max(11, w - 130)) + "px";
      alien.style.top = rnd(90, Math.max(91, h - 200)) + "px";
      alien.style.display = "block";
      alien.animate(
        [
          { transform: "scale(0) rotate(-180deg)" },
          { transform: "scale(1.15) rotate(0deg)", offset: 0.7 },
          { transform: "scale(1)" },
        ],
        { duration: 500, easing: "ease-out" },
      );
    }

    function burst() {
      const r = alien.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      for (let i = 0; i < 18; i++) {
        const bit = document.createElement("div");
        bit.className = "alien-bit";
        bit.style.background = COLORS[i % COLORS.length];
        bit.style.left = cx - 5 + "px";
        bit.style.top = cy - 5 + "px";
        document.body.appendChild(bit);

        const ang = Math.random() * Math.PI * 2;
        const dist = rnd(80, 200);
        const anim = bit.animate(
          [
            { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
            {
              transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px) rotate(360deg)`,
              opacity: 0,
            },
          ],
          { duration: rnd(500, 800), easing: "cubic-bezier(.2,.7,.3,1)" },
        );
        anim.onfinish = () => bit.remove();
      }
    }

    function boom() {
      if (busy) return;
      busy = true;
      burst();
      alien.animate(
        [
          { transform: "scale(1)", opacity: 1 },
          { transform: "scale(1.6)", opacity: 0.9 },
          { transform: "scale(0)", opacity: 0 },
        ],
        { duration: 350, easing: "ease-in" },
      ).onfinish = () => {
        alien.style.display = "none";
        busy = false;
        setTimeout(place, rnd(5000, 10000));
      };
    }

    alien.addEventListener("click", boom);
    setTimeout(place, rnd(3000, 7000));
  }

  /* =========================================================
     8. ПОДПИСКИ, ЭФФЕКТЫ КУРСОРА, ЗАПУСК
     ========================================================= */
  function bindUI() {
    $("sound-btn").addEventListener("click", () => setSound(!audio.sound));
    $("music-btn").addEventListener("click", () => setMusic(!audio.music));

    $("hero-start").addEventListener("click", () => beep(440, "square", 0.08));
    $("open-contact").addEventListener("click", openContact);

    $("contact-close").addEventListener("click", closeContact);
    $("contact-cancel").addEventListener("click", closeContact);
    $("success-close").addEventListener("click", closeContact);
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      playVictory();
      hide(contactForm);
      show(contactSuccess);
    });

    document.querySelectorAll("[data-case]").forEach((btn) => {
      btn.addEventListener("click", () => openCase(Number(btn.dataset.case)));
    });
    $("ach-close").addEventListener("click", closeCase);
    $("ach-ok").addEventListener("click", closeCase);

    /* Клик по затемнённому фону и Escape закрывают окна */
    [contactModal, caseModal].forEach((m) =>
      m.addEventListener("click", (e) => {
        if (e.target !== m) return;
        if (m === contactModal) closeContact();
        else closeCase();
      }),
    );
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeContact();
        closeCase();
      }
    });
  }

  function bindGame() {
    $("game-start").addEventListener("click", startGame);
    $("game-restart").addEventListener("click", startGame);

    hold(
      $("touch-left"),
      () => (game.left = true),
      () => (game.left = false),
    );
    hold(
      $("touch-right"),
      () => (game.right = true),
      () => (game.right = false),
    );

    let touchFire = 0;
    hold(
      $("touch-fire"),
      () => {
        shoot();
        clearInterval(touchFire);
        touchFire = setInterval(shoot, 220);
      },
      () => clearInterval(touchFire),
    );

    const cv = game.canvas;
    let canvasFire = 0;
    cv.addEventListener("pointermove", aimAt);
    cv.addEventListener("pointerdown", (e) => {
      if (!game.running) return;
      e.preventDefault();
      aimAt(e);
      shoot();
      clearInterval(canvasFire);
      canvasFire = setInterval(shoot, 220);
    });
    window.addEventListener("pointerup", () => clearInterval(canvasFire));
    window.addEventListener("pointercancel", () => clearInterval(canvasFire));

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
  }

  function bindBackgrounds() {
    ach.section.addEventListener("mousemove", (e) => {
      const r = ach.section.getBoundingClientRect();
      ach.mouse.x = e.clientX - r.left;
      ach.mouse.y = e.clientY - r.top;
      ach.mouse.on = true;
    });
    ach.section.addEventListener("mouseleave", () => (ach.mouse.on = false));
    ach.section.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      const r = ach.section.getBoundingClientRect();
      const cx = e.clientX - r.left;
      const cy = e.clientY - r.top;
      beep(740, "square", 0.09);
      ach.pulses.push({ x: cx, y: cy, r: 8, max: 220 });
      ach.nodes.forEach((n) => {
        const dx = n.x - cx;
        const dy = n.y - cy;
        const d = Math.hypot(dx, dy);
        if (d < 180 && d > 1) {
          n.vx += (dx / d) * 3.2;
          n.vy += (dy / d) * 3.2;
        }
      });
    });

    tech.section.addEventListener("mousemove", (e) => {
      const r = tech.section.getBoundingClientRect();
      tech.mouse.x = e.clientX - r.left;
      tech.mouse.y = e.clientY - r.top;
      tech.mouse.on = true;
    });
    tech.section.addEventListener("mouseleave", () => (tech.mouse.on = false));
    tech.section.addEventListener("click", (e) => {
      if (e.target.closest(".pixel-box")) return;
      const r = tech.section.getBoundingClientRect();
      const x = e.clientX - r.left;
      beep(880, "square", 0.08);
      tech.beams.push({
        y: e.clientY - r.top,
        xl: x,
        xr: x,
        a: 1,
        color: Math.random() > 0.5 ? "#00ffcc" : "#fbbf24",
      });
    });
  }

  /* След за курсором — только для мыши и тачпада */
  function initPixelTrail() {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const colors = ["#fde047", "#f472b6", "#67e8f9", "#a78bfa"];
    let last = 0;
    window.addEventListener("pointermove", (e) => {
      const now = performance.now();
      if (now - last < 35) return;
      last = now;
      const dot = document.createElement("div");
      dot.className = "pixel-trail";
      dot.style.left = e.clientX + "px";
      dot.style.top = e.clientY + "px";
      dot.style.background = pick(colors);
      document.body.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove());
    });
  }

  /* Отслеживаем, какие секции во вьюпорте: невидимые не перерисовываем */
  function watchSections() {
    if (!("IntersectionObserver" in window)) return;
    const map = new Map([
      [$("hero"), "hero"],
      [ach.section, "ach"],
      [tech.section, "tech"],
    ]);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        visible[map.get(en.target)] = en.isIntersecting;
      });
    });
    map.forEach((_, el) => io.observe(el));
  }

  /* Один общий цикл анимации вместо трёх отдельных */
  function frame(t) {
    drawHero(t);
    drawAch();
    drawTech();
    requestAnimationFrame(frame);
  }

  let resizeTimer = 0;
  function resizeAll() {
    sizeHero();
    sizeAch();
    sizeTech();
    sizeGame();
  }

  /* =========================================================
     9. МЕНЮ: открыть/закрыть бургер
     ========================================================= */
  function initMenu() {
    const burger = $("burger-btn");
    const nav = $("site-nav");

    function setMenu(open) {
      nav.classList.toggle("is-open", open);
      burger.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    }

    burger.addEventListener("click", () => {
      setMenu(!nav.classList.contains("is-open"));
    });

    nav.querySelectorAll(".nav-link").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".topbar")) setMenu(false);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setMenu(false);
    });

    window.matchMedia("(min-width: 768px)").addEventListener("change", (e) => {
      if (e.matches) setMenu(false);
    });
  }

  /* =========================================================
     8а. ФОРМА ОБРАТНОЙ СВЯЗИ → forminit.com
     Адрес формы берётся из личного кабинета forminit.com
     ========================================================= */
  const FEEDBACK_ENDPOINT = "https://forminit.com/f/np7hts9u4qc";

  function initFeedback() {
    const form = $("feedback-form");
    if (!form) return;
    const status = $("feedback-status");
    const submitBtn = $("feedback-submit");

    if (FEEDBACK_ENDPOINT.includes("YOUR_FORM_ID")) {
      console.warn("Не задан адрес формы в script.js (FEEDBACK_ENDPOINT)");
    }

    function setStatus(text, kind) {
      status.textContent = text;
      status.className = "feedback-status" + (kind ? " is-" + kind : "");
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;

      submitBtn.disabled = true;
      setStatus("ОТПРАВКА...", "");

      try {
        const res = await fetch(FEEDBACK_ENDPOINT, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new FormData(form),
        });
        if (!res.ok) {
          const body = await res.text();
          console.error("Feedback: сервер ответил", res.status, body);
          throw new Error("HTTP " + res.status);
        }

        form.reset();
        playVictory();
        setStatus("✓ СПАСИБО! ОТЗЫВ ОТПРАВЛЕН.", "ok");
      } catch (err) {
        console.error("Feedback error:", err);
        const code = String(err.message).replace("HTTP ", "");
        if (err.message.startsWith("HTTP")) {
          setStatus(
            "✗ ОШИБКА " + code + ". ПОДРОБНОСТИ В КОНСОЛИ (F12).",
            "err",
          );
        } else {
          setStatus(
            "✗ НЕТ СВЯЗИ С СЕРВИСОМ. ПОДРОБНОСТИ В КОНСОЛИ (F12).",
            "err",
          );
        }
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  /* Старт */
  initMenu();
  bindUI();
  initFeedback();
  bindGame();
  bindBackgrounds();
  initPixelTrail();
  initAlien();
  resizeAll();
  watchSections();
  requestAnimationFrame(frame);

  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resizeAll, 150);
  });
})();
