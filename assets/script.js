/* =========================================================
   FOREST FUNK — interactions & motion
   ========================================================= */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const rand = (min, max) => Math.random() * (max - min) + min;

  /* ---------- helper: split text into letter spans ---------- */
  function splitLetters(el, text) {
    const str = text != null ? text : el.textContent;
    el.setAttribute("aria-label", str.trim());
    el.textContent = "";
    let i = 0;
    str.split("\n").forEach((line, li) => {
      if (li > 0) el.appendChild(document.createElement("br"));
      line.split(" ").forEach((word, wi) => {
        if (wi > 0) {
          const sp = document.createElement("span");
          sp.className = "sp"; sp.textContent = " "; sp.setAttribute("aria-hidden", "true");
          el.appendChild(sp);
        }
        if (!word) return;
        // keep each word together so lines only break between words
        const w = document.createElement("span");
        w.className = "word"; w.setAttribute("aria-hidden", "true");
        for (const ch of word) {
          const s = document.createElement("span");
          s.className = "ch"; s.textContent = ch; s.style.setProperty("--i", i++);
          w.appendChild(s);
        }
        el.appendChild(w);
      });
    });
    return el;
  }

  /* ---------- HERO: build letters ---------- */
  const heroWords = document.querySelectorAll(".hero-word");
  heroWords.forEach((word, w) => {
    const text = word.dataset.text;
    word.textContent = "";
    word.setAttribute("aria-hidden", "true");
    [...text].forEach((ch, i) => {
      const L = document.createElement("span");
      L.className = "hl";
      L.style.setProperty("--d", (0.15 + w * 0.45 + i * 0.09 + rand(0, 0.1)).toFixed(2) + "s");
      L.style.setProperty("--r", rand(-70, 70).toFixed(0) + "deg");
      L.style.setProperty("--x", rand(-30, 30).toFixed(0) + "vw");
      L.style.setProperty("--fd", rand(2.6, 4.4).toFixed(2) + "s");
      L.style.setProperty("--fy", rand(-7, -3).toFixed(1) + "%");
      L.style.setProperty("--fr", rand(-5, 5).toFixed(1) + "deg");
      L.innerHTML = '<span class="hl-move"><span class="hl-glyph"></span></span>';
      L.querySelector(".hl-glyph").textContent = ch;
      word.appendChild(L);
    });
  });

  // click / tap a hero letter -> it spins and boings
  document.querySelectorAll(".hl-glyph").forEach((g) => {
    g.addEventListener("click", () => {
      g.classList.remove("boing");
      void g.offsetWidth; // restart animation
      g.classList.add("boing");
    });
    g.addEventListener("animationend", (e) => {
      if (e.animationName === "boing") g.classList.remove("boing");
    });
  });

  // letters gently dodge the cursor
  const heroMoves = [...document.querySelectorAll(".hl-move")];
  const hero = document.querySelector(".hero");
  let heroPointer = null, heroTick = false;
  function updateHero() {
    heroTick = false;
    heroMoves.forEach((m) => {
      if (!heroPointer) { m.style.transform = ""; return; }
      const r = m.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = cx - heroPointer.x, dy = cy - heroPointer.y;
      const d = Math.hypot(dx, dy), R = Math.max(220, r.width * 1.6);
      if (d < R) {
        const f = Math.pow(1 - d / R, 2);
        const push = f * 60;
        m.style.transform = `translate(${(dx / (d || 1)) * push}px, ${(dy / (d || 1)) * push}px) rotate(${(dx > 0 ? 1 : -1) * f * 18}deg) scale(${1 + f * 0.08})`;
      } else {
        m.style.transform = "";
      }
    });
  }
  if (hero && finePointer && !reduceMotion) {
    hero.addEventListener("pointermove", (e) => {
      heroPointer = { x: e.clientX, y: e.clientY };
      if (!heroTick) { heroTick = true; requestAnimationFrame(updateHero); }
    });
    hero.addEventListener("pointerleave", () => { heroPointer = null; requestAnimationFrame(updateHero); });
  }

  /* ---------- split text elements ---------- */
  document.querySelectorAll(".split, [data-wave], .repeat, .headline, .footer-word, .stretch").forEach((el) => splitLetters(el));

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -5% 0px" });
  document.querySelectorAll(".split, [data-reveal], .alpha-grid").forEach((el) => io.observe(el));

  /* ---------- NAV ---------- */
  const nav = document.querySelector(".nav");
  const onScrollNav = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
  onScrollNav();

  /* ---------- ALPHABET ---------- */
  const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const LOWER = "abcdefghijklmnopqrstuvwxyz".split("");
  const grid = document.getElementById("alpha-grid");
  const inspGlyph = document.getElementById("insp-glyph");
  const inspName = document.getElementById("insp-name");
  const inspCode = document.getElementById("insp-code");
  const inspPair = document.getElementById("insp-pair");

  function inspect(ch, tile) {
    const isUpper = ch === ch.toUpperCase();
    inspGlyph.textContent = ch;
    inspGlyph.classList.remove("swap"); void inspGlyph.offsetWidth; inspGlyph.classList.add("swap");
    inspName.textContent = (isUpper ? "Capital " : "Small ") + ch.toUpperCase();
    inspCode.textContent = "U+" + ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0");
    inspPair.textContent = ch.toUpperCase() + ch.toLowerCase();
    grid.querySelectorAll(".tile.is-sel").forEach((t) => t.classList.remove("is-sel"));
    if (tile) tile.classList.add("is-sel");
    placeMetrics();
  }

  function buildGrid(mode) {
    const letters = mode === "upper" ? UPPER : mode === "lower" ? LOWER : UPPER.concat(LOWER);
    grid.innerHTML = "";
    letters.forEach((ch, i) => {
      const t = document.createElement("button");
      t.className = "tile";
      t.style.setProperty("--i", i);
      t.setAttribute("aria-label", "Inspect letter " + ch);
      t.innerHTML = '<span class="idx"></span><span class="g"></span>';
      t.querySelector(".idx").textContent = String(i + 1).padStart(2, "0");
      t.querySelector(".g").textContent = ch;
      t.addEventListener("click", () => inspect(ch, t));
      t.addEventListener("animationend", (e) => { if (e.animationName === "hop") t.classList.remove("hop"); });
      grid.appendChild(t);
    });
    inspect(letters[0], grid.firstChild);
  }

  document.querySelectorAll(".alpha-controls .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".alpha-controls .chip").forEach((c) => { c.classList.remove("is-active"); c.setAttribute("aria-selected", "false"); });
      chip.classList.add("is-active"); chip.setAttribute("aria-selected", "true");
      buildGrid(chip.dataset.case);
    });
  });

  // cap-height / x-height / baseline guides in the inspector (from the font's metrics)
  function placeMetrics(stage, glyphEl) {
    stage = stage || document.querySelector(".inspector-stage");
    const inspGlyph = glyphEl || document.getElementById("insp-glyph");
    if (!stage || !inspGlyph) return;
    const size = parseFloat(getComputedStyle(inspGlyph).fontSize);
    // offsetTop ignores the pop-in animation; ascent 900 / descent 320 at line-height 1
    // puts the baseline 0.79em below the top of the line box
    const top = inspGlyph.offsetTop + (inspGlyph.offsetHeight - size) / 2;
    const base = top + size * 0.79;
    stage.querySelector(".metric-base").style.top = base + "px";
    stage.querySelector(".metric-cap").style.top = (base - size * 0.70) + "px";
    stage.querySelector(".metric-x").style.top = (base - size * 0.538) + "px";
  }

  buildGrid("upper");

  // idle: a random letter hops now and then while the alphabet is on screen
  let alphaVisible = false;
  new IntersectionObserver((e) => { alphaVisible = e[0].isIntersecting; }).observe(grid);
  if (!reduceMotion) {
    setInterval(() => {
      if (!alphaVisible || document.hidden) return;
      const tiles = grid.querySelectorAll(".tile:not(:hover)");
      const t = tiles[Math.floor(Math.random() * tiles.length)];
      if (t) t.classList.add("hop");
    }, 1300);
  }

  /* ---------- PUNCTUATION ---------- */
  const PUNCT_NAMES = {
    "0": "Zero", "1": "One", "2": "Two", "3": "Three", "4": "Four", "5": "Five", "6": "Six", "7": "Seven", "8": "Eight", "9": "Nine",
    "\u201c": "Left double quote", "\u201d": "Right double quote", ":": "Colon", ";": "Semicolon", ",": "Comma", ".": "Period",
    "\u00ab": "Left guillemet", "\u00bb": "Right guillemet", "-": "Hyphen", "_": "Underscore", "?": "Question mark",
    "!": "Exclamation mark", "/": "Slash", "(": "Left parenthesis", ")": "Right parenthesis",
    "=": "Equals", "&": "Ampersand", "+": "Plus", "%": "Percent", "@": "At sign", "$": "Dollar", "\u20ac": "Euro", "\u00a5": "Yen"
  };
  const pGrids = [...document.querySelectorAll(".punct-grid")];
  const pStage = document.querySelector("#punctuation .inspector-stage");
  const pGlyph = document.getElementById("pinsp-glyph");
  const pName = document.getElementById("pinsp-name");
  const pCode = document.getElementById("pinsp-code");
  const pPair = document.getElementById("pinsp-pair");

  function inspectPunct(ch, tile) {
    pGlyph.textContent = ch;
    pGlyph.classList.remove("swap"); void pGlyph.offsetWidth; pGlyph.classList.add("swap");
    pName.textContent = PUNCT_NAMES[ch] || ch;
    pCode.textContent = "U+" + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
    pPair.textContent = "n" + ch + "n";
    pGrids.forEach((g) => g.querySelectorAll(".tile.is-sel").forEach((t) => t.classList.remove("is-sel")));
    if (tile) tile.classList.add("is-sel");
    placeMetrics(pStage, pGlyph);
  }

  let pIndex = 0, firstTile = null;
  pGrids.forEach((g) => {
    [...g.dataset.glyphs].forEach((ch, i) => {
      const t = document.createElement("button");
      t.className = "tile";
      t.style.setProperty("--i", i);
      t.setAttribute("aria-label", "Inspect " + (PUNCT_NAMES[ch] || ch));
      t.innerHTML = '<span class="idx"></span><span class="g"></span>';
      t.querySelector(".idx").textContent = String(++pIndex).padStart(2, "0");
      t.querySelector(".g").textContent = ch;
      t.addEventListener("click", () => inspectPunct(ch, t));
      t.addEventListener("animationend", (e) => { if (e.animationName === "hop") t.classList.remove("hop"); });
      g.appendChild(t);
      if (ch === "&") firstTile = t;
    });
  });
  if (pGlyph) inspectPunct("&", firstTile);

  // idle hops for the punctuation tiles too
  let punctVisible = false;
  if (pGrids.length) new IntersectionObserver((e) => { punctVisible = e.some((x) => x.isIntersecting); }).observe(document.getElementById("punctuation"));
  if (!reduceMotion && pGrids.length) {
    setInterval(() => {
      if (!punctVisible || document.hidden) return;
      const tiles = document.querySelectorAll(".punct-grid .tile:not(:hover)");
      const t = tiles[Math.floor(Math.random() * tiles.length)];
      if (t) t.classList.add("hop");
    }, 1500);
  }

  /* ---------- TYPE IN ACTION: scroll-velocity marquees ---------- */
  const rowWords = ["Forest Funk", "moss mud moonlight", "Groovy Roots"];
  const vrows = [...document.querySelectorAll(".vrow")].map((row, r) => {
    const track = row.querySelector(".vtrack");
    const unit = () => {
      const frag = document.createDocumentFragment();
      const span = document.createElement("span"); span.textContent = rowWords[r % rowWords.length];
      const dot = document.createElement("i"); dot.className = "dot";
      frag.append(span, dot);
      return frag;
    };
    for (let i = 0; i < 4; i++) track.appendChild(unit());
    // make sure half the track is wider than the screen so the loop is seamless
    let guard = 0;
    while (track.scrollWidth < window.innerWidth * 2.2 && guard++ < 20) { track.appendChild(unit()); track.appendChild(unit()); }
    const html = track.innerHTML; track.innerHTML = html + html;
    return { track, dir: parseFloat(row.dataset.dir) || 1, x: 0, half: track.scrollWidth / 2 };
  });

  let lastY = window.scrollY, velocity = 0;
  function loop() {
    const y = window.scrollY;
    const dy = y - lastY; lastY = y;
    velocity += (dy - velocity) * 0.12;
    const speed = reduceMotion ? 0 : 0.6 + Math.min(Math.abs(velocity), 60) * 0.35;
    vrows.forEach((v) => {
      v.x += speed * v.dir * (velocity < -0.5 ? -1 : 1);
      if (v.x <= -v.half) v.x += v.half;
      if (v.x > 0) v.x -= v.half;
      v.track.style.transform = `translate3d(${v.x}px,0,0) skewX(${Math.max(-12, Math.min(12, -velocity * 0.4))}deg)`;
    });
    stretchUpdate();
    requestAnimationFrame(loop);
  }

  /* ---------- scroll squish word ---------- */
  const stretch = document.getElementById("stretch");
  const stretchLetters = stretch ? [...stretch.querySelectorAll(".ch")] : [];
  function stretchUpdate() {
    if (!stretch || reduceMotion) return;
    const r = stretch.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    const p = 1 - (r.top + r.height / 2) / window.innerHeight; // 0..1 while crossing the screen
    stretchLetters.forEach((l, i) => {
      const k = Math.sin(p * Math.PI * 3 + i * 0.9);
      const sy = 1 + k * 0.38, sx = 1 / Math.sqrt(sy);
      l.style.transform = `scale(${sx.toFixed(3)}, ${sy.toFixed(3)}) rotate(${(k * 4).toFixed(2)}deg)`;
    });
  }

  /* ---------- PLAYGROUND ---------- */
  const pgText = document.getElementById("pg-text");
  const pgStage = document.getElementById("pg-stage");
  const rSize = document.getElementById("r-size"), oSize = document.getElementById("o-size");
  const rTrack = document.getElementById("r-track"), oTrack = document.getElementById("o-track");
  const rLead = document.getElementById("r-lead"), oLead = document.getElementById("o-lead");
  const wiggleBtn = document.getElementById("t-wiggle");
  let wiggling = false, plainText = pgText.textContent;

  function applyControls() {
    pgText.style.fontSize = rSize.value + "px"; oSize.textContent = rSize.value;
    const t = (rTrack.value / 100).toFixed(2); pgText.style.letterSpacing = t + "em"; oTrack.textContent = t + "em";
    const l = (rLead.value / 10).toFixed(1); pgText.style.lineHeight = l; oLead.textContent = l;
  }
  [rSize, rTrack, rLead].forEach((r) => r.addEventListener("input", applyControls));
  // smaller starting size on phones
  if (window.innerWidth < 600) rSize.value = 52;
  applyControls();

  function setText(str) {
    plainText = str;
    if (wiggling) splitLetters(pgText, str);
    else pgText.textContent = str;
  }
  function setWiggle(on) {
    wiggling = on;
    wiggleBtn.setAttribute("aria-pressed", String(on));
    if (on) {
      plainText = pgText.innerText.replace(/\n+$/, "") || "Forest Funk";
      pgText.contentEditable = "false";
      splitLetters(pgText, plainText);
    } else {
      pgText.contentEditable = "true";
      pgText.textContent = plainText;
    }
  }
  wiggleBtn.addEventListener("click", () => setWiggle(!wiggling));
  // clicking the text while it wiggles switches back to typing mode
  pgText.addEventListener("click", () => { if (wiggling) { setWiggle(false); pgText.focus(); } });

  document.querySelectorAll(".presets button").forEach((b) => b.addEventListener("click", () => setText(b.dataset.text)));

  document.querySelectorAll("#seg-case button").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("#seg-case button").forEach((x) => x.classList.remove("is-active"));
    b.classList.add("is-active");
    pgText.style.textTransform = b.dataset.v;
  }));

  document.querySelectorAll("#swatches .sw").forEach((sw) => sw.addEventListener("click", () => {
    document.querySelectorAll("#swatches .sw").forEach((x) => x.classList.remove("is-active"));
    sw.classList.add("is-active");
    pgStage.style.setProperty("--pg-bg", sw.dataset.bg);
    pgStage.style.setProperty("--pg-fg", sw.dataset.fg);
  }));

  // keep pasted text plain
  pgText.addEventListener("paste", (e) => {
    e.preventDefault();
    const t = (e.clipboardData || window.clipboardData).getData("text");
    document.execCommand("insertText", false, t);
  });

  /* ---------- blob cursor ---------- */
  const cursor = document.querySelector(".cursor");
  if (finePointer && cursor && !reduceMotion) {
    let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
    window.addEventListener("pointermove", (e) => { tx = e.clientX; ty = e.clientY; });
    document.addEventListener("pointerover", (e) => {
      cursor.classList.toggle("is-big", !!e.target.closest("a, button, .hl-glyph, .tile, .poster, .ch"));
    });
    (function follow() {
      cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(follow);
    })();
  } else if (cursor) {
    cursor.remove();
  }

  /* ---------- global listeners ---------- */
  window.addEventListener("scroll", onScrollNav, { passive: true });
  window.addEventListener("resize", () => {
    vrows.forEach((v) => { v.half = v.track.scrollWidth / 2; });
    placeMetrics();
    if (pGlyph) placeMetrics(pStage, pGlyph);
  });

  // wait for the font so measurements are correct, then start the loop
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    vrows.forEach((v) => { v.half = v.track.scrollWidth / 2; });
    placeMetrics();
    if (pGlyph) placeMetrics(pStage, pGlyph);
    requestAnimationFrame(loop);
  });
})();
