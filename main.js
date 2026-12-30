{
const M = window.MOVANA || {}, $ = i => document.getElementById(i), all = s => document.querySelectorAll(s);
const calm = window.CALM, https = u => /^https:\/\//.test(u || '') ? u : '';
const ios = https(M.appStoreUrl), play = https(M.playStoreUrl), ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const mine = isIOS ? ios : /Android/.test(ua) ? play : '';
const N = n => '₦' + Math.round(n).toLocaleString('en-NG');

// ---------- store buttons, QR code, and shared links that end in ?get
if (mine && new URLSearchParams(location.search).has('get')) location.replace(mine);
const icon = {
  ios: 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701',
  play: 'M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z'
};
const store = (url, k, live, name) => { const e = document.createElement(url ? 'a' : 'div'); if (url) e.href = url; e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon[k]}"/></svg><span>${url ? live : 'Coming soon to'}<b>${name}</b></span>`; return e; };
all('.stores').forEach(s => s.append(store(ios, 'ios', 'Download on the', 'App Store'), store(play, 'play', 'Get it on', 'Google Play')));
if (mine) all('[data-get]').forEach(a => a.href = mine);
if (!ios && !play) $('dlnote').textContent = 'The app is on its way to iPhone and Android.';
const site = https(M.siteUrl) || (location.protocol === 'https:' && !/claude/.test(location.hostname) ? location.origin + location.pathname : '');
if (site && (ios || play)) { const q = qrcode(0, 'M'); q.addData(site + (site.includes('?') ? '&' : '?') + 'get'); q.make(); $('qr').firstElementChild.innerHTML = q.createSvgTag({ scalable: true, margin: 0 }); $('qr').hidden = false; }
if (/^\S+@\S+$/.test(M.supportEmail || '')) { const a = document.createElement('a'); a.href = 'mailto:' + M.supportEmail; a.textContent = M.supportEmail; $('mail').append(a); $('mail').hidden = false; }

// ---------- the practice delivery: the phone drives the 3D scene
const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms)), none = () => {}, still = () => Promise.resolve();
const plain = { label: none, shop: none, pin: none, near: none, lay: none, dusk: still, reset: still, load: still, give: still, vehicle: still, photo: () => 'assets/icon.png', points: {}, ride: async (l, tell) => { for (let i = 1; i <= 20; i++) { await wait(l ? 200 : 100); tell(i / 20); } } };
// The page works without the 3D city. It loads once the page is up, and takes over between deliveries.
let scene = plain, idle = true, corner = null; const vehicle = () => { const r = document.querySelector('[name=ride]:checked'); return r ? r.value : 'motorcycle'; };
const city = { get points() { return scene.points; } };
Object.keys(plain).forEach(k => { if (k !== 'points') city[k] = (...a) => { if (k === 'shop') corner = a[0]; return scene[k](...a); }; });
const adopt = () => { if (!window.City || scene === window.City || !idle) return; scene = window.City; if (corner) scene.shop(corner); if (vehicle() !== 'motorcycle') scene.vehicle(vehicle()); $('stage').classList.add('live'); };
const small = innerWidth <= 860, KEY = 'movana-3d', WEEK = 6048e5, memo = v => { try { if (v === undefined) return +localStorage.getItem(KEY) || 0; if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) {} return 0; };
const able = () => { const net = navigator.connection || {}; return !small || !(navigator.deviceMemory < 3 || net.saveData || /2g/.test(net.effectiveType || '') || Date.now() - memo() < WEEK); };
const script = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = no; document.head.append(e); });
// The mark is set before the 3D starts and cleared once it has run well. If the phone closes the page in between, the next visit gets the picture.
window.City3D = { failed: () => { if (small) memo(Date.now()); } };
const wake = async () => { if (!able()) return; try { await script('vendor/three.min.js'); let broke = false; const fail = window.City3D.failed; window.City3D.failed = () => { broke = true; fail(); };
  if (small) memo(Date.now()); await script('city.js'); if (!window.City) return; adopt();
  const clear = () => { if (small && !broke) memo(0); }; setTimeout(clear, 7000); addEventListener('pagehide', clear); } catch (e) {} };
