'use strict';
// Samtycket: five stations and a quiz about consent, relationships, pictures and the law (åk 7–9).
// core.js (stations, stars, sound, quiz frame, result) stays as the starter has it; the content is in content.js.

const STATIONS = [
  { id: 'ja', max: 6, start: () => startSorter('ja') },
  { id: 'fraga', max: 4, start: startFraga },
  { id: 'koll', max: 7, start: startKoll },
  { id: 'bild', max: 6, start: () => startSorter('bild', runSim) },
  { id: 'plan', max: 4, start: startPlan },
  { id: 'quiz', max: 8, start: startQuiz },
];
const G = game({ id: 'samtycket', stations: STATIONS });
const { feedback } = G;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- mastery, discussion, progress pips and the worked example before each station ----------
const need = (max) => Math.ceil(max * 0.8);
function markKlar() {
  const stars = G.store.get('stars', {});
  for (const st of STATIONS) { const el = $('star-' + st.id); if (el && (stars[st.id] || 0) >= need(st.max)) el.textContent = `${stars[st.id]}/${st.max} ⭐ · klar ✔`; }
}
function finish(sid, got, max, el, text) {
  const k = got >= need(max) ? '<span class="klar"><span class="mk" aria-hidden="true">✔</span>Stationen är klar.</span>'
    : `<span class="klar">Stationen är klar vid ${need(max)} av ${max}. Kör en gång till – uppgifterna blandas.</span>`;
  G.finish(sid, got, max, el, `${text}${k}<span class="talk"><b>Diskutera i klassen:</b> ${esc(TALK[sid])}</span>`);
  markKlar();
}
markKlar();
function pips(el, n) { el.innerHTML = Array.from({ length: n }, () => '<li></li>').join(''); }
function pip(el, i, state) {
  const li = el.children[i]; if (!li) return;
  if (state === 'cur' && li.className) return;
  li.className = state; li.textContent = { ok: '✔', miss: '↻', fixed: '✔' }[state] || '';
}
const seenIntro = new Set();
function intro(sid, playEl, begin) {
  const box = $(sid + '-intro'); const I = INTRO[sid];
  if (!box || !I || seenIntro.has(sid)) { if (box) box.hidden = true; begin(); return; }
  box.hidden = false; playEl.hidden = true;
  box.innerHTML = `<div class="card introcard"><h3>Så tänker du</h3><p class="rule">${esc(I.rule)}</p>
    <div class="ex"><span class="exlabel">Exempel</span><p class="excard">${esc(I.card)}</p>
    <ol class="steps">${I.steps.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
    <p class="exans"><span aria-hidden="true">→ </span><b>${esc(I.ans)}</b></p></div>
    <button class="primary" type="button" id="${sid}-ready">Nu provar jag</button></div>`;
  onPress($(sid + '-ready'), () => { seenIntro.add(sid); box.hidden = true; begin(); });
}
// a streak and "ny chans" in the counter
function counter(sid, done, n, it, streak) {
  $(sid + '-count').textContent = `${Math.min(done + 1, n)}/${n}${it?.repeat ? ' · ny chans' : ''}${streak >= 2 ? ` · 🔥 ${streak} i rad` : ''}`;
}

// ---------- a press that also counts right after a drag (some phones drop that click) ----------
let lastPress = -1e9; let lastDown = -1e9;
document.addEventListener('pointerdown', () => { lastDown = performance.now(); }, true);
document.addEventListener('click', (e) => { if (performance.now() - lastPress < 300 && lastDown <= lastPress) { e.stopPropagation(); e.preventDefault(); } }, true);
function onPress(btn, fn) {
  let down = false;
  btn.onpointerdown = (e) => { down = e.isPrimary; };
  btn.onpointerleave = () => { down = false; };
  btn.onpointerup = (e) => { if (!down) return; down = false; e.preventDefault(); lastPress = performance.now(); if (!btn.disabled && !btn.hidden) fn(); };
  btn.onclick = () => { if (performance.now() - lastPress < 300) return; fn(); };
}

