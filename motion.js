// Page animations outside the 3D city. All of them stop when animations are off.
{
const $ = i => document.getElementById(i), calm = window.CALM, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random, dpr = Math.min(devicePixelRatio, 2);
const fit = c => { const g = c.getContext('2d'); if (!g) return null; c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); return g; };
const loop = (el, step) => { let on = false, id = 0, last = 0; const f = t => { id = 0; const dt = Math.min(40, t - (last || t)); last = t; step(dt / 1000, t / 1000); if (on) id = requestAnimationFrame(f); }; new IntersectionObserver(([e]) => { on = e.isIntersecting; last = 0; if (on && !id) id = requestAnimationFrame(f); }).observe(el); };

// ---------- headline letters: they fall in, and the ride blows them away
const h = $('title'); if (!calm) { const text = h.textContent; let i = 0; h.setAttribute('aria-label', text); h.innerHTML = text.split(' ').map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<span class="l" style="--i:${i++};--x:${30 + R() * 60}vw;--y:${R() * 90 - 60}vh;--r:${R() * 1400 - 700}deg">${c}</span>`).join('')}</span>`).join(' '); }

// ---------- payday: notes burst out of the phone
window.rain = from => { if (calm) return; const b = from.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top; for (let i = 0; i < 46; i++) { const n = document.createElement('div'); n.className = 'note-bill'; n.setAttribute('aria-hidden', 'true'); n.textContent = '₦'; document.body.append(n); const a = R() * 6.28, d = 160 + R() * 420, dx = Math.cos(a) * d, up = -160 - R() * 380, s = 720 * (R() - .5);
  n.animate([{ transform: `translate(${x}px,${y}px) scale(.2)` }, { transform: `translate(${x + dx * .7}px,${y + up}px) rotate(${s}deg) rotateX(${R() * 500}deg) scale(1.4)`, offset: .35, easing: 'cubic-bezier(.4,0,.9,.6)' }, { transform: `translate(${x + dx}px,${innerHeight + 90}px) rotate(${s * 2.4}deg) rotateX(${R() * 1500}deg)` }], { duration: 1700 + R() * 1300, delay: R() * 250, easing: 'cubic-bezier(.1,.8,.4,1)', fill: 'backwards' }).finished.finally(() => n.remove()); } };

