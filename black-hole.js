(() => {
  function initBlackHole() {

  const canvas = document.getElementById('bh');
  const wrap = document.getElementById('bh-wrap');
  if (!canvas || !wrap) return;
  if (canvas.dataset.ready === '1') { if (window.refreshBlackHoleNotes) window.refreshBlackHoleNotes(); return; }
  canvas.dataset.ready = '1';

  // Show fallback and expose no-op controls if WebGL is unavailable.
  function showFallback() {
    const fb = document.getElementById('bh-fallback');
    if (fb) fb.style.display = 'flex';
  }
  window.refreshBlackHoleNotes = () => {};
  window.toggleBlackHoleNotes = () => { showFallback(); return false; };
  window.setBlackHoleNotesVisible = () => false;

  const CONFIG = {
    elevationDeg: 8.1,     // угол обзора над плоскостью диска (0 = ребром, 90 = сверху); фиксированный, на мышь не реагирует
    maxPixelRatio: 1.5,    // потолок разрешения рендера (меньше = быстрее)
    targetAspect: 1.9      // под какое соотношение сторон подгоняется кадр
  };

  // canvas already defined
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl){ showFallback(); return; }

  function compile(type, src){
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER,   document.getElementById('vs').textContent));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, document.getElementById('fs').textContent));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (err) {
    console.error('Black hole shader error:', err);
    showFallback();
    return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes  = gl.getUniformLocation(prog, 'uRes');
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uElev = gl.getUniformLocation(prog, 'uElev');
  const uFit  = gl.getUniformLocation(prog, 'uFit');

  // случайный seed: при каждой загрузке страницы заметки идут в разном порядке и местах (?seed=5 — зафиксировать)
  const seedParam = new URLSearchParams(location.search).get('seed');
  const parsedSeed = seedParam !== null ? parseFloat(seedParam) : NaN;
  const SEED = Number.isFinite(parsedSeed) ? parsedSeed : Math.random() * 90.0;

  // адаптивное разрешение: если кадры медленные — снижаем качество
  let quality = 1.0;
  let elev = CONFIG.elevationDeg * Math.PI / 180;
  const params = new URLSearchParams(location.search);
  const fixedTime = params.has('t') ? parseFloat(params.get('t')) : null;   // ?t=5 — «заморозить» кадр
  if (params.has('elev')) elev = parseFloat(params.get('elev')) * Math.PI / 180;   // ?elev=6 — для отладки

  function resize(){
    const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxPixelRatio) * quality;
    const w = Math.max(2, Math.floor(canvas.clientWidth  * dpr));
    const h = Math.max(2, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h){ canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  window.addEventListener('resize', resize);



  // =====================================================================
  //                              З А М Е Т К И
  // Заметка плавно проявляется на чёрном фоне, остаётся читаемой и так же
  // плавно растворяется на месте.
  // =====================================================================

  // >>> В ГАРГАНТЮА ПОКАЗЫВАЮТСЯ ТОЛЬКО ИДЕИ из Second Brain (localStorage).
  function readProjectNotes(){
    const out = [];
    const seen = new Set();
    const addIdea = (value) => {
      const text = typeof value === 'string' ? value.trim() : '';
      if (!text || seen.has(text)) return;
      seen.add(text);
      out.push({ tag: 'Идея', text });
    };

    try {
      const raw = localStorage.getItem('second-brain-v2');
      if (raw) {
        const state = JSON.parse(raw);
        const ideas = Array.isArray(state?.ideas) ? state.ideas : [];
        for (const idea of ideas) addIdea(idea?.text);
        const notes = Array.isArray(state?.notes) ? state.notes : [];
        for (const note of notes) addIdea(note?.title || note?.body);
      }
    } catch {}
    try {
      const raw = localStorage.getItem('second-brain-ideas');
      const arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) {
        for (const item of arr) addIdea(typeof item === 'string' ? item : (item?.text || item?.title || ''));
      }
    } catch {}

    if (!out.length) {
      return [
        { tag: 'Идея', text: 'Пока нет идей. Добавьте их в разделе «Идеи» — они появятся здесь.' }
      ];
    }
    return out.slice(0, 40);
  }
  let NOTES = readProjectNotes();
  let lastTime = 0;
  function scheduleNextNotes(){
    nextSpawn = fixedTime !== null ? fixedTime : lastTime + NOTE_CFG.firstDelay;
  }
  function refreshNotes() {
    NOTES = readProjectNotes();
    queue = [];
    scheduleNextNotes();
    const actual = new Set(NOTES.map((note) => note.text));
    for (let i = notes.length - 1; i >= 0; i -= 1) {
      if (!actual.has(notes[i].text)) {
        notes[i].el.remove();
        notes.splice(i, 1);
      }
    }
  }
  window.refreshBlackHoleNotes = refreshNotes;
  window.addEventListener('storage', (e) => {
    if (!e.key || !e.key.startsWith('second-brain-')) return;
    refreshNotes();
  });

  const NOTE_CFG = {
    maxConcurrent: 2,
    firstDelay: 0.8,
    gapMin: 3.5,
    gapMax: 7.0,
    fadeIn: 0.9,
    fadeOut: 0.9,
    readBase: 2.6,
    readPerChar: 0.07,
    readMin: 3.8,
    readMax: 8.0
  };

  const CAM_DIST = 45.0, TAN_HALF = 0.160;

  function mulberry32(a){
    return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const rand = mulberry32(Math.floor(SEED * 1000) + 7);
  const rr = (a, b) => a + (b - a) * rand();
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  const layer = document.getElementById('bh-notes');
  const notes = [];
  let queue = [], nextSpawn = NOTE_CFG.firstDelay;
  let notesEnabled = true;

  function setBlackHoleNotesVisible(visible){
    notesEnabled = Boolean(visible);
    layer.hidden = !notesEnabled;
    if (!notesEnabled){
      for (const note of notes) note.el.remove();
      notes.length = 0;
    }
    queue = [];
    scheduleNextNotes();
    return notesEnabled;
  }
  window.setBlackHoleNotesVisible = setBlackHoleNotesVisible;
  window.toggleBlackHoleNotes = () => setBlackHoleNotesVisible(!notesEnabled);

  function peekNote(){
    if (!NOTES.length) return null;
    if (!queue.length){
      queue = NOTES.map((_, i) => i);
      for (let i = queue.length - 1; i > 0; i--){ const j = Math.floor(rand() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; }
    }
    return NOTES[queue[queue.length - 1]];
  }

  function buildNote(note){
    const el = document.createElement('div');
    el.className = 'note';
    if (note.tag){ const t = document.createElement('span'); t.className = 'tag'; t.textContent = note.tag; el.appendChild(t); }
    const body = document.createElement('span'); body.textContent = note.text; el.appendChild(body);
    layer.appendChild(el);
    return el;
  }

  // Где виден свет диска и сама дыра (в радиусах тени Rsh от центра, y вниз).
  // Текст появляется только за пределами этих зон, на чёрном фоне.
  function onGlow(dx, dy){
    if (Math.abs(dy) < 1.1) return true;                                 // полоса диска на всю ширину кадра
    if (dy < 0) return (dx / 3.3) * (dx / 3.3) + (dy / 2.3) * (dy / 2.3) < 1;   // арка над дырой
    return (dx / 2.0) * (dx / 2.0) + (dy / 2.1) * (dy / 2.1) < 1;               // нижняя дуга
  }
  function boxOnGlow(px, py, halfW, halfH, Ox, Oy, Rsh){
    for (let ix = -1; ix <= 1; ix += 0.5)
      for (let iy = -1; iy <= 1; iy += 1)
        if (onGlow((px + ix * halfW - Ox) / Rsh, (py + iy * halfH - Oy) / Rsh)) return true;
    return false;
  }

  function trySpawn(time, W, H, Ox, Oy, Rsh){
    const note = peekNote();
    if (!note) return true;

    const rangeHalfW = Math.min(150, W * 0.36) + 10;                  // держим текст целиком в кадре
    const footprints = [
      { checkW: rangeHalfW, checkH: 52 },
      { checkW: Math.min(90, W * 0.24) + 10, checkH: 30 },
      { checkW: Math.min(70, W * 0.20) + 10, checkH: 24 },
    ];

    for (const { checkW, checkH } of footprints) {
      for (let tries = 0; tries < 120; tries++){
        const px = W < rangeHalfW * 2 + 4 ? W / 2 : rr(rangeHalfW, W - rangeHalfW);
        const py = rr(checkH + 8, H - checkH - 8);
        if (notes.some(n => Math.abs(n.nx * W - px) < rangeHalfW * 2 + 20 && Math.abs(n.ny * H - py) < checkH * 2 + 20)) continue;
        if (boxOnGlow(px, py, checkW, checkH, Ox, Oy, Rsh)) continue;  // только на чёрном, подальше от диска
        queue.pop();
        const el = buildNote(note);
        const len = (note.text || '').length;
        notes.push({
          el, nx: px / W, ny: py / H, t0: time, text: note.text,
          read: Math.min(NOTE_CFG.readMax, Math.max(NOTE_CFG.readMin, NOTE_CFG.readBase + NOTE_CFG.readPerChar * len))
        });
        return true;
      }
    }
    return false;
  }

  function stepNotes(time){
    if (!notesEnabled) return;
    const W = layer.clientWidth || window.innerWidth, H = layer.clientHeight || window.innerHeight;
    const fit = Math.max(1, CONFIG.targetAspect / (W / H));
    const Ox = W / 2, Oy = H / 2;
    const Rsh = 2.6 / (CAM_DIST * TAN_HALF) * 0.5 * H / fit;             // радиус тени дыры на экране

    if (time >= nextSpawn && notes.length < NOTE_CFG.maxConcurrent){
      if (trySpawn(time, W, H, Ox, Oy, Rsh)) nextSpawn = time + rr(NOTE_CFG.gapMin, NOTE_CFG.gapMax);
    }

    for (let i = notes.length - 1; i >= 0; i--){
      const n = notes[i];
      const t = time - n.t0;
      const hideAt = NOTE_CFG.fadeIn + n.read;                           // с этого момента начинает исчезать
      const endAt  = hideAt + NOTE_CFG.fadeOut;
      if (t >= endAt){ n.el.remove(); notes.splice(i, 1); continue; }

      // проявление и исчезновение — одна и та же плавная кривая, только в обратную сторону
      const a = t < hideAt ? smooth(0, 1, t / NOTE_CFG.fadeIn) : smooth(0, 1, 1 - (t - hideAt) / NOTE_CFG.fadeOut);
      n.el.style.transform = `translate(${n.nx * W}px, ${n.ny * H}px) translate(-50%, -50%)`;
      n.el.style.opacity = a.toFixed(3);
    }
  }

  let last = performance.now(), slow = 0, fast = 0, simulated = false;
  const t0 = last;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function frame(now){
    const dt = now - last; last = now;

    // подстройка качества (не трогаем, если время зафиксировано)
    if (fixedTime === null){
      if (dt > 38) { slow++; fast = 0; } else if (dt < 20) { fast++; slow = 0; } else { slow = fast = 0; }
      if (slow > 20 && quality > 0.45){ quality *= 0.85; slow = 0; resize(); }
      if (fast > 240 && quality < 1.0){ quality = Math.min(1.0, quality * 1.1); fast = 0; resize(); }
    }

    resize();
    const aspect = canvas.width / canvas.height;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    const time = fixedTime !== null ? fixedTime : (now - t0) / 1000;
    lastTime = time;
    if (fixedTime !== null && !simulated){ simulated = true; for (let st = 0; st < time; st += 0.1) stepNotes(st); }
    stepNotes(time);
    gl.uniform1f(uTime, time);
    gl.uniform1f(uElev, elev);
    gl.uniform1f(uFit, Math.max(1.0, CONFIG.targetAspect / aspect));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (fixedTime === null && !reduceMotion.matches) requestAnimationFrame(frame);
  }
  resize();
  if (reduceMotion.matches) {
    frame(performance.now());
  } else {
    requestAnimationFrame(frame);
  }

  }
  window.initBlackHole = initBlackHole;
})();
