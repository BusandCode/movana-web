// The 3D lagoon: two islands, a cable bridge, and the rider the phone controls.
window.City = (() => {
  const canvas = document.getElementById('city'), stage = document.getElementById('stage'), tags = document.getElementById('tags');
  const calm = window.CALM, phone = innerWidth <= 860;
  let gl;
  try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  // The phone can take the 3D away, or draw it too slowly. Then the picture of the city stands in, and the delivery goes on.
  let off = false; const stop = () => { off = true; stage.classList.remove('live'); if (window.City3D) window.City3D.failed(); };
  canvas.addEventListener('webglcontextlost', stop);
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(9, 1, .5, 420);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const sky = new THREE.HemisphereLight(0xffffff, 0x7f9fff, 2.1); scene.add(sky);
  const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.position.set(20, 34, 18); sun.castShadow = true;
  sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 1, far: 100 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .04;
  scene.add(sun);

  // ---- building blocks
  const mats = {}, mat = c => mats[c] = mats[c] || new THREE.MeshLambertMaterial({ color: c });
  const C = { white: '#ffffff', cream: '#ffffff', sand: '#b9ccff', pave: '#e8edf8', road: '#33406b', sun: '#ff3d81', blue: '#1450e3', deep: '#0b2c93', ink: '#141d3d', sky: '#bfe0ff', coral: '#8a63ff', leaf: '#1fa35b', leaf2: '#168048', trunk: '#a8713f', skin: '#7a4a2b', glass: '#6fa5ff' };
  const mesh = (g, c, p, x, y, z) => { const m = new THREE.Mesh(g, typeof c === 'string' ? mat(c) : c); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const box = (p, w, h, d, c, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), c, p, x, y + h / 2, z);           // y is the underside
  const cyl = (p, a, b, h, c, x, y, z, n = 14) => mesh(new THREE.CylinderGeometry(a, b, h, n), c, p, x, y + h / 2, z);
  const ball = (p, r, c, x, y, z) => mesh(new THREE.SphereGeometry(r, 16, 12), c, p, x, y, z);
  const rod = (p, a, b, r, c) => { const m = cyl(p, r, r, a.distanceTo(b), c, 0, 0, 0, 7); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return m; };
  const slab = (p, x0, x1, z0, z1, r, y, h, c) => { const s = new THREE.Shape(); s.moveTo(x0 + r, -z0); s.lineTo(x1 - r, -z0); s.quadraticCurveTo(x1, -z0, x1, -z0 - r); s.lineTo(x1, -z1 + r); s.quadraticCurveTo(x1, -z1, x1 - r, -z1); s.lineTo(x0 + r, -z1); s.quadraticCurveTo(x0, -z1, x0, -z1 + r); s.lineTo(x0, -z0 - r); s.quadraticCurveTo(x0, -z0, x0 + r, -z0); const m = mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }), c, p, 0, y, 0); m.rotation.x = -Math.PI / 2; return m; };
  const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.redo = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; }; t.redo(); return t; };

  // ---- fixed scenery, merged into one mesh per colour at the end
  let S; const units = [], fixed = [];
  // one mesh per colour for everything built inside fn; kept as a unit so it can drop, bounce and dance
  const melt = root => { root.updateMatrixWorld(true); const bins = new Map(); root.traverse(m => { if (!m.isMesh) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(m.matrixWorld); if (!bins.has(m.material)) bins.set(m.material, []); bins.get(m.material).push(g); }); root.clear(); bins.forEach((gs, m) => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const a = new Float32Array(gs.reduce((n, q) => n + q.attributes[k].array.length, 0)); let o = 0; gs.forEach(q => { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; }); g.setAttribute(k, new THREE.BufferAttribute(a, 3)); } mesh(g, m, root, 0, 0, 0); }); return root; };
  const unit = (x, z, fn, list = units) => { const keep = S; S = new THREE.Group(); fn(); melt(S); const g = new THREE.Group(); S.position.set(-x, 0, -z); g.position.set(x, 0, z); g.add(S); scene.add(g); list.push(g); S = keep; return g; };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), new THREE.ShadowMaterial({ color: 0x04124a, opacity: .28 })); water.rotation.x = -Math.PI / 2; water.position.y = -1; water.receiveShadow = true; scene.add(water);
  const road = (x0, x1, z0, z1) => box(S, x1 - x0, .04, z1 - z0, C.road, (x0 + x1) / 2, 0, (z0 + z1) / 2), dash = (x, z, up) => box(S, up ? .12 : .8, .02, up ? .8 : .12, C.white, x, .04, z);
  const land = (a, b, c, d) => { slab(S, a - .5, b + .5, c - .5, d + .5, 2.6, -1, .55, C.sand); slab(S, a, b, c, d, 2.2, -.5, .5, C.pave); road(a, b, -1.6, 1.6); };
  const isles = [unit(-12, 0, () => { land(-19.5, -5, -8.5, 8.5); road(-16.6, -13.4, 1.6, 8.5); for (const x of [-19, -17.6, -10.2, -8.5, -6.8]) dash(x, 0); for (let z = 2.4; z < 8; z += 1.7) dash(-15, z, 1); for (let i = 0; i < 5; i++) box(S, 1.6, .02, .3, C.white, -11.6, .04, -1.2 + i * .6); }, fixed),
    unit(14, 0, () => { land(7, 21.5, -12.5, 6.5); road(12.4, 15.6, -7.4, -1.6); for (const x of [8, 9.7, 11.4, 17, 18.7, 20.4]) dash(x, 0); for (let z = -6.8; z < -2; z += 1.7) dash(14, z, 1); }, fixed)];

  // ---- the bridge: two halves on hinges at the shores, hung from a gate the rider can fly through
  const L = 12, rise = x => x > -5 && x < 7 ? 1.7 * Math.sin(Math.PI * (x + 5) / L) : 0;
  const arch = (e, low, high, depth, z, c) => { const s = new THREE.Shape(), n = 16, y = t => rise(-5 + t); for (let i = 0; i <= n; i++) s[i ? 'lineTo' : 'moveTo'](e * 6 * i / n, y(6 * i / n) + high); for (let i = n; i >= 0; i--) s.lineTo(e * 6 * i / n, y(6 * i / n) + low); mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), c, S, 0, 0, z); };
  const halves = [[-5, 1], [7, -1]].map(([hx, e]) => { const g = unit(0, 0, () => { arch(e, -.42, 0, 3.9, -1.95, C.white); arch(e, 0, .04, 3.2, -1.6, C.road); arch(e, 0, .42, .14, -1.95, C.white); arch(e, 0, .42, .14, 1.81, C.white); for (let t = .7; t < 6; t += 1.7) { const m = dash(e * t, 0); m.position.y = rise(-5 + t) + .05; m.rotation.z = e * Math.atan((rise(-4.9 + t) - rise(-5 + t)) * 10); } }, fixed); g.position.x = hx; g.e = e; return g; });
  const gate = unit(1, 0, () => { for (const s of [-1, 1]) { rod(S, V(1, -1, s * 2.7), V(1, 11.4, s * 2.7), .27, C.white); box(S, 1.6, 1, 1.6, C.sky, 1, -1.2, s * 2.7); ball(S, .34, C.sun, 1, 11.5, s * 2.7); } rod(S, V(1, 10.9, -2.7), V(1, 10.9, 2.7), .2, C.white); }, fixed);
  const wires = [], wire = new THREE.MeshLambertMaterial({ color: '#ffffff' }); let open = 0;
  for (const h of halves) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const m = cyl(scene, .04, .04, 1, wire, 0, 0, 0, 5); m.castShadow = false; wires.push({ m, h, t: 5.2 - i * .86, s, y: 6.4 + i * .8 }); }
  const span = (h, t, lift = 0) => { const a = open * .46, y = rise(-5 + t) + lift, c = Math.cos(a), n = Math.sin(a); return V(h.position.x + h.e * (t * c - y * n), h.position.y + t * n + y * c, 0); };
  const bridge = v => { open = v; halves.forEach(h => { h.rotation.z = h.e * v * .46; }); wires.forEach(w => { const a = V(1, w.y + gate.position.y, w.s * 2.7), b = span(w.h, w.t, .3); b.z = w.s * 1.88; w.m.position.copy(a).lerp(b, .5); w.m.scale.y = a.distanceTo(b); w.m.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize()); }); };

  const tower = (x, z, w, d, h, c, g = C.glass) => unit(x, z, () => { box(S, w, h, d, c, x, 0, z); for (let y = 1; y < h - .6; y += 1.05) box(S, w + .06, .5, d + .06, g, x, y, z); box(S, w * .45, .5, d * .45, C.pave, x, h, z); });
  const house = (x, z, w, d, h, c, r) => unit(x, z, () => { box(S, w, h, d, c, x, 0, z); const k = mesh(new THREE.ConeGeometry(Math.max(w, d) * .82, 1.1, 4), r, S, x, h + .55, z); k.rotation.y = Math.PI / 4; k.scale.set(1, 1, d / w); box(S, .5, .95, .06, C.deep, x - w * .2, 0, z + d / 2); box(S, .6, .5, .06, C.glass, x + w * .2, .7, z + d / 2); });
  const palm = (x, z, h = 2.6) => unit(x, z, () => { rod(S, V(x, 0, z), V(x + .22, h, z), .1, C.trunk); for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7, l = mesh(new THREE.ConeGeometry(.26, 1.5, 4), i % 2 ? C.leaf : C.leaf2, S, x + .22 + Math.cos(a) * .62, h - .08, z + Math.sin(a) * .62); l.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.cos(a), -.35, Math.sin(a)).normalize()); l.scale.z = .35; } }).tree = 1;
  tower(-17.3, -4.6, 2.6, 2.8, 4.4, C.white); tower(-14, -6, 2.6, 2.6, 3.4, C.coral, C.white); tower(-6.6, -5.9, 2, 2.6, 4.4, C.sky, C.white);
  house(-17.9, 5.4, 2, 2.2, 1.5, C.cream, C.coral); house(-10.6, 5.6, 2.8, 2.4, 1.6, C.white, C.blue); house(-7, 5.2, 2.1, 2.1, 1.4, C.white, C.coral);
  tower(9.4, -4.4, 2.8, 2.8, 4.4, C.coral, C.white); tower(9.2, -8.8, 2.8, 3, 5.5, C.white); tower(19.4, -8.6, 2.6, 3, 4.4, C.sky, C.white); house(19, -3.8, 2.5, 2.4, 1.6, C.coral, C.white);
  house(9.6, 4, 2.4, 2, 1.4, C.white, C.coral); house(18.6, 4, 2.7, 2, 1.5, C.cream, C.blue);
  house(13.4, -9.8, 3.2, 2.6, 1.9, C.white, C.sun);                                                   // the customer's home
  const shop = unit(-9.4, -4.6, () => {
  box(S, 4, 2.3, 2.8, C.white, -9.4, 0, -4.6); box(S, 1, 1.5, .06, C.glass, -10.4, 0, -3.18); box(S, 1.7, 1, .06, C.glass, -8.6, .5, -3.18); // the shop
  for (let i = 0; i < 8; i++) { const m = box(S, .5, .1, 1.1, i % 2 ? C.white : C.blue, -11.15 + i * .5, 1.62, -2.7); m.rotation.x = .3; }
  });
  for (const [x, z, h] of [[-12.4, 3, 2.5], [-8.4, 3, 2.2], [-6, 2.7, 2.7], [-18.7, 2.7, 2.6], [-12.4, 7.3, 2.4], [-5.9, -2.7, 2.6], [8.2, 2.7, 2.6], [12.2, 3.2, 2.9], [15.4, 4.8, 2.4], [20.6, 2.6, 2.5], [11.6, -7.2, 2.5], [17, -10.8, 2.8], [20.8, -5.8, 2.6]]) palm(x, z, h);
  let shopName = '';
  const sign = paint(1024, 160, (g, w, h) => { g.fillStyle = '#0b2c93'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 104; do g.font = `900 ${s -= 4}px Nunito, sans-serif`; while (g.measureText(shopName).width > w - 60); g.fillText(shopName, w / 2, h / 2 + 6); });
  mesh(new THREE.PlaneGeometry(4, .625), new THREE.MeshBasicMaterial({ map: sign }), shop, 0, 2.62, 1.44); box(shop, 4, .62, .2, C.deep, 0, 2.31, 1.32);
  if (document.fonts) document.fonts.load('900 40px Nunito').then(() => { sign.redo(); draw(); });

  // ---- vehicles, all facing +x
  const logo = paint(128, 128, (g, w) => { g.fillStyle = C.blue; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 17; g.beginPath(); g.moveTo(40, 92); g.lineTo(54, 42); g.lineTo(76, 68); g.lineTo(98, 42); g.lineTo(108, 92); g.stroke(); g.lineWidth = 9; g.beginPath(); for (const [y, x] of [[58, 16], [73, 10], [88, 16]]) { g.moveTo(x, y); g.lineTo(x + 13, y); } g.stroke(); });
  const branded = new THREE.MeshLambertMaterial({ map: logo });
  const crate = (p, s, x, y, z) => mesh(new THREE.BoxGeometry(s, s * .92, s), branded, p, x, y + s * .46, z);
  const wheel = (p, r, w, x, z, hub = C.pave) => { const g = new THREE.Group(); g.position.set(x, r, z); const t = mesh(new THREE.CylinderGeometry(r, r, w, 18), C.ink, g, 0, 0, 0); t.rotation.x = Math.PI / 2; const h = mesh(new THREE.CylinderGeometry(r * .55, r * .55, w + .02, 6), hub, g, 0, 0, 0); h.rotation.x = Math.PI / 2; g.r = r; p.add(g); p.wheels.push(g); };
  const person = (p, shirt, x, y, z, sit) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    if (sit) { for (const s of [-.13, .13]) { rod(g, V(-.05, .05, s), V(.32, .02, s * 1.4), .09, C.ink); rod(g, V(.32, .02, s * 1.4), V(.2, -.36, s * 1.4), .08, C.ink); rod(g, V(.05, .56, s * 1.7), V(.5, .42, s * 2), .065, shirt); } } else { for (const s of [-.11, .11]) box(g, .16, .5, .17, C.ink, 0, -.5, s); }
    const t = mesh(new THREE.CapsuleGeometry(.2, .32, 4, 10), shirt, g, .02, .34, 0); if (sit) t.rotation.z = -.14; ball(g, .2, C.skin, .08, .82, 0); return g; };
  const helmet = (g, c) => { const h = mesh(new THREE.SphereGeometry(.245, 16, 10, 0, 7, 0, 1.75), c, g, .06, .85, 0); h.rotation.z = .12; };
  const make = {
    motorcycle(v) { wheel(v, .32, .16, -.58, 0); wheel(v, .32, .16, .68, 0); box(v, .8, .24, .26, C.sun, .06, .4, 0); box(v, .75, .1, .3, C.ink, -.28, .64, 0); rod(v, V(.68, .32, 0), V(.42, 1, 0), .05, C.pave); rod(v, V(.42, 1, -.32), V(.42, 1, .32), .035, C.ink); ball(v, .13, C.white, .56, .84, 0); helmet(person(v, C.blue, -.12, .76, 0, 1), C.sun); crate(v, .66, -.72, .74, 0); return [-.72, 1.35]; },
    bike(v) { for (const x of [-.55, .6]) { const g = new THREE.Group(); g.position.set(x, .36, 0); mesh(new THREE.TorusGeometry(.33, .04, 8, 22), C.ink, g, 0, 0, 0); for (let i = 0; i < 3; i++) box(g, .62, .02, .02, C.pave, 0, -.01, 0).rotation.z = i * 1.05; g.r = .36; v.add(g); v.wheels.push(g); }
      for (const [a, b] of [[V(-.55, .36, 0), V(-.05, .32, 0)], [V(-.05, .32, 0), V(-.2, .82, 0)], [V(-.55, .36, 0), V(-.17, .74, 0)], [V(-.17, .74, 0), V(.45, .8, 0)], [V(-.05, .32, 0), V(.45, .8, 0)], [V(.6, .36, 0), V(.43, 1, 0)]]) rod(v, a, b, .04, C.sun); box(v, .3, .07, .16, C.ink, -.2, .82, 0); rod(v, V(.43, 1, -.28), V(.43, 1, .28), .03, C.ink); const r = person(v, C.blue, -.14, .9, 0, 1); helmet(r, C.sun); crate(r, .52, -.42, .16, 0); return [-.56, 1.5]; },
    car(v) { for (const x of [-.72, .72]) for (const z of [-.46, .46]) wheel(v, .27, .16, x, z); box(v, 2.3, .46, 1.04, C.blue, 0, .24, 0); box(v, 1.3, .42, .92, C.white, -.14, .7, 0); box(v, 1.34, .28, .8, C.glass, -.14, .76, 0); box(v, 1.1, .28, .95, C.glass, -.14, .76, 0); for (const z of [-.34, .34]) box(v, .05, .14, .2, C.sun, 1.14, .46, z); crate(v, .56, -.3, 1.12, 0); return [-.3, 1.65]; },
    van(v) { for (const x of [-.85, .85]) for (const z of [-.5, .5]) wheel(v, .3, .18, x, z); box(v, 1.95, 1.3, 1.16, C.blue, -.4, .28, 0); box(v, .85, .86, 1.12, C.white, .95, .28, 0); box(v, .05, .36, .94, C.glass, 1.36, .7, 0); box(v, .4, .34, 1.15, C.glass, 1.02, .7, 0); for (const z of [-.38, .38]) box(v, .05, .14, .2, C.sun, 1.37, .4, z); for (const s of [-1, 1]) { const m = mesh(new THREE.PlaneGeometry(.95, .95), branded, v, -.4, .94, s * .59); if (s < 0) m.rotation.y = Math.PI; } return [-.6, 1.7]; }
  };
  const rider = new THREE.Group(), fleet = {}; scene.add(rider);
  for (const k in make) { const v = fleet[k] = new THREE.Group(); v.wheels = []; v.seat = make[k](v); v.visible = false; rider.add(v); }
  let ride = fleet.motorcycle; ride.visible = true; rider.scale.setScalar(1.25);

  // ---- things that move by themselves
  const danfo = x => { const v = new THREE.Group(); v.wheels = []; for (const a of [-.8, .8]) for (const z of [-.48, .48]) wheel(v, .28, .16, a, z); box(v, 2.7, 1.15, 1.14, C.white, 0, .26, 0); box(v, 2.72, .22, 1.16, C.sun, 0, .56, 0); box(v, 2.2, .3, 1.16, C.glass, -.1, .95, 0); box(v, 2.72, .32, .96, C.glass, 0, .94, 0); v.rotation.y = Math.PI; v.position.set(x, 0, -.78); scene.add(v); return v; };
  const traffic = [danfo(19), danfo(2), danfo(-13)];
  const boat = new THREE.Group(); box(boat, 2, .3, .7, C.coral, 0, 0, 0); box(boat, 1.7, .1, .5, C.cream, 0, .26, 0); mesh(new THREE.ConeGeometry(.36, .8, 4), C.coral, boat, 1.3, .15, 0).rotation.z = -Math.PI / 2; person(boat, C.sun, -.4, .7, 0); boat.position.set(-3, -1, 10.6); scene.add(boat);
  const foam = Array.from({ length: 22 }, (_, i) => { const m = box(scene, 1 + i % 3 * .5, .02, .09, C.glass, -26 + i * 37 % 54, -.98, [-13, 11.5, 13.5, 5.5, -5, 15.5, 3.4, -9.5][i % 8]); m.castShadow = false; return m; });
  const pin = c => { const g = new THREE.Group(); ball(g, .5, c, 0, 1.25, 0); const k = mesh(new THREE.ConeGeometry(.42, 1, 16), c, g, 0, .5, 0); k.rotation.x = Math.PI; ball(g, .2, C.white, .1, 1.32, .36); g.visible = false; scene.add(g); return g; };
  const pins = { pick: pin(C.sun), drop: pin(C.coral) }; pins.pick.position.set(-9.4, 3.2, -3.2); pins.drop.position.set(14.7, 3.4, -8.6);
  const customer = person(scene, C.coral, 16.5, .52, -6); customer.rotation.y = -Math.PI / 2 - .6; customer.scale.setScalar(1.25);
  const parcel = new THREE.Group(); box(parcel, .62, .5, .5, '#c98f4e', 0, 0, 0); box(parcel, .64, .52, .12, C.sun, 0, -.01, 0); parcel.visible = false; scene.add(parcel);
  const whale = new THREE.Group(); { const b = ball(whale, 1.5, '#2f49b8', 0, 0, 0); b.scale.set(2.1, 1, 1.05); const u = ball(whale, 1.42, C.white, .25, -.22, 0); u.scale.set(1.95, .92, .98); const t = mesh(new THREE.ConeGeometry(.85, 3, 14), '#2f49b8', whale, -3.3, .35, 0); t.rotation.z = 1.75; for (const e of [-1, 1]) { const f = ball(whale, .8, '#2f49b8', -4.8, .65, e * .75); f.scale.set(.6, .18, 1.1); f.rotation.y = e * .5; const p = ball(whale, .8, '#2f49b8', .9, -.7, e * 1.6); p.scale.set(.5, .16, 1.2); p.rotation.x = e * .5; ball(whale, .13, C.ink, 2.2, .12, e * 1.17); } whale.visible = false; scene.add(whale); }
  const glow = new THREE.MeshBasicMaterial({ color: C.sun, transparent: true }), ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, .13, 12, 48), glow); ring.position.set(1, 7.5, 0); ring.rotation.y = Math.PI / 2; ring.visible = false; scene.add(ring);
  const lamp = new THREE.SpotLight(0xffffff, 0, 16, .5, .7, 1.2); lamp.position.set(.8, .9, 0); lamp.target.position.set(5, -.2, 0); rider.add(lamp, lamp.target);

  // ---- confetti, splashes and fireworks: one pool of tumbling chips
  const MAX = phone ? 420 : 800, chips = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, .2, .05), new THREE.MeshBasicMaterial(), MAX), bits = Array.from({ length: MAX }, () => ({ life: 0 })), D = new THREE.Object3D(), tint = new THREE.Color(); let next = 0;
  chips.frustumCulled = false; for (let i = 0; i < MAX; i++) { D.scale.setScalar(0); D.updateMatrix(); chips.setMatrixAt(i, D.matrix); chips.setColorAt(i, tint); } scene.add(chips);
  const PARTY = [C.sun, C.white, C.coral, '#7df0ff', C.glass];
  const burst = (p, n, force, { colors = PARTY, up = 0, life = 1.4, size = 1, fall = 11 } = {}) => { if (calm) return; for (let i = 0; i < (phone ? n * .55 : n); i++) { const b = bits[next = (next + 1) % MAX], a = Math.random() * 6.283, h = Math.random() * 2 - 1, q = Math.sqrt(1 - h * h), f = force * (.45 + Math.random() * .6); Object.assign(b, { x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * q * f, vy: h * f + up, vz: Math.sin(a) * q * f, life, full: life, size: size * (.6 + Math.random() * .8), spin: Math.random() * 9, fall }); chips.setColorAt(next, tint.set(colors[i % colors.length])); } chips.instanceColor.needsUpdate = true; };
  const SPRAY = { colors: [C.white, '#cfe0ff', '#7df0ff'], up: 7, life: 1.5, fall: 15 };
  const fly = dt => { bits.forEach((b, i) => { if (b.life <= 0) return; b.life -= dt; b.vy -= b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; D.position.set(b.x, b.y, b.z); D.rotation.set(b.spin + b.life * 7, b.life * 5, 0); D.scale.setScalar(b.life > 0 ? b.size * Math.min(1, b.life / b.full * 2.2) : 0); D.updateMatrix(); chips.setMatrixAt(i, D.matrix); }); chips.instanceMatrix.needsUpdate = true; };

  // ---- day and night
  let dark = 0; const DAY = new THREE.Color('#ffffff'), MOON = new THREE.Color('#a48bff'), HAZE = new THREE.Color('#8ea2ff');
  const night = v => { dark = v; sky.intensity = 2.1 - .75 * v; sky.color.copy(DAY).lerp(HAZE, v); sun.intensity = 2.6 - .9 * v; wire.emissive.set('#5fe6ff').multiplyScalar(v); wire.color.set('#ffffff').lerp(tint.set('#5fe6ff'), v); mat('#2f49b8').emissive.set('#3f6bff').multiplyScalar(v * .7); mat(C.blue).emissive.set(C.blue).multiplyScalar(v * .7); mat(C.leaf).emissive.set('#0b7f62').multiplyScalar(v * .6); sun.color.copy(DAY).lerp(MOON, v); mat(C.glass).emissive.set('#9fe4ff').multiplyScalar(v * .85); mat(C.sun).emissive.set(C.sun).multiplyScalar(v * .6); mat(C.coral).emissive.set(C.coral).multiplyScalar(v * .28); lamp.intensity = v * 60; };
  const hero = document.querySelector('.hero'), dusk = v => { hero.classList.toggle('night', !!v); const a = dark; return run(1300, f => night(a + (v - a) * f)); };

  // ---- the route
  const path = p => { const c = new THREE.CurvePath(), q = p.map(([x, z]) => V(x, 0, z)), a = q[1].clone().lerp(q[0], 1.5 / q[1].distanceTo(q[0])), b = q[1].clone().lerp(q[2], 1.5 / q[1].distanceTo(q[2])); c.add(new THREE.LineCurve3(q[0], a)); c.add(new THREE.QuadraticBezierCurve3(a, q[1], b)); c.add(new THREE.LineCurve3(b, q[2])); return c; };
  const first = path([[-14.2, 7.4], [-14.2, .78], [-9.6, .78]]), final = path([[7, .5], [14.8, .5], [14.8, -5.6]]);
  const pose = (p, yaw, pitch = 0, roll = 0) => { rider.position.set(p.x, p.y + .04, p.z); rider.rotation.set(0, yaw, 0); rider.rotateZ(pitch); rider.rotateX(roll); };
  const follow = (c, u) => { const p = c.getPointAt(u), t = c.getTangentAt(u); return [p, Math.atan2(-t.z, t.x)]; };
  pose(...follow(first, 0));
  const at = o => { const v = V(ride.seat[0], ride.seat[1], 0); return o === 'ride' ? rider.localToWorld(v) : o === 'shop' ? V(-9.4, 2.4, -3.4) : o === 'step' ? V(15.9, .02, -4.6) : V(16.2, 1.1, -5.6); };

  // ---- camera. `tall` is how many world units fit the canvas height at the target; a narrow fov looks like a model, a wide one like a chase
  const HOME = V(1, 0, -1), shot = { dir: V(-.42, .72, 1), fov: 9, tall: 25, x: 0 }, goal = { dir: V(-.42, .72, 1), fov: 9, tall: 25, x: 0 }, mid = HOME.clone(); let W = 1, H = 1, cx = 0, cy = 0, wide = 25, near = 15, shake = 0, quick = .05;
  const SHOTS = { home: () => ({ dir: V(-.42, .72, 1), fov: 9, tall: wide, x: 0 }), near: () => ({ dir: V(-.5, .62, 1), fov: 20, tall: near, x: 1 }), chase: () => ({ dir: V(-1, .3, .34), fov: 58, tall: phone ? 7.5 : 9, x: 1 }), low: () => ({ dir: V(-.75, .09, .9), fov: 55, tall: 11, x: 1 }), side: () => ({ dir: V(.25, .06, 1), fov: 46, tall: phone ? 13 : 15, x: 1 }), front: () => ({ dir: V(1, .22, .75), fov: 52, tall: 10, x: 1 }) };
  const look = (k, q = .05) => { Object.assign(goal, SHOTS[k]()); goal.dir.normalize(); quick = q; };
  const size = () => { W = stage.clientWidth; H = stage.clientHeight; const desk = innerWidth > 860; gl.setPixelRatio(Math.min(devicePixelRatio, desk ? 2 : 1.5)); gl.setSize(W, H, false);
    const free = desk ? W - Math.max(innerWidth * .05, innerWidth / 2 - 620) - 330 : W; cx = free / 2; cy = desk ? H * .665 : H * .56; wide = (desk ? Math.max(43 / free, 25 / (H * .62)) : 40 / W) * H; near = desk ? wide * .55 : 17 / W * H; look(goal.fov < 10 ? 'home' : 'near'); aim(1); draw(); };
  const aim = snap => { const k = snap || quick; shot.dir.lerp(goal.dir, k).normalize(); for (const p of ['fov', 'tall', 'x']) shot[p] += (goal[p] - shot[p]) * k; const p = rider.position; mid.lerp(V(HOME.x + (p.x - HOME.x) * goal.x, goal.x * (p.y + .6), HOME.z + (p.z - HOME.z) * goal.x), snap || Math.min(1, quick * 1.9));
    cam.fov = shot.fov; cam.aspect = W / H; cam.setViewOffset(W, H, W / 2 - cx, (H / 2 - cy) * (1 - shot.x * .55), W, H); cam.position.copy(shot.dir).multiplyScalar(shot.tall / 2 / Math.tan(shot.fov * Math.PI / 360)).add(mid); if (cam.position.y < .5) cam.position.y = .5;
    if (shake > .01) { cam.position.x += Math.sin(clock * 71) * shake; cam.position.y += Math.sin(clock * 83) * shake; } cam.lookAt(mid); cam.updateProjectionMatrix(); };

  // ---- speech bubbles and place names over the scene
  const labels = {}, V0 = V(0, 0, 0);
  const label = (id, text, pos, talk) => { let l = labels[id]; if (!l) { l = labels[id] = document.createElement('div'); tags.append(l); } l.className = 'tag' + (talk ? ' talk' : '') + (text ? ' on' : ''); if (text) { l.textContent = text; l.pos = pos; } };
  const place = () => { for (const k in labels) { const l = labels[k]; if (!l.pos) continue; V0.copy(l.pos).project(cam); const w = l.offsetWidth / 2 + 8, x = Math.max(w, Math.min(W - w, (V0.x + 1) / 2 * W)); l.style.visibility = V0.z > 1 ? 'hidden' : ''; l.style.transform = `translate(${x}px,${Math.max(48, (1 - V0.y) / 2 * H)}px) translate(-50%,-120%)`; } };
  const draw = () => { if (off) return; cam.updateMatrixWorld(); place(); gl.render(scene, cam); };

  // ---- loop, with one-off animations
  const jobs = new Set(), run = (ms, step) => new Promise(done => { if (calm) { step(1); aim(1); draw(); return done(); } jobs.add({ ms, t: 0, step, done }); go(); });
  const bounce = t => t < .36 ? 7.6 * t * t : t < .73 ? 7.6 * (t -= .545) * t + .75 : t < .91 ? 7.6 * (t -= .82) * t + .94 : 7.6 * (t -= .955) * t + .985, back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, soft = t => t * t * (3 - 2 * t), part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  let raf = 0, last = 0, seen = true, clock = 0, speed = 0, clear = 0, party = 0, ready = calm, wind = 0;
  let frames = 0, spent = 0;
  const tooSlow = ms => { if (!phone || off || frames > 40) return; if (ms > 0 && ms < 2000) { frames++; spent += ms; } if (frames === 40 && spent / 40 > 140) stop(); };
  const frame = now => { raf = 0; tooSlow(last ? now - last : 0); const dt = Math.min(50, now - (last || now)), sec = dt / 1000; last = now; clock += sec;
    jobs.forEach(j => { j.t += dt; const f = Math.min(1, j.t / j.ms); j.step(f); if (f === 1) { jobs.delete(j); j.done(); } });
    if (ready) traffic.forEach(v => { let x = v.position.x; const stop = (speed && rider.position.x > 8 && x > 16.6 && x < 18.6) || (clear && x > 8.4 && x < 9.4); if (!stop) { x -= sec * (clear && x < 8.4 && x > -6 ? 16 : 3.6); if (x < -18.6) x = 20.4; v.wheels.forEach(w => w.rotation.z -= sec * 13); } v.position.set(x, rise(x) + .04, -.78); v.rotation.z = -Math.atan((rise(x + .1) - rise(x - .1)) * 5); v.scale.setScalar(Math.max(.01, Math.min(1, (x + 18.6) / 1.2, (20.4 - x) / 1.2))); });
    boat.position.x = -24 + (clock * .7 + 21) % 52; boat.position.y = -1 + Math.sin(clock * 1.7) * .06; boat.rotation.z = Math.sin(clock * 1.3) * .04;
    foam.forEach((f, i) => { f.scale.x = .55 + .45 * Math.sin(clock * .9 + i); });
    for (const k in pins) { pins[k].rotation.y = clock * 2.4; pins[k].position.y = 3.3 + Math.abs(Math.sin(clock * 3)) * .9; }
    if (ready) units.forEach((u, i) => { const beat = party > 0 ? Math.min(1, party) * Math.abs(Math.sin(clock * 6 + i * .7)) : 0; u.scale.set(1 - beat * .12, 1 + beat * .4, 1 - beat * .12); u.rotation.z = u.tree ? Math.sin(clock * 1.6 + i) * .05 - wind * .32 : beat ? Math.sin(clock * 6 + i) * .07 : 0; });
    if (party > 0) { party -= sec; if (Math.random() < sec * 5) { const p = V(-14 + Math.random() * 32, 7 + Math.random() * 5, -8 + Math.random() * 10); burst(p, 60, 7, { life: 1.6, fall: 5, size: 1.2, colors: [PARTY[Math.random() * 5 | 0], C.white] }); } }
    if (ring.visible) { const q = 1 + Math.sin(clock * 9) * .05; if (glow.opacity === 1) ring.scale.setScalar(q); }
    if (speed && !calm && Math.random() < sec * 26) burst(rider.localToWorld(V(-.9, .15, 0)), 1, .8, { colors: [C.white, '#cfe0ff'], up: .8, life: .5, fall: -1 });
    ride.position.y = speed === 1 ? Math.abs(Math.sin(clock * 17)) * .035 : 0; shake *= .9; fly(sec); aim(); if (seen) draw(); go(); };
  const go = () => { if (((seen && !off) || jobs.size) && !document.hidden && !calm && !raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; go(); }).observe(stage);
  document.addEventListener('visibilitychange', () => { last = 0; go(); });
  bridge(0); night(0); new ResizeObserver(size).observe(stage); size();

  // ---- opening: islands surface, then the city falls into place
  if (!calm) { const things = [...traffic, customer, rider, boat]; things.forEach(t => t.visible = false); units.forEach(u => u.visible = false);
    const order = units.map((u, i) => ({ u, a: .24 + (u.position.x + 20) / 42 * .34 + (i * 7 % 5) * .02, hit: 0 }));
    run(3000, f => { isles.forEach((g, i) => { const e = back(part(f, i * .08, .26 + i * .08)); g.position.y = -5 + 5 * e; g.rotation.z = (1 - Math.min(1, e)) * (i ? -.25 : .25); }); gate.position.y = -14 + 14 * back(part(f, .18, .46)); halves.forEach((h, i) => { h.visible = f > .1 + i * .05; h.position.y = -5 + 5 * back(part(f, .1, .36)); }); bridge(1.9 * (1 - bounce(part(f, .4, .72))));
      order.forEach(o => { const t = part(f, o.a, o.a + .22); o.u.visible = t > 0; o.u.position.y = 15 * (1 - bounce(t)); if (t > .36 && !o.hit) { o.hit = 1; shake = Math.max(shake, .05); burst(V(o.u.position.x, .3, o.u.position.z), 5, 3, { colors: [C.white, C.sky], up: 2, life: .6 }); } }); if (f > .8 && !rider.visible) { things.forEach(t => t.visible = true); burst(rider.position, 40, 6, { up: 4 }); } })
      .then(() => { ready = true; }); }
  go();

  const hop = (from, to, ms = 900, high = 4.4) => run(ms, f => { const a = at(from), b = at(to); parcel.visible = f < 1 || to === 'door'; parcel.position.lerpVectors(a, b, f); parcel.position.y += Math.sin(f * Math.PI) * high; parcel.rotation.set(f * Math.PI * 4 % 6.2832, f * Math.PI * 6, 0); parcel.scale.setScalar(1 + Math.sin(f * Math.PI) * 1.1); });
  const squash = (o, base, ms = 420) => run(ms, f => { const k = Math.sin(f * Math.PI * 3) * (1 - f) * .3; o.scale.set(base * (1 + k), base * (1 - k), base * (1 + k)); });
  const leap = () => { whale.visible = true; burst(V(-4, -.6, -7), 90, 5, SPRAY); return run(2900, f => { const a = f * Math.PI; whale.position.set(-6 + 15 * f, -3.6 + Math.sin(a) * 11.5, -7); whale.rotation.set(Math.sin(f * 5) * .3, -.12, Math.atan(Math.cos(a) * 2.1)); if (f > .9 && !whale.wet) { whale.wet = 1; burst(V(8, -.6, -6), 120, 6, SPRAY); shake = .22; } if (f === 1) whale.visible = whale.wet = false; }); };
  const spinning = v => ride.wheels.forEach(w => w.rotation.z -= v / w.r / 1.25);

  return {
    label, draw, dusk,
    shop(name) { shopName = name; sign.redo(); draw(); },
    vehicle(k) { let swapped = calm; const swap = () => { ride.visible = false; ride = fleet[k]; ride.visible = true; }; if (calm) swap(); return run(900, f => { if (f > .5 && !swapped) { swapped = true; swap(); burst(rider.position, 36, 6, { up: 4 }); } ride.rotation.y = soft(f) * Math.PI * 6 % (Math.PI * 2); ride.position.y = Math.sin(f * Math.PI) * 3; const q = f === 1 ? 1 : 1 - Math.sin(f * Math.PI) * .45; ride.scale.set(q, 2 - q, q); }).then(() => ride.scale.setScalar(1)); },
    pin(k, on) { pins[k].visible = on; draw(); },
    near(on) { hero.classList.toggle('riding', on); look(on ? 'near' : 'home'); if (calm) { aim(1); draw(); } },
    async ride(leg, tell) { const box = stage.getBoundingClientRect(); if (phone && (box.top < 0 || box.bottom > innerHeight)) stage.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); let was = rider.position.clone(); const step = (yaw, p, pitch, roll) => { spinning(p.distanceTo(was)); was = p.clone(); pose(p, yaw, pitch, roll); };
      if (!leg) { speed = 1; look('near'); await run(3300, f => { const u = f > .85 ? 1 - (1 - f) ** 2 * 3.6 : f * .919 / .85, [p, yaw] = follow(first, u); step(yaw, p, Math.sin(part(f, .04, .4) * Math.PI) * .55, -Math.sin(part(f, .5, .78) * Math.PI) * .42); tell(f); }); speed = 0; look('near'); return; }
      if (calm) { pose(...follow(final, 1)); tell(1); aim(1); draw(); return; }
      // the big one: up the open bridge, through the ring, down the other side
      speed = 1; clear = 1; ring.visible = true; ring.scale.setScalar(1); glow.opacity = 1; dusk(1); look('chase', .06); const a0 = V(-9.6, 0, .78), tip = () => span(halves[0], 6), land = () => span(halves[1], 3.6), T = [0, .2, .29, .62, .69, 1]; let cue = 0;
      const twist = ride === fleet.car || ride === fleet.van;
      await run(8600, f => { const at = i => part(f, T[i], T[i + 1]); let yaw = 0, pitch = 0, roll = 0, p; bridge(f < .6 ? soft(part(f, .06, .2)) : 1 - soft(part(f, .72, .84)));
        if (f < T[1]) { const e = at(0) ** 1.7; p = V(-9.6 + 4.6 * e, 0, .78 * (1 - e)); pitch = Math.sin(at(0) * Math.PI) * .3; }
        else if (f < T[2]) { p = span(halves[0], 6 * at(1)); pitch = open * .46 + Math.atan((rise(-4.9 + 6 * at(1)) - rise(-5 + 6 * at(1))) * 10); }
        else if (f < T[3]) { const t = at(2), a = tip(), b = land(); if (cue < 1) { cue = 1; speed = 2; look('side', .05); burst(a, 40, 5, { up: 2 }); leap(); hero.classList.add('air'); } p = a.clone().lerp(b, t); p.y += 4 * t * (1 - t) * 4.1; const flips = ride === fleet.bike ? 4 : 2; pitch = .46 - t * .75 + (twist ? 0 : soft(t) * Math.PI * flips); roll = twist ? soft(t) * Math.PI * 4 : 0; if (t > .5 && cue < 2) { cue = 2; look('front', .045); }
          if (p.x > 1 && glow.opacity === 1) { glow.opacity = .99; burst(ring.position, 170, 10, { fall: 6, life: 1.9, size: 1.4 }); shake = .12; run(700, q => { ring.scale.setScalar(1 + q * 5); glow.opacity = .99 * (1 - q); if (q === 1) ring.visible = false; }); } }
        else if (f < T[4]) { if (cue < 3) { cue = 3; speed = 1; shake = .45; burst(land(), 60, 6, { up: 3 }); look('chase', .07); squash(rider, 1.25, 600); hero.classList.remove('air'); hero.classList.add('thud'); setTimeout(() => hero.classList.remove('thud'), 500); } p = span(halves[1], 3.6 * (1 - at(3))); p.z = .5 * at(3); pitch = -open * .46 * (1 - at(3)) - .2 * (1 - at(3)); }
        else { const t = at(4), u = 1 - (1 - t) ** 1.7; [p, yaw] = follow(final, u); roll = Math.sin(part(u, .42, .72) * Math.PI) * .4; if (t > .45 && cue < 4) { cue = 4; look('near', .04); clear = 0; } }
        step(yaw, p, pitch, roll); tell(f); });
      speed = 0; clear = 0; bridge(0); },
    async load() { squash(shop, 1, 500); burst(V(-9.4, 2.6, -3.4), 30, 5, { up: 4 }); await hop('shop', 'ride'); shake = .08; squash(rider, 1.25); },
    async give() { party = 6; hop('step', 'door', 800, 2.6); run(2600, f => { customer.position.y = .52 + Math.abs(Math.sin(f * Math.PI * 3)) * 1.7 * (1 - f * .4); customer.rotation.z = f === 1 ? 0 : soft(part(f, .3, .66)) * Math.PI * 2; if (f > .34) parcel.position.y = customer.position.y + .6; }); },
    lay() { parcel.visible = true; parcel.scale.setScalar(1); parcel.position.set(15.9, .02, -4.6); parcel.rotation.set(0, .5, 0); draw(); },
    async reset() { party = 0; dusk(0); const from = rider.position.clone(); parcel.visible = false; await run(700, f => { rider.position.y = from.y + f * f * 16; rider.rotation.y += .5; rider.scale.setScalar(1.25 * (1 - f * .5)); }); const [p, yaw] = follow(first, 0); await run(800, f => { const e = bounce(f); pose(V(p.x, 15 * (1 - e), p.z), yaw + (1 - e) * 9); rider.scale.setScalar(1.25); }); shake = .1; burst(p, 24, 4, { up: 3 }); },
    photo() { // a close-up of the doorstep, taken from the live scene
      if (off) return 'assets/icon.png';
      const ratio = 520 / 300; chips.visible = false; cam.clearViewOffset(); const m = V(15.9, 1.1, -5.5); cam.fov = 20; cam.position.copy(V(-.42, .72, 1).normalize().multiplyScalar(2.6 * Math.max(1, ratio / (W / H)) / Math.tan(Math.PI / 18))).add(m); cam.lookAt(m); cam.updateProjectionMatrix(); gl.render(scene, cam);
      const o = document.createElement('canvas'); o.width = 520; o.height = 300; const g = o.getContext('2d'), cw = Math.min(canvas.width, canvas.height * ratio), hh = cw / ratio; g.fillStyle = '#0a0f3d'; g.fillRect(0, 0, 520, 300); g.drawImage(canvas, (canvas.width - cw) / 2, (canvas.height - hh) / 2, cw, hh, 0, 0, 520, 300);
      chips.visible = true; aim(calm ? 1 : .001); draw(); return o.toDataURL('image/jpeg', .85); },
    points: { shop: V(-9.4, 5.2, -3.2), door: V(14.7, 5.4, -8.6), customer: V(16.5, 2.4, -6) }
  };
})();