// ---------- weekly plan: real falling boxes, one pile per day
const heap = $('heap'), M = window.Matter, INKS = ['#1450e3', '#6b3df5', '#ff3d81', '#0a1a47', '#5f9bff'];
if (heap.getContext('2d') && M) {
  const { Engine, Bodies, Body, Composite } = M, eng = Engine.create({ enableSleeping: false, positionIterations: 8 }), days = Array.from({ length: 7 }, () => ({ on: false, box: [] })); eng.gravity.y = 1.5;
  let g, w = 0, hh = 0, col = 0, size = 0, per = 0, solid = [], hand = null, want = null;
  const side = n => Math.min(col * .44, 58, Math.sqrt(col * (hh - 70) * .62 / n));
  const walls = () => { Composite.remove(eng.world, solid); solid = []; for (let i = 0; i <= 7; i++) solid.push(Bodies.rectangle(i * col, hh / 2 - 300, 6, hh + 600, { isStatic: true, friction: .1 })); for (let i = 0; i < 7; i++) solid.push(Bodies.rectangle((i + .5) * col, hh + 24, col, 56, { isStatic: true })); Composite.add(eng.world, solid); };
  const add = (i, n) => { const b = Bodies.rectangle((i + .3 + R() * .4) * col, -40 - n * size * 1.15 - R() * 30, size, size * .86, { angle: R() * 6, restitution: .38, friction: .5, density: .002 }); Body.setAngularVelocity(b, (R() - .5) * .5); b.ink = INKS[(i + n) % 5]; b.s = size; days[i].box.push(b); Composite.add(eng.world, b); };
  const blast = (b, k = 1) => { b.gone = true; b.collisionFilter.mask = 0; Body.setVelocity(b, { x: (R() - .5) * 26 * k, y: -14 - R() * 12 }); Body.setAngularVelocity(b, (R() - .5) * 1.2); };
  const settle = () => { for (let i = 0; i < 260; i++) Engine.update(eng, 16); paint(); };
  const apply = () => { if (!want || !w) return; const p = want.per, grow = side(p) / (size || 1); if (p !== per) { size = side(p); days.forEach(d => d.box.forEach(b => { if (!b.gone) { Body.scale(b, size / b.s, size / b.s); b.s = size; } })); per = p; }
    want.days.forEach((on, i) => { const d = days[i], live = d.box.filter(b => !b.gone); if (!on) live.forEach(b => blast(b)); else { for (let n = live.length; n < per; n++) add(i, n - live.length); live.slice(per).forEach(b => blast(b, .5)); } }); if (calm) { days.forEach(d => { d.box.filter(b => b.gone).forEach(b => Composite.remove(eng.world, b)); d.box = d.box.filter(b => !b.gone); }); settle(); } };
  const paint = () => { g.clearRect(0, 0, w, hh); for (const d of days) for (const b of d.box) { const s = b.s, t = s * .86; g.save(); g.translate(b.position.x, b.position.y); g.rotate(b.angle); g.fillStyle = b.ink; g.beginPath(); g.roundRect(-s / 2, -t / 2, s, t, s * .12); g.fill(); g.fillStyle = '#ffffff59'; g.fillRect(-s * .09, -t / 2, s * .18, t); g.fillStyle = '#fff'; g.fillRect(s * .17, t * .12, s * .22, t * .2); g.restore(); } g.fillStyle = '#0a1a47'; for (let i = 0; i < 7; i++) g.fillRect(i * col + 5, hh - 4, col - 10, 4); };
  const size0 = () => { const nw = heap.clientWidth; if (nw === w) return; g = fit(heap); w = nw; hh = heap.clientHeight; col = w / 7; walls(); days.forEach(d => { d.box.forEach(b => Composite.remove(eng.world, b)); d.box = []; }); per = 0; size = 0; started && apply(); };
  let started = calm; new IntersectionObserver(([e], o) => { if (e.isIntersecting && !started) { started = true; apply(); o.disconnect(); } }, { threshold: .35 }).observe(heap);
  addEventListener('plan', e => { want = e.detail; if (started) apply(); });
  want = { per: +$('per').value, days: [...document.querySelectorAll('#week button')].map(b => b.getAttribute('aria-pressed') === 'true') };
  new ResizeObserver(size0).observe(heap); size0();
  const spot = e => { const b = heap.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  if (!calm) { heap.addEventListener('pointermove', e => { const p = spot(e); hand = { ...p, vx: hand ? p.x - hand.x : 0, vy: hand ? p.y - hand.y : 0 }; days.forEach(d => d.box.forEach(b => { const x = b.position.x - p.x, y = b.position.y - p.y, q = Math.hypot(x, y); if (q < size && !b.gone) { Body.setVelocity(b, { x: clamp(hand.vx, -14, 14) + x / q * 2, y: clamp(hand.vy, -18, 10) - 2 }); Body.setAngularVelocity(b, (R() - .5) * .4); } })); }); heap.addEventListener('pointerleave', () => hand = null);
    heap.addEventListener('click', e => { const p = spot(e); days.forEach(d => d.box.forEach(b => { const x = b.position.x - p.x, y = b.position.y - p.y, q = Math.hypot(x, y) || 1; if (q < col * 1.5 && !b.gone) { Body.setVelocity(b, { x: x / q * 9, y: -13 - R() * 7 }); Body.setAngularVelocity(b, (R() - .5) * .9); } })); });
    let was = scrollY; loop(heap, () => { const d = scrollY - was; was = scrollY; if (Math.abs(d) > 24) days.forEach(q => q.box.forEach(b => R() < .3 && !b.gone && Body.setVelocity(b, { x: (R() - .5) * 5, y: -Math.min(9, Math.abs(d) * .12) }))); Engine.update(eng, 16.6); days.forEach((d, i) => { d.box = d.box.filter(b => { if (b.gone && b.position.y > hh + 80) { Composite.remove(eng.world, b); return false; } if (!b.gone && b.position.y > hh + 60) Body.setPosition(b, { x: (i + .5) * col, y: -40 }); return true; }); }); paint(); }); }
}

if (!calm) {
  // ---------- giant tape: moves and leans with the scroll
  const tape = $('tape'), [t1, t2] = tape.children; let lean = 0, prev = scrollY;
  loop(tape, () => { const y = scrollY, r = tape.getBoundingClientRect().top; lean += (clamp((y - prev) * .5, -28, 28) - lean) * .12; prev = y; t1.style.transform = `translateX(${(r - innerHeight) * .75 - 40}px) skewX(${-lean}deg)`; t2.style.transform = `translateX(${-innerWidth * .9 - r * .75}px) skewX(${lean}deg)`; });

  // ---------- the phone: one full spin and a tumble between screens, boxes in orbit
  const tour = $('app'), pin = $('pin'), solid = $('solid'), huge = $('huge'), arts = pin.querySelectorAll('article'), minis = solid.querySelectorAll('.mini'), BACK = ['#6b3df5', '#1450e3', '#0a0f3d'];
  for (let z = -12; z <= 12; z += 3) { const e = document.createElement('div'); e.className = 'slab'; e.style.transform = `translateZ(${z}px)`; solid.prepend(e); }
  const cubes = Array.from({ length: 9 }, (_, i) => { const e = document.createElement('div'); e.className = 'cubie'; e.style.setProperty('--k', INKS[[2, 4, 2, 1, 4][i % 5]]); e.innerHTML = ['', 'rotateY(90deg) ', 'rotateY(180deg) ', 'rotateY(-90deg) ', 'rotateX(90deg) ', 'rotateX(-90deg) '].map((t, j) => `<i style="transform:${t}translateZ(28px);filter:brightness(${[1, .75, 1, .75, 1.15, .6][j]})"></i>`).join(''); pin.append(e); return e; });
  let now = -1, p = 0;
  loop(pin, (dt, t) => { const r = tour.getBoundingClientRect(), goal = clamp(-r.top / (r.height - innerHeight)); p += (goal - p) * .14; const s = clamp((p - .08) / .84) * 2, k = Math.min(1, Math.floor(s)), f = clamp((s - k - .18) / .64), e = f * f * (3 - 2 * f), rot = (k + e) * 360, mid = Math.sin(e * Math.PI), i = e > .5 ? k + 1 : k;
    if (i !== now) { now = i; arts.forEach((a, j) => { a.classList.toggle('now', j === i); }); minis.forEach((m, j) => m.classList.toggle('now', j === i)); pin.style.setProperty('--c', BACK[i]); }
    solid.style.transform = `translateY(${Math.sin(t * 1.5) * 9 - mid * 40}px) translateZ(${-mid * 260}px) rotateX(${mid * (k ? -46 : 46) + Math.sin(t) * 4}deg) rotateZ(${mid * (k ? 200 : -28) * (k ? Math.cos(e * Math.PI) : 1)}deg) rotateY(${rot - 16 + Math.sin(t * .8) * 8}deg)`;
    huge.style.transform = `translateX(${innerWidth * .25 - p * (huge.offsetWidth - innerWidth * .55)}px) skewX(${-mid * 14}deg)`;
    cubes.forEach((c, j) => { const a = t * .5 + j * .698 + rot * .03, d = (innerWidth > 860 ? 300 : 190) + 60 * Math.sin(j * 2.1) + mid * 260; c.style.transform = `translate3d(${Math.cos(a) * d}px,${Math.sin(a * 1.3 + j) * 210}px,${-Math.abs(Math.sin(a)) * d * .7 - 90}px) rotateX(${t * 60 + j * 50 + mid * 300}deg) rotateY(${t * 80 + j * 70}deg)`; }); });

  // ---------- the logo as a swarm that scatters from your pointer
  const c = $('swarm'), img = document.querySelector('.get .mark'), QR = !$('qr').hidden; let g, dots = [], mouse = null, W = 0;
  const seed = () => { W = c.clientWidth; const H = c.clientHeight, small = innerWidth <= 860, w = small ? W * .7 : Math.min(W * .4, 500), hgt = w * .455, ox = small ? W * .15 : W - Math.max(W * .05, W / 2 - 620) - w - (QR ? 230 : 0), oy = small ? H - hgt - 50 : (H - hgt) / 2, o = document.createElement('canvas'), q = small ? 5 : 6; o.width = w; o.height = hgt; const k = o.getContext('2d'); if (!k) return false; k.drawImage(img, 0, 0, w, hgt); let d; try { d = k.getImageData(0, 0, o.width, o.height).data; } catch (e) { return false; } g = fit(c); dots = []; for (let y = 2; y < o.height; y += q) for (let x = 2; x < o.width; x += q) if (d[(y * o.width + x) * 4 + 3] > 120) dots.push({ hx: ox + x, hy: oy + y, x: R() * W, y: R() * H, vx: 0, vy: 0, c: R() < .13 ? '#ff3d81' : R() < .2 ? '#9fe4ff' : '#fff', s: q * .82 }); img.classList.add('off'); return true; };
  const start = () => { if (!seed()) return; new ResizeObserver(() => { if (c.clientWidth !== W) seed(); }).observe(c); const mv = e => { const b = c.getBoundingClientRect(); mouse = { x: e.clientX - b.left, y: e.clientY - b.top }; }; c.parentElement.addEventListener('pointermove', mv); c.parentElement.addEventListener('pointerleave', () => mouse = null); c.addEventListener('click', e => { mv(e); dots.forEach(d => { const x = d.x - mouse.x, y = d.y - mouse.y, q = Math.hypot(x, y) || 1, f = 2600 / (q + 60); d.vx += x / q * f; d.vy += y / q * f; }); });
    loop(c, (dt, t) => { g.clearRect(0, 0, c.clientWidth, c.clientHeight); const beat = Math.max(0, Math.sin(t * .9)) ** 14 * 9; for (const d of dots) { d.vx += (d.hx - d.x) * .022 + (R() - .5) * beat * .5; d.vy += (d.hy - d.y) * .022 + Math.sin(d.hx * .03 + t * 3) * .1 + (R() - .5) * beat * .5; if (mouse) { const x = d.x - mouse.x, y = d.y - mouse.y, q = x * x + y * y; if (q < 9000) { const f = (9000 - q) / 9000 * 4.4, l = Math.sqrt(q) || 1; d.vx += x / l * f; d.vy += y / l * f; } } d.vx *= .87; d.vy *= .87; d.x += d.vx; d.y += d.vy; const z = d.s + Math.min(6, Math.hypot(d.vx, d.vy) * .3); g.fillStyle = d.c; g.fillRect(d.x, d.y, z, z); } }); };
  img.complete && img.naturalWidth ? start() : img.addEventListener('load', start);

  // ---------- the phone in the hero leans towards the pointer
  const ph = document.querySelector('.phone'); if (innerWidth > 860) ph.parentElement.addEventListener('pointermove', e => { ph.style.transform = `perspective(1100px) rotateY(${(e.clientX / innerWidth - .7) * 16}deg) rotateX(${(.5 - e.clientY / innerHeight) * 9}deg)`; });
}
}