const later = () => setTimeout(wake, small ? 400 : 0); if (document.readyState === 'complete') later(); else addEventListener('load', later);
const OFFERS = [
  { id: 'LD-2026-000129', shop: 'Green Bowl Salads', from: '3 Ozumba Mbadiwe Ave, VI', to: '5 Freedom Way, Lekki', name: 'Chidi Okeke', what: 'Salad bowls and fresh juice, 2 packs', km: 5.1, pay: 1450 },
  { id: 'LD-2026-000132', shop: 'TechHub Electronics', from: '10 Adeola Odeku St, VI', to: '5 Freedom Way, Lekki', name: 'Chidi Okeke', what: 'Phone accessories, 1 pack', km: 4.2, pay: 1500 },
  { id: 'LD-2026-000131', shop: "Zainab's Kitchen", from: '22 Admiralty Way, Lekki', to: '5 Freedom Way, Lekki', name: 'Chidi Okeke', what: 'Jollof rice and grilled chicken, 3 packs', km: 3.4, pay: 1200 }
];
const STEPS = ['Accepted', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered'];
const parcel = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 8 12 3.5 3 8l9 4.5L21 8ZM3 8v8.5l9 4.5 9-4.5V8M12 12.5V21M7.5 5.8l9 4.4"/></svg>';
const screen = $('screen'), live = $('live'); let n = 0, earned = 0, done = 0, code = '', o = OFFERS[0], turn = 0;
const show = (html, say) => { const had = screen.contains(document.activeElement); screen.innerHTML = html; if (say) live.textContent = say; const first = had && screen.querySelector('[data-first]'); if (first) first.focus({ preventScroll: true }); };
// the guide beside the phone: which button is next, and what it will set off
const coach = $('coach'), GUIDE = 5; let tip = null, aimed = null;
const ride = () => vehicle().replace('bike', 'bicycle');
const point = () => { if (!tip || innerWidth <= 860) { coach.style.cssText = ''; return; } const h = coach.parentElement.getBoundingClientRect(), p = document.querySelector('.phone'), t = (aimed || p).getBoundingClientRect(), m = coach.offsetHeight / 2, left = h.left + p.offsetLeft - 20 - coach.offsetWidth; let y = aimed ? t.top + t.height / 2 - h.top : p.offsetTop + p.offsetHeight * .4; if (!coach.parentElement.classList.contains('riding')) all('.say>*').forEach(e => { const b = e.getBoundingClientRect(); if (e.id !== 'dlnote' && b.right > left - 10) y = Math.max(y, b.bottom - h.top + m + 14); }); coach.style.right = h.width - p.offsetLeft + 20 + 'px'; coach.style.top = Math.max(84 + m, Math.min(h.height - m - 16, y)) + 'px'; };
const guide = (k, id, title, text) => { tip = [k, id, title, text]; if (aimed) aimed.classList.remove('beat'); aimed = id ? $(id) : null; if (aimed) aimed.classList.add('beat'); coach.className = 'coach on' + (id ? '' : ' watch'); coach.innerHTML = `<span class="dots" aria-hidden="true">${Array.from({ length: GUIDE }, (_, i) => `<i class="${i < k ? 'did' : i === k ? 'now' : ''}"></i>`).join('')}</span><b>${title}</b><span>${text()}</span>`; point(); };
addEventListener('resize', point); if (document.fonts) document.fonts.ready.then(point);
const on = (id, f) => $(id).addEventListener('click', f);
const hello = online => `<div class="hi"><div class="who"><i>TB</i><div>Hi, Tunde<span>${done ? `${N(earned)} earned today` : 'Practice rider'}</span></div></div><button class="switch" id="online" role="switch" aria-checked="${online}" data-first><span><b>${online ? 'Online' : 'Offline'}</b><span>${online ? 'Available for deliveries' : 'Go online to receive requests'}</span></span><i></i></button></div>`;
const trip = step => `<div class="card trip"><div class="row"><b>${o.id}</b><span class="chip">${STEPS[step]}</span></div><div class="route"><i></i><div>${o.from}</div><i class="e"></i><div>${o.to}</div></div><div class="row"><span>${o.km} km</span><b>You earn ${N(o.pay)}</b></div></div>`;
const steps = k => `<div class="card"><ol class="steps">${STEPS.map((s, i) => `<li class="${i <= k ? 'did' : ''}">${s}</li>`).join('')}</ol></div>`;

const offline = () => { turn++; idle = true; adopt(); city.pin('pick', false); city.pin('drop', false); city.label('shop'); city.label('door'); show(hello(false) + `<div class="wait off"><div class="radar">${parcel}</div><b>Flip the switch</b>Go online and your first delivery request will come in.</div>`); on('online', search);
  guide(0, 'online', 'Tap the switch to go online', () => `A delivery comes in, and your ${ride()} gets ready to move.`); };
const search = async () => { const t = ++turn; idle = true; adopt(); if (innerWidth <= 860) $('stage').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); city.pin('pick', false); city.pin('drop', false); city.label('shop'); city.label('door'); show(hello(true) + `<div class="wait"><div class="radar">${parcel}</div><b>Looking nearby</b>Finding deliveries close to you.</div>`, 'You are online. Looking for deliveries nearby.'); on('online', offline); guide(1, null, 'Looking for a delivery', () => 'One is about to ring.'); await wait(1500); if (t === turn) offer(); };
const offer = () => { idle = false; o = OFFERS[n++ % 3]; city.shop(o.shop); city.pin('pick', true); city.pin('drop', true); city.label('shop', o.shop, city.points.shop); city.label('door', o.name, city.points.door);
  show(hello(true) + `<div class="card in"><small>New delivery request</small><b>${o.shop}</b><span>${o.what}</span><div class="route" style="margin:8px 0"><i style="color:var(--blue)"></i><div>${o.from}</div><i class="e"></i><div>${o.to}</div></div><div class="row"><span>${o.km} km<br>You earn</span><strong class="pays">${N(o.pay)}</strong></div></div><div class="foot duo"><button class="go alt" id="no">Reject</button><button class="go" id="yes" data-first>Accept</button></div>`, `New request: ${o.shop} to ${o.name}, ${o.km} kilometres, you earn ${N(o.pay)}.`);
  const ph = document.querySelector('.phone'); ph.classList.remove('ring'); void ph.offsetWidth; ph.classList.add('ring');
  on('online', offline); on('no', search); on('yes', accept);
  guide(1, 'yes', 'Tap Accept', () => `Your ${ride()} sets off to collect from ${o.shop}.`); };
