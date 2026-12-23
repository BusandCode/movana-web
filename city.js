// The 3D lagoon: two islands, a cable bridge, and the rider the phone controls.
window.City = (() => {
  const canvas = document.getElementById('city'), stage = document.getElementById('stage'), tags = document.getElementById('tags');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let gl;
  try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200), DIR = new THREE.Vector3(-.42, .72, 1).normalize().multiplyScalar(80);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7f9fff, 2.1));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.6); sun.position.set(20, 34, 18); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 1, far: 100 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .04;
  scene.add(sun);

  // ---- building blocks
  const mats = {}, mat = c => mats[c] ||= new THREE.MeshLambertMaterial({ color: c });
  const C = { white: '#ffffff', cream: '#fff3d9', sand: '#f7e3b4', pave: '#e8edf8', road: '#33406b', sun: '#ffc61a', blue: '#1450e3', deep: '#0b2c93', ink: '#141d3d', sky: '#bfe0ff', coral: '#ff7a59', leaf: '#1fa35b', leaf2: '#168048', trunk: '#a8713f', skin: '#7a4a2b', glass: '#6fa5ff' };
  const mesh = (g, c, p, x, y, z) => { const m = new THREE.Mesh(g, typeof c === 'string' ? mat(c) : c); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const box = (p, w, h, d, c, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), c, p, x, y + h / 2, z);           // y is the underside
  const cyl = (p, a, b, h, c, x, y, z, n = 14) => mesh(new THREE.CylinderGeometry(a, b, h, n), c, p, x, y + h / 2, z);
  const ball = (p, r, c, x, y, z) => mesh(new THREE.SphereGeometry(r, 16, 12), c, p, x, y, z);
  const rod = (p, a, b, r, c) => { const m = cyl(p, r, r, a.distanceTo(b), c, 0, 0, 0, 7); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return m; };
  const slab = (p, x0, x1, z0, z1, r, y, h, c) => { const s = new THREE.Shape(); s.moveTo(x0 + r, -z0); s.lineTo(x1 - r, -z0); s.quadraticCurveTo(x1, -z0, x1, -z0 - r); s.lineTo(x1, -z1 + r); s.quadraticCurveTo(x1, -z1, x1 - r, -z1); s.lineTo(x0 + r, -z1); s.quadraticCurveTo(x0, -z1, x0, -z1 + r); s.lineTo(x0, -z0 - r); s.quadraticCurveTo(x0, -z0, x0 + r, -z0); const m = mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }), c, p, 0, y, 0); m.rotation.x = -Math.PI / 2; return m; };
  const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.redo = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; }; t.redo(); return t; };

  // ---- fixed scenery, merged into one mesh per colour at the end
  const S = new THREE.Group();
  const water = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), new THREE.ShadowMaterial({ color: 0x04124a, opacity: .28 })); water.rotation.x = -Math.PI / 2; water.position.y = -1; water.receiveShadow = true; scene.add(water);
  for (const [a, b, c, d] of [[-19.5, -5, -8.5, 8.5], [7, 21.5, -12.5, 6.5]]) { slab(S, a - .5, b + .5, c - .5, d + .5, 2.6, -1, .55, C.sand); slab(S, a, b, c, d, 2.2, -.5, .5, C.pave); }
  const road = (x0, x1, z0, z1) => box(S, x1 - x0, .04, z1 - z0, C.road, (x0 + x1) / 2, 0, (z0 + z1) / 2);
  road(-19.5, -5, -1.6, 1.6); road(-16.6, -13.4, 1.6, 8.5); road(7, 21.5, -1.6, 1.6); road(12.4, 15.6, -7.4, -1.6);
  for (let x = -19; x < 21; x += 1.7) if ((x < -5.6 && (x < -17 || x > -13)) || (x > 7.4 && (x < 12 || x > 16))) box(S, .8, .02, .12, C.white, x, .04, 0);
  for (let z = 2.4; z < 8; z += 1.7) box(S, .12, .02, .8, C.white, -15, .04, z);
  for (let z = -6.8; z < -2; z += 1.7) box(S, .12, .02, .8, C.white, 14, .04, z);
  for (let i = 0; i < 5; i++) box(S, 1.6, .02, .3, C.white, -11.6, .04, -1.2 + i * .6);

  const L = 12, rise = x => x > -5 && x < 7 ? 1.7 * Math.sin(Math.PI * (x + 5) / L) : 0;
  const arch = (low, high, depth, z, c) => { const s = new THREE.Shape(), n = 28; for (let i = 0; i <= n; i++) { const x = -5 + L * i / n; s[i ? 'lineTo' : 'moveTo'](x, rise(x) + high); } for (let i = n; i >= 0; i--) { const x = -5 + L * i / n; s.lineTo(x, rise(x) + low); } mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), c, S, 0, 0, z); };
  arch(-.42, 0, 3.9, -1.95, C.white); arch(0, .04, 3.2, -1.6, C.road); arch(0, .42, .14, -1.95, C.white); arch(0, .42, .14, 1.81, C.white);
  for (let x = -4.2; x < 7; x += 1.7) { const m = box(S, .8, .02, .12, C.white, x, rise(x) + .04, 0); m.rotation.z = Math.atan(rise(x + .1) * 10 - rise(x) * 10); }
  const top = V(1, 11, 0); // the pylon and its cables
  for (const s of [-1, 1]) { rod(S, V(1, -1, s * 3), V(1, 7.4, s * .38), .3, C.white); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const x = 1 + e * (1.3 + i * .86); rod(S, V(1, 6.6 + i * .68, s * .16), V(x, rise(x) + .3, s * 1.88), .035, C.white); } }
  rod(S, V(1, 7.1, 0), top, .36, C.white); ball(S, .36, C.sun, 1, 11.1, 0); box(S, 2, 1, 7.6, C.sky, 1, -1.2, 0);

  const tower = (x, z, w, d, h, c, g = C.glass) => { box(S, w, h, d, c, x, 0, z); for (let y = 1; y < h - .6; y += 1.05) box(S, w + .06, .5, d + .06, g, x, y, z); box(S, w * .45, .5, d * .45, C.pave, x, h, z); };
  const house = (x, z, w, d, h, c, r) => { box(S, w, h, d, c, x, 0, z); const k = mesh(new THREE.ConeGeometry(Math.max(w, d) * .82, 1.1, 4), r, S, x, h + .55, z); k.rotation.y = Math.PI / 4; k.scale.set(1, 1, d / w); box(S, .5, .95, .06, C.deep, x - w * .2, 0, z + d / 2); box(S, .6, .5, .06, C.glass, x + w * .2, .7, z + d / 2); };
  const palm = (x, z, h = 2.6) => { rod(S, V(x, 0, z), V(x + .22, h, z), .1, C.trunk); for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7, l = mesh(new THREE.ConeGeometry(.26, 1.5, 4), i % 2 ? C.leaf : C.leaf2, S, x + .22 + Math.cos(a) * .62, h - .08, z + Math.sin(a) * .62); l.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.cos(a), -.35, Math.sin(a)).normalize()); l.scale.z = .35; } };
  tower(-17.3, -4.6, 2.6, 2.8, 4.4, C.white); tower(-14, -6, 2.6, 2.6, 3.4, C.coral, C.white); tower(-6.6, -5.9, 2, 2.6, 4.4, C.sky, C.white);
  house(-17.9, 5.4, 2, 2.2, 1.5, C.cream, C.coral); house(-10.6, 5.6, 2.8, 2.4, 1.6, C.white, C.blue); house(-7, 5.2, 2.1, 2.1, 1.4, C.sun, C.deep);
  tower(9.4, -4.4, 2.8, 2.8, 4.4, C.sun, C.white); tower(9.2, -8.8, 2.8, 3, 5.5, C.white); tower(19.4, -8.6, 2.6, 3, 4.4, C.sky, C.white); house(19, -3.8, 2.5, 2.4, 1.6, C.coral, C.white);
  house(9.6, 4, 2.4, 2, 1.4, C.white, C.coral); house(18.6, 4, 2.7, 2, 1.5, C.cream, C.blue);
  house(13.4, -9.8, 3.2, 2.6, 1.9, C.white, C.sun);                                                   // the customer's home
  box(S, 4, 2.3, 2.8, C.white, -9.4, 0, -4.6); box(S, 1, 1.5, .06, C.glass, -10.4, 0, -3.18); box(S, 1.7, 1, .06, C.glass, -8.6, .5, -3.18); // the shop
  for (let i = 0; i < 8; i++) { const m = box(S, .5, .1, 1.1, i % 2 ? C.white : C.blue, -11.15 + i * .5, 1.62, -2.7); m.rotation.x = .3; }
  for (const [x, z, h] of [[-12.4, 3, 2.5], [-8.4, 3, 2.2], [-6, 2.7, 2.7], [-18.7, 2.7, 2.6], [-12.4, 7.3, 2.4], [-5.9, -2.7, 2.6], [8.2, 2.7, 2.6], [12.2, 3.2, 2.9], [15.4, 4.8, 2.4], [20.6, 2.6, 2.5], [11.6, -7.2, 2.5], [17, -10.8, 2.8], [20.8, -5.8, 2.6]]) palm(x, z, h);
  S.updateMatrixWorld(true);
  const bins = new Map();
  S.traverse(m => { if (!m.isMesh) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(m.matrixWorld); if (!bins.has(m.material)) bins.set(m.material, []); bins.get(m.material).push(g); });
  bins.forEach((gs, m) => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const a = new Float32Array(gs.reduce((n, q) => n + q.attributes[k].array.length, 0)); let o = 0; gs.forEach(q => { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; }); g.setAttribute(k, new THREE.BufferAttribute(a, 3)); } mesh(g, m, scene, 0, 0, 0); });

  let shopName = '';
  const sign = paint(1024, 160, (g, w, h) => { g.fillStyle = '#0b2c93'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 104; do g.font = `900 ${s -= 4}px Nunito, sans-serif`; while (g.measureText(shopName).width > w - 60); g.fillText(shopName, w / 2, h / 2 + 6); });
  mesh(new THREE.PlaneGeometry(4, .625), new THREE.MeshBasicMaterial({ map: sign }), scene, -9.4, 2.62, -3.16); box(scene, 4, .62, .2, C.deep, -9.4, 2.31, -3.28);
  document.fonts?.load('900 40px Nunito').then(() => { sign.redo(); draw(); });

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
  const danfo = x => { const v = new THREE.Group(); v.wheels = []; for (const a of [-.8, .8]) for (const z of [-.48, .48]) wheel(v, .28, .16, a, z); box(v, 2.7, 1.15, 1.14, C.sun, 0, .26, 0); for (const y of [.62, .78]) box(v, 2.72, .06, 1.16, C.ink, 0, y, 0); box(v, 2.2, .3, 1.16, C.glass, -.1, .95, 0); box(v, 2.72, .32, .96, C.glass, 0, .94, 0); v.rotation.y = Math.PI; v.position.set(x, 0, -.78); scene.add(v); return v; };
  const traffic = [danfo(19), danfo(2), danfo(-13)];
  const boat = new THREE.Group(); box(boat, 2, .3, .7, C.coral, 0, 0, 0); box(boat, 1.7, .1, .5, C.cream, 0, .26, 0); mesh(new THREE.ConeGeometry(.36, .8, 4), C.coral, boat, 1.3, .15, 0).rotation.z = -Math.PI / 2; person(boat, C.sun, -.4, .7, 0); boat.position.set(-3, -1, 10.6); scene.add(boat);
  const foam = Array.from({ length: 22 }, (_, i) => { const m = box(scene, 1 + i % 3 * .5, .02, .09, C.glass, -26 + i * 37 % 54, -.98, [-13, 11.5, 13.5, 5.5, -5, 15.5, 3.4, -9.5][i % 8]); m.castShadow = false; return m; });
  const pin = c => { const g = new THREE.Group(); ball(g, .5, c, 0, 1.25, 0); const k = mesh(new THREE.ConeGeometry(.42, 1, 16), c, g, 0, .5, 0); k.rotation.x = Math.PI; ball(g, .2, C.white, .1, 1.32, .36); g.visible = false; scene.add(g); return g; };
  const pins = { pick: pin(C.sun), drop: pin(C.coral) }; pins.pick.position.set(-9.4, 3.2, -3.2); pins.drop.position.set(14.7, 3.4, -8.6);
  const customer = person(scene, C.coral, 16.5, .52, -6); customer.rotation.y = -Math.PI / 2 - .6; customer.scale.setScalar(1.25);
  const parcel = new THREE.Group(); box(parcel, .62, .5, .5, '#c98f4e', 0, 0, 0); box(parcel, .64, .52, .12, C.sun, 0, -.01, 0); parcel.visible = false; scene.add(parcel);

  // ---- the route
  const legs = [[[-14.2, 7.4], [-14.2, .78], [-9.6, .78]], [[-9.6, .78], [14.8, .78], [14.8, -5.6]]].map(p => { const c = new THREE.CurvePath(), q = p.map(([x, z]) => V(x, 0, z)), a = q[1].clone().lerp(q[0], 1.5 / q[1].distanceTo(q[0])), b = q[1].clone().lerp(q[2], 1.5 / q[1].distanceTo(q[2])); c.add(new THREE.LineCurve3(q[0], a)); c.add(new THREE.QuadraticBezierCurve3(a, q[1], b)); c.add(new THREE.LineCurve3(b, q[2])); c.len = c.getLength(); return c; });
  const put = (leg, u) => { const c = legs[leg], p = c.getPointAt(u), t = c.getTangentAt(u), y = rise(p.x); const slope = Math.atan((rise(p.x + .1 * t.x) - y) / .1); rider.position.set(p.x, y + .04, p.z); rider.rotation.set(0, Math.atan2(-t.z, t.x), 0); rider.rotateZ(slope); };
  put(0, 0);
  const at = o => { const v = V(ride.seat[0], ride.seat[1], 0); return o === 'ride' ? rider.localToWorld(v) : o === 'shop' ? V(-9.4, .5, -2.6) : o === 'step' ? V(15.9, .02, -4.6) : V(16.2, 1.1, -5.6); };

  // ---- camera: `mid` is the world point shown at (cx, cy) on the canvas
  const HOME = V(1, 0, -1), mid = HOME.clone(); let W = 1, H = 1, cx = 0, cy = 0, wide = 1, near = 1, unit = 0, follow = 0, want = 0;
  const size = () => { W = stage.clientWidth; H = stage.clientHeight; const desk = innerWidth > 860; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(W, H, false);
    const free = desk ? W - Math.max(innerWidth * .05, innerWidth / 2 - 620) - 330 : W; cx = free / 2; cy = desk ? H * .665 : H * .56; wide = desk ? Math.max(43 / free, 25 / (H * .62)) : 40 / W; near = desk ? wide * .66 : 19 / W; aim(1); draw(); };
  const aim = snap => { follow += (want - follow) * (snap || .045); const u = wide + (near - wide) * follow; unit = u; const p = rider.position; mid.copy(HOME).lerp(V(p.x, p.y * .4, p.z), follow * .92); Object.assign(cam, { left: -cx * u, right: (W - cx) * u, top: cy * u, bottom: -(H - cy) * u }); cam.position.copy(mid).add(DIR); cam.lookAt(mid); cam.updateProjectionMatrix(); };

  // ---- speech bubbles and place names over the scene
  const labels = {}; const V0 = V(0, 0, 0);
  const label = (id, text, pos, talk) => { let l = labels[id]; if (!l) { l = labels[id] = document.createElement('div'); tags.append(l); } l.className = 'tag' + (talk ? ' talk' : '') + (text ? ' on' : ''); if (text) { l.textContent = text; l.pos = pos; } };
  const place = () => { for (const k in labels) { const l = labels[k]; if (!l.pos) continue; V0.copy(l.pos).project(cam); const w = l.offsetWidth / 2 + 8, x = Math.max(w, Math.min(W - w, (V0.x + 1) / 2 * W)); l.style.transform = `translate(${x}px,${(1 - V0.y) / 2 * H}px) translate(-50%,-120%)`; } };
  const draw = () => { cam.updateMatrixWorld(); place(); gl.render(scene, cam); };

  // ---- loop, with small one-off animations
  const jobs = new Set(), run = (ms, step) => new Promise(done => { if (calm) { step(1); aim(1); draw(); return done(); } jobs.add({ ms, t: 0, step, done }); go(); });
  let raf = 0, last = 0, seen = true, clock = 0, speed = 0;
  const frame = now => { raf = 0; const dt = Math.min(50, now - (last || now)); last = now; clock += dt / 1000;
    jobs.forEach(j => { j.t += dt; const f = Math.min(1, j.t / j.ms); j.step(f); if (f === 1) { jobs.delete(j); j.done(); } });
    traffic.forEach(v => { let x = v.position.x; const hold = speed && rider.position.x > 9 && x > 16.6 && x < 18.6; if (!hold) { x -= dt * .0036; if (x < -18.6) x = 20.4; v.wheels.forEach(w => w.rotation.z -= dt * .013); } v.position.set(x, rise(x) + .04, -.78); v.rotation.z = -Math.atan((rise(x + .1) - rise(x - .1)) * 5); const e = Math.min(1, (x + 18.6) / 1.2, (20.4 - x) / 1.2); v.scale.setScalar(Math.max(.01, e)); });
    boat.position.x = -24 + (clock * .7 + 21) % 52; boat.position.y = -1 + Math.sin(clock * 1.7) * .06; boat.rotation.z = Math.sin(clock * 1.3) * .04;
    foam.forEach((f, i) => { f.scale.x = .55 + .45 * Math.sin(clock * .9 + i); });
    for (const k in pins) { pins[k].children.forEach(c => c.parent.rotation.y = Math.sin(clock) * .4); pins[k].position.y = 3.3 + Math.abs(Math.sin(clock * 2.6)) * .5; }
    ride.position.y = speed ? Math.abs(Math.sin(clock * 17)) * .035 : 0;
    aim(); draw(); go(); };
  const go = () => { if (seen && !document.hidden && !calm && !raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; go(); }).observe(stage);
  document.addEventListener('visibilitychange', () => { last = 0; go(); });
  new ResizeObserver(size).observe(stage); size(); go();

  const hop = (from, to, ms = 700) => run(ms, f => { const a = at(from), b = at(to); parcel.visible = f < 1 || to === 'door'; parcel.position.lerpVectors(a, b, f); parcel.position.y += Math.sin(f * Math.PI) * 1.8; parcel.rotation.y = f * Math.PI * 2; });
  return {
    label, draw,
    shop(name) { shopName = name; sign.redo(); draw(); },
    vehicle(k) { ride.visible = false; ride = fleet[k]; ride.visible = true; run(350, f => rider.scale.setScalar(1.25 * (1 + Math.sin(f * Math.PI) * .22))); },
    pin(k, on) { pins[k].visible = on; draw(); },
    near(on) { want = on ? 1 : 0; document.querySelector('.hero').classList.toggle('riding', on); if (calm) { aim(1); draw(); } },
    ride(leg, tell) { speed = 1; const ms = leg ? 7600 : 3400; let was = 0; return run(ms, f => { const u = f < .12 ? f * f / .12 * .5 / .94 : f > .88 ? 1 - (1 - f) ** 2 / .12 * .5 / .88 : (f - .06) / .88; const v = Math.max(0, Math.min(1, u)); put(leg, v); ride.wheels.forEach(w => w.rotation.z -= (v - was) * legs[leg].len / w.r / 1.25); was = v; tell(v); }).then(() => { speed = 0; }); },
    load() { return hop('shop', 'ride'); },
    give() { return hop('step', 'door').then(() => run(900, f => { customer.position.y = .52 + Math.abs(Math.sin(f * Math.PI * 2)) * .6; parcel.position.y = 1.1 + Math.abs(Math.sin(f * Math.PI * 2)) * .6; })); },
    lay() { parcel.visible = true; parcel.position.set(15.9, .02, -4.6); parcel.rotation.y = .5; draw(); },
    reset() { parcel.visible = false; return run(300, f => rider.scale.setScalar(1.25 * (1 - f) + .01)).then(() => { put(0, 0); return run(300, f => rider.scale.setScalar(1.25 * f || .01)); }); },
    photo() { // a close-up of the doorstep, taken from the live scene
      const s = Object.fromEntries(['left', 'right', 'top', 'bottom'].map(k => [k, cam[k]])), pos = cam.position.clone(), h = 2.5, w = h * W / H, m = V(15.9, 1.15, -5.5);
      Object.assign(cam, { left: -w, right: w, top: h, bottom: -h }); cam.position.copy(m).add(DIR); cam.lookAt(m); cam.updateProjectionMatrix(); gl.render(scene, cam);
      const o = document.createElement('canvas'); o.width = 520; o.height = 300; const g = o.getContext('2d'), ch = canvas.height, cw = Math.min(canvas.width, ch * 520 / 300), hh = cw * 300 / 520; g.fillStyle = C.blue; g.fillRect(0, 0, 520, 300); g.drawImage(canvas, (canvas.width - cw) / 2, (ch - hh) / 2, cw, hh, 0, 0, 520, 300);
      Object.assign(cam, s); cam.position.copy(pos); aim(calm ? 1 : 0); draw(); return o.toDataURL('image/jpeg', .85);
    },
    points: { shop: V(-9.4, 5.2, -3.2), door: V(14.7, 5.4, -8.6), customer: V(16.5, 2.4, -6), rider: rider.position }
  };
})();