// ---------- drag a card onto a box (pointer events: finger, pen and mouse) ----------
function draggable(el, targetSel, onDrop) {
  el.addEventListener('pointerdown', (e) => {
    if (el.dataset.lock === '1' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const sx = e.clientX; const sy = e.clientY; let moved = false; let over = null;
    try { el.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
    const move = (ev) => {
      const dx = ev.clientX - sx; const dy = ev.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 8) return;
      moved = true; el.classList.add('dragging'); el.style.transform = `translate(${dx}px,${dy}px) rotate(${Math.max(-4, Math.min(4, dx / 40))}deg)`;
      el.style.pointerEvents = 'none';
      const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(targetSel);
      el.style.pointerEvents = '';
      const ok = t && !t.disabled ? t : null;
      if (ok !== over) { over?.classList.remove('over'); over = ok; over?.classList.add('over'); }
    };
    const up = (ev) => {
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      el.classList.remove('dragging'); el.style.transform = ''; over?.classList.remove('over');
      if (moved && over && ev.type === 'pointerup') onDrop(over);
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
}

// a scene: narration lines and chat bubbles; the first person to write is on the left
function sceneHTML(lines, buttons) {
  const first = lines.find(([w]) => w !== 'n')?.[0];
  return lines.map(([w, t], i) => {
    const cls = w === 'n' ? 'nar' : w === first ? 'bub left' : 'bub right';
    const inner = w === 'n' ? `<span class="nt">${esc(t)}</span>` : `<span class="who">${esc(w)}</span><span class="bt">${esc(t)}</span>`;
    return buttons ? `<button type="button" class="line ${cls}" data-i="${i}" aria-label="${esc(w === 'n' ? t : w + ': ' + t)}">${inner}<span class="lmk" aria-hidden="true"></span></button>`
      : `<p class="${cls}">${inner}</p>`;
  }).join('');
}
const sceneText = (lines) => lines.map(([w, t]) => (w === 'n' ? t : `${w}: ${t}`)).join(' ');

// ---------- Stations 1 and 4: sort a card into a box ----------
const SORTERS = {
  ja: { bins: JA_BINS, items: JA.map(([lines, bin, alt, why]) => ({ lines, bin, alt, why })), n: 6,
    now: 'Det här kan du nu: avgöra om något är ett frivilligt ja – och känna igen när tjat, hot, alkohol, sömn eller tystnad gör att det inte är det (BI.7-9.2.4).' },
  bild: { bins: LAG_BINS, items: LAG.map(([text, bin, why]) => ({ text, bin, why })), n: 6,
    task: 'Stämmer påståendet? Dra kortet åt vänster eller höger – eller tryck på en knapp.',
    now: 'Det här kan du nu: vad svensk lag säger om frivillighet, åldersgränser och att sprida bilder – och att skulden ligger hos den som sprider (SH.7-9.4.4).' },
};
for (const [sid, cfg] of Object.entries(SORTERS)) {
  const bins = cfg.bins.map((b) => `<button class="bin" type="button" data-bin="${b.id}" style="--m:${b.m}" aria-label="${esc(b.label)}${b.sub ? ': ' + esc(b.sub) : ''}">
      <span class="sym" aria-hidden="true">${b.sym}</span><span class="bl"><b>${esc(b.label)}</b>${b.sub ? `<small>${esc(b.sub)}</small>` : ''}</span><span class="mk" aria-hidden="true"></span></button>`).join('');
  $(sid).insertAdjacentHTML('beforeend', `
    <div class="intro" id="${sid}-intro" hidden></div>
    <div class="play" id="${sid}-play">
      <ol class="pips" id="${sid}-pips" aria-hidden="true"></ol>
      ${cfg.task ? `<p class="task">${esc(cfg.task)}</p>` : ''}
      <div class="dragzone"><div class="argcard${cfg.items[0].lines ? ' scene' : ' statement'}" id="${sid}-card" role="group" aria-roledescription="kort att dra" aria-live="polite" tabindex="0"></div></div>
      <div class="bins b${cfg.bins.length}" id="${sid}-bins">${bins}</div>
      <div class="acts"><button class="ghost" id="${sid}-hint" type="button">Ledtråd</button><button class="primary keep" id="${sid}-next" type="button" hidden>Nästa</button></div>
      <p class="feedback" id="${sid}-fb" aria-live="assertive"></p>
    </div>
    <div class="result" id="${sid}-result"></div>`);
  const card = $(sid + '-card'); draggable(card, '.bin', (t) => card._drop?.(t));
  // the keyboard: arrow keys move between the boxes, Enter puts the card there (the boxes are buttons too)
  card.addEventListener('keydown', (e) => {
    const bs = [...$(sid + '-bins').querySelectorAll('.bin:not(:disabled)')];
    if (['ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(e.key) && bs.length) { e.preventDefault(); (e.key === 'ArrowLeft' ? bs[0] : bs[e.key === 'ArrowRight' ? bs.length - 1 : 0]).focus(); }
  });
}

function startSorter(sid, pre) {
  const cfg = SORTERS[sid];
  const card = $(sid + '-card'); const binsEl = $(sid + '-bins'); const fb = $(sid + '-fb'); const next = $(sid + '-next');
  const play = $(sid + '-play'); const result = $(sid + '-result');
  result.innerHTML = ''; fb.textContent = ''; fb.className = 'feedback';
  const pipsEl = $(sid + '-pips'); pips(pipsEl, cfg.n); const hint = $(sid + '-hint');
  const queue = shuffle(cfg.items).slice(0, cfg.n).map((it) => ({ ...it }));
  let pos = 0; let got = 0; let streak = 0; let done = 0; let item = null; let locked = false;
  const binOf = (id) => cfg.bins.find((b) => b.id === id);
  const two = cfg.bins.length === 2;
  const show = () => {
    item = queue[pos]; locked = false; card.dataset.lock = '0';
    if (!item.repeat) item.pip = done; pip(pipsEl, item.pip, 'cur'); hint.hidden = false;
    card.innerHTML = item.lines ? sceneHTML(item.lines) : `<p class="stm">${esc(item.text)}</p>`;
    card.classList.remove('placed');
    card.setAttribute('aria-label', item.lines ? sceneText(item.lines) : item.text);
    binsEl.querySelectorAll('.bin').forEach((b) => { b.classList.remove('right', 'wrong', 'over'); b.disabled = false; b.querySelector('.mk').textContent = ''; });
    fb.textContent = ''; fb.className = 'feedback'; next.hidden = true; counter(sid, done, cfg.n, item, streak);
  };
  const settle = (ok) => {
    locked = true; card.dataset.lock = '1'; card.classList.add('placed'); hint.hidden = true;
    if (ok && !item.missed && !item.repeat) { got++; streak++; } else if (!item.repeat) streak = 0;
    if (item.missed && !item.repeat) queue.push({ ...item, missed: false, repeat: true });
    pip(pipsEl, item.pip, item.repeat ? (item.missed ? 'miss' : 'fixed') : item.missed ? 'miss' : 'ok');
    if (!item.repeat) done++;
    next.hidden = false; next.textContent = pos < queue.length - 1 ? 'Nästa' : 'Se resultatet'; counter(sid, Math.max(0, done - 1), cfg.n, item, streak);
  };
  const answer = (binId) => {
    if (locked) return;
    const btn = binsEl.querySelector(`[data-bin="${binId}"]`);
    if (btn.disabled) return;
    const right = binOf(item.bin);
    if (binId === item.bin || binId === item.alt) {
      btn.classList.add('right'); btn.querySelector('.mk').textContent = '✔';
      const also = binId === item.alt ? ` Du kan också stanna och <b>fråga</b>: osäkra signaler är inte ett ja.` : '';
      feedback(fb, true, `<span class="mk">✔</span>Rätt – <b>${esc(binOf(binId).label)}</b>. ${esc(item.why)}${also}`);
      settle(true);
    } else if (two) {
      // two boxes: the other one is right, so show it and why at once; the card comes back later
      item.missed = true; G.sk('hint');
      btn.classList.add('wrong'); btn.querySelector('.mk').textContent = '✘';
      const rb = binsEl.querySelector(`[data-bin="${item.bin}"]`); rb.classList.add('right'); rb.querySelector('.mk').textContent = '✔';
      feedback(fb, false, `<span class="mk">✘</span>Det <b>${right.label.toLowerCase()}</b>. ${esc(item.why)}${item.repeat ? '' : ' Påståendet kommer tillbaka senare.'}`);
      settle(false);
    } else {
      const chosen = binOf(binId); item.missed = true; streak = 0; pip(pipsEl, item.pip, 'miss');
      btn.classList.add('wrong'); btn.disabled = true; btn.querySelector('.mk').textContent = '✘';
      G.sk('hint');
      feedback(fb, false, `<span class="mk">✘</span>Du valde <b>${esc(chosen.label)}</b>. ${esc(JA_WRONG[item.bin]?.[binId] || chosen.def)} Prova igen!`);
      counter(sid, done, cfg.n, item, streak);
    }
  };
  onPress(next, () => {
    pos++;
    if (pos < queue.length) { show(); card.focus({ preventScroll: true }); return; }
    play.hidden = true; $(sid + '-count').textContent = '';
    finish(sid, got, cfg.n, result, `rätt på första försöket.<br><span class="now">${esc(cfg.now)}</span>`);
  });
  binsEl.querySelectorAll('.bin').forEach((b) => onPress(b, () => answer(b.dataset.bin)));
  card._drop = (t) => answer(t.dataset.bin);
  onPress(hint, () => {
    if (locked) return; G.sk('hint'); fb.className = 'feedback tip';
    fb.innerHTML = `<b>Ledtråd:</b> ${sid === 'ja' ? 'Visar personen själv att hen vill? Finns tjat, hot, alkohol eller sömn med? Är signalerna blandade – eller tydliga?'
      : 'Handlar det om frivillighet, en åldersgräns (15 eller 18 år) eller om att sprida något utan lov? Lagen skyddar den som syns – inte den som sprider.'}`;
  });
  const begin = () => { play.hidden = false; show(); };
  play.hidden = true;
  intro(sid, play, () => (pre ? pre(begin) : begin()));
}

// ---------- Station 4, first part: how far does a picture go? ----------
// gen 0 is the one person Elias sent it to; each new holder sends it on to three: 1, 4, 13, 40, 121
let simSeen = false;
function runSim(begin) {
  const box = $('bild-sim');
  if (simSeen) { box.hidden = true; begin(); return; }
  box.hidden = false;
  const svg = $('sim-svg'); const send = $('sim-send'); const undo = $('sim-undo'); const go = $('sim-go'); const fb = $('sim-fb'); const cnt = $('sim-count');
  const R = [0, 42, 80, 116, 150]; const nodes = [];
  for (let g = 0; g <= 4; g++) {
    const n = 3 ** g;
    for (let k = 0; k < n; k++) {
      const a = (-Math.PI / 2) + (2 * Math.PI * (k + 0.5)) / n;
      nodes.push({ g, k, x: R[g] * Math.cos(a), y: R[g] * Math.sin(a), p: g ? nodes.find((m) => m.g === g - 1 && m.k === Math.floor(k / 3)) : null });
    }
  }
  const size = [16, 12, 9, 6.5, 4.6];
  svg.innerHTML = `<g class="edges">${nodes.filter((m) => m.p).map((m) => `<line data-g="${m.g}" x1="${m.p.x.toFixed(1)}" y1="${m.p.y.toFixed(1)}" x2="${m.x.toFixed(1)}" y2="${m.y.toFixed(1)}"/>`).join('')}</g>
    <g class="nodes">${nodes.map((m) => `<rect data-g="${m.g}" x="${(m.x - size[m.g] / 2).toFixed(1)}" y="${(m.y - size[m.g] * 0.8).toFixed(1)}" width="${size[m.g]}" height="${(size[m.g] * 1.6).toFixed(1)}" rx="${(size[m.g] / 4).toFixed(1)}"/>`).join('')}</g>`;
  let gen = 0; let guess = null;
  const total = () => (3 ** (gen + 1) - 1) / 2;
  const paint = () => {
    svg.querySelectorAll('[data-g]').forEach((e) => e.classList.toggle('on', +e.dataset.g <= gen));
    cnt.textContent = `${total()} ${total() === 1 ? 'person har' : 'personer har'} bilden${gen ? ` efter ${gen} ${gen === 1 ? 'varv' : 'varv'}` : ''}`;
  };
  const guesses = [['ungefär 12', 12], ['ungefär 40', 40], ['över 100', 121]];
  $('sim-guess').innerHTML = guesses.map(([t], i) => `<button type="button" data-k="${i}">${t}</button>`).join('');
  $('sim-guess').querySelectorAll('button').forEach((b) => onPress(b, () => {
    if (guess != null) return; guess = +b.dataset.k; b.classList.add('picked');
    $('sim-guess').querySelectorAll('button').forEach((x) => { x.disabled = true; });
    send.disabled = false; fb.className = 'feedback tip'; fb.textContent = 'Tryck på "Skicka vidare" fyra gånger och se vad som händer.'; send.focus();
  }));
  gen = 0; paint(); send.disabled = true; undo.disabled = true; go.hidden = true; fb.textContent = ''; fb.className = 'feedback';
  onPress(send, () => {
    if (gen >= 4) return; gen++; paint(); G.tone(380 + gen * 90, 0.08, 0.1);
    if (gen === 4) {
      send.disabled = true; undo.disabled = false; go.hidden = false;
      const g = guesses[guess];
      feedback(fb, guess === 2, `<span class="mk">${guess === 2 ? '✔' : '→'}</span>${guess === 2 ? 'Rätt gissat' : `Du gissade ${esc(g[0])}`} – det blev <b>121</b>. 1 + 3 + 9 + 27 + 81: varje varv blir tre gånger fler. Och det räcker att en enda person skickar vidare. Prova "Ta tillbaka bilden".`);
    }
  });
  onPress(undo, () => {
    undo.disabled = true; fb.className = 'feedback no';
    fb.innerHTML = '<span class="mk">✘</span>Det finns ingen sådan knapp. En bild som skickats går inte att ta tillbaka – därför är det den som sprider som gör fel, och därför skyddar lagen den som syns.';
    go.focus();
  });
  onPress(go, () => { simSeen = true; box.hidden = true; begin(); });
}

// ---------- Station 2: find the moment to stop, then choose what to say ----------
function startFraga() {
  const n = 4; const queue = shuffle(THREADS).slice(0, n).map((t) => ({ ...t }));
  const play = $('fraga-play'); const result = $('fraga-result'); const th = $('fraga-thread'); const fb = $('fraga-fb');
  const next = $('fraga-next'); const okBtn = $('fraga-ok'); const hint = $('fraga-hint'); const q = $('fraga-q'); const ch = $('fraga-choices');
  const pipsEl = $('fraga-pips'); pips(pipsEl, n); result.innerHTML = '';
  let pos = 0; let got = 0; let done = 0; let streak = 0; let t = null; let phase = 'find';
  const end = () => {
    const ok = !t.missed;
    if (ok && !t.repeat) { got++; streak++; } else if (!t.repeat) streak = 0;
    if (t.missed && !t.repeat) queue.push({ ...t, missed: false, repeat: true });
    pip(pipsEl, t.pip, t.repeat ? (t.missed ? 'miss' : 'fixed') : t.missed ? 'miss' : 'ok');
    if (!t.repeat) done++;
    phase = 'done'; next.hidden = false; next.textContent = pos < queue.length - 1 ? 'Nästa' : 'Se resultatet';
    counter('fraga', Math.max(0, done - 1), n, t, streak);
  };
  const askStep = () => {
    phase = 'ask'; $('fraga-acts').hidden = true; q.hidden = false;
    q.textContent = `Vad hade varit bra av ${t.who} där?`;
    G.choices(ch, t.ask.map(([s]) => esc(s)), () => {
      feedback(fb, true, `<span class="mk">✔</span>${esc(t.ask[0][1])}`); end();
    }, () => {
      const b = [...ch.querySelectorAll('.wrong')].find((x) => !x.dataset.seen); if (b) b.dataset.seen = '1';
      const opt = t.ask.find(([s]) => s === b?.textContent);
      t.missed = true; pip(pipsEl, t.pip, 'miss');
      feedback(fb, false, `<span class="mk">✘</span>${esc(opt ? opt[1] : '')} Välj ett annat svar.`);
    });
  };
  const show = () => {
    t = queue[pos]; phase = 'find'; if (!t.repeat) t.pip = done; pip(pipsEl, t.pip, 'cur');
    $('fraga-task').innerHTML = `Var borde <b>${esc(t.who)}</b> ha stannat upp och frågat? Tryck på raden – eller på "Allt verkar okej".`;
    th.innerHTML = sceneHTML(t.lines, true); $('fraga-acts').hidden = false; q.hidden = true; ch.innerHTML = '';
    fb.textContent = ''; fb.className = 'feedback'; next.hidden = true; counter('fraga', done, n, t, streak);
    th.querySelectorAll('.line').forEach((b) => onPress(b, () => tapLine(+b.dataset.i, b)));
  };
  const markLine = (b, ok) => { b.classList.add(ok ? 'right' : 'wrong'); b.querySelector('.lmk').textContent = ok ? '✔ här' : '✘'; };
  const tapLine = (i, b) => {
    if (phase !== 'find' || b.classList.contains('wrong')) return;
    if (t.stop.includes(i)) {
      markLine(b, true); th.querySelectorAll('.line').forEach((x) => { x.disabled = true; });
      feedback(fb, true, `<span class="mk">✔</span>Ja, där. ${esc(t.why)}`); askStep(); return;
    }
    t.missed = true; G.sk('hint'); markLine(b, false); pip(pipsEl, t.pip, 'miss');
    const msg = !t.stop.length ? `Titta igen på den raden. Här frågar ${t.who} och får tydliga svar – finns det något som visar tvekan?`
      : i < Math.min(...t.stop) ? 'För tidigt – där är allt fortfarande okej. Läs vidare: när ändras svaren eller kroppen?'
        : 'Senare än så. Signalen kom tidigare – vad hände raden innan?';
    feedback(fb, false, `<span class="mk">✘</span>${esc(msg)}`);
  };
  onPress(okBtn, () => {
    if (phase !== 'find') return;
    if (!t.stop.length) { th.querySelectorAll('.line').forEach((x) => { x.disabled = true; }); feedback(fb, true, `<span class="mk">✔</span>${esc(t.why)} Det mesta är okej – det handlar om att märka när något ändras.`); end(); return; }
    t.missed = true; G.sk('hint'); pip(pipsEl, t.pip, 'miss');
    feedback(fb, false, '<span class="mk">✘</span>Läs igen. Någon visar tvekan – med ord, tystnad eller kroppen. Hitta raden.');
  });
  onPress(hint, () => { if (phase !== 'find') return; G.sk('hint'); fb.className = 'feedback tip'; fb.innerHTML = '<b>Ledtråd:</b> Leta efter ett kort eller osäkert svar, en tystnad, en blick som vänds bort, en kropp som drar sig undan – eller ett privat meddelande som ska delas.'; });
  onPress(next, () => {
    pos++; if (pos < queue.length) { show(); return; }
    play.hidden = true; $('fraga-count').textContent = '';
    finish('fraga', got, n, result, `rätt på första försöket.<br><span class="now">Det här kan du nu: läsa signaler i ord och kropp, se när något ändras och fråga så att ett nej är lätt att säga (BI.7-9.2.4).</span>`);
  });
  play.hidden = true;
  intro('fraga', play, () => { play.hidden = false; show(); });
}

// ---------- Station 3: the meter ----------
function startKoll() {
  const n = 7; const queue = shuffle(KOLL).slice(0, n).map(([msg, lvl, why]) => ({ msg, lvl, why }));
  const play = $('koll-play'); const result = $('koll-result'); const range = $('koll-range'); const lock = $('koll-lock');
  const next = $('koll-next'); const fb = $('koll-fb'); const hint = $('koll-hint'); const ticks = $('koll-ticks'); const pipsEl = $('koll-pips');
  pips(pipsEl, n); result.innerHTML = '';
  let pos = 0; let got = 0; let done = 0; let streak = 0; let it = null; let locked = false;
  const names = ['Alex', 'Robin', 'Kim', 'Sam', 'Noor', 'Love', 'Mira', 'Leo'];
  ticks.innerHTML = KOLL_LEVELS.map((l, i) => `<button type="button" class="tick" data-v="${i}" style="--m:${l.m}" aria-label="${l.label}"><span class="sym" aria-hidden="true">${l.sym}</span>${l.label}<span class="mk" aria-hidden="true"></span></button>`).join('');
  const sync = () => {
    const v = +range.value; range.setAttribute('aria-valuetext', KOLL_LEVELS[v].label);
    range.style.setProperty('--m', KOLL_LEVELS[v].m);
    ticks.querySelectorAll('.tick').forEach((b, i) => b.classList.toggle('sel', i === v));
  };
  range.oninput = () => { if (!locked) sync(); };
  ticks.querySelectorAll('.tick').forEach((b) => onPress(b, () => { if (locked) return; range.value = b.dataset.v; sync(); }));
  const show = () => {
    it = queue[pos]; locked = false; range.disabled = false; range.value = 1; sync();
    if (!it.repeat) it.pip = done; pip(pipsEl, it.pip, 'cur');
    $('koll-name').textContent = names[(pos + (it.repeat ? 3 : 0)) % names.length]; $('koll-msg').textContent = it.msg;
    ticks.querySelectorAll('.tick').forEach((b) => { b.classList.remove('right', 'wrong'); b.querySelector('.mk').textContent = ''; });
    lock.hidden = false; hint.hidden = false; next.hidden = true; fb.textContent = ''; fb.className = 'feedback'; counter('koll', done, n, it, streak);
  };
  onPress(lock, () => {
    if (locked) return; locked = true; range.disabled = true;
    const v = +range.value; const chosen = KOLL_LEVELS[v]; const right = KOLL_LEVELS.findIndex((l) => l.id === it.lvl);
    const tb = ticks.querySelectorAll('.tick');
    tb[right].classList.add('right'); tb[right].querySelector('.mk').textContent = ' ✔';
    if (v === right) {
      if (!it.repeat) { got++; streak++; }
      feedback(fb, true, `<span class="mk">✔</span>Rätt – <b>${chosen.label}</b>. ${esc(it.why)}`);
      pip(pipsEl, it.pip, it.repeat ? 'fixed' : 'ok');
    } else {
      G.sk('hint'); if (!it.repeat) { streak = 0; queue.push({ ...it, repeat: true }); }
      tb[v].classList.add('wrong'); tb[v].querySelector('.mk').textContent = ' ✘';
      const dir = v < right ? 'Det här är allvarligare än så.' : 'Det här är mildare än så.';
      feedback(fb, false, `<span class="mk">✘</span>Du valde ${chosen.label.toLowerCase()}. ${dir} Det är <b>${KOLL_LEVELS[right].label.toLowerCase()}</b>: ${esc(it.why)}${it.repeat ? '' : ' Meddelandet kommer tillbaka senare.'}`);
      pip(pipsEl, it.pip, 'miss');
    }
    if (!it.repeat) done++;
    lock.hidden = true; hint.hidden = true; next.hidden = false; next.textContent = pos < queue.length - 1 ? 'Nästa' : 'Se resultatet';
    counter('koll', Math.max(0, done - 1), n, it, streak); next.focus({ preventScroll: true });
  });
  onPress(hint, () => { if (locked) return; G.sk('hint'); fb.className = 'feedback tip'; fb.innerHTML = '<b>Ledtråd:</b> Lämnar meddelandet valet till dig? Finns ett krav, ett hot, ett förbud eller övervakning? Eller är det svartsjuka och tjat som kan bli ett mönster?'; });
  onPress(next, () => {
    pos++; if (pos < queue.length) { show(); return; }
    play.hidden = true; $('koll-count').textContent = '';
    finish('koll', got, n, result, `rätt på första försöket.<br><span class="now">Det här kan du nu: skilja omtanke från varningssignaler och kontroll i en relation – och att du har rätt till ett eget privatliv (BI.7-9.2.4, SH.7-9.4.3).</span>`);
  });
  play.hidden = true;
  intro('koll', play, () => { play.hidden = false; show(); });
}

// ---------- Station 5: helps or not ----------
function startPlan() {
  const n = 4; const queue = shuffle(PLANS).slice(0, n).map((p) => ({ ...p }));
  const play = $('plan-play'); const result = $('plan-result'); const list = $('plan-list'); const check = $('plan-check');
  const next = $('plan-next'); const fb = $('plan-fb'); const hint = $('plan-hint'); const pipsEl = $('plan-pips');
  pips(pipsEl, n); result.innerHTML = '';
  let pos = 0; let got = 0; let done = 0; let streak = 0; let p = null; let picks = []; let ok = []; let fin = false;
  const draw = () => {
    list.innerHTML = p.acts.map(([text, , why], i) => `<li class="${ok[i] ? 'ok' : ''}${p.wrongAt?.includes(i) ? ' wrong' : ''}">
      <span class="at">${esc(text)}</span>
      <span class="yn" role="group" aria-label="${esc(text)}">
        <button type="button" class="yes${picks[i] === true ? ' on' : ''}" data-i="${i}" data-v="1" aria-pressed="${picks[i] === true}" ${ok[i] || fin ? 'disabled' : ''}><span aria-hidden="true">✔ </span>Hjälper</button>
        <button type="button" class="no${picks[i] === false ? ' on' : ''}" data-i="${i}" data-v="0" aria-pressed="${picks[i] === false}" ${ok[i] || fin ? 'disabled' : ''}><span aria-hidden="true">✘ </span>Hjälper inte</button>
      </span>
      ${ok[i] || fin ? `<small class="why"><span class="mk" aria-hidden="true">${ok[i] ? '✔' : ''}</span>${esc(why)}</small>` : p.wrongAt?.includes(i) ? `<small class="why"><span class="mk" aria-hidden="true">✘</span>Tänk om: ${esc(why)}</small>` : ''}</li>`).join('');
    list.querySelectorAll('.yn button').forEach((b) => onPress(b, () => { const i = +b.dataset.i; picks[i] = b.dataset.v === '1'; draw(); list.querySelector(`[data-i="${i}"][data-v="${b.dataset.v}"]`)?.focus({ preventScroll: true }); }));
    check.disabled = fin || picks.some((x, i) => x === undefined && !ok[i]);
  };
  const show = () => {
    p = queue[pos]; picks = p.acts.map(() => undefined); ok = p.acts.map(() => false); p.wrongAt = []; fin = false;
    if (!p.repeat) p.pip = done; pip(pipsEl, p.pip, 'cur');
    $('plan-sit').textContent = p.sit; check.hidden = false; hint.hidden = false; next.hidden = true; fb.textContent = ''; fb.className = 'feedback';
    counter('plan', done, n, p, streak); draw();
  };
  onPress(check, () => {
    if (check.disabled) return;
    p.wrongAt = [];
    p.acts.forEach(([, good], i) => { if (picks[i] === good) ok[i] = true; else p.wrongAt.push(i); });
    if (!p.wrongAt.length) {
      fin = true; const first = !p.missed;
      if (first && !p.repeat) { got++; streak++; } else if (!p.repeat) streak = 0;
      if (p.missed && !p.repeat) queue.push({ ...p, missed: false, repeat: true });
      pip(pipsEl, p.pip, p.repeat ? 'fixed' : first ? 'ok' : 'miss'); if (!p.repeat) done++;
      feedback(fb, true, `<span class="mk">✔</span>${first ? 'Alla rätt på första försöket!' : 'Nu stämmer planen.'} Läs varför under varje rad.`);
      check.hidden = true; hint.hidden = true; next.hidden = false; next.textContent = pos < queue.length - 1 ? 'Nästa' : 'Se resultatet';
      counter('plan', Math.max(0, done - 1), n, p, streak);
    } else {
      p.missed = true; G.sk('hint'); pip(pipsEl, p.pip, 'miss');
      p.wrongAt.forEach((i) => { picks[i] = undefined; });
      feedback(fb, false, `<span class="mk">✘</span>${p.acts.length - p.wrongAt.length} av ${p.acts.length} rätt. Läs förklaringen vid de markerade raderna och välj igen.`);
    }
    draw();
  });
  onPress(hint, () => { if (fin) return; G.sk('hint'); fb.className = 'feedback tip'; fb.innerHTML = '<b>Ledtråd:</b> Ett steg hjälper om det skyddar den som är utsatt, stoppar spridningen eller tar in en vuxen. Det hjälper inte om det sprider vidare, döljer, hämnas eller lägger skulden på den utsatta.'; });
  onPress(next, () => {
    pos++; if (pos < queue.length) { show(); return; }
    play.hidden = true; $('plan-count').textContent = '';
    finish('plan', got, n, result, `planer rätt på första försöket.<br><span class="now">Det här kan du nu: vad du kan göra när något händer – för dig själv eller en kompis – och var du får hjälp: 112, Polisen 114 14, Bris 116 111 och umo.se (SH.7-9.4.4).</span>`);
  });
  play.hidden = true;
  intro('plan', play, () => { play.hidden = false; show(); });
}

// ---------- the final quiz: a wrong answer explains, and the question comes back ----------
function startQuiz() {
  const n = 8;
  const qs = shuffle(BANK).slice(0, n).map((q) => ({ q }));
  let i = 0; let got = 0; let done = 0; const box = $('q-choices'); const fb = $('q-fb'); const next = $('q-next');
  const pipsEl = $('q-pips'); pips(pipsEl, n); pipsEl.hidden = false;
  const show = () => {
    const it = qs[i]; const [q, ...rest] = it.q; const answers = rest.slice(0, -1).map(esc); const why = rest[rest.length - 1];
    if (!it.repeat) it.pip = done; pip(pipsEl, it.pip, 'cur');
    $('q-count').textContent = `${Math.min(done + 1, n)}/${n}${it.repeat ? ' · ny chans' : ''}`;
    $('q-text').textContent = q; fb.textContent = ''; fb.className = 'feedback'; next.hidden = true;
    let missed = false;
    G.choices(box, answers, (first) => {
      if (it.repeat) pip(pipsEl, it.pip, missed ? 'miss' : 'fixed'); else if (first) { got++; pip(pipsEl, it.pip, 'ok'); }
      if (!first && !it.repeat) qs.push({ ...it, repeat: true });
      if (!it.repeat) done++;
      feedback(fb, true, `<span class="mk">✔</span>Rätt! ${esc(why)}`);
      next.hidden = false; next.textContent = i < qs.length - 1 ? 'Nästa fråga' : 'Se resultatet';
    }, () => {
      missed = true; pip(pipsEl, it.pip, 'miss');
      const b = [...box.querySelectorAll('.wrong')].find((x) => !x.dataset.seen); if (b) b.dataset.seen = '1';
      feedback(fb, false, `<span class="mk">✘</span>Inte "${b ? b.innerHTML : ''}". <b>Så här är det:</b> ${esc(why)} Välj rätt svar${it.repeat ? '' : ' – frågan kommer tillbaka senare'}.`);
    });
  };
  onPress(next, () => {
    if (++i < qs.length) { show(); return; }
    $('q-count').textContent = ''; $('q-text').textContent = ''; box.innerHTML = ''; next.hidden = true; fb.textContent = ''; pipsEl.hidden = true;
    finish('quiz', got, n, box, (got === n ? 'rätt på första försöket – full pott!' : 'rätt på första försöket.') +
      `<br><span class="now">${got >= 6 ? 'Samtyckeskoll: stark.' : 'Samtyckeskoll: på väg.'} Det här kan du nu: frivillighet, signaler, kontroll, bilder och lagen – och var du får hjälp.</span>`);
  });
  show();
}

// the teacher's discussion questions
$('teacher-talk').innerHTML = [...Object.values(TALK).slice(0, 5),
  'Hur påverkar alkohol möjligheten att visa och läsa signaler – och vem har ansvaret?',
  'Vilka förväntningar finns på vem som ska ta initiativ och vem som ska säga nej? Stämmer de – och vem tjänar på dem?',
  'Hur visas samtycke i serier, filmer och låtar ni känner till? Ge ett bra och ett dåligt exempel.',
  'Var går gränsen mellan yttrandefrihet och kränkning när någon delar bilder eller skärmdumpar?',
  'Hur ser olika religioner och livsåskådningar på kärlek, sexualitet och relationer – och vad har de gemensamt när det gäller respekt för den andra?',
].map((t) => `<li>${esc(t)}</li>`).join('');