const heading = (to, where, step) => { show(trip(step) + `<div class="card"><small>Heading to</small><b>${to}</b><span>${where}</span><div class="prog" style="margin-top:10px"><i id="bar"></i></div></div>` + steps(step), `Riding to ${to}.`); return v => { const b = $('bar'); if (b) b.style.transform = `scaleX(${v})`; }; };
const accept = async () => { turn++; city.pin('drop', false); city.label('door'); city.near(true); const go = heading(o.shop, o.from, 0); guide(2, null, 'Watch it go', () => `Your ${ride()} is on the way to ${o.shop}.`); await city.ride(0, go); city.pin('pick', false);
  show(trip(0) + `<div class="card"><small>You have arrived</small><b>${o.shop}</b><span>Collect: ${o.what}</span></div>${steps(0)}<div class="foot"><button class="go" id="pick" data-first>Mark as Picked Up</button></div>`, 'You have arrived at the pickup.'); on('pick', collect); guide(2, 'pick', 'Tap Mark as Picked Up', () => `The parcel flies out of the shop and onto your ${ride()}.`); };
const collect = async () => { $('pick').disabled = true; await city.load(); city.label('shop'); city.pin('drop', true); city.label('door', o.name, city.points.door);
  show(trip(1) + `<div class="card"><small>Package on board</small><b>Next: ${o.name}</b><span>${o.to}</span></div>${steps(1)}<div class="foot"><button class="go" id="start" data-first>Start Transit</button></div>`, 'Package picked up.'); on('start', cross); guide(3, 'start', 'Tap Start Transit', () => `Night falls, the bridge opens and your ${ride()} jumps it.`); };
const cross = async () => { let out = false, tell = heading(o.name, o.to, 2); guide(3, null, 'Hold on tight', () => `Your ${ride()} is crossing the lagoon to ${o.name}.`); await city.ride(1, v => { if (v > .72 && !out) { out = true; tell = heading(o.name, o.to, 3); } tell(v); }); arrive(); };
const arrive = () => { code = String(1000 + Math.floor(Math.random() * 9000)); city.pin('drop', false); city.label('door'); city.lay(); city.label('talk', `My code is ${code}`, city.points.customer, true); let photo = false;
  show(`<h4>Confirm Delivery</h4><div><label class="lab" for="otp">Code from customer <em id="otpSay"></em></label><input id="otp" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="····" data-first></div><div><p class="lab">Photo of package <em id="snapSay"></em></p><button class="snap" id="snap"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Tap to take a photo</button></div><p style="color:var(--grey);font-size:14px">${o.name.split(' ')[0]} says: “My code is ${code}.”</p><div class="foot"><button class="go" id="fin" disabled>Confirm Delivery</button></div>`, `You have arrived. ${o.name} says: my code is ${code}.`);
  const ok = () => $('otp').value === code, check = () => { const v = $('otp').value, full = v.length === 4; $('otp').className = ok() ? 'ok' : full ? 'bad' : ''; $('otpSay').textContent = ok() ? 'Code matches' : full ? 'That code is not right' : ''; $('otpSay').className = full && !ok() ? 'bad' : ''; $('fin').disabled = !(ok() && photo); next(); };
  const next = () => ok() ? photo ? guide(4, 'fin', 'Tap Confirm Delivery', () => 'The customer celebrates and you get paid.') : guide(4, 'snap', 'Tap to take a photo', () => 'It shows the parcel at the customer’s door.') : guide(4, 'otp', `Type the code ${code}`, () => `${o.name.split(' ')[0]} gives it to you at the door.`);
  next();
  $('otp').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, ''); check(); });
  on('snap', () => { photo = true; const i = new Image(); i.alt = 'The package at the customer’s door'; i.src = city.photo(); $('snap').className = 'snap done'; $('snap').replaceChildren(i); $('snap').setAttribute('aria-label', 'Retake photo'); $('snapSay').textContent = 'Photo saved'; check(); });
  on('fin', finish); };
