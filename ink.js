// 題目手寫板：在題目卡上直接寫算式、畫圖。換題自動清空。
const INK = {on: false, strokes: [], cur: null, color: '#dc2626', size: 3, erase: false, pen: false, cv: null, card: null, ro: null, tap: null};
const INK_COLORS = [['#dc2626', '紅'], ['#2563eb', '藍'], ['#111827', '黑']];

function inkInit() {
  const card = document.querySelector('.qcard');
  if (INK.ro) { INK.ro.disconnect(); INK.ro = null; }
  INK.strokes = []; INK.cur = null; INK.card = card;
  if (!card) { inkBar(); return; }
  const cv = document.createElement('canvas');
  cv.className = 'inkcv'; card.appendChild(cv); INK.cv = cv;
  cv.addEventListener('pointerdown', inkDown);
  cv.addEventListener('pointermove', inkMove);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(e => cv.addEventListener(e, inkUp));
  INK.ro = new ResizeObserver(inkSize); INK.ro.observe(card);
  inkSize(); inkMode(INK.on);
}
function inkSize() {
  const {card, cv} = INK; if (!card || !cv) return;
  const w = card.clientWidth, h = card.scrollHeight, r = window.devicePixelRatio || 1;
  if (cv._w === w && cv._h === h) return;
  cv._w = w; cv._h = h;
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  cv.width = Math.round(w * r); cv.height = Math.round(h * r);
  inkRedraw();
}
function inkMode(on) {
  INK.on = on;
  if (INK.cv) INK.cv.classList.toggle('on', on);
  const b = document.getElementById('inkbtn'); if (b) b.classList.toggle('act', on);
  inkBar();
}
function inkBar() {
  let bar = document.getElementById('inkbar');
  if (!INK.on || !INK.card) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'inkbar'; document.body.appendChild(bar); }
  bar.innerHTML = INK_COLORS.map(([c, n]) => `<button class="ink-c ${!INK.erase && INK.color === c ? 'act' : ''}" style="--c:${c}" title="${n}筆" onclick="inkPick('${c}')"></button>`).join('')
    + `<button class="ink-b ${INK.erase ? 'act' : ''}" onclick="inkPick('erase')">🧽 擦</button>`
    + `<button class="ink-b" onclick="inkUndo()">↶ 復原</button>`
    + `<button class="ink-b" onclick="inkClear()">🗑 清除</button>`
    + `<button class="ink-b done" onclick="inkMode(false)">✋ 完成</button>`;
}
function inkToggle() { inkMode(!INK.on); }
function inkPick(c) { if (c === 'erase') INK.erase = true; else { INK.erase = false; INK.color = c; } inkBar(); }
function inkUndo() { INK.strokes.pop(); inkRedraw(); }
function inkClear() { INK.strokes = []; inkRedraw(); }

function inkPt(e) { const r = INK.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.pressure || .5]; }
function inkDown(e) {
  if (e.pointerType === 'pen') INK.pen = true;
  // 用過觸控筆後，手指／手掌不畫；手指輕點 = 點下面的按鈕
  if (INK.pen && e.pointerType === 'touch') { INK.tap = {x: e.clientX, y: e.clientY, t: Date.now()}; return; }
  e.preventDefault(); try { INK.cv.setPointerCapture(e.pointerId); } catch (_) {}
  INK.cur = {c: INK.color, s: INK.erase ? 22 : INK.size, e: INK.erase, p: [inkPt(e)]};
  INK.strokes.push(INK.cur); inkRedraw();
}
function inkMove(e) {
  if (!INK.cur) return; e.preventDefault();
  let ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  if (!ev.length) ev = [e];
  for (const x of ev) INK.cur.p.push(inkPt(x));
  inkStroke(INK.cv.getContext('2d'), INK.cur, true);
}
function inkUp(e) {
  if (INK.tap && e.type === 'pointerup') {
    const t = INK.tap; INK.tap = null;
    if (Date.now() - t.t < 350 && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 12) {
      INK.cv.style.pointerEvents = 'none';
      const el = document.elementFromPoint(e.clientX, e.clientY);
      INK.cv.style.pointerEvents = '';
      const b = el && el.closest('button,a,input,label');
      if (b) b.click();
    }
    return;
  }
  INK.cur = null;
}
function inkStroke(g, s, last) {
  const r = window.devicePixelRatio || 1, p = s.p;
  g.save(); g.scale(r, r);
  g.globalCompositeOperation = s.e ? 'destination-out' : 'source-over';
  g.strokeStyle = s.c; g.fillStyle = s.c; g.lineCap = g.lineJoin = 'round';
  if (p.length === 1) { g.beginPath(); g.arc(p[0][0], p[0][1], s.s / 2, 0, 7); g.fill(); g.restore(); return; }
  const from = last ? Math.max(1, p.length - 4) : 1;
  for (let i = from; i < p.length; i++) {
    g.lineWidth = s.e ? s.s : s.s * (.6 + p[i][2] * .8);
    g.beginPath(); g.moveTo(p[i - 1][0], p[i - 1][1]); g.lineTo(p[i][0], p[i][1]); g.stroke();
  }
  g.restore();
}
function inkRedraw() {
  const cv = INK.cv; if (!cv) return;
  const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
  INK.strokes.forEach(s => inkStroke(g, s, false));
}
window.addEventListener('hashchange', () => { if (!document.querySelector('.qcard')) { INK.card = null; inkBar(); } });