const finish = async () => { $('fin').disabled = true; city.label('talk', 'Thank you!', city.points.customer, true); earned += o.pay; done++; const from = earned - o.pay;
  show(`<div class="tick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></div><div class="won"><h4>Delivered!</h4><b id="sum">${N(from)}</b><p>${done > 1 ? `earned from ${done} practice deliveries` : 'added to your earnings'}</p></div>${steps(4)}<div class="foot"><button class="go" id="again" data-first>Take another delivery</button><button class="go alt" id="get2">Get the app</button></div>`, `Delivered. ${N(o.pay)} added to your earnings.`);
  guide(5, 'again', 'You got paid!', () => 'Pick another vehicle and take a new delivery.');
  on('get2', () => mine ? location.href = mine : $('get').scrollIntoView()); on('again', async () => { $('again').disabled = true; city.label('talk'); city.near(false); await city.reset(); search(); });
  const s = $('sum'), t0 = performance.now(), roll = now => { const f = calm ? 1 : Math.max(0, Math.min(1, (now - t0) / 900)); s.textContent = N(from + o.pay * (1 - (1 - f) ** 3)); if (f < 1) requestAnimationFrame(roll); }; roll(t0); city.give(); if (window.rain) window.rain($('sum')); };
city.shop(OFFERS[0].shop); offline();
all('[name=ride]').forEach(r => { if (r.checked && r.value !== 'motorcycle') city.vehicle(r.value); r.addEventListener('change', () => { city.vehicle(r.value); if (tip) guide(...tip); }); });

// ---------- weekly plan
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
$('week').innerHTML = DAYS.map((d, i) => `<button aria-pressed="${[0, 2, 4, 5].includes(i)}" aria-label="${FULL[i]}"><span>${d}</span></button>`).join('');
const plan = () => { const per = +$('per').value, pay = +$('pay').value, d = all('#week [aria-pressed=true]').length, w = d * per * pay;
  for (const s of [$('per'), $('pay')]) s.style.setProperty('--p', (s.value - s.min) / (s.max - s.min) * 100 + '%');
  $('perOut').textContent = per; $('payOut').textContent = N(pay); $('weekPay').textContent = N(w); $('monthPay').textContent = N(w * 4); $('weekNote').textContent = d ? `a week from ${d * per} deliveries` : 'Pick a day to begin';
  dispatchEvent(new CustomEvent('plan', { detail: { per, days: [...all('#week button')].map(b => b.getAttribute('aria-pressed') === 'true') } })); };
$('week').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); plan(); } });
$('per').addEventListener('input', plan); $('pay').addEventListener('input', plan); plan();

$('bars').innerHTML = [6, 9, 4, 11, 8, 13, 5].map((v, i) => `<span>${v}<i style="height:${v * 10}px"></i>${DAYS[i][0]}</span>`).join('');
new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { $('docs').classList.add('play'); io.disconnect(); } }, { threshold: .5 }).observe($('docs'));
$('motion').textContent = calm ? 'Turn animations on' : 'Turn animations off';
on('motion', () => { try { localStorage.setItem('movana-motion', calm ? 'more' : 'less'); } catch (e) {} location.reload(); });
const vis = new Set(), bar = document.querySelector('.sticky'), io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)); bar.classList.toggle('on', !vis.size); });
all('.hero, .tour, .get, footer').forEach(e => io.observe(e));
}
